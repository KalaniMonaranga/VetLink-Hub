import crypto from 'node:crypto';

const stableStringify = (value) => {
  if (value instanceof Date) {
    return JSON.stringify(value.toISOString());
  }

  if (value && typeof value === 'object' && typeof value.toHexString === 'function') {
    return JSON.stringify(value.toHexString());
  }

  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(',')}]`;
  }

  if (value && typeof value === 'object') {
    const sortedKeys = Object.keys(value).sort();
    return `{${sortedKeys
      .map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`)
      .join(',')}}`;
  }

  return JSON.stringify(value ?? null);
};

export const createRecordHash = (payload) => {
  const stablePayload = stableStringify(payload);
  return crypto.createHash('sha256').update(stablePayload).digest('hex');
};
