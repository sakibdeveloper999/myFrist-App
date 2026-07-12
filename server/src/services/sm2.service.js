/**
 * SuperMemo-2 (SM-2) Algorithm implementation for spaced repetition.
 * @param {number} quality - Review score from 0 (forgot) to 5 (perfect recall)
 * @param {number} prevRepetitions - Number of times card was successfully reviewed consecutively
 * @param {number} prevInterval - The previous interval (in days)
 * @param {number} prevEaseFactor - The previous ease factor (multiplier)
 * @returns {object} { repetitions, interval, easeFactor, nextReviewAt }
 */
function calculateSM2(quality, prevRepetitions, prevInterval, prevEaseFactor) {
  let repetitions = prevRepetitions;
  let interval = prevInterval;
  let easeFactor = prevEaseFactor;

  // Validate quality (0 - 5)
  const q = Math.max(0, Math.min(5, quality));

  if (q >= 3) {
    // Correct response
    if (repetitions === 0) {
      interval = 1; // 1 day
    } else if (repetitions === 1) {
      interval = 6; // 6 days
    } else {
      interval = Math.round(prevInterval * easeFactor);
    }
    repetitions++;
  } else {
    // Incorrect response
    repetitions = 0;
    interval = 1; // reset to 1 day
  }

  // Adjust Ease Factor (EF' = EF + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)))
  easeFactor = easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  
  // Ease factor cannot fall below 1.3
  if (easeFactor < 1.3) {
    easeFactor = 1.3;
  }

  // Calculate next review timestamp
  const nextReviewAt = new Date();
  nextReviewAt.setDate(nextReviewAt.getDate() + interval);
  // Zero out hours/minutes for day-based testing
  nextReviewAt.setHours(0, 0, 0, 0);

  return {
    repetitions,
    interval,
    easeFactor: parseFloat(easeFactor.toFixed(2)),
    nextReviewAt
  };
}

module.exports = { calculateSM2 };
