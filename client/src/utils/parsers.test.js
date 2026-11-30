import test from 'node:test';
import assert from 'node:assert/strict';
import { toISODate, parseResume, parseInternshipLetter, parseReport } from './parsers.js';

test('dates', () => {
  assert.equal(toISODate('15 June 2024'), '2024-06-15');
  assert.equal(toISODate('June 3, 2024'), '2024-06-03');
  assert.equal(toISODate('03/07/2024'), '2024-07-03');
  assert.equal(toISODate('2024-01-09'), '2024-01-09');
  assert.equal(toISODate('garbage'), '');
});

test('resume', () => {
  const r = parseResume(`Priya Sharma\npriya.s@example.com | +91 98765 43210\nlinkedin.com/in/priya-s\n\nEDUCATION\nB.Tech Computer Science, Sathyabama Institute of Science and Technology\n\nSKILLS\nJavaScript, React, Node.js, MongoDB\n\nPROJECTS\n• PersonalVault - MERN app\n`);
  assert.equal(r.name, 'Priya Sharma');
  assert.equal(r.email, 'priya.s@example.com');
  assert.match(r.phone, /98765/);
  assert.ok(r.skills.includes('React'));
  assert.match(r.college, /Sathyabama/);
  assert.match(r.degree, /B\.?\s?Tech/i);
  assert.equal(r.projects.length, 1);
});

test('internship letter does not invent', () => {
  const empty = parseInternshipLetter('Hello world');
  assert.equal(empty.company, '');
  assert.equal(empty.startDate, '');
  const l = parseInternshipLetter('Dear Rahul Kumar, We are pleased to offer you the position of Web Developer Intern at Acme Technologies Pvt Ltd from 01 June 2024 to 31 July 2024.');
  assert.equal(l.startDate, '2024-06-01');
  assert.equal(l.endDate, '2024-07-31');
  assert.match(l.role, /Web Developer Intern/);
});

test('report', () => {
  const r = parseReport('Smart Attendance System\n\nObjective\nTo automate attendance using face recognition.\n\nProblem Statement\nManual attendance wastes time.\n\nTechnologies Used\nPython, OpenCV, Flask\n');
  assert.equal(r.title, 'Smart Attendance System');
  assert.match(r.objective, /automate/);
  assert.deepEqual(r.technologies, ['Python', 'OpenCV', 'Flask']);
});
