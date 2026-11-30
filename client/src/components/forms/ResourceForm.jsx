import { useState } from 'react';
import { extractText } from '../../utils/extract.js';
import {
  parseCertificate,
  parseInternshipLetter,
} from '../../utils/parsers.js';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Modal, Field, Spinner } from '../common/ui.jsx';
import FileField from '../uploads/FileField.jsx';
import { schemaFromFields } from '../../utils/schema.js';
import { toInputDate } from '../../utils/format.js';
import { DOC_TYPES } from '../../utils/constants.js';

const toForm = (fields, item = {}) =>
  Object.fromEntries(
    fields
      .filter((f) => f.type !== 'file')
      .map((f) => {
        const v = item[f.name];

        if (f.type === 'date') return [f.name, toInputDate(v)];
        if (f.type === 'tags') return [f.name, (v || []).join(', ')];
        if (f.type === 'checkbox') return [f.name, !!v];
        if (f.type === 'relation') return [f.name, v?._id || v || ''];

        return [f.name, v ?? f.default ?? ''];
      })
  );

function toPayload(fields, values) {
  const out = {};

  for (const f of fields) {
    if (f.type === 'file') continue;

    const v = values[f.name];

    if (f.type === 'tags') {
      out[f.name] = (v || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    } else if (f.type === 'relation') {
      out[f.name] = v || null;
    } else if (f.type === 'date') {
      out[f.name] = v || undefined;
    } else {
      out[f.name] = v;
    }
  }

  return out;
}

/** Config-driven form used by every module. */
export default function ResourceForm({
  title,
  resource,
  fields,
  item,
  initialFiles = {},
  relationOptions = {},
  onSubmit,
  onClose,
  submitLabel = 'Save',
}) {
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schemaFromFields(fields)),
    defaultValues: toForm(fields, item || {}),
  });

  const [files, setFiles] = useState(initialFiles);
  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrStatus, setOcrStatus] = useState('');

  const [internshipDocFile, setInternshipDocFile] = useState(null);
  const [internshipDocType, setInternshipDocType] = useState('offer');

  // CERTIFICATE OCR
  const handleCertificateOCR = async (file) => {
    if (!file) return;

    try {
      setOcrLoading(true);
      setOcrStatus('Reading certificate...');

      console.log('Starting certificate OCR...');
      console.log('Uploaded file:', file.name);
      console.log('File type:', file.type);

      const result = await extractText(
        file,
        file.type,
        (status) => {
          console.log('OCR progress:', status);
          setOcrStatus(status);
        }
      );

      console.log('OCR RESULT:', result);
      console.log('EXTRACTED TEXT:', result?.text);
      console.log('EXTRACTED TEXT LENGTH:', result?.text?.length);

      if (!result?.text?.trim()) {
        setOcrStatus(
          'No readable text found. Please enter details manually.'
        );
        return;
      }

      const extracted = parseCertificate(result.text);

      console.log('PARSED CERTIFICATE:', extracted);

      let filledCount = 0;

      Object.entries(extracted).forEach(([key, value]) => {
        const fieldExists = fields.some(
          (field) => field.name === key
        );

        if (
          value !== null &&
          value !== undefined &&
          value !== '' &&
          fieldExists
        ) {
          setValue(key, value, {
            shouldDirty: true,
          });

          filledCount++;
        }
      });

      console.log('TOTAL AUTOFILLED FIELDS:', filledCount);

      if (filledCount > 0) {
        setOcrStatus(
          `Successfully extracted text! ${filledCount} field(s) autofilled. Please review them.`
        );
      } else {
        setOcrStatus(
          'Text extracted, but no matching certificate details were found.'
        );
      }
    } catch (error) {
      console.error('CERTIFICATE OCR ERROR:', error);

      setOcrStatus(
        'Could not read the certificate. Please enter the details manually.'
      );
    } finally {
      setOcrLoading(false);
    }
  };

  // INTERNSHIP DOCUMENT OCR
  const handleInternshipOCR = async (file) => {
    if (!file) return;

    setOcrLoading(true);
    setOcrStatus('Reading internship document...');

    try {
      const result = await extractText(
        file,
        file.type,
        (progress) => {
          setOcrStatus(
            `Reading document... ${Math.round(progress * 100)}%`
          );
        }
      );

      if (!result?.text?.trim()) {
        setOcrStatus(
          'No readable text found. Please enter details manually.'
        );
        return;
      }

      const extracted = parseInternshipLetter(result.text);

      console.log('Internship OCR result:', result.text);
      console.log('Parsed internship details:', extracted);

      let filledCount = 0;

      Object.entries(extracted).forEach(([key, value]) => {
        const fieldExists = fields.some(
          (field) => field.name === key
        );

        if (
          value !== null &&
          value !== undefined &&
          value !== '' &&
          fieldExists
        ) {
          setValue(key, value, {
            shouldDirty: true,
          });

          filledCount++;
        }
      });

      setOcrStatus(
        filledCount > 0
          ? `${filledCount} field(s) autofilled. Please review them.`
          : 'Text extracted, but no matching internship details were found.'
      );
    } catch (error) {
      console.error('INTERNSHIP OCR ERROR:', error);

      setOcrStatus(
        'Could not read this document. Please enter the details manually.'
      );
    } finally {
      setOcrLoading(false);
    }
  };

  // FORM SUBMISSION
  const submit = async (values) => {
    const missing = fields.find(
      (f) =>
        f.type === 'file' &&
        f.required &&
        !files[f.name] &&
        !item?.[f.name]
    );

    if (missing) {
      return setFiles((s) => ({
        ...s,
        _error: `${missing.label} is required`,
      }));
    }

    const clean = Object.fromEntries(
      Object.entries(files).filter(
        ([k, v]) => k !== '_error' && v
      )
    );

    // Include the internship document and its type.
    const internshipDocument =
      resource === 'internships' && internshipDocFile
        ? {
            file: internshipDocFile,
            documentType: internshipDocType,
          }
        : null;

    await onSubmit(
      toPayload(fields, values),
      clean,
      internshipDocument
    );
  };

  return (
    <Modal
      title={title}
      onClose={onClose}
      wide
      footer={
        <>
          <button
            type="button"
            className="btn-ghost"
            onClick={onClose}
          >
            Cancel
          </button>

          <button
            type="submit"
            form="resource-form"
            className="btn-primary"
            disabled={isSubmitting || ocrLoading}
          >
            {isSubmitting && (
              <Spinner className="h-4 w-4 text-white" />
            )}
            {submitLabel}
          </button>
        </>
      }
    >
      <form
        id="resource-form"
        onSubmit={handleSubmit(submit)}
        className="grid grid-cols-1 sm:grid-cols-2 gap-4"
        noValidate
      >
        {fields.map((f) => {
          const span =
            f.span === 2 ||
            f.type === 'textarea' ||
            f.type === 'file'
              ? 'sm:col-span-2'
              : '';

          // FILE UPLOAD FIELD
          if (f.type === 'file') {
            return (
              <div key={f.name} className={span}>
                <FileField
                  label={f.label}
                  kind={f.kind}
                  required={f.required}
                  value={files[f.name]}
                  existing={item?.[f.name]}
                  onChange={(file) => {
                    setFiles((s) => ({
                      ...s,
                      [f.name]: file,
                      _error: '',
                    }));

                    if (resource === 'certificates' && file) {
                      handleCertificateOCR(file);
                    }
                  }}
                />

                {resource === 'certificates' && ocrStatus && (
                  <p className="text-sm text-blue-600 mt-2">
                    {ocrLoading ? '⏳ ' : '✓ '}
                    {ocrStatus}
                  </p>
                )}

                {files._error && (
                  <p className="text-xs text-red-600 mt-1">
                    {files._error}
                  </p>
                )}
              </div>
            );
          }

          // NORMAL FORM FIELDS
          const err = errors[f.name]?.message;
          const id = `f-${f.name}`;

          let control;

          if (f.type === 'textarea') {
            control = (
              <textarea
                id={id}
                rows={f.rows || 3}
                className="input"
                placeholder={f.placeholder}
                {...register(f.name)}
              />
            );
          } else if (f.type === 'select') {
            control = (
              <select
                id={id}
                className="input"
                {...register(f.name)}
              >
                {!f.required && <option value="">—</option>}

                {f.options.map((o) => (
                  <option
                    key={o.value ?? o}
                    value={o.value ?? o}
                  >
                    {o.label ?? o}
                  </option>
                ))}
              </select>
            );
          } else if (f.type === 'relation') {
            control = (
              <select
                id={id}
                className="input"
                {...register(f.name)}
              >
                <option value="">None</option>

                {(relationOptions[f.name] || []).map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            );
          } else if (f.type === 'checkbox') {
            control = (
              <label className="flex items-center gap-2 text-sm min-h-[40px]">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-[#356AE6]"
                  {...register(f.name)}
                />
                {f.checkLabel || f.label}
              </label>
            );
          } else {
            control = (
              <input
                id={id}
                className="input"
                type={
                  f.type === 'date'
                    ? 'date'
                    : f.type === 'url'
                      ? 'url'
                      : 'text'
                }
                placeholder={f.placeholder}
                {...register(f.name)}
              />
            );
          }

          return (
            <div key={f.name} className={span}>
              <Field
                label={
                  f.type === 'checkbox'
                    ? null
                    : `${f.label}${f.required ? ' *' : ''}`
                }
                error={err}
                hint={f.hint}
              >
                {control}
              </Field>
            </div>
          );
        })}

        {/* INTERNSHIP DOCUMENT UPLOAD */}
        {resource === 'internships' && (
          <div className="sm:col-span-2 border rounded-lg p-4 space-y-3">
            <h3 className="font-semibold text-sm">
              Upload Internship Document for OCR
            </h3>

            <Field label="Document type">
              <select
                className="input"
                value={internshipDocType}
                onChange={(e) =>
                  setInternshipDocType(e.target.value)
                }
              >
                {DOC_TYPES.map((doc) => (
                  <option key={doc.value} value={doc.value}>
                    {doc.label}
                  </option>
                ))}
              </select>
            </Field>

            <FileField
              label="Choose internship document"
              kind="doc"
              value={internshipDocFile}
              onChange={(file) => {
                setInternshipDocFile(file);

                if (file) {
                  handleInternshipOCR(file);
                }
              }}
            />

            {ocrStatus && (
              <p className="text-sm text-blue-600">
                {ocrLoading ? '⏳ ' : '✓ '}
                {ocrStatus}
              </p>
            )}
          </div>
        )}
      </form>
    </Modal>
  );
}