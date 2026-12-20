const {
  app,
  request,
  closePool,
  ensureTestDatabaseReady,
  resetDatabase,
  registerAndGetAuth,
  getPastDateString,
  getFutureDateString,
} = require('./setup');

describe('Readings CRUD & Validation API (Integration)', () => {
  let userAToken;
  let userBToken;
  const testDate = getPastDateString(1);

  beforeAll(async () => {
    await ensureTestDatabaseReady();
  });

  beforeEach(async () => {
    await resetDatabase();
    const userA = await registerAndGetAuth({ name: 'User A', email: 'usera@example.com' });
    const userB = await registerAndGetAuth({ name: 'User B', email: 'userb@example.com' });
    userAToken = userA.token;
    userBToken = userB.token;
  });

  afterAll(async () => {
    await closePool();
  });

  test('Successfully creates a reading', async () => {
    const res = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        reading_date: testDate,
        time_slot: 'morning',
        glucose_value: 96,
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.reading).toMatchObject({
      reading_date: testDate,
      time_slot: 'morning',
      glucose_value: 96,
    });
  });

  test('Rejects missing glucose value with exact message', async () => {
    const res = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        reading_date: testDate,
        time_slot: 'morning',
      });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Please enter a glucose value.');
  });

  test('Rejects values below 40, above 600, and decimal values', async () => {
    for (const invalidValue of [39, 0, -10, 601, 1000, 120.5, '125.5', '125.0']) {
      const res = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${userAToken}`)
        .send({
          reading_date: testDate,
          time_slot: 'morning',
          glucose_value: invalidValue,
        });

      expect(res.status).toBe(400);
      expect(res.body.message).toBe('Value must be between 40 and 600 mg/dl.');
    }
  });

  test('Rejects duplicate time slot on the same date', async () => {
    await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        reading_date: testDate,
        time_slot: 'after_breakfast',
        glucose_value: 132,
      });

    const dup = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        reading_date: testDate,
        time_slot: 'after_breakfast',
        glucose_value: 140,
      });

    expect(dup.status).toBe(409);
    expect(dup.body.message).toBe('You already have an after breakfast reading for this date.');
  });

  async function addReading(date, slot) {
    const result = await request(app).post('/api/readings')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ reading_date: date, time_slot: slot, glucose_value: 100 })
      .expect(201);
    return result.body.data.reading;
  }

  test('A full day rejects a fifth reading and a move, but allows a value edit', async () => {
    const auth = `Bearer ${userAToken}`;
    const first = await addReading(testDate, 'morning');
    for (const slot of ['after_breakfast', 'after_lunch', 'after_dinner']) {
      await addReading(testDate, slot);
    }
    const extra = await addReading(getPastDateString(2), 'morning');
    const fifth = await request(app).post('/api/readings').set('Authorization', auth)
      .send({ reading_date: testDate, time_slot: 'morning', glucose_value: 99 }).expect(409);
    const move = await request(app).put(`/api/readings/${extra.id}`).set('Authorization', auth)
      .send({ reading_date: testDate }).expect(409);
    for (const response of [fifth, move]) {
      expect(response.body.message).toBe('You can add only 4 readings per day.');
    }
    await request(app).put(`/api/readings/${first.id}`).set('Authorization', auth)
      .send({ glucose_value: 105 }).expect(200);
  });

  test('Pagination respects date filters, slot order and page bounds', async () => {
    await addReading(testDate, 'after_lunch');
    await addReading(testDate, 'morning');
    await addReading(getPastDateString(2), 'morning');
    const list = (page) => request(app).get('/api/readings')
      .set('Authorization', `Bearer ${userAToken}`).query({ date: testDate, page, limit: 1 });
    const second = await list(2).expect(200);
    expect(second.body.data).toMatchObject({
      total: 2, page: 2, limit: 1, readings: [{ time_slot: 'after_lunch' }],
    });
    const empty = await list(3).expect(200);
    expect(empty.body.data).toMatchObject({ total: 2, readings: [] });
    await list(0).expect(400);
  });

  test('Handles concurrent duplicate slot requests safely via DB transaction & advisory lock', async () => {
    const payload = {
      reading_date: testDate,
      time_slot: 'morning',
      glucose_value: 105,
    };

    const [r1, r2] = await Promise.all([
      request(app).post('/api/readings').set('Authorization', `Bearer ${userAToken}`).send(payload),
      request(app).post('/api/readings').set('Authorization', `Bearer ${userAToken}`).send(payload),
    ]);

    const statuses = [r1.status, r2.status].sort();
    expect(statuses).toEqual([201, 409]);
  });

  test('Allows 4 readings per day across all 4 slots and rejects a 5th reading', async () => {
    const slots = [
      ['morning', 92],
      ['after_breakfast', 135],
      ['after_lunch', 128],
      ['after_dinner', 118],
    ];

    for (const [slot, val] of slots) {
      const res = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${userAToken}`)
        .send({ reading_date: testDate, time_slot: slot, glucose_value: val });
      expect(res.status).toBe(201);
    }

    const fifth = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ reading_date: testDate, time_slot: 'morning', glucose_value: 110 });
    expect(fifth.status).toBe(409);
    expect(fifth.body.success).toBe(false);
  });

  function utcDay(offset) {
    const date = new Date();
    date.setUTCDate(date.getUTCDate() + offset);
    return date.toISOString().slice(0, 10);
  }

  test('Create and edit accept local today one day ahead of UTC', async () => {
    const auth = `Bearer ${userAToken}`;
    const client_today = utcDay(1);
    const created = await request(app).post('/api/readings').set('Authorization', auth)
      .send({ client_today, reading_date: client_today, time_slot: 'morning', glucose_value: 95 })
      .expect(201);
    const id = created.body.data.reading.id;
    await request(app).put(`/api/readings/${id}`).set('Authorization', auth)
      .send({ client_today, reading_date: client_today, glucose_value: 105 }).expect(200);
    const future = await request(app).put(`/api/readings/${id}`).set('Authorization', auth)
      .send({ client_today, reading_date: utcDay(2) }).expect(400);
    expect(future.body.message).toBe('Date cannot be in the future.');
  });

  test('UTC today is tomorrow for a client one day behind UTC', async () => {
    const response = await request(app).post('/api/readings')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ client_today: utcDay(-1), reading_date: utcDay(0), time_slot: 'morning', glucose_value: 95 })
      .expect(400);
    expect(response.body.message).toBe('Date cannot be in the future.');
  });

  test('Rejects malformed, impossible and out-of-range client dates on create and edit', async () => {
    const auth = `Bearer ${userAToken}`;
    const reading = await addReading(testDate, 'morning');
    for (const client_today of ['01/02/2026', '2026-02-30', null, utcDay(-2), utcDay(2)]) {
      const payload = { client_today, glucose_value: 110 };
      const create = await request(app).post('/api/readings').set('Authorization', auth)
        .send({ ...payload, reading_date: testDate, time_slot: 'after_lunch' }).expect(400);
      const edit = await request(app).put(`/api/readings/${reading.id}`).set('Authorization', auth)
        .send(payload).expect(400);
      expect(create.body.message).toMatch(/client_today/);
      expect(edit.body.message).toMatch(/client_today/);
    }
  });

  test('Rejects future dates with exact message', async () => {
    const futureDate = getFutureDateString(3);
    const res = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        reading_date: futureDate,
        time_slot: 'morning',
        glucose_value: 100,
      });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Date cannot be in the future.');
  });

  test('Prevents another user from viewing, editing, or deleting a reading', async () => {
    const created = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        reading_date: testDate,
        time_slot: 'morning',
        glucose_value: 98,
      });
    const readingId = created.body.data.reading.id;

    const listB = await request(app)
      .get('/api/readings')
      .set('Authorization', `Bearer ${userBToken}`);
    expect(listB.status).toBe(200);
    expect(listB.body.data.readings).toHaveLength(0);

    const getB = await request(app)
      .get(`/api/readings/${readingId}`)
      .set('Authorization', `Bearer ${userBToken}`);
    expect(getB.status).toBe(404);

    const putB = await request(app)
      .put(`/api/readings/${readingId}`)
      .set('Authorization', `Bearer ${userBToken}`)
      .send({ glucose_value: 150 });
    expect(putB.status).toBe(404);

    const delB = await request(app)
      .delete(`/api/readings/${readingId}`)
      .set('Authorization', `Bearer ${userBToken}`);
    expect(delB.status).toBe(404);
  });

  test('Supports updating and deleting own reading and filtering by date', async () => {
    const created = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        reading_date: testDate,
        time_slot: 'after_lunch',
        glucose_value: 120,
      });
    const id = created.body.data.reading.id;

    const updated = await request(app)
      .put(`/api/readings/${id}`)
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ glucose_value: 138 });
    expect(updated.status).toBe(200);
    expect(updated.body.data.reading.glucose_value).toBe(138);

    const filtered = await request(app)
      .get(`/api/readings?date=${testDate}`)
      .set('Authorization', `Bearer ${userAToken}`);
    expect(filtered.status).toBe(200);
    expect(filtered.body.data.readings).toHaveLength(1);
    expect(filtered.body.data.groupedByDay).toHaveLength(1);

    const deleted = await request(app)
      .delete(`/api/readings/${id}`)
      .set('Authorization', `Bearer ${userAToken}`);
    expect(deleted.status).toBe(200);
    expect(deleted.body.success).toBe(true);
  });
});
