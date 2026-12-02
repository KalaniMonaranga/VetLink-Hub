// Fallback photos shown when a listing has no uploaded image yet, so
// browsing the Marketplace never shows an empty "No Image" box. Every URL
// points at a specific, freely licensed Unsplash photo (Unsplash License:
// free for commercial and non-commercial use, no permission or attribution
// required) rather than a scraped/unlicensed source. Real providers'
// uploaded photos (`listing.images`) always take priority over these.
//
// Each entry uses Unsplash's `images.unsplash.com` CDN with size params
// (?auto=format&fit=crop&w=800&q=70) so the served file is small and
// consistently cropped, not the full-resolution original.

const UNSPLASH_BASE_PARAMS = 'auto=format&fit=crop&w=800&q=70';

function unsplashUrl(photoId) {
  return `https://images.unsplash.com/${photoId}?${UNSPLASH_BASE_PARAMS}`;
}

export const SERVICE_CATEGORY_FALLBACK_IMAGES = {
  grooming: unsplashUrl('photo-1516734212186-a967f81ad0d7'), // dog getting groomed
  boarding: unsplashUrl('photo-1601758228041-f3b2795255f1'), // cozy kennel/boarding
  daycare: unsplashUrl('photo-1601758174114-e711c0cbaa69'), // dogs playing together
  training: unsplashUrl('photo-1568572933382-74d440642117'), // dog training session
  pet_sitting: unsplashUrl('photo-1548199973-03cce0bbc87b'), // person with cat
  caretaker: unsplashUrl('photo-1601979031925-424e53b6caaa'), // caretaker with dog
  pet_transport: unsplashUrl('photo-1543466835-00a7907e9de1'), // dog in car
  pet_store: unsplashUrl('photo-1601758003122-53c40e686a19'), // pet store shelves
  adoption_support: unsplashUrl('photo-1450778869180-41d0601e046e'), // shelter dog
  other: unsplashUrl('photo-1591160690555-5debfba289f0'), // generic pet care
};

export const SPECIES_FALLBACK_IMAGES = {
  dog: unsplashUrl('photo-1543466835-00a7907e9de1'),
  cat: unsplashUrl('photo-1514888286974-6c03e2ca1dba'),
  bird: unsplashUrl('photo-1522858547137-f1dcec554f55'),
  rabbit: unsplashUrl('photo-1585110396000-c9ffd4e4b308'),
  other: unsplashUrl('photo-1450778869180-41d0601e046e'),
};

// Callers read these maps directly (with an `onError` handler that swaps
// to the fallback if a provider-supplied URL turns out not to be a valid
// image — e.g. a link to a webpage instead of an image file) rather than
// through a helper, since the fallback can only be decided after the real
// photo has actually failed to load, not just from `listing.images` being
// present.
