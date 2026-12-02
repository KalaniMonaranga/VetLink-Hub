import { describe, it, expect, beforeEach } from 'vitest';
import { getRequestAgent } from '../helpers/requestHelper.js';
import { nominatimMockState } from '../mocks/nominatimMock.js';

describe('Geocoding proxy (Nominatim)', () => {
  beforeEach(() => {
    nominatimMockState.nextSearchResult = [
      {
        place_id: 12345,
        display_name: 'Gampaha, Western Province, Sri Lanka',
        lat: '7.0873',
        lon: '79.9933',
      },
    ];
    nominatimMockState.nextReverseResult = {
      display_name: 'Gampaha, Western Province, Sri Lanka',
      lat: '7.0873',
      lon: '79.9933',
    };
  });

  describe('GET /api/v1/location/search', () => {
    it('returns a normalized, safe result set for a valid address search', async () => {
      const request = await getRequestAgent();
      const res = await request.get('/api/v1/location/search').query({ query: 'Gampaha, Sri Lanka' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.results).toEqual([
        { displayName: 'Gampaha, Western Province, Sri Lanka', latitude: 7.0873, longitude: 79.9933, placeId: 12345 },
      ]);
    });

    it('rejects a missing query', async () => {
      const request = await getRequestAgent();
      const res = await request.get('/api/v1/location/search');

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('rejects an empty query', async () => {
      const request = await getRequestAgent();
      const res = await request.get('/api/v1/location/search').query({ query: '   ' });

      expect(res.status).toBe(400);
    });

    it('caches repeated identical searches instead of calling Nominatim twice', async () => {
      const request = await getRequestAgent();

      await request.get('/api/v1/location/search').query({ query: 'Cache Test City' });
      await request.get('/api/v1/location/search').query({ query: 'Cache Test City' });

      expect(nominatimMockState.searchCallCount).toBe(1);
    });

    it('returns a safe error message and no internal details on upstream failure', async () => {
      nominatimMockState.failNextSearch = true;
      const request = await getRequestAgent();
      const res = await request.get('/api/v1/location/search').query({ query: 'Unreachable Place' });

      expect(res.status).toBe(500);
      expect(res.body.success).toBe(false);
      expect(res.body.message).not.toMatch(/nominatim/i);
      expect(res.body.details).toBeNull();
    });
  });

  describe('GET /api/v1/location/reverse', () => {
    it('returns a normalized result for a valid reverse geocode', async () => {
      const request = await getRequestAgent();
      const res = await request
        .get('/api/v1/location/reverse')
        .query({ latitude: 7.0873, longitude: 79.9933 });

      expect(res.status).toBe(200);
      expect(res.body.data.result).toEqual({
        displayName: 'Gampaha, Western Province, Sri Lanka',
        latitude: 7.0873,
        longitude: 79.9933,
      });
    });

    it('rejects an invalid latitude', async () => {
      const request = await getRequestAgent();
      const res = await request
        .get('/api/v1/location/reverse')
        .query({ latitude: 999, longitude: 79.9933 });

      expect(res.status).toBe(400);
    });

    it('rejects an invalid longitude', async () => {
      const request = await getRequestAgent();
      const res = await request
        .get('/api/v1/location/reverse')
        .query({ latitude: 7.0873, longitude: -200 });

      expect(res.status).toBe(400);
    });

    it('returns a safe error message on upstream provider failure', async () => {
      nominatimMockState.failNextReverse = true;
      const request = await getRequestAgent();
      const res = await request
        .get('/api/v1/location/reverse')
        .query({ latitude: 7.0873, longitude: 79.9933 });

      expect(res.status).toBe(500);
      expect(res.body.success).toBe(false);
    });

    it('caches repeated identical reverse-geocode lookups', async () => {
      const request = await getRequestAgent();

      await request.get('/api/v1/location/reverse').query({ latitude: 6.9271, longitude: 79.8612 });
      await request.get('/api/v1/location/reverse').query({ latitude: 6.9271, longitude: 79.8612 });

      expect(nominatimMockState.reverseCallCount).toBe(1);
    });
  });
});
