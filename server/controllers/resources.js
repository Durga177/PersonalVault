import { makeCrud } from './crud.js';
import { schemas } from '../validators/index.js';
import { Certificate } from '../models/Certificate.js';
import { Resume } from '../models/Resume.js';
import { Internship } from '../models/Internship.js';
import { InternshipDocument } from '../models/InternshipDocument.js';
import { Project } from '../models/Project.js';
import { ProjectMedia } from '../models/ProjectMedia.js';
import { Event } from '../models/Event.js';
import { Link } from '../models/Link.js';
import { SharedProject } from '../models/SharedProject.js';
import { releaseFiles } from '../services/files.js';

export const certificates = makeCrud({
  Model: Certificate, type: 'certificate', schema: schemas.certificates,
  search: ['title', 'issuer', 'credentialId'], filters: ['category'], dateField: 'issueDate',
  fileFields: ['file'], refs: [{ field: 'relatedEventId', model: Event }],
});

export const resumes = makeCrud({
  Model: Resume, type: 'resume', schema: schemas.resumes,
  search: ['displayName', 'targetRole', 'targetCompany'], filters: ['targetCompany'], dateField: 'createdAt',
  fileFields: ['file'], refs: [{ field: 'relatedInternshipId', model: Internship }],
});

export const internships = makeCrud({
  Model: Internship, type: 'internship', schema: schemas.internships,
  search: ['company', 'role', 'location'], filters: ['status', 'workMode'], dateField: 'startDate',
  async cascade(doc, userId) {
    const docs = await InternshipDocument.find({ internshipId: doc._id, userId });
    await releaseFiles(userId, docs.map((d) => d.file));
    await InternshipDocument.deleteMany({ internshipId: doc._id, userId });
    await Resume.updateMany({ userId, relatedInternshipId: doc._id }, { relatedInternshipId: null });
  },
});

export const projects = makeCrud({
  Model: Project, type: 'project', schema: schemas.projects,
  search: ['title', 'shortDescription', 'technologies'], filters: ['category'], dateField: 'startDate',
  async cascade(doc, userId) {
    const media = await ProjectMedia.find({ projectId: doc._id, userId });
    await releaseFiles(userId, media.map((m) => m.file));
    await ProjectMedia.deleteMany({ projectId: doc._id, userId });
    await SharedProject.deleteMany({ projectId: doc._id, userId });
  },
});

export const events = makeCrud({
  Model: Event, type: 'event', schema: schemas.events,
  search: ['title', 'organization', 'role'], filters: ['category'], dateField: 'date', eventMedia: true,
  async cascade(doc, userId) {
    await Certificate.updateMany({ userId, relatedEventId: doc._id }, { relatedEventId: null });
  },
});

export const links = makeCrud({
  Model: Link, type: 'link', schema: schemas.links,
  search: ['title', 'url', 'description'], filters: ['category'], dateField: 'createdAt',
});
