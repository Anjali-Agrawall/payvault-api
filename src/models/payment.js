const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');

const paymentSchema = new mongoose.Schema({
  userId:         { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  amount:         { type: Number, required: true },
  currency:       { type: String, default: 'INR', uppercase: true },
  description:    { type: String, default: 'Payment' },
  recipient:      { type: String, default: 'Unknown' },
  status:         { type: String, enum: ['success', 'failed', 'pending'], default: 'pending' },
  transactionRef: { type: String, unique: true },
  failureReason:  { type: String },
  processedAt:    { type: Date },
}, { timestamps: true });

// Auto-generate transaction ref
paymentSchema.pre('save', function (next) {
  if (!this.transactionRef) {
    this.transactionRef = `TXN-${Date.now()}-${uuidv4().slice(0, 8).toUpperCase()}`;
  }
  next();
});

module.exports = mongoose.model('Payment', paymentSchema);
