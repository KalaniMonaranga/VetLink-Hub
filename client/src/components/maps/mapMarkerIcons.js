import L from 'leaflet';

// Leaflet markers need raw HTML, not React elements, so each glyph is a
// small hand-written inline SVG path rather than a lucide-react component.
const GLYPHS = {
  // Clinics: a medical cross, universally recognizable as "veterinary/hospital".
  clinic:
    '<path d="M12 3v18M3 12h18" stroke="white" stroke-width="3.2" stroke-linecap="round"/>',
  // Providers, one glyph per providerType so the badge itself hints at the
  // kind of business without needing to open the popup first.
  grooming:
    '<path d="M6 6l12 12M18 6L6 18" stroke="white" stroke-width="2.2" stroke-linecap="round"/><circle cx="6" cy="6" r="2.4" fill="white"/><circle cx="18" cy="6" r="2.4" fill="white"/>',
  boarding:
    '<path d="M4 11l8-6 8 6" stroke="white" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 10.5V19h12v-8.5" stroke="white" stroke-width="2.2" fill="none" stroke-linejoin="round"/>',
  daycare:
    '<circle cx="12" cy="12" r="6.5" stroke="white" stroke-width="2.2" fill="none"/><path d="M12 8.2v3.8l2.6 2.6" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
  trainer:
    '<circle cx="12" cy="7.5" r="2.6" fill="white"/><path d="M6 19c0-3.6 2.8-6 6-6s6 2.4 6 6" stroke="white" stroke-width="2.2" fill="none" stroke-linecap="round"/>',
  transport:
    '<rect x="3.5" y="9" width="12" height="6.5" rx="1.2" stroke="white" stroke-width="2" fill="none"/><path d="M15.5 11h2.6L20.5 14v1.5h-5V11z" stroke="white" stroke-width="2" fill="none" stroke-linejoin="round"/><circle cx="7.5" cy="17" r="1.6" fill="white"/><circle cx="16.5" cy="17" r="1.6" fill="white"/>',
  pet_store:
    '<path d="M4 9.5l1-4h14l1 4" stroke="white" stroke-width="2" fill="none" stroke-linejoin="round"/><path d="M4 9.5h16v8.5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V9.5z" stroke="white" stroke-width="2" fill="none" stroke-linejoin="round"/><path d="M9 12.5a3 3 0 0 0 6 0" stroke="white" stroke-width="2" fill="none" stroke-linecap="round"/>',
  adoption_center:
    '<path d="M12 19s-6.5-4-6.5-8.6C5.5 7.7 7.4 6 9.5 6c1.2 0 2 .5 2.5 1.3C12.5 6.5 13.3 6 14.5 6c2.1 0 4 1.7 4 4.4C18.5 15 12 19 12 19z" fill="white"/>',
  caretaker:
    '<path d="M8.5 7.5a1.8 1.8 0 1 1 0 0" stroke="white" stroke-width="2" fill="none"/><circle cx="8.5" cy="6.5" r="1.7" fill="white"/><circle cx="15.5" cy="6.5" r="1.7" fill="white"/><path d="M6.5 12c0-1.5 1.5-2.5 3-2.5s2 .8 2.5 1.5c.5-.7 1-1.5 2.5-1.5s3 1 3 2.5c0 3-4 6.5-5.5 6.5S6.5 15 6.5 12z" stroke="white" stroke-width="1.8" fill="none" stroke-linejoin="round"/>',
};

const PROVIDER_COLORS = {
  grooming: '#d6336c',
  boarding: '#f08c00',
  daycare: '#2f9e44',
  trainer: '#1971c2',
  transport: '#495057',
  pet_store: '#e8590c',
  adoption_center: '#c2255c',
  caretaker: '#0c8599',
};

const CLINIC_COLOR = '#aa3bff';
const DEFAULT_PROVIDER_COLOR = '#7048e8';

function buildBadgeHtml(color, glyph) {
  return `
    <div class="map-marker-badge" style="background:${color}">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        ${glyph}
      </svg>
    </div>
  `;
}

export function createClinicIcon() {
  return L.divIcon({
    html: buildBadgeHtml(CLINIC_COLOR, GLYPHS.clinic),
    className: 'map-marker-icon',
    iconSize: [34, 34],
    iconAnchor: [17, 34],
    popupAnchor: [0, -32],
  });
}

export function createProviderIcon(providerType) {
  const color = PROVIDER_COLORS[providerType] || DEFAULT_PROVIDER_COLOR;
  const glyph = GLYPHS[providerType] || GLYPHS.pet_store;
  return L.divIcon({
    html: buildBadgeHtml(color, glyph),
    className: 'map-marker-icon',
    iconSize: [34, 34],
    iconAnchor: [17, 34],
    popupAnchor: [0, -32],
  });
}
