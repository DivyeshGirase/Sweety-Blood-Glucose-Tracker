function pad2(num) {
  return String(num).padStart(2, '0');
}

export function getTodayDateString() {
  const now = new Date();
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

export function parseLocalDate(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') {
    return null;
  }
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return null;
  }
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

export function formatDisplayDate(dateStr) {
  const dateObj = parseLocalDate(dateStr);
  if (!dateObj) return dateStr || '';
  return dateObj.toLocaleDateString('en-US', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatLongDate(dateStr) {
  const dateObj = parseLocalDate(dateStr);
  if (!dateObj) return dateStr || '';
  return dateObj.toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function formatShortDate(dateStr) {
  const dateObj = parseLocalDate(dateStr);
  if (!dateObj) return dateStr || '';
  return dateObj.toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
  });
}

export function formatDateRange(startDate, endDate) {
  if (!startDate || !endDate) return '';
  if (startDate === endDate) return formatLongDate(startDate);
  return `${formatLongDate(startDate)} – ${formatLongDate(endDate)}`;
}
