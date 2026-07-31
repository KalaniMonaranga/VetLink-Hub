import { ApiError } from '../../core/ApiError.js';
import { REPORT_TYPE_VALUES, REPORT_FORMAT_VALUES, REPORT_INTERVAL_VALUES } from '../../shared/constants/reportTypes.js';
import { REPORT_STATUS_VALUES } from '../../shared/constants/reportStatuses.js';

const MAX_RANGE_DAYS = 366;
const REPORT_ID_REGEX = /^RPT-\d{6}$/;

export const validateGenerateReportInput = (req, res, next) => {
  const body = req.body || {};
  const errors = [];

  if (Object.keys(body).length === 0) {
    return next(ApiError.badRequest('Request body cannot be empty'));
  }

  if (!body.reportType || !REPORT_TYPE_VALUES.includes(body.reportType)) {
    errors.push(`reportType must be one of: ${REPORT_TYPE_VALUES.join(', ')}`);
  }

  if (body.format !== undefined && !REPORT_FORMAT_VALUES.includes(body.format)) {
    errors.push(`format must be one of: ${REPORT_FORMAT_VALUES.join(', ')}`);
  }

  if (body.interval !== undefined && !REPORT_INTERVAL_VALUES.includes(body.interval)) {
    errors.push(`interval must be one of: ${REPORT_INTERVAL_VALUES.join(', ')}`);
  }

  let start;
  let end;

  if (body.startDate !== undefined) {
    start = new Date(body.startDate);
    if (Number.isNaN(start.getTime())) errors.push('startDate must be a valid date');
  }

  if (body.endDate !== undefined) {
    end = new Date(body.endDate);
    if (Number.isNaN(end.getTime())) errors.push('endDate must be a valid date');
  }

  if (start && end) {
    if (end < start) {
      errors.push('endDate must be on or after startDate');
    } else {
      const rangeDays = (end.getTime() - start.getTime()) / (24 * 60 * 60 * 1000);
      if (rangeDays > MAX_RANGE_DAYS) {
        errors.push(`The maximum report date range is ${MAX_RANGE_DAYS} days`);
      }
    }
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest('Report generation validation failed', errors));
  }

  req.sanitizedBody = {
    reportType: body.reportType,
    format: body.format || 'json',
    startDate: body.startDate,
    endDate: body.endDate,
    interval: body.interval || 'day',
    filters: body.filters,
  };

  next();
};

export const validateReportListQuery = (req, res, next) => {
  const { page, limit, reportType, format, status, startDate, endDate } = req.query;
  const errors = [];

  const parsedPage = page !== undefined ? Number(page) : 1;
  const parsedLimit = limit !== undefined ? Number(limit) : 25;

  if (!Number.isInteger(parsedPage) || parsedPage < 1) errors.push('page must be a positive integer');
  if (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > 100) {
    errors.push('limit must be an integer between 1 and 100');
  }

  if (reportType !== undefined && !REPORT_TYPE_VALUES.includes(reportType)) {
    errors.push(`reportType must be one of: ${REPORT_TYPE_VALUES.join(', ')}`);
  }

  if (format !== undefined && !REPORT_FORMAT_VALUES.includes(format)) {
    errors.push(`format must be one of: ${REPORT_FORMAT_VALUES.join(', ')}`);
  }

  if (status !== undefined && !REPORT_STATUS_VALUES.includes(status)) {
    errors.push(`status must be one of: ${REPORT_STATUS_VALUES.join(', ')}`);
  }

  if (startDate !== undefined && Number.isNaN(new Date(startDate).getTime())) {
    errors.push('startDate must be a valid date');
  }

  if (endDate !== undefined && Number.isNaN(new Date(endDate).getTime())) {
    errors.push('endDate must be a valid date');
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest('Report query validation failed', errors));
  }

  req.parsedQuery = { page: parsedPage, limit: parsedLimit, reportType, format, status, startDate, endDate };
  next();
};

export const validateReportIdParam = (req, res, next) => {
  const { reportId } = req.params;

  if (!reportId || !REPORT_ID_REGEX.test(reportId)) {
    return next(ApiError.badRequest('A valid reportId is required (format: RPT-000000)'));
  }

  next();
};
