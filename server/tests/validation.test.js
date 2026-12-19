process.env.NODE_ENV = 'test';
if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = 'sweety-test-suite-jwt-secret-key-do-not-use-in-prod';
}

const request = require('supertest');
const app = require('../app');
const { parseStrictWholeNumber } = require('../validators/readingValidator');
const {
  isValidDateString,
  isFutureDate,
  getMonthToDateRange,
  getPreviousMonthRange,
} = require('../utils/dateUtils');
const { formatDuplicateSlotMessage } = require('../utils/constants');

describe('Validation & Date Utilities (Unit Tests)', () => {
  test('parseStrictWholeNumber accepts integers and numeric strings only', () => {
    expect(parseStrictWholeNumber(40)).toBe(40);
    expect(parseStrictWholeNumber(600)).toBe(600);
    expect(parseStrictWholeNumber('125')).toBe(125);
    expect(parseStrictWholeNumber(' 98 ')).toBe(98);

    expect(parseStrictWholeNumber(120.5)).toBeNull();
    expect(parseStrictWholeNumber('120.5')).toBeNull();
    expect(parseStrictWholeNumber('120.0')).toBeNull();
    expect(parseStrictWholeNumber('120mg')).toBeNull();
    expect(parseStrictWholeNumber('')).toBeNull();
    expect(parseStrictWholeNumber(null)).toBeNull();
    expect(parseStrictWholeNumber(true)).toBeNull();
    expect(parseStrictWholeNumber(NaN)).toBeNull();
  });

  test('isValidDateString validates real calendar dates including leap years', () => {
    expect(isValidDateString('2026-10-15')).toBe(true);
    expect(isValidDateString('2024-02-29')).toBe(true);
    expect(isValidDateString('2026-02-28')).toBe(true);

    expect(isValidDateString('2026-02-29')).toBe(false);
    expect(isValidDateString('2026-04-31')).toBe(false);
    expect(isValidDateString('2026-13-01')).toBe(false);
    expect(isValidDateString('15-10-2026')).toBe(false);
    expect(isValidDateString('')).toBe(false);
  });

  test('isFutureDate compares calendar dates accurately', () => {
    expect(isFutureDate('2026-10-16', '2026-10-15')).toBe(true);
    expect(isFutureDate('2026-10-15', '2026-10-15')).toBe(false);
    expect(isFutureDate('2026-10-14', '2026-10-15')).toBe(false);
  });

  test('getMonthToDateRange returns inclusive month start through selected date', () => {
    expect(getMonthToDateRange('2026-10-15')).toEqual({
      startDate: '2026-10-01',
      endDate: '2026-10-15',
    });
    expect(getMonthToDateRange('2026-01-01')).toEqual({
      startDate: '2026-01-01',
      endDate: '2026-01-01',
    });
  });

  test('getPreviousMonthRange handles normal months, year rollover, and leap years', () => {
    expect(getPreviousMonthRange('2026-10-15')).toEqual({
      startDate: '2026-09-01',
      endDate: '2026-09-30',
    });
    expect(getPreviousMonthRange('2026-01-15')).toEqual({
      startDate: '2025-12-01',
      endDate: '2025-12-31',
    });
    expect(getPreviousMonthRange('2024-03-10')).toEqual({
      startDate: '2024-02-01',
      endDate: '2024-02-29',
    });
    expect(getPreviousMonthRange('2026-03-10')).toEqual({
      startDate: '2026-02-01',
      endDate: '2026-02-28',
    });
  });

  test('formatDuplicateSlotMessage returns readable duplicate slot error', () => {
    expect(formatDuplicateSlotMessage('morning')).toBe(
      'You already have a morning reading for this date.'
    );
    expect(formatDuplicateSlotMessage('after_breakfast')).toBe(
      'You already have an after breakfast reading for this date.'
    );
  });
});

describe('HTTP API Guards & Basic Validation (No DB Required)', () => {
  test('GET /api/health returns 200', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  test('Unknown route returns 404 JSON response', async () => {
    const res = await request(app).get('/api/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  test('POST /api/auth/register rejects invalid payload with 400', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      password: '123',
    });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('Protected endpoints reject unauthenticated requests with 401', async () => {
    const endpoints = [
      ['get', '/api/auth/me'],
      ['get', '/api/readings'],
      ['post', '/api/readings'],
      ['get', '/api/reports/daily'],
      ['get', '/api/reports/month-to-date'],
      ['get', '/api/reports/monthly'],
    ];

    for (const [method, url] of endpoints) {
      const res = await request(app)[method](url);
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    }
  });
});
