// Rule-based field identification (regular expressions only - no AI/LLM).
// Every parser returns ONLY values it actually found.
// Missing fields are left empty, never invented.

// --------------------------------------------------
// COMMON CONSTANTS AND HELPERS
// --------------------------------------------------

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;

const PHONE_G =
  /(?:\+?\d{1,3}[\s-]?)?\(?\d{3,5}\)?[\s-]?\d{3,6}(?:[\s-]?\d{2,5})?/g;

const URL_RX =
  /\b(?:https?:\/\/)?(?:www\.)?(?:linkedin\.com\/[^\s,;)]+|github\.com\/[^\s,;)]+|[a-z0-9-]+\.(?:dev|io|me|app|vercel\.app|netlify\.app|net|com|org|in)[^\s,;)]*)/gi;

const MONTHS =
  'jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec';

const MONTH_IDX = {
  jan: 1,
  feb: 2,
  mar: 3,
  apr: 4,
  may: 5,
  jun: 6,
  jul: 7,
  aug: 8,
  sep: 9,
  sept: 9,
  oct: 10,
  nov: 11,
  dec: 12,
};

const DATE_RX = new RegExp(
  `(\\d{1,2}(?:st|nd|rd|th)?[\\s\\-/.]+(?:${MONTHS})[a-z]*\\.?[,]?[\\s\\-/.]+\\d{4})|((?:${MONTHS})[a-z]*\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?,?\\s+\\d{4})|(\\d{1,2}[/.-]\\d{1,2}[/.-]\\d{4})|(\\d{4}-\\d{2}-\\d{2})`,
  'gi'
);

const pad = (n) => String(n).padStart(2, '0');

export const clean = (s = '') =>
  s.replace(/[ \t]+/g, ' ').trim();

export const lines = (text = '') =>
  text.split(/\r?\n/).map(clean).filter(Boolean);

const findPhone = (text) => {
  for (const m of text.matchAll(PHONE_G)) {
    const digits = m[0].replace(/\D/g, '');

    if (digits.length >= 10 && digits.length <= 13) {
      return m[0].trim();
    }
  }

  return '';
};

function firstMatch(text, regexes) {
  for (const rx of regexes) {
    const m = text.match(rx);

    if (m && m[1]) {
      return clean(m[1]).replace(/[.,;:]+$/, '');
    }
  }

  return '';
}

// --------------------------------------------------
// DATE PARSER
// --------------------------------------------------

export function toISODate(raw) {
  if (!raw) return '';

  const s = raw.trim().replace(/(\d)(st|nd|rd|th)/i, '$1');

  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);

  if (m) {
    const year = +m[1];
    const month = +m[2];
    const day = +m[3];

    const date = new Date(Date.UTC(year, month - 1, day));

    return date.getUTCFullYear() === year &&
      date.getUTCMonth() === month - 1 &&
      date.getUTCDate() === day
      ? s
      : '';
  }

  // Numeric dates: day-first (Indian convention)
  m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);

  if (m) {
    const day = +m[1];
    const month = +m[2];
    const year = +m[3];

    const date = new Date(Date.UTC(year, month - 1, day));

    return month >= 1 &&
      month <= 12 &&
      date.getUTCMonth() === month - 1 &&
      date.getUTCDate() === day
      ? `${year}-${pad(month)}-${pad(day)}`
      : '';
  }

  // Example: 28 May 2026
  m = s.match(
    new RegExp(
      `^(\\d{1,2})[\\s\\-/.]+(${MONTHS})[a-z]*\\.?[,]?[\\s\\-/.]+(\\d{4})$`,
      'i'
    )
  );

  if (m) {
    const month = MONTH_IDX[m[2].toLowerCase()];
    const day = +m[1];
    const year = +m[3];

    if (month) {
      const date = new Date(Date.UTC(year, month - 1, day));

      if (
        date.getUTCMonth() === month - 1 &&
        date.getUTCDate() === day
      ) {
        return `${year}-${pad(month)}-${pad(day)}`;
      }
    }
  }

  // Example: May 28, 2026
  m = s.match(
    new RegExp(
      `^(${MONTHS})[a-z]*\\.?\\s+(\\d{1,2}),?\\s+(\\d{4})$`,
      'i'
    )
  );

  if (m) {
    const month = MONTH_IDX[m[1].toLowerCase()];
    const day = +m[2];
    const year = +m[3];

    if (month) {
      const date = new Date(Date.UTC(year, month - 1, day));

      if (
        date.getUTCMonth() === month - 1 &&
        date.getUTCDate() === day
      ) {
        return `${year}-${pad(month)}-${pad(day)}`;
      }
    }
  }

  return '';
}

export const findDates = (text) =>
  [...text.matchAll(DATE_RX)]
    .map((m) => ({
      raw: m[0],
      iso: toISODate(m[0]),
      index: m.index,
    }))
    .filter((d) => d.iso);

// --------------------------------------------------
// RESUME PARSER
// --------------------------------------------------

const HEAD = {
  education: /^(education|academic (background|qualifications?)|qualifications?)\b/i,
  skills: /^(technical )?(skills|technologies|tech stack|core competencies)\b/i,
  projects: /^(academic |personal )?projects?\b/i,
  experience: /^(work )?(experience|internships?|professional experience|employment)\b/i,
  certifications: /^(certifications?|certificates|courses|licenses)\b/i,
  other: /^(achievements?|awards|extra[- ]?curricular|activities|interests|summary|objective|profile|languages|references|declaration|publications)\b/i,
};

export function sections(text) {
  const out = {};
  let cur = null;

  for (const l of lines(text)) {
    const bare = l.replace(/[:\-–—_]+$/, '').trim();

    const key =
      bare.length <= 40 &&
      Object.entries(HEAD).find(([, rx]) => rx.test(bare));

    if (key) {
      cur = key[0];
      out[cur] = out[cur] || [];
      continue;
    }

    if (cur) {
      out[cur].push(l);
    }
  }

  return out;
}

const bullets = (arr = []) =>
  arr
    .map((l) => l.replace(/^[•●▪■◦\-*·]+\s*/, '').trim())
    .filter(Boolean);

const splitList = (arr = []) => [
  ...new Set(
    bullets(arr)
      .flatMap((l) =>
        l
          .replace(/^[A-Za-z &/]{2,30}:\s*/, '')
          .split(/[,|;•·]| {2,}/)
      )
      .map(clean)
      .filter((x) => x.length > 1 && x.length < 40)
  ),
];

export function parseResume(text) {
  const ls = lines(text);

  const email = (text.match(EMAIL) || [])[0] || '';

  const phone =
    findPhone(ls.slice(0, 12).join('\n')) ||
    findPhone(text);

  const name =
    ls.slice(0, 6).find(
      (l) =>
        /^[A-Za-z][A-Za-z.' -]{3,40}$/.test(l) &&
        l.split(' ').length >= 2 &&
        l.split(' ').length <= 4 &&
        !/resume|curriculum|vitae|profile|summary|objective/i.test(l)
    ) || '';

  const links = [
    ...new Set(
      (text.match(URL_RX) || []).map((u) =>
        u.replace(/[.,]+$/, '')
      )
    ),
  ];

  const sec = sections(text);

  const eduText = (sec.education || []).join('\n');

  const degree = (
    eduText.match(
      /\b(B\.?\s?Tech|B\.?\s?E\.?|M\.?\s?Tech|M\.?\s?E\.?|MBA|B\.?\s?Sc\.?|M\.?\s?Sc\.?|BCA|MCA|Bachelor[^,\n(]{0,40}|Master[^,\n(]{0,40})/i
    ) || ['']
  )[0].trim();

  const college =
    (sec.education || []).find((l) =>
      /(university|institute|college|school of)/i.test(l)
    ) || '';

  return {
    name,
    email,
    phone,
    links,
    college: clean(college),
    degree,
    education: bullets(sec.education).slice(0, 6),
    skills: splitList(sec.skills).slice(0, 40),
    projects: bullets(sec.projects)
      .filter((l) => l.length > 3)
      .slice(0, 8),
    internships: bullets(sec.experience)
      .filter((l) => l.length > 3)
      .slice(0, 8),
    certifications: bullets(sec.certifications).slice(0, 10),
  };
}

// --------------------------------------------------
// INTERNSHIP DOCUMENT PARSER
// --------------------------------------------------

export function parseInternshipLetter(text) {
  const flat = text.replace(/\s+/g, ' ');
  const documentLines = lines(text);

  // DOCUMENT TYPE
  let documentType = '';

  if (/\b(recommendation|letter of recommendation|reference letter)\b/i.test(flat)) {
    documentType = 'recommendation';
  } else if (
    /\b(completion certificate|certificate of completion|successfully completed|internship completion)\b/i.test(flat)
  ) {
    documentType = 'completion';
  } else if (
    /\b(experience certificate|work experience|internship experience|experience letter)\b/i.test(flat)
  ) {
    documentType = 'experience';
  } else if (
    /\b(joining letter|joining confirmation|report for duty|date of joining)\b/i.test(flat)
  ) {
    documentType = 'joining';
  } else if (
    /\b(offer letter|internship offer|pleased to offer|happy to offer)\b/i.test(flat)
  ) {
    documentType = 'offer';
  }

  // COMPANY
  let company = firstMatch(flat, [
    /\bwelcome\s+to\s+([A-Z][A-Za-z0-9&.' -]{1,50})/i,
    /(?:company|organization|organisation)\s*(?:name)?\s*[:\-]\s*([A-Za-z0-9& .'-]{2,50})/i,
    /\b(?:at|with|from)\s+([A-Z][A-Za-z0-9&.' -]{2,50}?)(?=[.,])/i,
  ]);

  // Company printed above a completion certificate heading.
  if (!company && documentType === 'completion') {
    const headingIndex = documentLines.findIndex((line) =>
      /certificate\s+of\s+internship\s+completion|internship\s+completion\s+certificate|certificate\s+of\s+completion/i.test(line)
    );

    if (headingIndex > 0) {
      const possibleCompany = documentLines
        .slice(0, headingIndex)
        .reverse()
        .find((line) =>
          line.length >= 3 &&
          line.length <= 60 &&
          !/certificate|presented|this certificate|completion|internship|awarded|issued/i.test(line)
        );

      if (possibleCompany) {
        company = possibleCompany.replace(/[.,;:]+$/, '').trim();
      }
    }
  }

  // CANDIDATE NAME
  const candidateName = firstMatch(flat, [
    /\bName\s*:\s*([A-Za-z][A-Za-z.' -]{2,50}?)(?=\s+(?:Welcome|Congratulations|Dear)\b|[.,])/i,
    /(?:Dear|To)\s+(?:Mr\.?|Ms\.?|Mrs\.?|Miss)?\s*([A-Z][a-zA-Z.' -]{2,40}?)(?=[,:])/i,
    /(?:this is to certify that|certify that|candidate name\s*[:\-])\s*(?:Mr\.?|Ms\.?|Mrs\.?|Miss)?\s*([A-Z][a-zA-Z.' -]{2,40}?)(?=\s+(?:has|is|was|from|of|bearing|studying)\b|[,.])/i,
    /presented to\s+([A-Z][a-zA-Z.' -]{2,40}?)(?=\s+(?:for|who|has|having)\b|[,.])/i,
  ]);

  // ROLE
  const role = firstMatch(flat, [
    /position\s+(?:of|as)\s+(?:an?\s+)?([A-Za-z][A-Za-z &/-]{2,60}?\b(?:Intern|Trainee|Developer|Engineer|Analyst|Designer))/i,
    /(?:role|designation|profile|position)\s*[:\-]\s*([A-Za-z][A-Za-z &/-]{2,60})/i,
    /\bas\s+(?:an?\s+)?([A-Za-z][A-Za-z &/-]{2,50}?\b(?:Intern|Trainee))/i,
    /internship\s+(?:in|as)\s+([A-Za-z][A-Za-z &/-]{2,50})/i,
  ]);

  // LOCATION
  let location = firstMatch(flat, [
    /(?:location|work location|place)\s*[:\-]\s*([A-Za-z ,]{2,50}?)(?=[.,;]|$)/i,
  ]);

  // WORK MODE
  let workMode = '';

  if (/\b(online|virtual|remotely|remote)\b/i.test(flat)) {
    workMode = 'remote';

    if (!location) {
      location = 'Online';
    }
  } else if (/\bhybrid\b/i.test(flat)) {
    workMode = 'hybrid';
  } else if (/\bon[- ]site\b/i.test(flat)) {
    workMode = 'on-site';
  }

  const out = {
    company,
    candidateName,
    role,
    location,
    workMode,
    documentType,
    startDate: '',
    endDate: '',
    joiningDate: '',
    completionDate: '',
  };

  // DATES
  const dates = findDates(text);

  // Explicit date ranges
  const rangeMatch = text.match(
    /\b(?:starting\s+from|commencing\s+from|beginning\s+from|from|between)\s+(.{4,35}?)\s+(?:to|till|until|and|–|-)\s+(.{4,35}?)(?=[.,;]|\s+(?:at|in|as|for|with|the)\b|$)/i
  );

  if (rangeMatch) {
    const start = toISODate(rangeMatch[1]);
    const end = toISODate(rangeMatch[2]);

    if (start && end) {
      out.startDate = start;
      out.endDate = end;
    }
  }

  // Labelled dates
  for (const d of dates) {
    const before = text.slice(
      Math.max(0, d.index - 120),
      d.index
    );

    if (
      !out.joiningDate &&
      /(date of joining|joining date|join(?:ing)? (?:us )?on|report(?:ing)? (?:on|date)|joining from)/i.test(before)
    ) {
      out.joiningDate = d.iso;
    }

    if (
      !out.completionDate &&
      /(completion date|completed on|date of completion|successfully completed|internship ended on|presented this)/i.test(before)
    ) {
      out.completionDate = d.iso;
    }

    if (
      !out.startDate &&
      /(internship starts on|starting date|start date|commencement date|commencing on)/i.test(before)
    ) {
      out.startDate = d.iso;
    }

    if (
      !out.endDate &&
      /(end date|ending date|internship ends on|last working day)/i.test(before)
    ) {
      out.endDate = d.iso;
    }
  }

  if (!out.startDate && out.joiningDate) {
    out.startDate = out.joiningDate;
  }

  if (!out.endDate && out.completionDate) {
    out.endDate = out.completionDate;
  }

  if (
    !out.startDate &&
    dates.length === 1 &&
    /\b(start|starting|commenc|beginning)\b/i.test(flat)
  ) {
    out.startDate = dates[0].iso;
  }

  return out;
}

// --------------------------------------------------
// REPORT PARSER
// --------------------------------------------------

const TECH = [
  'JavaScript',
  'TypeScript',
  'React',
  'Node.js',
  'Express',
  'MongoDB',
  'MySQL',
  'PostgreSQL',
  'Python',
  'Java',
  'C++',
  'Flutter',
  'Firebase',
  'Docker',
  'AWS',
  'Git',
  'GitHub',
  'Tailwind',
  'Redux',
  'Next.js',
  'Angular',
  'Vue',
  'Django',
  'Flask',
  'TensorFlow',
  'OpenCV',
  'Arduino',
  'Raspberry Pi',
  'IoT',
  'Android',
  'Kotlin',
  'Figma',
  'REST',
  'GraphQL',
];

const STOP = new Set(
  'the and for with that this from are was were has have had not but you your our their its using used use based into also can will such which these those than then them they been being over under more most some any all each other only just very per via'.split(' ')
);

export function parseReport(text) {
  const ls = lines(text);

  const sec = {};
  let cur = null;

  for (const l of ls) {
    const head = l
      .replace(/^\d+(\.\d+)*[.)]?\s*/, '')
      .replace(/[:]+$/, '');

    if (
      head.length < 45 &&
      /^(abstract|objectives?|aim|problem statement|problem definition|introduction|technologies used|tech(nology)? stack|tools? (and|&) technologies|methodology|conclusion|references|keywords?)$/i.test(head)
    ) {
      cur = head.toLowerCase();
      sec[cur] = [];
      continue;
    }

    if (cur) {
      sec[cur].push(l);
    }
  }

  const para = (keys) =>
    clean(
      keys.flatMap((x) => sec[x] || []).join(' ')
    ).slice(0, 700);

  const titleLine = ls.slice(0, 12).find(
    (l) =>
      l.length >= 8 &&
      l.length <= 150 &&
      !/^(a|the)?\s*(project|report|submitted|department|university|college|bonafide|certificate)\b/i.test(l) &&
      !/\d{4}/.test(l)
  );

  const explicitTitle = firstMatch(text, [
    /(?:project\s+title|title\s+of\s+the\s+project|title)\s*[:\-]\s*([^\n]{5,150})/i,
  ]);

  const techFromSection = [
    ...new Set(
      [
        'technologies used',
        'tech stack',
        'technology stack',
        'tools and technologies',
        'tools & technologies',
      ]
        .flatMap((k) => sec[k] || [])
        .flatMap((l) =>
          l.replace(/^[•\-*]\s*/, '').split(/[,;|]/)
        )
        .map(clean)
        .filter((x) => x && x.length < 35)
    ),
  ];

  const techFound = TECH.filter((t) =>
    new RegExp(
      `(^|[^A-Za-z])${t.replace(/[.+]/g, '\\$&')}([^A-Za-z]|$)`,
      'i'
    ).test(text)
  );

  const freq = {};

  for (const w of text.toLowerCase().match(/[a-z][a-z-]{4,}/g) || []) {
    if (!STOP.has(w)) {
      freq[w] = (freq[w] || 0) + 1;
    }
  }

  const keywords = Object.entries(freq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .filter(([, n]) => n > 2)
    .map(([w]) => w);

  return {
    title: explicitTitle || titleLine || '',
    objective: para(['objective', 'objectives', 'aim']),
    problemStatement: para(['problem statement', 'problem definition']),
    technologies: techFromSection.length
      ? techFromSection
      : techFound,
    keywords,
  };
}

// --------------------------------------------------
// CERTIFICATE PARSER
// --------------------------------------------------

export function parseCertificate(text) {
  const certificateLines = lines(text);

  // CERTIFICATE TITLE
  let title = '';

  const completedIndex = certificateLines.findIndex((line) =>
    /has successfully completed|successfully completed/i.test(line)
  );

  if (
    completedIndex !== -1 &&
    certificateLines[completedIndex + 1]
  ) {
    title = certificateLines[completedIndex + 1]
      .replace(/[^\w\s&.+-]/g, '')
      .trim();
  }

  if (!title) {
    title = firstMatch(text, [
      /(?:course name|certificate name|course title|title)\s*[:\-]\s*([^\n]+)/i,
      /(?:certificate of|certificate in|certification in)\s+([^\n]+)/i,
    ]);
  }

  // ISSUER
  let issuer = '';

  const issuerLine = certificateLines.find((line) =>
    /CREDO SYSTEMZ/i.test(line)
  );

  if (issuerLine) {
    issuer = 'CREDO SYSTEMZ';
  }

  if (!issuer) {
    issuer = firstMatch(text, [
      /(?:issued by|issuer|organization|organisation|provided by)\s*[:\-]?\s*([^\n]+)/i,
    ]);
  }

  // CERTIFICATE ID
  const idMatch = text.match(
    /(?:CANDIDATE ID|CREDENTIAL ID|CERTIFICATE ID|CERTIFICATE NO\.?|CERTIFICATE NUMBER)\s*[:\-]?\s*([A-Z0-9-]+)/i
  );

  const credentialId = idMatch ? idMatch[1].trim() : '';

  // WEBSITE
  let verificationUrl =
    (text.match(/https?:\/\/[^\s]+|www\.[^\s]+/i) || [''])[0];

  verificationUrl = verificationUrl.replace(/[.,)]+$/, '');

  if (verificationUrl && verificationUrl.startsWith('www.')) {
    verificationUrl = `https://${verificationUrl}`;
  }

  // ISSUE DATE
  const dates = findDates(text);
  const issueDate = dates[0]?.iso || '';

  return {
    title,
    issuer,
    credentialId,
    verificationUrl,
    issueDate,
  };
}