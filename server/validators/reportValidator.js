const { query } = require('express-validator');
const { handleValidationErrors } = require('../middleware/validate');
const { isValidDateString, getTodayDateString } = require('../utils/dateUtils');

const reportDateValidation = [
  query('date')
    .optional()
    .custom((value) => isValidDateString(value))
    .withMessage('Please provide a valid date in YYYY-MM-DD format.'),
  handleValidationErrors,
  (req, res, next) => {
    req.reportDate = req.query.date || getTodayDateString();
    return next();
  },
];

module.exports = { reportDateValidation };
