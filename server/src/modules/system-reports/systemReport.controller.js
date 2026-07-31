import { asyncHandler } from '../../core/asyncHandler.js';
import { ApiResponse } from '../../core/ApiResponse.js';
import { generateReport, listReports, getReportById, getReportForExport } from './systemReport.service.js';
import { convertReportToCsv } from '../../shared/helpers/convertReportToCsv.js';

const buildRequestContext = (req) => ({
  requestId: req.requestId,
  method: req.method,
  route: req.originalUrl,
  ipAddress: req.ip,
  userAgent: req.headers['user-agent'],
});

export const generate = asyncHandler(async (req, res) => {
  const report = await generateReport(req.user, buildRequestContext(req), req.sanitizedBody);

  if (report.format === 'csv') {
    const csv = convertReportToCsv(report.summary?.rows || []);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="vetlink-report-${report.reportId}.csv"`);
    return res.status(201).send(csv);
  }

  new ApiResponse(201, { report }, 'Report generated').send(res);
});

export const list = asyncHandler(async (req, res) => {
  const result = await listReports(req.parsedQuery);
  new ApiResponse(200, result, 'Reports retrieved').send(res);
});

export const getById = asyncHandler(async (req, res) => {
  const report = await getReportById(req.params.reportId);
  new ApiResponse(200, { report }, 'Report retrieved').send(res);
});

export const exportReport = asyncHandler(async (req, res) => {
  const report = await getReportForExport(req.user, buildRequestContext(req), req.params.reportId);

  if (report.format === 'csv') {
    const csv = convertReportToCsv(report.summary?.rows || []);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="vetlink-report-${report.reportId}.csv"`);
    return res.status(200).send(csv);
  }

  res.setHeader('Content-Type', 'application/json');
  new ApiResponse(200, { report }, 'Report exported').send(res);
});
