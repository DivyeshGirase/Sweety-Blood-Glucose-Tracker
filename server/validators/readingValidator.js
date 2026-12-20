const { body, param, query } = require('express-validator');
const { handleValidationErrors } = require('../middleware/validate');
const { TIME_SLOTS, GLUCOSE_MIN, GLUCOSE_MAX } = require('../utils/constants');
const { isValidDateString, isFutureDate, isClientDateInRange } = require('../utils/dateUtils');

function parseStrictWholeNumber(rawValue) {
  if (typeof rawValue === 'number') {
    if (!Number.isFinite(rawValue) || !Number.isInteger(rawValue)) {
      return null;
    }
    return rawValue;
  }

  if (typeof rawValue === 'string') {
    const trimmed = rawValue.trim();
    if (!/^-?\d+$/.test(trimmed)) {
      return null;
    }
    const parsed = Number(trimmed);
    if (!Number.isSafeInteger(parsed)) {
      return null;
    }
    return parsed;
  }

  return null;
}

function isMissingValue(value) {
  return value === undefined || value === null || (typeof value === 'string' && value.trim() === '');
}

const glucoseValueRule = (fieldName = 'glucose_value', optional = false) =>
  body(fieldName).custom((value, { req }) => {
    if (optional && value === undefined) {
      return true;
    }

    if (isMissingValue(value)) {
      throw new Error('Please enter a glucose value.');
    }

    const wholeNumber = parseStrictWholeNumber(value);
    if (wholeNumber === null || wholeNumber < GLUCOSE_MIN || wholeNumber > GLUCOSE_MAX) {
      throw new Error(`Value must be between ${GLUCOSE_MIN} and ${GLUCOSE_MAX} mg/dl.`);
    }

    req.body[fieldName] = wholeNumber;
    return true;
  });

const clientTodayRule = body('client_today')
  .optional()
  .custom((value) => isClientDateInRange(value))
  .withMessage('client_today must be a valid YYYY-MM-DD date within one day of today in UTC.');

const readingDateRule = (fieldName = 'reading_date', optional = false) =>
  body(fieldName).custom((value, { req }) => {
    if (optional && value === undefined) {
      return true;
    }

    if (isMissingValue(value)) {
      throw new Error('Please select a reading date.');
    }

    if (!isValidDateString(value)) {
      throw new Error('Please enter a valid date in YYYY-MM-DD format.');
    }

    if (isFutureDate(value, req.body.client_today)) {
      throw new Error('Date cannot be in the future.');
    }

    return true;
  });

const timeSlotRule = (fieldName = 'time_slot', optional = false) =>
  body(fieldName).custom((value) => {
    if (optional && value === undefined) {
      return true;
    }

    if (isMissingValue(value)) {
      throw new Error('Please select a time slot.');
    }

    if (typeof value !== 'string' || !TIME_SLOTS.includes(value)) {
      throw new Error(`Invalid time slot. Allowed values: ${TIME_SLOTS.join(', ')}.`);
    }

    return true;
  });

const readingIdParamValidation = [
  param('id')
    .custom((value) => /^\d+$/.test(value) && Number(value) > 0)
    .withMessage('Invalid reading ID.'),
  handleValidationErrors,
];

const createReadingValidation = [
  clientTodayRule,
  readingDateRule('reading_date', false),
  timeSlotRule('time_slot', false),
  glucoseValueRule('glucose_value', false),
  handleValidationErrors,
];

const updateReadingValidation = [
  clientTodayRule,
  param('id')
    .custom((value) => /^\d+$/.test(value) && Number(value) > 0)
    .withMessage('Invalid reading ID.'),
  body().custom((_, { req }) => {
    const hasField =
      req.body.reading_date !== undefined ||
      req.body.time_slot !== undefined ||
      req.body.glucose_value !== undefined;
    if (!hasField) {
      throw new Error('Please provide at least one field to update.');
    }
    return true;
  }),
  readingDateRule('reading_date', true),
  timeSlotRule('time_slot', true),
  glucoseValueRule('glucose_value', true),
  handleValidationErrors,
];

const listReadingsQueryValidation = [
  query('page').optional().isString().isInt({ min: 1, max: 2147483647 })
    .withMessage('Page must be a positive integer.').toInt(),
  query('limit').optional().isString().isInt({ min: 1, max: 100 })
    .withMessage('Limit must be an integer from 1 to 100.').toInt(),
  query('date')
    .optional()
    .custom((value) => isValidDateString(value))
    .withMessage('Invalid date filter. Use YYYY-MM-DD format.'),
  query('startDate')
    .optional()
    .custom((value) => isValidDateString(value))
    .withMessage('Invalid startDate filter. Use YYYY-MM-DD format.'),
  query('endDate')
    .optional()
    .custom((value) => isValidDateString(value))
    .withMessage('Invalid endDate filter. Use YYYY-MM-DD format.'),
  query('time_slot')
    .optional()
    .isIn(TIME_SLOTS)
    .withMessage(`Invalid time slot filter. Allowed values: ${TIME_SLOTS.join(', ')}.`),
  handleValidationErrors,
];

module.exports = {
  parseStrictWholeNumber,
  readingIdParamValidation,
  createReadingValidation,
  updateReadingValidation,
  listReadingsQueryValidation,
};
