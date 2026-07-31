import { Counter } from '../models/counter.model.js';

export const generateBusinessId = async (counterKey, prefix, padLength = 6) => {
  const counter = await Counter.findOneAndUpdate(
    { _id: counterKey },
    { $inc: { sequenceValue: 1 } },
    { new: true, upsert: true }
  );

  return `${prefix}-${String(counter.sequenceValue).padStart(padLength, '0')}`;
};
