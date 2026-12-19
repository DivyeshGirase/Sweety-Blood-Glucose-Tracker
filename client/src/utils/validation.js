import { GLUCOSE_MIN, GLUCOSE_MAX, TIME_SLOT_MAP } from './constants';
import { getTodayDateString } from './dateUtils';

export function validateReadingForm({ reading_date, time_slot, glucose_value }) {
  const errors = {};

  if (!reading_date) {
    errors.reading_date = 'Please select a reading date.';
  } else if (!/^\d{4}-\d{2}-\d{2}$/.test(reading_date)) {
    errors.reading_date = 'Please enter a valid date in YYYY-MM-DD format.';
  } else if (reading_date > getTodayDateString()) {
    errors.reading_date = 'Date cannot be in the future.';
  }

  if (!time_slot || !TIME_SLOT_MAP[time_slot]) {
    errors.time_slot = 'Please select a time slot.';
  }

  const rawValue = glucose_value === null || glucose_value === undefined ? '' : String(glucose_value).trim();
  if (rawValue === '') {
    errors.glucose_value = 'Please enter a glucose value.';
  } else if (!/^-?\d+$/.test(rawValue)) {
    errors.glucose_value = `Value must be between ${GLUCOSE_MIN} and ${GLUCOSE_MAX} mg/dl.`;
  } else {
    const parsed = Number(rawValue);
    if (!Number.isInteger(parsed) || parsed < GLUCOSE_MIN || parsed > GLUCOSE_MAX) {
      errors.glucose_value = `Value must be between ${GLUCOSE_MIN} and ${GLUCOSE_MAX} mg/dl.`;
    }
  }

  return errors;
}
