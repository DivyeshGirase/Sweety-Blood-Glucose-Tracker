export const GLUCOSE_MIN = 40;
export const GLUCOSE_MAX = 600;
export const MAX_READINGS_PER_DAY = 4;

export const TIME_SLOTS = [
  { value: 'morning', label: 'Morning (Fasting)', shortLabel: 'Morning', badgeClass: 'bg-amber-50 text-amber-700 border-amber-200' },
  { value: 'after_breakfast', label: 'After Breakfast', shortLabel: 'After Breakfast', badgeClass: 'bg-pink-50 text-pink-700 border-pink-200' },
  { value: 'after_lunch', label: 'After Lunch', shortLabel: 'After Lunch', badgeClass: 'bg-violet-50 text-violet-700 border-violet-200' },
  { value: 'after_dinner', label: 'After Dinner', shortLabel: 'After Dinner', badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
];

export const TIME_SLOT_MAP = TIME_SLOTS.reduce((acc, slot) => {
  acc[slot.value] = slot;
  return acc;
}, {});

export const EMPTY_REPORT_MESSAGE =
  'No glucose readings found for this period. Start tracking your readings to see your reports.';

export function getGlucoseStatus(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return { label: '—', tone: 'neutral', className: 'bg-slate-100 text-slate-600' };
  }
  const num = Number(value);
  if (num < 70) {
    return { label: 'Low', tone: 'low', className: 'bg-sky-50 text-sky-700 ring-1 ring-sky-200' };
  }
  if (num <= 140) {
    return { label: 'In Range', tone: 'normal', className: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' };
  }
  if (num <= 180) {
    return { label: 'Elevated', tone: 'elevated', className: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200' };
  }
  return { label: 'High', tone: 'high', className: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200' };
}
