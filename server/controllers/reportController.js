const reportService = require('../services/reportService');
const { sendSuccess } = require('../utils/response');

async function getDailyReport(req, res, next) {
  try {
    const report = await reportService.getDailyReport(req.user.id, req.reportDate);
    return sendSuccess(res, {
      statusCode: 200,
      message: report.emptyMessage || 'Daily report generated successfully.',
      data: report,
    });
  } catch (err) {
    return next(err);
  }
}

async function getMonthToDateReport(req, res, next) {
  try {
    const report = await reportService.getMonthToDateReport(req.user.id, req.reportDate);
    return sendSuccess(res, {
      statusCode: 200,
      message: report.emptyMessage || 'Month-to-date report generated successfully.',
      data: report,
    });
  } catch (err) {
    return next(err);
  }
}

async function getPreviousMonthlyReport(req, res, next) {
  try {
    const report = await reportService.getPreviousMonthlyReport(req.user.id, req.reportDate);
    return sendSuccess(res, {
      statusCode: 200,
      message: report.emptyMessage || 'Previous monthly report generated successfully.',
      data: report,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getDailyReport,
  getMonthToDateReport,
  getPreviousMonthlyReport,
};
