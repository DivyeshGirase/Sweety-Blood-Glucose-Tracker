const {
  app,
  request,
  closePool,
  ensureTestDatabaseReady,
  resetDatabase,
} = require('./setup');

describe('Authentication API (Integration)', () => {
  beforeAll(async () => {
    await ensureTestDatabaseReady();
  });

  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await closePool();
  });

  test('POST /api/auth/register creates a new user and never exposes password hash', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Jane Doe',
      email: 'jane@example.com',
      password: 'Password123!',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user).toMatchObject({
      name: 'Jane Doe',
      email: 'jane@example.com',
    });
    expect(res.body.data.user.password).toBeUndefined();
  });

  test('POST /api/auth/register rejects duplicate email (case-insensitive)', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Jane Doe',
      email: 'jane@example.com',
      password: 'Password123!',
    });

    const dupRes = await request(app).post('/api/auth/register').send({
      name: 'Jane Clone',
      email: 'JANE@EXAMPLE.COM',
      password: 'Password123!',
    });

    expect(dupRes.status).toBe(409);
    expect(dupRes.body.success).toBe(false);
  });

  test('POST /api/auth/login succeeds with valid credentials', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'John Smith',
      email: 'john@example.com',
      password: 'Password123!',
    });

    const res = await request(app).post('/api/auth/login').send({
      email: 'john@example.com',
      password: 'Password123!',
    });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.email).toBe('john@example.com');
    expect(res.body.data.user.password).toBeUndefined();
  });

  test('POST /api/auth/login rejects invalid password or unknown email', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'John Smith',
      email: 'john@example.com',
      password: 'Password123!',
    });

    const wrongPass = await request(app).post('/api/auth/login').send({
      email: 'john@example.com',
      password: 'WrongPassword!',
    });
    expect(wrongPass.status).toBe(401);
    expect(wrongPass.body.success).toBe(false);

    const unknownUser = await request(app).post('/api/auth/login').send({
      email: 'nobody@example.com',
      password: 'Password123!',
    });
    expect(unknownUser.status).toBe(401);
    expect(unknownUser.body.success).toBe(false);
  });

  test('GET /api/auth/me returns authenticated user and rejects invalid tokens', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      name: 'Alex Morgan',
      email: 'alex@example.com',
      password: 'Password123!',
    });

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${reg.body.data.token}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.email).toBe('alex@example.com');
    expect(meRes.body.data.user.password).toBeUndefined();

    const badRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer invalid.jwt.token');
    expect(badRes.status).toBe(401);
  });
});
