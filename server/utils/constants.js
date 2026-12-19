const TIME_SLOTS = ['morning', 'after_breakfast', 'after_lunch', 'after_dinner'];

const TIME_SLOT_LABELS = {
  morning: 'morning',
  after_breakfast: 'after breakfast',
  after_lunch: 'after lunch',
  after_dinner: 'after dinner',
};

const TIME_SLOT_DISPLAY_LABELS = {
  morning: 'Morning (Fasting)',
  after_breakfast: 'After Breakfast',
  after_lunch: 'After Lunch',
  after_dinner: 'After Dinner',
};

const TIME_SLOT_ORDER = {
  morning: 1,
  after_breakfast: 2,
  after_lunch: 3,
  after_dinner: 4,
};

const GLUCOSE_MIN = 40;
const GLUCOSE_MAX = 600;
const MAX_READINGS_PER_DAY = 4;

const EMPTY_REPORT_MESSAGE =
  'No glucose readings found for this period. Start tracking your readings to see your reports.';

function formatDuplicateSlotMessage(timeSlot) {
  const label = TIME_SLOT_LABELS[timeSlot] || timeSlot;
  const article = /^[aeiou]/i.test(label) ? 'an' : 'a';
  return `You already have ${article} ${label} reading for this date.`;
}

const TIME_SLOT_ORDER_SQL = `
  CASE time_slot
    WHEN 'morning' THEN 1
    WHEN 'after_breakfast' THEN 2
    WHEN 'after_lunch' THEN 3
    WHEN 'after_dinner' THEN 4
    ELSE 5
  END
`;

module.exports = {
  TIME_SLOTS,
  TIME_SLOT_LABELS,
  TIME_SLOT_DISPLAY_LABELS,
  TIME_SLOT_ORDER,
  TIME_SLOT_ORDER_SQL,
  GLUCOSE_MIN,
  GLUCOSE_MAX,
  MAX_READINGS_PER_DAY,
  EMPTY_REPORT_MESSAGE,
  formatDuplicateSlotMessage,
};
