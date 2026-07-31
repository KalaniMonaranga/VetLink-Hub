const LOG_LEVELS = { error: 0, warn: 1, info: 2, debug: 3 };

const getCurrentLevel = () => {
  const nodeEnv = process.env.NODE_ENV || 'development';
  if (nodeEnv === 'test') return 'error';
  if (nodeEnv === 'production') return process.env.LOG_LEVEL || 'info';
  return process.env.LOG_LEVEL || 'debug';
};

const SENSITIVE_KEY_PATTERN =
  /password|passwordhash|refreshtoken|accesstoken|^token$|authorization|cookie|apikey|apisecret|mongodburi|jwtaccesssecret|jwtrefreshsecret|contenthash|clinicalnotes|dosetext|instructions|items|diagnoses/i;

const redact = (value, depth = 0) => {
  if (depth > 4 || value === null || value === undefined) return value;

  if (Array.isArray(value)) {
    return value.slice(0, 20).map((item) => redact(item, depth + 1));
  }

  if (typeof value === 'object' && !(value instanceof Date)) {
    const result = {};
    for (const [key, val] of Object.entries(value)) {
      result[key] = SENSITIVE_KEY_PATTERN.test(key) ? '[REDACTED]' : redact(val, depth + 1);
    }
    return result;
  }

  return value;
};

const write = (level, message, meta = {}) => {
  const currentLevel = getCurrentLevel();
  if (LOG_LEVELS[level] > LOG_LEVELS[currentLevel]) {
    return;
  }

  const entry = {
    timestamp: new Date().toISOString(),
    level,
    message,
    ...redact(meta),
  };

  const nodeEnv = process.env.NODE_ENV || 'development';

  if (nodeEnv === 'production') {
    const line = JSON.stringify(entry);
    if (level === 'error') process.stderr.write(`${line}\n`);
    else process.stdout.write(`${line}\n`);
  } else {
    const { timestamp, level: lvl, message: msg, ...rest } = entry;
    const restStr = Object.keys(rest).length > 0 ? ` ${JSON.stringify(rest)}` : '';
    const line = `[${timestamp}] ${lvl.toUpperCase()} ${msg}${restStr}`;
    if (level === 'error') console.error(line);
    else if (level === 'warn') console.warn(line);
    else console.log(line);
  }
};

export const logger = {
  error: (message, meta) => write('error', message, meta),
  warn: (message, meta) => write('warn', message, meta),
  info: (message, meta) => write('info', message, meta),
  debug: (message, meta) => write('debug', message, meta),
};
