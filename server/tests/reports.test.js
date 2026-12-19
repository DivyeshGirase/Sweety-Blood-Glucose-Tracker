const {
  app,
  request,
  closePool,
  ensureTestDatabaseReady,
  resetDatabase,
  registerAndGetAuth,
} = require('./setup');
const { EMPTY_REPORT_MESSAGE } = require('../utils/constants');

async function seedReading(token, readingDate, timeSlot, glucoseValue) {
  const res = await request(app)
    .post('/api/readings')
    .set('Authorization', `Bearer ${token}`)
    .send({
      reading_date: readingDate,
      time_slot: timeSlot,
      glucose_value: glucoseValue,
    });
  expect(res.status).toBe(201);
}

describe('Reports API (Integration)', () => {
  let userAToken;
  let userBToken;

  beforeAll(async () => {
    await ensureTestDatabaseReady();
  });

  beforeEach(async () => {
    await resetDatabase();
    const userA = await registerAndGetAuth({ name: 'User A', email: 'reporta@example.com' });
    const userB = await registerAndGetAuth({ name: 'User B', email: 'reportb@example.com' });
    userAToken = userA.token;
    userBToken = userB.token;
  });

  afterAll(async () => {
    await closePool();
  });

  test('Daily report computes highest, lowest, average (1 decimal), and count accurately', async () => {
    await seedReading(userAToken, '2026-10-15', 'morning', 90);
    await seedReading(userAToken, '2026-10-15', 'after_breakfast', 142);
    await seedReading(userAToken, '2026-10-15', 'after_lunch', 115);

    // Other user reading on same date must be excluded
    await seedReading(userBToken, '2026-10-15', 'morning', 400);

    const res = await request(app)
      .get('/api/reports/daily?date=2026-10-15')
      .set('Authorization', `Bearer ${userAToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      reportType: 'daily',
      startDate: '2026-10-15',
      endDate: '2026-10-15',
      totalReadings: 3,
      highest: 142,
      lowest: 90,
      average: 115.7, // (90 + 142 + 115) / 3 = 115.666... -> 115.7
      emptyMessage: null,
    });
    expect(res.body.data.readings).toHaveLength(3);
  });

  test('Month-to-date report includes 1st through selected date inclusively', async () => {
    await seedReading(userAToken, '2026-10-01', 'morning', 95);
    await seedReading(userAToken, '2026-10-15', 'after_dinner', 145);
    // Out of MTD range (after selected date & previous month)
    await seedReading(userAToken, '2026-10-16', 'morning', 300);
    await seedReading(userAToken, '2026-09-30', 'morning', 55);

    const res = await request(app)
      .get('/api/reports/month-to-date?date=2026-10-15')
      .set('Authorization', `Bearer ${userAToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      reportType: 'month_to_date',
      startDate: '2026-10-01',
      endDate: '2026-10-15',
      totalReadings: 2,
      highest: 145,
      lowest: 95,
      average: 120,
    });
  });

  test('Previous monthly report handles year rollover (January -> previous December)', async () => {
    await seedReading(userAToken, '2025-12-01', 'morning', 100);
    await seedReading(userAToken, '2025-12-31', 'after_dinner', 150);
    // Excluded dates
    await seedReading(userAToken, '2025-11-30', 'morning', 60);
    await seedReading(userAToken, '2026-01-01', 'morning', 250);

    const res = await request(app)
      .get('/api/reports/monthly?date=2026-01-15')
      .set('Authorization', `Bearer ${userAToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      reportType: 'monthly',
      startDate: '2025-12-01',
      endDate: '2025-12-31',
      totalReadings: 2,
      highest: 150,
      lowest: 100,
      average: 125,
    });
  });

  test('Empty report returns exact empty state message and null stats', async () => {
    const res = await request(app)
      .get('/api/reports/daily?date=2025-05-05')
      .set('Authorization', `Bearer ${userAToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      totalReadings: 0,
      highest: null,
      lowest: null,
      average: null,
      emptyMessage: EMPTY_REPORT_MESSAGE,
      readings: [],
    });
  });
});
