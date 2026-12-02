import { describe, it, expect } from 'vitest';
import {
  calculateHaversineDistanceKm,
  calculateEstimatedTravelMinutes,
  EMERGENCY_ROUTE_DISCLAIMER,
} from '../utils/emergencyRouteUtils';

describe('emergencyRouteUtils', () => {
  it('calculates the Haversine distance between two known coordinates', () => {
    const distance = calculateHaversineDistanceKm(7.0873, 79.9933, 7.084, 79.9696);
    expect(distance).toBeCloseTo(2.64, 1);
  });

  it('returns 0 distance for identical coordinates', () => {
    const distance = calculateHaversineDistanceKm(7.0873, 79.9933, 7.0873, 79.9933);
    expect(distance).toBe(0);
  });

  it('calculates estimated travel minutes from distance and speed', () => {
    expect(calculateEstimatedTravelMinutes(10, 30)).toBe(20);
  });

  it('returns a minimum of 1 minute for a very short non-zero distance', () => {
    expect(calculateEstimatedTravelMinutes(0.01, 30)).toBe(1);
  });

  it('returns 0 minutes for a zero-distance route', () => {
    expect(calculateEstimatedTravelMinutes(0, 30)).toBe(0);
  });

  it('throws for an invalid distance', () => {
    expect(() => calculateEstimatedTravelMinutes(-5, 30)).toThrow(/valid distance/i);
  });

  it('throws for an invalid average speed', () => {
    expect(() => calculateEstimatedTravelMinutes(10, 0)).toThrow(/valid average speed/i);
  });

  it('exposes a disclaimer that does not claim exact routing', () => {
    expect(EMERGENCY_ROUTE_DISCLAIMER).toMatch(/actual road distance/i);
    expect(EMERGENCY_ROUTE_DISCLAIMER.toLowerCase()).not.toContain('exact');
  });
});
