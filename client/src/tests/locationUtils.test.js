import { describe, it, expect } from 'vitest';
import {
  isValidLatitude,
  isValidLongitude,
  toGeoJsonPoint,
  fromGeoJsonPoint,
} from '../utils/locationUtils';

describe('isValidLatitude', () => {
  it('accepts valid latitudes', () => {
    expect(isValidLatitude(7.8731)).toBe(true);
    expect(isValidLatitude(-90)).toBe(true);
    expect(isValidLatitude(90)).toBe(true);
    expect(isValidLatitude('7.8731')).toBe(true);
  });

  it('rejects missing, text, NaN, and out-of-range latitudes', () => {
    expect(isValidLatitude(undefined)).toBe(false);
    expect(isValidLatitude(null)).toBe(false);
    expect(isValidLatitude('')).toBe(false);
    expect(isValidLatitude('not a number')).toBe(false);
    expect(isValidLatitude(NaN)).toBe(false);
    expect(isValidLatitude(-90.1)).toBe(false);
    expect(isValidLatitude(90.1)).toBe(false);
  });
});

describe('isValidLongitude', () => {
  it('accepts valid longitudes', () => {
    expect(isValidLongitude(80.7718)).toBe(true);
    expect(isValidLongitude(-180)).toBe(true);
    expect(isValidLongitude(180)).toBe(true);
  });

  it('rejects missing, text, NaN, and out-of-range longitudes', () => {
    expect(isValidLongitude(undefined)).toBe(false);
    expect(isValidLongitude('abc')).toBe(false);
    expect(isValidLongitude(NaN)).toBe(false);
    expect(isValidLongitude(-180.1)).toBe(false);
    expect(isValidLongitude(180.1)).toBe(false);
  });
});

describe('toGeoJsonPoint', () => {
  it('returns [longitude, latitude] order', () => {
    const point = toGeoJsonPoint(7.0873, 79.9933);
    expect(point).toEqual({ type: 'Point', coordinates: [79.9933, 7.0873] });
  });

  it('does not reverse coordinates', () => {
    const point = toGeoJsonPoint(7.0873, 79.9933);
    expect(point.coordinates[0]).toBe(79.9933);
    expect(point.coordinates[1]).toBe(7.0873);
  });

  it('throws for invalid latitude or longitude', () => {
    expect(() => toGeoJsonPoint(200, 79.9933)).toThrow();
    expect(() => toGeoJsonPoint(7.0873, 200)).toThrow();
    expect(() => toGeoJsonPoint('x', 79.9933)).toThrow();
    expect(() => toGeoJsonPoint(undefined, undefined)).toThrow();
  });
});

describe('fromGeoJsonPoint', () => {
  it('converts a valid GeoJSON point back to latitude/longitude', () => {
    const result = fromGeoJsonPoint({ type: 'Point', coordinates: [79.9933, 7.0873] });
    expect(result).toEqual({ latitude: 7.0873, longitude: 79.9933 });
  });

  it('returns null for missing, malformed, or wrong-type input', () => {
    expect(fromGeoJsonPoint(null)).toBeNull();
    expect(fromGeoJsonPoint(undefined)).toBeNull();
    expect(fromGeoJsonPoint({ type: 'Polygon', coordinates: [] })).toBeNull();
    expect(fromGeoJsonPoint({ type: 'Point', coordinates: [] })).toBeNull();
    expect(fromGeoJsonPoint({ type: 'Point', coordinates: [200, 200] })).toBeNull();
  });
});
