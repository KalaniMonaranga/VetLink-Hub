import { vi } from 'vitest';

// A stateful in-memory fake of the Nominatim HTTP wrapper module
// (src/config/nominatim.js). Tests never reach the real public Nominatim
// service — every call returns deterministic fixture data or a simulated
// failure, mirroring the cloudinaryMock.js pattern used for media uploads.
export const nominatimMockState = {
  nextSearchResult: [],
  nextReverseResult: null,
  failNextSearch: false,
  failNextReverse: false,
  searchCallCount: 0,
  reverseCallCount: 0,
};

export const resetNominatimMock = () => {
  nominatimMockState.nextSearchResult = [];
  nominatimMockState.nextReverseResult = null;
  nominatimMockState.failNextSearch = false;
  nominatimMockState.failNextReverse = false;
  nominatimMockState.searchCallCount = 0;
  nominatimMockState.reverseCallCount = 0;
};

vi.mock('../../src/config/nominatim.js', () => ({
  searchAddress: vi.fn(async () => {
    nominatimMockState.searchCallCount += 1;
    if (nominatimMockState.failNextSearch) {
      nominatimMockState.failNextSearch = false;
      const { ApiError } = await import('../../src/core/ApiError.js');
      throw ApiError.internal('The address lookup service is temporarily unavailable. Please try again.');
    }
    return nominatimMockState.nextSearchResult;
  }),
  reverseGeocode: vi.fn(async () => {
    nominatimMockState.reverseCallCount += 1;
    if (nominatimMockState.failNextReverse) {
      nominatimMockState.failNextReverse = false;
      const { ApiError } = await import('../../src/core/ApiError.js');
      throw ApiError.internal('The address lookup service is temporarily unavailable. Please try again.');
    }
    return nominatimMockState.nextReverseResult;
  }),
}));
