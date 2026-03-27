const request  = require('supertest');
const mongoose = require('mongoose');
const app      = require('../index');

let accessToken;
let paymentId;

beforeAll(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  // Login to get token
  const res = await request(app)
    .post('/auth/login')
    .send({ email: 'testuser123@test.com', password: 'testpass123' });
  accessToken = res.body.accessToken;
});

afterAll(async () => {
  await mongoose.connection.collection('payments').deleteMany({});
  await mongoose.connection.close();
});

describe('Payments API', () => {

  // ── Add Balance ───────────────────────────────────────
  describe('POST /payments/add-balance', () => {
    it('should add balance successfully', async () => {
      const res = await request(app)
        .post('/payments/add-balance')
        .set('Authorization', 'Bearer ' + accessToken)
        .send({ amount: 5000 });
      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveProperty('newBalance');
      expect(res.body.added).toBe(5000);
    });

    it('should reject negative amount', async () => {
      const res = await request(app)
        .post('/payments/add-balance')
        .set('Authorization', 'Bearer ' + accessToken)
        .send({ amount: -100 });
      expect(res.statusCode).toBe(400);
    });

    it('should reject amount over limit', async () => {
      const res = await request(app)
        .post('/payments/add-balance')
        .set('Authorization', 'Bearer ' + accessToken)
        .send({ amount: 200000 });
      expect(res.statusCode).toBe(400);
    });
  });

  // ── Create Payment ────────────────────────────────────
  describe('POST /payments', () => {
    it('should create a payment', async () => {
      const res = await request(app)
        .post('/payments')
        .set('Authorization', 'Bearer ' + accessToken)
        .send({ amount: 499, currency: 'INR', description: 'Test payment', recipient: 'Test Inc.' });
      expect(res.statusCode).toBe(201);
      expect(res.body).toHaveProperty('payment');
      expect(['success', 'failed', 'pending']).toContain(res.body.payment.status);
      paymentId = res.body.payment._id;
    });

    it('should reject zero amount', async () => {
      const res = await request(app)
        .post('/payments')
        .set('Authorization', 'Bearer ' + accessToken)
        .send({ amount: 0 });
      expect(res.statusCode).toBe(400);
    });

    it('should reject amount over limit', async () => {
      const res = await request(app)
        .post('/payments')
        .set('Authorization', 'Bearer ' + accessToken)
        .send({ amount: 200000 });
      expect(res.statusCode).toBe(400);
    });

    it('should reject unauthenticated request', async () => {
      const res = await request(app)
        .post('/payments')
        .send({ amount: 100 });
      expect(res.statusCode).toBe(401);
    });
  });

  // ── Payment History ───────────────────────────────────
  describe('GET /payments/history', () => {
    it('should return payment history with stats', async () => {
      const res = await request(app)
        .get('/payments/history')
        .set('Authorization', 'Bearer ' + accessToken);
      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveProperty('payments');
      expect(res.body).toHaveProperty('stats');
      expect(res.body).toHaveProperty('pagination');
    });

    it('should support pagination', async () => {
      const res = await request(app)
        .get('/payments/history?page=1&limit=5')
        .set('Authorization', 'Bearer ' + accessToken);
      expect(res.statusCode).toBe(200);
      expect(res.body.payments.length).toBeLessThanOrEqual(5);
    });

    it('should filter by status', async () => {
      const res = await request(app)
        .get('/payments/history?status=success')
        .set('Authorization', 'Bearer ' + accessToken);
      expect(res.statusCode).toBe(200);
      res.body.payments.forEach(p => expect(p.status).toBe('success'));
    });
  });

  // ── Get Payment By ID ─────────────────────────────────
  describe('GET /payments/:id', () => {
    it('should return payment by ID', async () => {
      if (!paymentId) return;
      const res = await request(app)
        .get('/payments/' + paymentId)
        .set('Authorization', 'Bearer ' + accessToken);
      expect(res.statusCode).toBe(200);
      expect(res.body.payment._id).toBe(paymentId);
    });

    it('should reject invalid ID', async () => {
      const res = await request(app)
        .get('/payments/invalidid')
        .set('Authorization', 'Bearer ' + accessToken);
      expect(res.statusCode).toBe(500);
    });
  });

});
