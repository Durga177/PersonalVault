import { Award, FileText, Briefcase, FolderKanban, CalendarDays, Link2, Star } from 'lucide-react';
import { fmtDate, cap } from '../utils/format.js';
import { useSave } from '../hooks/useSave.js';
import { useToast } from '../context/ToastContext.jsx';
import ResumeExtract from './Resumes/ResumeExtract.jsx';
import EventMedia from './Events/EventMedia.jsx';
import { LINK_CATEGORIES } from '../utils/constants.js';

const opts = (arr) => arr.map((v) => ({ value: v, label: cap(v) }));

export const certificatesCfg = {
  resource: 'certificates', title: 'Certificates', singular: 'Certificate', addLabel: 'Add certificate', icon: Award,
  description: 'Event, achievement and course certificates — each record keeps its file, issuer and credential details.',
  emptyText: 'Add your first certificate to start building your record.',
  dateKey: 'issueDate', searchPlaceholder: 'Search by title, issuer or credential ID',
  tabs: { key: 'category', options: [{ value: 'event', label: 'Event' }, { value: 'achievement', label: 'Achievement' }, { value: 'course', label: 'Course' }] },
  relation: { field: 'relatedEventId', resource: 'events', label: (e) => e.title },
  searchText: (i) => `${i.title} ${i.issuer} ${i.credentialId || ''}`,
  fields: [
    { name: 'title', label: 'Certificate name', type: 'text', required: true },
    { name: 'category', label: 'Category', type: 'select', required: true, options: opts(['event', 'achievement', 'course']), default: 'course' },
    { name: 'issuer', label: 'Issuing organization', type: 'text', required: true },
    { name: 'issueDate', label: 'Issue date', type: 'date', required: true },
    { name: 'credentialId', label: 'Credential ID', type: 'text' },
    { name: 'verificationUrl', label: 'Verification URL', type: 'url', placeholder: 'https://' },
    { name: 'relatedEventId', label: 'Related event', type: 'relation', hint: 'Optional — link an event certificate to its event record.' },
    { name: 'description', label: 'Description', type: 'textarea' },
    { name: 'file', label: 'Certificate file', type: 'file', kind: 'doc' },
  ],
  card: (i) => ({ title: i.title, subtitle: i.issuer, badge: cap(i.category), lines: [fmtDate(i.issueDate), i.credentialId && `ID: ${i.credentialId}`] }),
};

export const resumesCfg = {
  resource: 'resumes', title: 'Resume Vault', singular: 'Resume', addLabel: 'Upload resume', icon: FileText,
  description: 'Keep a tailored resume for each job role and target company.',
  emptyText: 'Upload a PDF resume and label it with the role (and company) it was written for.',
  dateKey: 'createdAt', searchPlaceholder: 'Search by name, role or company',
  filters: [{ name: 'targetCompany', label: 'Company' }],
  relation: { field: 'relatedInternshipId', resource: 'internships', label: (i) => `${i.role} — ${i.company}` },
  searchText: (i) => `${i.displayName} ${i.targetRole} ${i.targetCompany || ''}`,
  fields: [
    { name: 'displayName', label: 'Resume name', type: 'text', required: true, placeholder: 'e.g. Frontend Developer — Zoho' },
    { name: 'targetRole', label: 'Target job role', type: 'text', required: true },
    { name: 'targetCompany', label: 'Target company (optional)', type: 'text' },
    { name: 'relatedInternshipId', label: 'Related internship / application', type: 'relation' },
    { name: 'description', label: 'Notes', type: 'textarea' },
    { name: 'file', label: 'Resume (PDF)', type: 'file', kind: 'pdf', required: true },
  ],
  card: (i) => ({ title: i.displayName, subtitle: `${i.targetRole}${i.targetCompany ? ` · ${i.targetCompany}` : ''}`, lines: [i.description, `Uploaded ${fmtDate(i.createdAt)}`], badge: i.extractedDetails ? 'Reviewed' : undefined }),
  Extra: ResumeExtract,
};

export const internshipsCfg = {
  resource: 'internships', title: 'Internships', singular: 'Internship', addLabel: 'Add internship', icon: Briefcase,
  description: 'Every internship has its own record and its own set of documents.',
  emptyText: 'Add an internship, then attach offer letters, certificates and more.',
  dateKey: 'startDate', searchPlaceholder: 'Search by company, role or location',
  filters: [{ name: 'status', label: 'Status', options: opts(['upcoming', 'ongoing', 'completed']) }, { name: 'workMode', label: 'Mode', options: opts(['remote', 'hybrid', 'on-site']) }],
  detailPath: (i) => `/internships/${i._id}`,
  searchText: (i) => `${i.company} ${i.role} ${i.location || ''} ${(i.technologies || []).join(' ')}`,
  fields: [
    { name: 'company', label: 'Company name', type: 'text', required: true },
    { name: 'role', label: 'Role / designation', type: 'text', required: true },
    { name: 'companyWebsite', label: 'Company website', type: 'url', placeholder: 'https://' },
    { name: 'department', label: 'Department', type: 'text' },
    { name: 'startDate', label: 'Start date', type: 'date', required: true },
    { name: 'endDate', label: 'End date', type: 'date' },
    { name: 'status', label: 'Status', type: 'select', required: true, options: opts(['upcoming', 'ongoing', 'completed']), default: 'completed' },
    { name: 'workMode', label: 'Work mode', type: 'select', required: true, options: opts(['remote', 'hybrid', 'on-site']), default: 'on-site' },
    { name: 'location', label: 'Location', type: 'text' },
    { name: 'technologies', label: 'Technologies', type: 'tags', hint: 'Comma separated' },
    { name: 'description', label: 'Description', type: 'textarea' },
    { name: 'responsibilities', label: 'Responsibilities', type: 'textarea' },
    { name: 'experienceNotes', label: 'Experience & learning notes', type: 'textarea', rows: 4 },
  ],
  card: (i) => ({ title: `${i.role} · ${i.company}`, subtitle: `${fmtDate(i.startDate, { month: 'short', year: 'numeric' })}${i.endDate ? ` – ${fmtDate(i.endDate, { month: 'short', year: 'numeric' })}` : ''}`, badge: cap(i.status), lines: [[cap(i.workMode), i.location].filter(Boolean).join(' · ')], chips: i.technologies }),
};

export const projectsCfg = {
  resource: 'projects', title: 'Projects', singular: 'Project', addLabel: 'Add project', icon: FolderKanban,
  description: 'Document what you built, why, and your contribution — with media, reports and links.',
  emptyText: 'Create a project record and add screenshots, a demo video and your report.',
  dateKey: 'startDate', searchPlaceholder: 'Search by name, description or technology',
  tabs: { key: 'category', options: ['academic', 'personal', 'hackathon', 'internship', 'other'].map((v) => ({ value: v, label: cap(v) })) },
  detailPath: (i) => `/projects/${i._id}`,
  searchText: (i) => `${i.title} ${i.shortDescription || ''} ${(i.technologies || []).join(' ')}`,
  fields: [
    { name: 'title', label: 'Project name', type: 'text', required: true },
    { name: 'category', label: 'Category', type: 'select', required: true, options: opts(['academic', 'personal', 'hackathon', 'internship', 'other']), default: 'personal' },
    { name: 'shortDescription', label: 'Short description', type: 'text', span: 2 },
    { name: 'description', label: 'Detailed description', type: 'textarea', rows: 4 },
    { name: 'problemStatement', label: 'Problem statement', type: 'textarea' },
    { name: 'objective', label: 'Objective', type: 'textarea' },
    { name: 'technologies', label: 'Technologies', type: 'tags', hint: 'Comma separated' },
    { name: 'contribution', label: 'Your contribution', type: 'textarea' },
    { name: 'startDate', label: 'Start date', type: 'date' },
    { name: 'endDate', label: 'Completion date', type: 'date' },
    { name: 'githubUrl', label: 'GitHub URL', type: 'url', placeholder: 'https://github.com/…' },
    { name: 'liveUrl', label: 'Live demo URL', type: 'url', placeholder: 'https://' },
    { name: 'documentationUrl', label: 'Documentation URL', type: 'url', placeholder: 'https://' },
  ],
  card: (i) => ({ title: i.title, subtitle: i.shortDescription, badge: cap(i.category), chips: i.technologies, lines: [i.startDate && fmtDate(i.startDate, { month: 'short', year: 'numeric' })] }),
};

export const eventsCfg = {
  resource: 'events', title: 'Events & Activities', singular: 'Event', addLabel: 'Add event', icon: CalendarDays,
  description: 'Your full experience of college events — brochures, posters, photographs and what you learned. Certificates live in the Certificates module.',
  emptyText: 'Log a hackathon, workshop or symposium you took part in.',
  dateKey: 'date', searchPlaceholder: 'Search by event, organizer or role',
  filters: [{ name: 'category', label: 'Category', options: opts(['symposium', 'technical-fest', 'hackathon', 'workshop', 'conference', 'club', 'volunteering', 'competition', 'other']) }],
  searchText: (i) => `${i.title} ${i.organization} ${i.role || ''}`,
  fields: [
    { name: 'title', label: 'Event name', type: 'text', required: true },
    { name: 'organization', label: 'Organizing institution', type: 'text', required: true },
    { name: 'date', label: 'Event date', type: 'date', required: true },
    { name: 'category', label: 'Category', type: 'select', required: true, options: opts(['symposium', 'technical-fest', 'hackathon', 'workshop', 'conference', 'club', 'volunteering', 'competition', 'other']), default: 'other' },
    { name: 'role', label: 'Your role', type: 'text' },
    { name: 'website', label: 'Event website', type: 'url', placeholder: 'https://' },
    { name: 'responsibilities', label: 'Responsibilities', type: 'textarea' },
    { name: 'description', label: 'Description', type: 'textarea' },
    { name: 'experienceNotes', label: 'Personal experience', type: 'textarea', rows: 4 },
  ],
  card: (i) => ({ title: i.title, subtitle: i.organization, badge: cap(i.category), lines: [fmtDate(i.date), i.role && `Role: ${i.role}`] }),
  Extra: EventMedia,
};

function PinButton({ item }) {
  const save = useSave('links');
  const toast = useToast();
  return (
    <div className="mt-2 flex items-center gap-3 text-xs">
      <a className="text-accent-dark font-medium hover:underline truncate" href={item.url} target="_blank" rel="noopener noreferrer">Open link ↗</a>
      <button className={`ml-auto inline-flex items-center gap-1 ${item.isPinned ? 'text-amber-600' : 'text-muted hover:text-ink'}`} aria-pressed={!!item.isPinned}
        onClick={async () => { try { await save({ id: item._id, values: { isPinned: !item.isPinned } }); } catch (e) { toast(e.message, 'error'); } }}>
        <Star className={`h-4 w-4 ${item.isPinned ? 'fill-amber-400' : ''}`} />{item.isPinned ? 'Pinned' : 'Pin'}
      </button>
    </div>
  );
}

export const linksCfg = {
  resource: 'links', title: 'Link Vault', singular: 'Link', addLabel: 'Save link', icon: Link2,
  description: 'LinkedIn, GitHub, portfolios, demos, Drive folders and learning resources — in one place.',
  emptyText: 'Save the links you keep searching for.',
  dateKey: 'createdAt', pinKey: 'isPinned', searchPlaceholder: 'Search links',
  filters: [{ name: 'category', label: 'Category', options: opts(LINK_CATEGORIES) }],
  searchText: (i) => `${i.title} ${i.url} ${i.description || ''}`,
  fields: [
    { name: 'title', label: 'Title', type: 'text', required: true },
    { name: 'url', label: 'URL', type: 'url', required: true, placeholder: 'https://' },
    { name: 'category', label: 'Category', type: 'select', required: true, options: opts(LINK_CATEGORIES), default: 'other' },
    { name: 'isPinned', label: 'Pinned', type: 'checkbox', checkLabel: 'Pin as favourite' },
    { name: 'description', label: 'Description', type: 'textarea' },
  ],
  card: (i) => ({ title: i.title, subtitle: i.url, badge: cap(i.category), lines: [i.description] }),
  Extra: PinButton,
};
