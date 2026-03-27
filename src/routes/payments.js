const router = require('express').Router();
const { authenticate, isAdmin } = require('../middleware/authMiddleware');
const {
  getProfile, createPayment, getHistory,
  getPaymentById, addBalance, adminGetUsers, adminGetPayments,
} = require('../controllers/paymentController');

// All routes require JWT
router.use(authenticate);

/**
 * @swagger
 * tags:
 *   name: Payments
 *   description: Payment endpoints (all require JWT)
 */

/**
 * @swagger
 * /payments/me:
 *   get:
 *     summary: Get logged-in user profile and balance
 *     tags: [Payments]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200: { description: User profile }
 */
router.get('/me', getProfile);

/**
 * @swagger
 * /payments:
 *   post:
 *     summary: Create a new payment
 *     tags: [Payments]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [amount]
 *             properties:
 *               amount: { type: number, example: 499.99 }
 *               currency: { type: string, example: "INR" }
 *               description: { type: string, example: "Netflix subscription" }
 *               recipient: { type: string, example: "Netflix India" }
 *     responses:
 *       201: { description: Payment processed }
 *       402: { description: Insufficient balance }
 */
router.post('/', createPayment);

/**
 * @swagger
 * /payments/add-balance:
 *   post:
 *     summary: Add money to balance (top-up)
 *     tags: [Payments]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [amount]
 *             properties:
 *               amount: { type: number, example: 1000 }
 *     responses:
 *       200: { description: Balance updated }
 */
router.post('/add-balance', addBalance);

/**
 * @swagger
 * /payments/history:
 *   get:
 *     summary: Get paginated payment history with stats
 *     tags: [Payments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 10 }
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [success, failed, pending] }
 *     responses:
 *       200: { description: Payment history }
 */
router.get('/history', getHistory);

/**
 * @swagger
 * /payments/{id}:
 *   get:
 *     summary: Get a single payment by ID
 *     tags: [Payments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Payment details }
 *       404: { description: Payment not found }
 */
router.get('/:id', getPaymentById);

// ── Admin routes ─────────────────────────────────────────
/**
 * @swagger
 * /payments/admin/users:
 *   get:
 *     summary: "[Admin] Get all users"
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 */
router.get('/admin/users',    isAdmin, adminGetUsers);

/**
 * @swagger
 * /payments/admin/payments:
 *   get:
 *     summary: "[Admin] Get all payments with revenue stats"
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 */
router.get('/admin/payments', isAdmin, adminGetPayments);

module.exports = router;
