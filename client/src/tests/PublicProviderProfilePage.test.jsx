import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { PublicProviderProfilePage } from '../pages/owner/PublicProviderProfilePage';
import { providerLocationService } from '../services/providerLocationService';

vi.mock('../services/providerLocationService', () => ({
  providerLocationService: {
    getPublicProvider: vi.fn(),
  },
}));

const buildProvider = (overrides = {}) => ({
  providerId: 'PRO-000001',
  businessName: 'Happy Paws Mobile Grooming',
  description: 'Mobile grooming services across the Gampaha area.',
  location: { type: 'Point', coordinates: [79.9933, 7.0873] },
  locationVisibility: 'exact',
  availabilityStatus: 'available',
  serviceListings: [
    { serviceListingId: 'SRV-000001', title: 'Mobile Pet Grooming', category: 'grooming' },
  ],
  ...overrides,
});

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/owner/providers/PRO-000001']}>
      <Routes>
        <Route path="/owner/providers/:providerId" element={<PublicProviderProfilePage />} />
      </Routes>
    </MemoryRouter>
  );
}

describe('PublicProviderProfilePage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders the provider profile with service listings', async () => {
    providerLocationService.getPublicProvider.mockResolvedValue(buildProvider());
    renderPage();

    expect(await screen.findByRole('heading', { name: /happy paws mobile grooming/i })).toBeInTheDocument();
    expect(screen.getByText(/available/i)).toBeInTheDocument();
    expect(screen.getByText('Mobile Pet Grooming')).toBeInTheDocument();
    expect(screen.getByText(/OpenStreetMap contributors/i)).toBeInTheDocument();
  });

  it('does not render a map when location visibility is hidden', async () => {
    providerLocationService.getPublicProvider.mockResolvedValue(
      buildProvider({ locationVisibility: 'hidden', location: undefined })
    );
    renderPage();

    await screen.findByRole('heading', { name: /happy paws mobile grooming/i });
    expect(screen.queryByText(/OpenStreetMap contributors/i)).not.toBeInTheDocument();
  });

  it('shows a no-results message when the provider has no active listings', async () => {
    providerLocationService.getPublicProvider.mockResolvedValue(buildProvider({ serviceListings: [] }));
    renderPage();

    expect(await screen.findByText(/no active service listings/i)).toBeInTheDocument();
  });

  it('shows a not-found error for an unknown provider', async () => {
    providerLocationService.getPublicProvider.mockRejectedValue({ status: 404, message: 'Not found' });
    renderPage();

    expect(await screen.findByText(/this service provider was not found/i)).toBeInTheDocument();
  });

  it('shows a server-error message when loading fails', async () => {
    providerLocationService.getPublicProvider.mockRejectedValue({ status: 500, message: 'Server error' });
    renderPage();

    expect(await screen.findByText(/unable to load this provider/i)).toBeInTheDocument();
  });
});
