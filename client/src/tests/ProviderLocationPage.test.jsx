import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProviderLocationPage } from '../pages/provider/ProviderLocationPage';
import { providerService } from '../services/providerService';

vi.mock('../services/providerService', () => ({
  providerService: {
    getMyProviderProfile: vi.fn(),
    updateMyProviderProfile: vi.fn(),
  },
}));

vi.mock('../services/locationService', () => ({
  locationService: {
    searchAddress: vi.fn(),
    reverseGeocode: vi.fn(),
  },
}));

const buildProvider = (overrides = {}) => ({
  providerId: 'PRO-000001',
  businessName: 'Happy Paws Mobile Grooming',
  location: { type: 'Point', coordinates: [79.9933, 7.0873] },
  locationVisibility: 'exact',
  ...overrides,
});

describe('ProviderLocationPage', () => {
  const originalGeolocation = navigator.geolocation;

  beforeEach(() => {
    vi.clearAllMocks();
    Object.defineProperty(navigator, 'geolocation', { value: undefined, configurable: true });
  });

  afterEach(() => {
    Object.defineProperty(navigator, 'geolocation', {
      value: originalGeolocation,
      configurable: true,
    });
  });

  it('renders the saved location and visibility setting', async () => {
    providerService.getMyProviderProfile.mockResolvedValue(buildProvider());
    render(<ProviderLocationPage />);

    expect(await screen.findByRole('heading', { name: /business location/i })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByLabelText(/^latitude$/i)).toHaveValue(7.0873));
    expect(screen.getByLabelText(/^longitude$/i)).toHaveValue(79.9933);
    expect(screen.getByRole('radio', { name: /exact location/i })).toBeChecked();
  });

  it('allows selecting a different visibility option and saving', async () => {
    providerService.getMyProviderProfile.mockResolvedValue(buildProvider());
    providerService.updateMyProviderProfile.mockResolvedValue(
      buildProvider({ locationVisibility: 'approximate' })
    );

    const user = userEvent.setup();
    render(<ProviderLocationPage />);

    await screen.findByRole('heading', { name: /business location/i });
    await user.click(screen.getByRole('radio', { name: /approximate area/i }));
    await user.click(screen.getByRole('button', { name: /save location settings/i }));

    await waitFor(() =>
      expect(providerService.updateMyProviderProfile).toHaveBeenCalledWith(
        expect.objectContaining({ locationVisibility: 'approximate' })
      )
    );
    expect(await screen.findByText(/location settings saved successfully/i)).toBeInTheDocument();
  });

  it('shows a server-error message when loading fails', async () => {
    providerService.getMyProviderProfile.mockRejectedValue({ status: 500, message: 'Server error' });
    render(<ProviderLocationPage />);

    expect(await screen.findByText(/something went wrong/i)).toBeInTheDocument();
  });

  it('shows a save error message when saving fails', async () => {
    providerService.getMyProviderProfile.mockResolvedValue(buildProvider());
    providerService.updateMyProviderProfile.mockRejectedValue({ status: 500, message: 'Server error' });

    const user = userEvent.setup();
    render(<ProviderLocationPage />);

    await screen.findByRole('heading', { name: /business location/i });
    await user.click(screen.getByRole('button', { name: /save location settings/i }));

    expect(await screen.findByText(/something went wrong/i)).toBeInTheDocument();
  });
});
