const FORMULA_PREFIX_CHARS = ['=', '+', '-', '@'];

const escapeCsvValue = (value) => {
  if (value === null || value === undefined) {
    return '';
  }

  let stringValue;

  if (value instanceof Date) {
    stringValue = value.toISOString();
  } else if (typeof value === 'object') {
    stringValue = JSON.stringify(value);
  } else {
    stringValue = String(value);
  }

  if (FORMULA_PREFIX_CHARS.includes(stringValue[0])) {
    stringValue = `'${stringValue}`;
  }

  const needsQuoting = /[",\n\r]/.test(stringValue);

  if (needsQuoting) {
    stringValue = `"${stringValue.replace(/"/g, '""')}"`;
  }

  return stringValue;
};

export const convertReportToCsv = (rows) => {
  if (!Array.isArray(rows) || rows.length === 0) {
    return '';
  }

  const headerSet = new Set();
  rows.forEach((row) => Object.keys(row).forEach((key) => headerSet.add(key)));
  const headers = [...headerSet];

  const lines = [headers.map(escapeCsvValue).join(',')];

  rows.forEach((row) => {
    lines.push(headers.map((header) => escapeCsvValue(row[header])).join(','));
  });

  return lines.join('\r\n');
};
