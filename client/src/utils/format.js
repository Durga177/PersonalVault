export const fmtDate = (d, opts = { day: 'numeric', month: 'short', year: 'numeric' }) => (d ? new Date(d).toLocaleDateString('en-IN', opts) : '');
export const toInputDate = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');
export const fmtBytes = (n = 0) => (n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : n < 1073741824 ? `${(n / 1048576).toFixed(1)} MB` : `${(n / 1073741824).toFixed(2)} GB`);
export const timeAgo = (d) => {
  const s = Math.floor((Date.now() - new Date(d)) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return fmtDate(d);
};
export const cap = (s = '') => s.charAt(0).toUpperCase() + s.slice(1).replace(/-/g, ' ');
export const yearsFrom = (items, key) => [...new Set(items.map((i) => i[key] && new Date(i[key]).getFullYear()).filter(Boolean))].sort((a, b) => b - a);
