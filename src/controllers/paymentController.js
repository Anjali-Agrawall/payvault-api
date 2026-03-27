const User             = require('../models/user');
const Payment          = require('../models/payment');
const { processPayment } = require('../services/paymentSimulator');
const { sendPaymentEmail } = require('../utils/email');
const logger           = require('../utils/logger');

const getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found.' });
    res.json(user);
  } catch (err) { next(err); }
};

const createPayment = async (req, res, next) => {
  try {
    const { amount, currency, description, recipient } = req.body;
    if (!amount || isNaN(amount) || parseFloat(amount) <= 0)
      return res.status(400).json({ error: 'Valid positive amount is required.' });
    if (parseFloat(amount) > 100000)
      return res.status(400).json({ error: 'Maximum transaction limit is ₹1,00,000.' });

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found.' });
    if (user.balance < parseFloat(amount))
      return res.status(402).json({ error: 'Insufficient balance.', balance: user.balance });

    // Create payment record
    const payment = await Payment.create({
      userId: user._id, amount: parseFloat(amount),
      currency: currency || 'INR', description, recipient,
      status: 'pending',
    });

    // Process through simulator
    const result = await processPayment({ amount, currency, recipient });
    payment.status      = result.status;
    payment.failureReason = result.failureReason;
    payment.processedAt   = result.processedAt;
    await payment.save();

    // Deduct balance only on success
    if (result.status === 'success') {
      user.balance = parseFloat((user.balance - parseFloat(amount)).toFixed(2));
      await user.save({ validateBeforeSave: false });
    }

    // Send email notification (non-blocking)
    sendPaymentEmail({ to: user.email, name: user.name, amount, currency: currency || 'INR',
      status: result.status, transactionRef: payment.transactionRef });

    logger.info('Payment ' + result.status + ' for user ' + user.email + ' amount ' + amount);

    res.status(201).json({
      message: 'Payment ' + result.status + '!',
      payment,
      remainingBalance: user.balance,
      processingTimeMs: result.processingTimeMs,
    });
  } catch (err) { next(err); }
};

const getHistory = async (req, res, next) => {
  try {
    const page   = parseInt(req.query.page)   || 1;
    const limit  = parseInt(req.query.limit)  || 10;
    const status = req.query.status;
    const filter = { userId: req.user.id };
    if (status) filter.status = status;

    const [payments, total] = await Promise.all([
      Payment.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
      Payment.countDocuments(filter),
    ]);

    // Stats
    const allPayments = await Payment.find({ userId: req.user.id });
    const successful  = allPayments.filter(p => p.status === 'success');
    const totalSpent  = successful.reduce((s, p) => s + p.amount, 0);
    const stats = {
      total: allPayments.length,
      successful: successful.length,
      failed:  allPayments.filter(p => p.status === 'failed').length,
      pending: allPayments.filter(p => p.status === 'pending').length,
      totalSpent: parseFloat(totalSpent.toFixed(2)),
    };

    res.json({ payments, stats,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit),
        hasNext: page * limit < total, hasPrev: page > 1 } });
  } catch (err) { next(err); }
};

const getPaymentById = async (req, res, next) => {
  try {
    const payment = await Payment.findById(req.params.id);
    if (!payment) return res.status(404).json({ error: 'Payment not found.' });
    if (payment.userId.toString() !== req.user.id)
      return res.status(403).json({ error: 'Access denied.' });
    res.json({ payment });
  } catch (err) { next(err); }
};

const addBalance = async (req, res, next) => {
  try {
    const { amount } = req.body;
    if (!amount || parseFloat(amount) <= 0)
      return res.status(400).json({ error: 'Valid positive amount required.' });
    if (parseFloat(amount) > 100000)
      return res.status(400).json({ error: 'Maximum top-up is ₹1,00,000 at once.' });

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found.' });

    const added      = parseFloat(parseFloat(amount).toFixed(2));
    user.balance     = parseFloat((user.balance + added).toFixed(2));
    await user.save({ validateBeforeSave: false });

    res.json({ message: added + ' added to your balance!', added, newBalance: user.balance });
  } catch (err) { next(err); }
};

// Admin: get all users
const adminGetUsers = async (req, res, next) => {
  try {
    const users = await User.find().select('-password -refreshToken').sort({ createdAt: -1 });
    res.json({ users, total: users.length });
  } catch (err) { next(err); }
};

// Admin: get all payments
const adminGetPayments = async (req, res, next) => {
  try {
    const page  = parseInt(req.query.page)  || 1;
    const limit = parseInt(req.query.limit) || 20;
    const [payments, total] = await Promise.all([
      Payment.find().populate('userId', 'name email').sort({ createdAt: -1 })
        .skip((page - 1) * limit).limit(limit),
      Payment.countDocuments(),
    ]);
    const totalRevenue = await Payment.aggregate([
      { $match: { status: 'success' } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);
    res.json({ payments, total, totalRevenue: totalRevenue[0]?.total || 0,
      pagination: { page, limit, totalPages: Math.ceil(total / limit) } });
  } catch (err) { next(err); }
};

module.exports = { getProfile, createPayment, getHistory, getPaymentById, addBalance, adminGetUsers, adminGetPayments };
