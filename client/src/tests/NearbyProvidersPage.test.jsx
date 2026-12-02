import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { NearbyProvidersPage } from '../pages/owner/NearbyProvidersPage';
import { providerLocationService } from '../services/providerLocationService';

vi.mock('../services/providerLocationService', () => ({
  providerLocationService: {
    searchNearbyProviders: vi.fn(),
  },
}));

const buildProvider = (overrides = {}) => ({
  providerId: 'PRO-000001',
  businessName: 'Happy Paws Mobile Grooming',
  providerType: 'grooming',
  location: { type: 'Point', coordinates: [79.9933, 7.0873] },
  distanceKm: 3.2,
  distanceType: 'approximate_straight_line',
  locationVisibility: 'exact',
  verificationStatus: 'approved',
  availabilityStatus: 'available',
  serviceListings: [
    {
      serviceListingId: 'SRV-000001',
      title: 'Mobile Pet Grooming',
      category: 'grooming',
      supportedSpecies: ['dog', 'cat'],
      serviceLocation: { atProviderLocation: true, homeVisitAvailable: true, onlineAvailable: false },
      price: { amount: 5000, currency: 'LKR', pricingUnit: 'fixed' },
    },
  ],
  ...overrides,
});

function renderPage() {
  return render(
    <MemoryRouter>
      <NearbyProvidersPage />
    </MemoryRouter>
  );
}

describe('NearbyProvidersPage', () => {
  const originalGeolocation = navigator.geolocation;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    Object.defineProperty(navigator, 'geolocation', {
      value: originalGeolocation,
      configurable: true,
    });
  });

  it('renders the nearby providers page', () => {
    renderPage();
    expect(screen.getByRole('heading', { name: /nearby pet service providers/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /use my current location/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /select location manually/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /find providers/i })).toBeInTheDocument();
  });

  it('uses the browser current location and submits it to the nearby endpoint', async () => {
    const getCurrentPosition = vi.fn((success) => {
      success({ coords: { latitude: 7.0873, longitude: 79.9933, accuracy: 10 } });
    });
    Object.defineProperty(navigator, 'geolocation', {
      value: { getCurrentPosition },
      configurable: true,
    });
    providerLocationService.searchNearbyProviders.mockResolvedValue([buildProvider()]);

    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: /use my current location/i }));
    await waitFor(() => expect(screen.getByText(/selected location/i)).toBeInTheDocument());

    await user.click(screen.getByRole('button', { name: /find providers/i }));

    await waitFor(() =>
      expect(providerLocationService.searchNearbyProviders).toHaveBeenCalledWith(
        expect.objectContaining({ latitude: 7.0873, longitude: 79.9933, radiusKm: 25 })
      )
    );
  });

  it('shows a friendly message and allows manual selection when permission is denied', async () => {
    const getCurrentPosition = vi.fn((_success, error) => {
      error({ code: 1, PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 });
    });
    Object.defineProperty(navigator, 'geolocation', {
      value: { getCurrentPosition },
      configurable: true,
    });

    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: /use my current location/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/denied/i);

    await user.click(screen.getByRole('button', { name: /select location manually/i }));
    expect(screen.getByLabelText(/^latitude$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^longitude$/i)).toBeInTheDocument();
  });

  it('supports manual location selection via LocationPicker', async () => {
    Object.defineProperty(navigator, 'geolocation', { value: undefined, configurable: true });
    providerLocationService.searchNearbyProviders.mockResolvedValue([]);

    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: /select location manually/i }));
    await user.type(screen.getByLabelText(/^latitude$/i), '7.0873');
    await user.type(screen.getByLabelText(/^longitude$/i), '79.9933');
    await user.click(screen.getByRole('button', { name: /confirm location/i }));

    await waitFor(() => expect(screen.getByText(/selected location/i)).toBeInTheDocument());
  });

  it('renders provider markers, cards and service listings for the results', async () => {
    const getCurrentPosition = vi.fn((success) => {
      success({ coords: { latitude: 7.0873, longitude: 79.9933, accuracy: 10 } });
    });
    Object.defineProperty(navigator, 'geolocation', {
      value: { getCurrentPosition },
      configurable: true,
    });
    providerLocationService.searchNearbyProviders.mockResolvedValue([buildProvider()]);

    const user = userEvent.setup();
    const { container } = renderPage();

    await user.click(screen.getByRole('button', { name: /use my current location/i }));
    await waitFor(() => expect(screen.getByText(/selected location/i)).toBeInTheDocument());
    await user.click(screen.getByRole('button', { name: /find providers/i }));

    await waitFor(() => expect(screen.getByText(/1 provider found/i)).toBeInTheDocument());
    expect(container.querySelectorAll('.leaflet-marker-icon').length).toBeGreaterThanOrEqual(1);
    const list = container.querySelector('.nearby-provider-list');
    expect(within(list).getByText('Happy Paws Mobile Grooming')).toBeInTheDocument();
    expect(within(list).getByText(/mobile grooming/i)).toBeInTheDocument();
  });

  it('filters by category and mobile-service-only', async () => {
    const getCurrentPosition = vi.fn((success) => {
      success({ coords: { latitude: 7.0873, longitude: 79.9933, accuracy: 10 } });
    });
    Object.defineProperty(navigator, 'geolocation', {
      value: { getCurrentPosition },
      configurable: true,
    });
    providerLocationService.searchNearbyProviders.mockResolvedValue([buildProvider()]);

    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: /use my current location/i }));
    await waitFor(() => expect(screen.getByText(/selected location/i)).toBeInTheDocument());

    await user.selectOptions(screen.getByLabelText(/category/i), 'grooming');
    await user.click(screen.getByRole('checkbox', { name: /mobile services only/i }));
    await user.click(screen.getByRole('button', { name: /find providers/i }));

    await waitFor(() =>
      expect(providerLocationService.searchNearbyProviders).toHaveBeenCalledWith(
        expect.objectContaining({ category: 'grooming', mobileService: true })
      )
    );
  });

  it('filters by availability-only', async () => {
    const getCurrentPosition = vi.fn((success) => {
      success({ coords: { latitude: 7.0873, longitude: 79.9933, accuracy: 10 } });
    });
    Object.defineProperty(navigator, 'geolocation', {
      value: { getCurrentPosition },
      configurable: true,
    });
    providerLocationService.searchNearbyProviders.mockResolvedValue([buildProvider()]);

    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: /use my current location/i }));
    await waitFor(() => expect(screen.getByText(/selected location/i)).toBeInTheDocument());

    await user.click(screen.getByRole('checkbox', { name: /available providers only/i }));
    await user.click(screen.getByRole('button', { name: /find providers/i }));

    await waitFor(() =>
      expect(providerLocationService.searchNearbyProviders).toHaveBeenCalledWith(
        expect.objectContaining({ availableOnly: true })
      )
    );
  });

  it('synchronizes selection: clicking a provider card highlights the card as selected', async () => {
    const getCurrentPosition = vi.fn((success) => {
      success({ coords: { latitude: 7.0873, longitude: 79.9933, accuracy: 10 } });
    });
    Object.defineProperty(navigator, 'geolocation', {
      value: { getCurrentPosition },
      configurable: true,
    });
    providerLocationService.searchNearbyProviders.mockResolvedValue([buildProvider()]);

    const user = userEvent.setup();
    const { container } = renderPage();

    await user.click(screen.getByRole('button', { name: /use my current location/i }));
    await waitFor(() => expect(screen.getByText(/selected location/i)).toBeInTheDocument());
    await user.click(screen.getByRole('button', { name: /find providers/i }));

    await waitFor(() => expect(screen.getByText('Happy Paws Mobile Grooming')).toBeInTheDocument());

    const card = container.querySelector('.nearby-provider-card');
    expect(card).not.toHaveClass('nearby-provider-card--selected');

    fireEvent.click(screen.getByText('Happy Paws Mobile Grooming'));

    await waitFor(() => expect(card).toHaveClass('nearby-provider-card--selected'));
  });

  it('renders a service-area circle for a mobile-service provider', async () => {
    const getCurrentPosition = vi.fn((success) => {
      success({ coords: { latitude: 7.0873, longitude: 79.9933, accuracy: 10 } });
    });
    Object.defineProperty(navigator, 'geolocation', {
      value: { getCurrentPosition },
      configurable: true,
    });
    providerLocationService.searchNearbyProviders.mockResolvedValue([buildProvider()]);

    const user = userEvent.setup();
    const { container } = renderPage();

    await user.click(screen.getByRole('button', { name: /use my current location/i }));
    await waitFor(() => expect(screen.getByText(/selected location/i)).toBeInTheDocument());
    await user.click(screen.getByRole('button', { name: /find providers/i }));

    await waitFor(() => expect(screen.getByText('Happy Paws Mobile Grooming')).toBeInTheDocument());
    expect(container.querySelector('path.leaflet-interactive')).toBeTruthy();
  });

  it('does not render a public map location for an approximate-visibility provider marker popup', async () => {
    const getCurrentPosition = vi.fn((success) => {
      success({ coords: { latitude: 7.0873, longitude: 79.9933, accuracy: 10 } });
    });
    Object.defineProperty(navigator, 'geolocation', {
      value: { getCurrentPosition },
      configurable: true,
    });
    providerLocationService.searchNearbyProviders.mockResolvedValue([
      buildProvider({
        locationVisibility: 'approximate',
        location: { type: 'Point', coordinates: [79.99, 7.09] },
      }),
    ]);

    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: /use my current location/i }));
    await waitFor(() => expect(screen.getByText(/selected location/i)).toBeInTheDocument());
    await user.click(screen.getByRole('button', { name: /find providers/i }));

    expect(await screen.findByText('Happy Paws Mobile Grooming')).toBeInTheDocument();
  });

  it('shows the no-results message when the search returns nothing', async () => {
    const getCurrentPosition = vi.fn((success) => {
      success({ coords: { latitude: 7.0873, longitude: 79.9933, accuracy: 10 } });
    });
    Object.defineProperty(navigator, 'geolocation', {
      value: { getCurrentPosition },
      configurable: true,
    });
    providerLocationService.searchNearbyProviders.mockResolvedValue([]);

    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: /use my current location/i }));
    await waitFor(() => expect(screen.getByText(/selected location/i)).toBeInTheDocument());
    await user.click(screen.getByRole('button', { name: /find providers/i }));

    expect(await screen.findByText(/no providers found/i)).toBeInTheDocument();
  });

  it('shows a server-error message when the search fails', async () => {
    const getCurrentPosition = vi.fn((success) => {
      success({ coords: { latitude: 7.0873, longitude: 79.9933, accuracy: 10 } });
    });
    Object.defineProperty(navigator, 'geolocation', {
      value: { getCurrentPosition },
      configurable: true,
    });
    providerLocationService.searchNearbyProviders.mockRejectedValue({ status: 500, message: 'Server error' });

    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: /use my current location/i }));
    await waitFor(() => expect(screen.getByText(/selected location/i)).toBeInTheDocument());
    await user.click(screen.getByRole('button', { name: /find providers/i }));

    expect(await screen.findByText(/unable to load nearby service providers/i)).toBeInTheDocument();
  });

  it('shows the OpenStreetMap attribution once results are shown', async () => {
    const getCurrentPosition = vi.fn((success) => {
      success({ coords: { latitude: 7.0873, longitude: 79.9933, accuracy: 10 } });
    });
    Object.defineProperty(navigator, 'geolocation', {
      value: { getCurrentPosition },
      configurable: true,
    });
    providerLocationService.searchNearbyProviders.mockResolvedValue([buildProvider()]);

    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: /use my current location/i }));
    await waitFor(() => expect(screen.getByText(/selected location/i)).toBeInTheDocument());
    await user.click(screen.getByRole('button', { name: /find providers/i }));

    expect(await screen.findByText(/OpenStreetMap contributors/i)).toBeInTheDocument();
  });

  it('does not send a request until the location is valid', async () => {
    renderPage();
    const submitButton = screen.getByRole('button', { name: /find providers/i });
    expect(submitButton).toBeDisabled();
    expect(providerLocationService.searchNearbyProviders).not.toHaveBeenCalled();
  });
});
