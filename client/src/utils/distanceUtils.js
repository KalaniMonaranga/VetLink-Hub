export function formatDistanceKm(distanceKm) {
  if (typeof distanceKm !== 'number' || Number.isNaN(distanceKm)) {
    return null;
  }
  return `${distanceKm} km away`;
}

export const RADIUS_OPTIONS_KM = [5, 10, 25, 50, 100];

export const DEFAULT_RADIUS_KM = 25;
