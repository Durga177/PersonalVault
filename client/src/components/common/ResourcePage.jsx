import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  Plus,
  Search,
  Eye,
  Download,
  Pencil,
  Trash2,
  Paperclip,
  CloudOff,
  AlertTriangle,
  ArrowRight,
} from 'lucide-react';

import {
  PageHeader,
  EmptyState,
  ErrorState,
  PageLoader,
  ConfirmDialog,
} from './ui.jsx';

import ResourceForm from '../forms/ResourceForm.jsx';
import FileViewer from '../document-viewer/FileViewer.jsx';
import { useApi, useResourceList } from '../../hooks/useQueries.js';
import { useSave } from '../../hooks/useSave.js';
import { api } from '../../services/api.js';
import { discardOp } from '../../offline/sync.js';
import { useToast } from '../../context/ToastContext.jsx';
import { yearsFrom } from '../../utils/format.js';

/**
 * One reusable list page (search, tabs/filters, year, sort, add/edit/delete, preview, download,
 * offline queue state). Each module (certificates, resumes, ...) only supplies a config object.
 */

export default function ResourcePage({ cfg }) {
  const { resource } = cfg;
  const toast = useToast();
  const qc = useQueryClient();
  const save = useSave(resource);

  const {
    items,
    isLoading,
    error,
    refetch,
    fromCache,
  } = useResourceList(resource);

  const rel = cfg.relation;

  const relData = useApi(
    rel ? `/${rel.resource}` : '/auth/me',
    { enabled: !!rel }
  );

  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState('');
  const [tab, setTab] = useState(params.get('tab') || 'all');
  const [filters, setFilters] = useState({});
  const [year, setYear] = useState('all');
  const [sort, setSort] = useState('newest');
  const [form, setForm] = useState(null);
  const [preview, setPreview] = useState(null);
  const [del, setDel] = useState(null);
  const [busy, setBusy] = useState(false);

  const highlight = params.get('open');

  useEffect(() => {
    if (params.get('new')) {
      setForm({});

      const p = new URLSearchParams(params);
      p.delete('new');

      setParams(p, { replace: true });
    }
  }, [params, setParams]);

  useEffect(() => {
    if (highlight && !isLoading) {
      document
        .getElementById(`item-${highlight}`)
        ?.scrollIntoView({
          block: 'center',
          behavior: 'smooth',
        });
    }
  }, [highlight, isLoading]);

  const synced = items.filter((i) => !i._pending);

  const years = yearsFrom(synced, cfg.dateKey);

  const counts = useMemo(() => {
    const c = { all: items.length };

    if (cfg.tabs) {
      for (const o of cfg.tabs.options) {
        c[o.value] = items.filter(
          (i) => i[cfg.tabs.key] === o.value
        ).length;
      }
    }

    return c;
  }, [items, cfg.tabs]);

  const visible = useMemo(() => {
    const needle = q.trim().toLowerCase();

    return items
      .filter(
        (i) =>
          (tab === 'all' ||
            i[cfg.tabs.key] === tab ||
            !cfg.tabs) &&
          (cfg.filters || []).every(
            (f) => !filters[f.name] || i[f.name] === filters[f.name]
          ) &&
          (year === 'all' ||
            new Date(i[cfg.dateKey]).getFullYear() === Number(year)) &&
          (!needle ||
            cfg.searchText(i).toLowerCase().includes(needle))
      )
      .sort((a, b) => {
        if (
          cfg.pinKey &&
          !!a[cfg.pinKey] !== !!b[cfg.pinKey]
        ) {
          return a[cfg.pinKey] ? -1 : 1;
        }

        const d =
          new Date(b[cfg.dateKey] || 0) -
          new Date(a[cfg.dateKey] || 0);

        return sort === 'oldest' ? -d : d;
      });
  }, [items, q, tab, filters, year, sort, cfg]);

  const relationOptions = rel
    ? {
        [rel.field]: (relData.data?.items || []).map((o) => ({
          value: o._id,
          label: rel.label(o),
        })),
      }
    : {};

  // SAVE RESOURCE AND ITS INTERNSHIP DOCUMENT
  const onSubmit = async (values, files, internshipDocument) => {
    try {
      // A child internship document needs an online connection.
      // Prevent saving an offline internship while silently losing its document.
      if (
        resource === 'internships' &&
        internshipDocument?.file &&
        !navigator.onLine
      ) {
        toast(
          'Connect to the internet before saving an internship with its document.',
          'error'
        );
        return;
      }

      // STEP 1: Save the main resource first.
      const r = await save({
        id: form?._id,
        values,
        files,
        baseUpdatedAt: form?.updatedAt,
      });

      // STEP 2: If an internship document was selected, attach it.
      if (
        resource === 'internships' &&
        internshipDocument?.file
      ) {
        const internshipId = r.item?._id;

        if (!internshipId) {
          throw new Error(
            'Internship was saved, but its document could not be attached. Open the internship and upload the document there.'
          );
        }

        // Upload the actual document.
        const uploadedFile = await api.upload(
          internshipDocument.file,
          { allow: 'doc' }
        );

        // Attach the uploaded file to the internship.
        await api.post(
          `/internships/${internshipId}/documents`,
          {
            documentType: internshipDocument.documentType,
            file: uploadedFile._id,
          }
        );

        // Refresh internship and document data.
        await qc.invalidateQueries();

        toast(
          'Internship and document saved successfully!',
          'success'
        );
      } else {
        toast(
          r.queued
            ? 'Saved on this device — will sync when you are back online'
            : form?._id
              ? 'Changes saved'
              : `${cfg.singular} added`,
          r.queued ? 'info' : 'success'
        );
      }

      setForm(null);
    } catch (e) {
      toast(e.message, 'error');
    }
  };

  const confirmDelete = async () => {
    setBusy(true);

    try {
      if (del._pending) {
        await discardOp(del._id);
      } else {
        await api.del(`/${resource}/${del._id}`);
      }

      await qc.invalidateQueries();

      toast(`${cfg.singular} deleted`);

      setDel(null);
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageHeader
        title={cfg.title}
        description={cfg.description}
      >
        <button
          className="btn-primary"
          onClick={() => setForm({})}
        >
          <Plus className="h-4 w-4" />
          {cfg.addLabel}
        </button>
      </PageHeader>

      {fromCache && (
        <p className="mb-3 flex items-center gap-2 text-xs text-slate-600 bg-slate-100 rounded-lg px-3 py-2">
          <CloudOff className="h-4 w-4" />
          Showing the last synchronized data from this device.
        </p>
      )}

      {cfg.tabs && (
        <div
          className="flex flex-wrap gap-2 mb-4"
          role="tablist"
        >
          {[{ value: 'all', label: 'All' }, ...cfg.tabs.options].map(
            (o) => (
              <button
                key={o.value}
                role="tab"
                aria-selected={tab === o.value}
                onClick={() => setTab(o.value)}
                className={`rounded-full px-3 py-1.5 text-sm border ${
                  tab === o.value
                    ? 'bg-accent text-white border-accent'
                    : 'bg-white border-line text-slate-600 hover:bg-slate-50'
                }`}
              >
                {o.label}{' '}
                <span
                  className={
                    tab === o.value
                      ? 'text-white/80'
                      : 'text-muted'
                  }
                >
                  {counts[o.value] ?? 0}
                </span>
              </button>
            )
          )}
        </div>
      )}

      <div className="flex flex-col md:flex-row gap-2 mb-5">
        <div className="relative flex-1">
          <Search className="h-4 w-4 absolute left-3 top-3 text-muted" />

          <input
            className="input pl-9"
            placeholder={cfg.searchPlaceholder || 'Search…'}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Search"
          />
        </div>

        {(cfg.filters || []).map((f) => (
          <select
            key={f.name}
            className="input md:w-44"
            aria-label={f.label}
            value={filters[f.name] || ''}
            onChange={(e) =>
              setFilters((s) => ({
                ...s,
                [f.name]: e.target.value,
              }))
            }
          >
            <option value="">{f.label}: all</option>

            {(f.options ||
              [
                ...new Set(
                  synced.map((i) => i[f.name]).filter(Boolean)
                ),
              ].sort()
            ).map((o) => (
              <option
                key={o.value ?? o}
                value={o.value ?? o}
              >
                {o.label ?? o}
              </option>
            ))}
          </select>
        ))}

        {cfg.dateKey && (
          <>
            <select
              className="input md:w-32"
              aria-label="Year"
              value={year}
              onChange={(e) => setYear(e.target.value)}
            >
              <option value="all">All years</option>
              {years.map((y) => (
                <option key={y}>{y}</option>
              ))}
            </select>

            <select
              className="input md:w-36"
              aria-label="Sort"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
            </select>
          </>
        )}
      </div>

      {isLoading ? (
        <PageLoader />
      ) : error && !items.length ? (
        <ErrorState error={error} retry={refetch} />
      ) : !visible.length ? (
        <EmptyState
          icon={cfg.icon}
          title={
            items.length
              ? 'No matches'
              : `No ${cfg.title.toLowerCase()} yet`
          }
          text={
            items.length
              ? 'Try a different search or filter.'
              : cfg.emptyText
          }
          action={
            !items.length && (
              <button
                className="btn-primary"
                onClick={() => setForm({})}
              >
                <Plus className="h-4 w-4" />
                {cfg.addLabel}
              </button>
            )
          }
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((item) => {
            const c = cfg.card(item);
            const file = item.file?._id ? item.file : null;

            return (
              <article
                key={item._id}
                id={`item-${item._id}`}
                className={`card p-4 flex flex-col ${
                  highlight === item._id
                    ? 'ring-2 ring-accent/60'
                    : ''
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-medium leading-snug break-words">
                      {item._pending
                        ? c.title
                        : cfg.detailPath
                          ? (
                              <Link
                                className="hover:text-accent-dark"
                                to={cfg.detailPath(item)}
                              >
                                {c.title}
                              </Link>
                            )
                          : c.title}
                    </h3>

                    {c.subtitle && (
                      <p className="text-sm text-muted mt-0.5 break-words">
                        {c.subtitle}
                      </p>
                    )}
                  </div>

                  {c.badge && (
                    <span className="badge-accent shrink-0">
                      {c.badge}
                    </span>
                  )}
                </div>

                {item._pending && (
                  <p
                    className={`mt-2 inline-flex items-center gap-1.5 text-xs rounded-md px-2 py-1 w-fit ${
                      item._pending === 'failed'
                        ? 'bg-red-50 text-red-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {item._pending === 'failed' ? (
                      <>
                        <AlertTriangle className="h-3.5 w-3.5" />
                        Sync Failed
                        {item._error ? `: ${item._error}` : ''}
                      </>
                    ) : (
                      <>
                        <CloudOff className="h-3.5 w-3.5" />
                        Pending Sync
                      </>
                    )}
                  </p>
                )}

                {c.lines?.filter(Boolean).map((l, i) => (
                  <p
                    key={i}
                    className="text-xs text-slate-500 mt-1.5 break-words"
                  >
                    {l}
                  </p>
                ))}

                {c.chips?.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {c.chips.slice(0, 6).map((t) => (
                      <span key={t} className="badge">
                        {t}
                      </span>
                    ))}
                  </div>
                )}

                {file && (
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-muted truncate">
                    <Paperclip className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">
                      {file.originalName}
                    </span>
                  </p>
                )}

                {cfg.Extra && !item._pending && (
                  <cfg.Extra item={item} />
                )}

                <div className="mt-auto pt-3 flex items-center gap-1 border-t border-line/70 mt-3">
                  {file && (
                    <button
                      className="btn-icon"
                      aria-label="Preview"
                      title="Preview"
                      onClick={() => setPreview(file)}
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                  )}

                  {file && (
                    <a
                      className="btn-icon"
                      aria-label="Download"
                      title="Download"
                      href={api.fileUrl(file._id, true)}
                    >
                      <Download className="h-4 w-4" />
                    </a>
                  )}

                  {!item._pending && (
                    <button
                      className="btn-icon"
                      aria-label="Edit"
                      title="Edit"
                      onClick={() => setForm(item)}
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                  )}

                  <button
                    className="btn-icon hover:!text-red-600"
                    aria-label="Delete"
                    title="Delete"
                    onClick={() => setDel(item)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>

                  {cfg.detailPath && !item._pending && (
                    <Link
                      className="ml-auto text-xs font-medium text-accent-dark inline-flex items-center gap-1"
                      to={cfg.detailPath(item)}
                    >
                      Open
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {form && (
        <ResourceForm
          title={
            form._id
              ? `Edit ${cfg.singular.toLowerCase()}`
              : cfg.addLabel
          }
          resource={resource}
          fields={cfg.fields}
          item={form._id ? form : null}
          relationOptions={relationOptions}
          onSubmit={onSubmit}
          onClose={() => setForm(null)}
          submitLabel={
            form._id
              ? 'Save changes'
              : cfg.addLabel.startsWith('Upload')
                ? 'Upload'
                : 'Add'
          }
        />
      )}

      {preview && (
        <FileViewer
          file={preview}
          onClose={() => setPreview(null)}
        />
      )}

      {del && (
        <ConfirmDialog
          message={`Delete “${cfg.card(del).title}”${
            del.file ? ' and its stored file' : ''
          }? This cannot be undone.`}
          onConfirm={confirmDelete}
          onClose={() => setDel(null)}
          busy={busy}
        />
      )}
    </div>
  );
}