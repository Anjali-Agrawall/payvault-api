const request = require('supertest');
const mongoose = require('mongoose');
const app      = require('../index');

// Use a separate test DB
beforeAll(async () => {
  await mongoose.connect(process.env.MONGO_URI);
});

afterAll(async () => {
  // Clean up test users
  await mongoose.connection.collection('users').deleteMany({ email: /testuser/ });
  await mongoose.connection.close();
});

describe('Auth API', () => {

  const testUser = {
    name:     'Test User',
    email:    'testuser123@test.com',
    password: 'testpass123',
  };

  let accessToken;
  let refreshToken;

  // ── Register ──────────────────────────────────────────
  describe('POST /auth/register', () => {
    it('should register a new user', async () => {
      const res = await request(app)
        .post('/auth/register')
        .send(testUser);
      expect(res.statusCode).toBe(201);
      expect(res.body).toHaveProperty('accessToken');
      expect(res.body).toHaveProperty('refreshToken');
      expect(res.body.user.email).toBe(testUser.email);
    });

    it('should reject duplicate email', async () => {
      const res = await request(app)
        .post('/auth/register')
        .send(testUser);
      expect(res.statusCode).toBe(409);
    });

    it('should reject short password', async () => {
      const res = await request(app)
        .post('/auth/register')
        .send({ ...testUser, email: 'other@test.com', password: '123' });
      expect(res.statusCode).toBe(400);
    });

    it('should reject missing fields', async () => {
      const res = await request(app)
        .post('/auth/register')
        .send({ email: 'test@test.com' });
      expect(res.statusCode).toBe(400);
    });
  });

  // ── Login ─────────────────────────────────────────────
  describe('POST /auth/login', () => {
    it('should login with correct credentials', async () => {
      const res = await request(app)
        .post('/auth/login')
        .send({ email: testUser.email, password: testUser.password });
      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveProperty('accessToken');
      expect(res.body).toHaveProperty('refreshToken');
      accessToken  = res.body.accessToken;
      refreshToken = res.body.refreshToken;
    });

    it('should reject wrong password', async () => {
      const res = await request(app)
        .post('/auth/login')
        .send({ email: testUser.email, password: 'wrongpassword' });
      expect(res.statusCode).toBe(401);
    });

    it('should reject non-existent email', async () => {
      const res = await request(app)
        .post('/auth/login')
        .send({ email: 'nobody@test.com', password: 'test123' });
      expect(res.statusCode).toBe(401);
    });
  });

  // ── Refresh Token ─────────────────────────────────────
  describe('POST /auth/refresh', () => {
    it('should issue new tokens with valid refresh token', async () => {
      const res = await request(app)
        .post('/auth/refresh')
        .send({ refreshToken });
      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveProperty('accessToken');
    });

    it('should reject invalid refresh token', async () => {
      const res = await request(app)
        .post('/auth/refresh')
        .send({ refreshToken: 'invalidtoken' });
      expect(res.statusCode).toBe(403);
    });
  });

  // ── Protected route ───────────────────────────────────
  describe('GET /payments/me', () => {
    it('should return profile with valid token', async () => {
      const res = await request(app)
        .get('/payments/me')
        .set('Authorization', 'Bearer ' + accessToken);
      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveProperty('balance');
    });

    it('should reject request without token', async () => {
      const res = await request(app).get('/payments/me');
      expect(res.statusCode).toBe(401);
    });
  });

});
