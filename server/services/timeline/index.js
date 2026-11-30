import { Internship } from '../../models/Internship.js';
import { Project } from '../../models/Project.js';
import { Event } from '../../models/Event.js';
import { Certificate } from '../../models/Certificate.js';

// Builds the timeline on demand from the original records - no duplicate timeline collection.
export async function buildTimeline(userId, { type, year } = {}) {
  const [internships, projects, events, certs] = await Promise.all([
    Internship.find({ userId }).select('company role startDate').lean(),
    Project.find({ userId }).select('title category startDate endDate createdAt').lean(),
    Event.find({ userId }).select('title organization date').lean(),
    Certificate.find({ userId }).select('title issuer issueDate category').lean(),
  ]);
  const items = [
    ...internships.map((i) => ({ id: String(i._id), type: 'internship', title: `${i.role} @ ${i.company}`, subtitle: 'Internship', date: i.startDate, path: `/internships/${i._id}` })),
    ...projects.map((p) => ({ id: String(p._id), type: 'project', title: p.title, subtitle: `Project · ${p.category}`, date: p.startDate || p.endDate || p.createdAt, path: `/projects/${p._id}` })),
    ...events.map((e) => ({ id: String(e._id), type: 'event', title: e.title, subtitle: e.organization, date: e.date, path: `/events?open=${e._id}` })),
    ...certs.map((c) => ({
      id: String(c._id),
      type: c.category === 'achievement' ? 'achievement' : c.category === 'course' ? 'course' : 'certificate',
      title: c.title,
      subtitle: c.issuer,
      date: c.issueDate,
      path: `/certificates?open=${c._id}`,
    })),
  ];
  return items
    .filter((i) => i.date && (!type || type === 'all' || i.type === type) && (!year || new Date(i.date).getFullYear() === Number(year)))
    .sort((a, b) => new Date(b.date) - new Date(a.date));
}
