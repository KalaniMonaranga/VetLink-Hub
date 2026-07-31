import { asyncHandler } from '../../core/asyncHandler.js';
import { ApiResponse } from '../../core/ApiResponse.js';
import {
  getDashboardSummary,
  getUserGrowth,
  getAppointmentAnalytics,
  getEmergencyAnalytics,
  getMedicalAnalytics,
  getMarketplaceAnalytics,
  getVerificationAnalytics,
  getRecentActivity,
  getTrends,
} from './adminAnalytics.service.js';

const withMeta = (data, appliedFilters) => ({
  ...data,
  generatedAt: new Date().toISOString(),
  appliedFilters,
});

export const summary = asyncHandler(async (req, res) => {
  const data = await getDashboardSummary();
  new ApiResponse(200, withMeta(data, {}), 'Dashboard summary retrieved').send(res);
});

export const userGrowth = asyncHandler(async (req, res) => {
  const series = await getUserGrowth(req.parsedAnalyticsQuery);
  new ApiResponse(200, withMeta({ series }, req.parsedAnalyticsQuery), 'User growth retrieved').send(res);
});

export const appointments = asyncHandler(async (req, res) => {
  const data = await getAppointmentAnalytics(req.parsedAnalyticsQuery);
  new ApiResponse(200, withMeta(data, req.parsedAnalyticsQuery), 'Appointment analytics retrieved').send(res);
});

export const emergencies = asyncHandler(async (req, res) => {
  const data = await getEmergencyAnalytics(req.parsedAnalyticsQuery);
  new ApiResponse(200, withMeta(data, req.parsedAnalyticsQuery), 'Emergency analytics retrieved').send(res);
});

export const medical = asyncHandler(async (req, res) => {
  const data = await getMedicalAnalytics(req.parsedAnalyticsQuery);
  new ApiResponse(200, withMeta(data, req.parsedAnalyticsQuery), 'Medical analytics retrieved').send(res);
});

export const marketplace = asyncHandler(async (req, res) => {
  const data = await getMarketplaceAnalytics();
  new ApiResponse(200, withMeta(data, {}), 'Marketplace analytics retrieved').send(res);
});

export const verifications = asyncHandler(async (req, res) => {
  const data = await getVerificationAnalytics();
  new ApiResponse(200, withMeta(data, {}), 'Verification analytics retrieved').send(res);
});

export const recentActivity = asyncHandler(async (req, res) => {
  const items = await getRecentActivity(req.parsedLimit);
  new ApiResponse(200, withMeta({ items }, { limit: req.parsedLimit }), 'Recent activity retrieved').send(res);
});

export const trends = asyncHandler(async (req, res) => {
  const series = await getTrends(req.parsedAnalyticsQuery);
  new ApiResponse(200, withMeta({ series }, req.parsedAnalyticsQuery), 'Trends retrieved').send(res);
});
