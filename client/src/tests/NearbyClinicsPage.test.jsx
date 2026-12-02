import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { NearbyClinicsPage } from '../pages/owner/NearbyClinicsPage';
import { clinicLocationService } from '../services/clinicLocationService';

vi.mock('../services/clinicLocationService', () => ({
  clinicLocationService: {
    searchNearbyClinics: vi.fn(),
  },
}));

const buildClinic = (overrides = {}) => ({
  clinicId: 'CLI-000001',
  name: 'Gampaha Veterinary Clinic',
  address: { city: 'Gampaha', district: 'Gampaha' },
  location: { type: 'Point', coordinates: [79.9933, 7.0873] },
  distanceKm: 3.4,
  isOpenNow: true,
  is24Hours: false,
  emergencyAvailable: true,
  capacityStatus: 'available',
  operationalStatus: 'open',
  supportedSpecies: ['dog', 'cat'],
  services: ['general_consultation'],
  ...overrides,
});

function renderPage() {
  return render(
    <MemoryRouter>
      <NearbyClinicsPage />
    </MemoryRouter>
  );
}

describe('NearbyClinicsPage', () => {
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

  it('renders the nearby clinics page', () => {
    renderPage();
    expect(screen.getByRole('heading', { name: /nearby veterinary clinics/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /use my current location/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /select location manually/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /find nearby clinics/i })).toBeInTheDocument();
  });

  it('shows the OpenStreetMap attribution once a location is set', async () => {
    const getCurrentPosition = vi.fn((success) => {
      success({ coords: { latitude: 7.0873, longitude: 79.9933, accuracy: 10 } });
    });
    Object.defineProperty(navigator, 'geolocation', {
      value: { getCurrentPosition },
      configurable: true,
    });
    clinicLocationService.searchNearbyClinics.mockResolvedValue([buildClinic()]);

    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: /use my current location/i }));
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /find nearby clinics/i })).toBeEnabled()
    );
    await user.click(screen.getByRole('button', { name: /find nearby clinics/i }));

    expect(await screen.findByText(/OpenStreetMap contributors/i)).toBeInTheDocument();
  });

  it('uses the browser current location and submits it to the nearby endpoint', async () => {
    const getCurrentPosition = vi.fn((success) => {
      success({ coords: { latitude: 7.0873, longitude: 79.9933, accuracy: 10 } });
    });
    Object.defineProperty(navigator, 'geolocation', {
      value: { getCurrentPosition },
      configurable: true,
    });
    clinicLocationService.searchNearbyClinics.mockResolvedValue([buildClinic()]);

    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: /use my current location/i }));
    await waitFor(() => expect(screen.getByText(/selected location/i)).toBeInTheDocument());

    await user.click(screen.getByRole('button', { name: /find nearby clinics/i }));

    await waitFor(() =>
      expect(clinicLocationService.searchNearbyClinics).toHaveBeenCalledWith(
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
    clinicLocationService.searchNearbyClinics.mockResolvedValue([]);

    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: /select location manually/i }));
    await user.type(screen.getByLabelText(/^latitude$/i), '7.0873');
    await user.type(screen.getByLabelText(/^longitude$/i), '79.9933');
    await user.click(screen.getByRole('button', { name: /confirm location/i }));

    await waitFor(() => expect(screen.getByText(/selected location/i)).toBeInTheDocument());
  });

  it('does not send a request until the location is valid', async () => {
    renderPage();
    const submitButton = screen.getByRole('button', { name: /find nearby clinics/i });
    expect(submitButton).toBeDisabled();
    expect(clinicLocationService.searchNearbyClinics).not.toHaveBeenCalled();
  });

  it('changes the search radius via the filter control', async () => {
    const getCurrentPosition = vi.fn((success) => {
      success({ coords: { latitude: 7.0873, longitude: 79.9933, accuracy: 10 } });
    });
    Object.defineProperty(navigator, 'geolocation', {
      value: { getCurrentPosition },
      configurable: true,
    });
    clinicLocationService.searchNearbyClinics.mockResolvedValue([]);

    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: /use my current location/i }));
    await waitFor(() => expect(screen.getByText(/selected location/i)).toBeInTheDocument());
    await user.selectOptions(screen.getByLabelText(/search radius/i), '50');
    await user.click(screen.getByRole('button', { name: /find nearby clinics/i }));

    await waitFor(() =>
      expect(clinicLocationService.searchNearbyClinics).toHaveBeenCalledWith(
        expect.objectContaining({ radiusKm: 50 })
      )
    );
  });

  it('renders clinic markers and clinic list cards for the results', async () => {
    const getCurrentPosition = vi.fn((success) => {
      success({ coords: { latitude: 7.0873, longitude: 79.9933, accuracy: 10 } });
    });
    Object.defineProperty(navigator, 'geolocation', {
      value: { getCurrentPosition },
      configurable: true,
    });
    clinicLocationService.searchNearbyClinics.mockResolvedValue([buildClinic()]);

    const user = userEvent.setup();
    const { container } = renderPage();

    await user.click(screen.getByRole('button', { name: /use my current location/i }));
    await waitFor(() => expect(screen.getByText(/selected location/i)).toBeInTheDocument());
    await user.click(screen.getByRole('button', { name: /find nearby clinics/i }));

    await waitFor(() => expect(screen.getByText(/1 clinic found/i)).toBeInTheDocument());
    expect(container.querySelectorAll('.leaflet-marker-icon').length).toBeGreaterThanOrEqual(1);
    const list = container.querySelector('.nearby-clinic-list');
    expect(within(list).getByText('Gampaha Veterinary Clinic')).toBeInTheDocument();
  });

  it('synchronizes selection: clicking a clinic card highlights the card as selected', async () => {
    const getCurrentPosition = vi.fn((success) => {
      success({ coords: { latitude: 7.0873, longitude: 79.9933, accuracy: 10 } });
    });
    Object.defineProperty(navigator, 'geolocation', {
      value: { getCurrentPosition },
      configurable: true,
    });
    clinicLocationService.searchNearbyClinics.mockResolvedValue([buildClinic()]);

    const user = userEvent.setup();
    const { container } = renderPage();

    await user.click(screen.getByRole('button', { name: /use my current location/i }));
    await waitFor(() => expect(screen.getByText(/selected location/i)).toBeInTheDocument());
    await user.click(screen.getByRole('button', { name: /find nearby clinics/i }));

    await waitFor(() => expect(screen.getByText('Gampaha Veterinary Clinic')).toBeInTheDocument());

    const card = container.querySelector('.nearby-clinic-card');
    expect(card).not.toHaveClass('nearby-clinic-card--selected');

    fireEvent.click(screen.getByText('Gampaha Veterinary Clinic'));

    await waitFor(() => expect(card).toHaveClass('nearby-clinic-card--selected'));
  });

  it('shows the no-results message when the search returns nothing', async () => {
    const getCurrentPosition = vi.fn((success) => {
      success({ coords: { latitude: 7.0873, longitude: 79.9933, accuracy: 10 } });
    });
    Object.defineProperty(navigator, 'geolocation', {
      value: { getCurrentPosition },
      configurable: true,
    });
    clinicLocationService.searchNearbyClinics.mockResolvedValue([]);

    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: /use my current location/i }));
    await waitFor(() => expect(screen.getByText(/selected location/i)).toBeInTheDocument());
    await user.click(screen.getByRole('button', { name: /find nearby clinics/i }));

    expect(await screen.findByText(/no clinics found/i)).toBeInTheDocument();
    expect(screen.getByText(/increase the search radius or select another location/i)).toBeInTheDocument();
  });

  it('shows a server-error message when the search fails', async () => {
    const getCurrentPosition = vi.fn((success) => {
      success({ coords: { latitude: 7.0873, longitude: 79.9933, accuracy: 10 } });
    });
    Object.defineProperty(navigator, 'geolocation', {
      value: { getCurrentPosition },
      configurable: true,
    });
    clinicLocationService.searchNearbyClinics.mockRejectedValue({ status: 500, message: 'Server error' });

    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: /use my current location/i }));
    await waitFor(() => expect(screen.getByText(/selected location/i)).toBeInTheDocument());
    await user.click(screen.getByRole('button', { name: /find nearby clinics/i }));

    expect(await screen.findByText(/unable to load nearby clinics/i)).toBeInTheDocument();
  });
});
