import api from './api';

export async function getDailyReportRequest(date) {
  const response = await api.get('/reports/daily', { params: { date } });
  return response.data;
}

export async function getMonthToDateReportRequest(date) {
  const response = await api.get('/reports/month-to-date', { params: { date } });
  return response.data;
}

export async function getPreviousMonthlyReportRequest(date) {
  const response = await api.get('/reports/monthly', { params: { date } });
  return response.data;
}
