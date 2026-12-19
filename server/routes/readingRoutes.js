const express = require('express');
const readingController = require('../controllers/readingController');
const { authenticate } = require('../middleware/auth');
const {
  readingIdParamValidation,
  createReadingValidation,
  updateReadingValidation,
  listReadingsQueryValidation,
} = require('../validators/readingValidator');

const router = express.Router();

// Every reading route requires an authenticated user
router.use(authenticate);

router.post('/', createReadingValidation, readingController.createReading);
router.get('/', listReadingsQueryValidation, readingController.getReadings);
router.get('/:id', readingIdParamValidation, readingController.getReadingById);
router.put('/:id', updateReadingValidation, readingController.updateReading);
router.delete('/:id', readingIdParamValidation, readingController.deleteReading);

module.exports = router;
