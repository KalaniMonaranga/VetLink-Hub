export function formatAvailabilityLabel(availabilityStatus) {
  return availabilityStatus === 'available' ? 'Available' : 'Unavailable';
}

export const LOCATION_VISIBILITY_OPTIONS = [
  { value: 'exact', label: 'Exact location', description: 'Show your precise business location on the map.' },
  {
    value: 'approximate',
    label: 'Approximate area',
    description: 'Show only a general area, not your exact address. Recommended for home-based providers.',
  },
  { value: 'hidden', label: 'Hidden', description: 'Do not display any map location publicly.' },
];

export function formatStartingPrice(serviceListings) {
  const amounts = (serviceListings || [])
    .map((listing) => listing.price?.amount)
    .filter((amount) => typeof amount === 'number');

  if (amounts.length === 0) return null;

  const currency = serviceListings.find((listing) => listing.price?.amount !== undefined)?.price?.currency || 'LKR';
  return `Starting from ${currency} ${Math.min(...amounts)}`;
}
