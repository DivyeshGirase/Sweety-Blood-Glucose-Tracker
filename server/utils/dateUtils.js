const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function pad2(num) {
  return String(num).padStart(2, '0');
}

function formatLocalDate(dateObj) {
  return `${dateObj.getFullYear()}-${pad2(dateObj.getMonth() + 1)}-${pad2(dateObj.getDate())}`;
}

function getTodayDateString() {
  return formatLocalDate(new Date());
}

function isValidDateString(value) {
  if (typeof value !== 'string' || !ISO_DATE_REGEX.test(value)) {
    return false;
  }

  const [year, month, day] = value.split('-').map(Number);
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }

  const candidate = new Date(year, month - 1, day);
  return (
    candidate.getFullYear() === year &&
    candidate.getMonth() === month - 1 &&
    candidate.getDate() === day
  );
}

function isClientDateInRange(dateStr, now = new Date()) {
  if (!isValidDateString(dateStr)) return false;
  const utcToday = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Math.abs(Date.parse(dateStr) - utcToday) <= 24 * 60 * 60 * 1000;
}

function isFutureDate(dateStr, referenceDateStr = getTodayDateString()) {
  if (!isValidDateString(dateStr)) {
    return false;
  }
  return dateStr > referenceDateStr;
}

function getDaysInMonth(year, monthOneBased) {
  return new Date(year, monthOneBased, 0).getDate();
}

function getMonthToDateRange(dateStr) {
  const [year, month] = dateStr.split('-').map(Number);
  const startDate = `${year}-${pad2(month)}-01`;
  return {
    startDate,
    endDate: dateStr,
  };
}

function getPreviousMonthRange(dateStr) {
  const [year, month] = dateStr.split('-').map(Number);
  const prevYear = month === 1 ? year - 1 : year;
  const prevMonth = month === 1 ? 12 : month - 1;
  const lastDay = getDaysInMonth(prevYear, prevMonth);

  return {
    startDate: `${prevYear}-${pad2(prevMonth)}-01`,
    endDate: `${prevYear}-${pad2(prevMonth)}-${pad2(lastDay)}`,
  };
}

module.exports = {
  formatLocalDate,
  getTodayDateString,
  isValidDateString,
  isClientDateInRange,
  isFutureDate,
  getDaysInMonth,
  getMonthToDateRange,
  getPreviousMonthRange,
};
