const readingService = require('../services/readingService');
const { sendSuccess } = require('../utils/response');

async function createReading(req, res, next) {
  try {
    const reading = await readingService.createReading(req.user.id, {
      client_today: req.body.client_today,
      reading_date: req.body.reading_date,
      time_slot: req.body.time_slot,
      glucose_value: req.body.glucose_value,
    });

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Reading added successfully.',
      data: { reading },
    });
  } catch (err) {
    return next(err);
  }
}

async function getReadings(req, res, next) {
  try {
    const data = await readingService.getReadings(req.user.id, {
      date: req.query.date,
      startDate: req.query.startDate,
      endDate: req.query.endDate,
      time_slot: req.query.time_slot,
      grouped: req.query.grouped,
      page: req.query.page,
      limit: req.query.limit,
    });

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Readings fetched successfully.',
      data,
    });
  } catch (err) {
    return next(err);
  }
}

async function getReadingById(req, res, next) {
  try {
    const reading = await readingService.getReadingById(req.user.id, Number(req.params.id));

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Reading fetched successfully.',
      data: { reading },
    });
  } catch (err) {
    return next(err);
  }
}

async function updateReading(req, res, next) {
  try {
    const reading = await readingService.updateReading(req.user.id, Number(req.params.id), {
      client_today: req.body.client_today,
      reading_date: req.body.reading_date,
      time_slot: req.body.time_slot,
      glucose_value: req.body.glucose_value,
    });

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Reading updated successfully.',
      data: { reading },
    });
  } catch (err) {
    return next(err);
  }
}

async function deleteReading(req, res, next) {
  try {
    const reading = await readingService.deleteReading(req.user.id, Number(req.params.id));

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Reading deleted successfully.',
      data: { reading },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createReading,
  getReadings,
  getReadingById,
  updateReading,
  deleteReading,
};
