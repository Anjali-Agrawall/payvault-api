const logger = require('../utils/logger');

// Simulate realistic payment processing
const FAILURE_SCENARIOS = [
  { reason: 'Insufficient funds at beneficiary bank', probability: 0.04 },
  { reason: 'Transaction declined by bank',           probability: 0.03 },
  { reason: 'Network timeout',                        probability: 0.02 },
  { reason: 'Invalid account details',                probability: 0.01 },
];

const PENDING_PROBABILITY = 0.05;

/**
 * Simulates a realistic payment processing pipeline.
 * Returns { status, failureReason, processedAt, processingTimeMs }
 */
const processPayment = async ({ amount, currency, recipient }) => {
  // Simulate processing delay (200ms - 1200ms like a real gateway)
  const processingTimeMs = Math.floor(Math.random() * 1000) + 200;
  await new Promise(resolve => setTimeout(resolve, processingTimeMs));

  // Check for pending
  if (Math.random() < PENDING_PROBABILITY) {
    logger.info(`Payment to ${recipient} is PENDING — processing time: ${processingTimeMs}ms`);
    return { status: 'pending', failureReason: null, processedAt: new Date(), processingTimeMs };
  }

  // Check for failures
  let cumulativeProbability = 0;
  for (const scenario of FAILURE_SCENARIOS) {
    cumulativeProbability += scenario.probability;
    if (Math.random() < cumulativeProbability) {
      logger.warn(`Payment FAILED: ${scenario.reason}`);
      return { status: 'failed', failureReason: scenario.reason, processedAt: new Date(), processingTimeMs };
    }
  }

  // Success
  logger.info(`Payment to ${recipient} SUCCESS — ₹${amount} ${currency} in ${processingTimeMs}ms`);
  return { status: 'success', failureReason: null, processedAt: new Date(), processingTimeMs };
};

module.exports = { processPayment };
