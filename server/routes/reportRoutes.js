const express = require('express');
const reportController = require('../controllers/reportController');
const { authenticate } = require('../middleware/auth');
const { reportDateValidation } = require('../validators/reportValidator');

const router = express.Router();

// Every report route requires an authenticated user
router.use(authenticate);

router.get('/daily', reportDateValidation, reportController.getDailyReport);
router.get('/month-to-date', reportDateValidation, reportController.getMonthToDateReport);
router.get('/monthly', reportDateValidation, reportController.getPreviousMonthlyReport);

module.exports = router;
