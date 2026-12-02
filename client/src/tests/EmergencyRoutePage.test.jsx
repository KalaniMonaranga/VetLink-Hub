import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { EmergencyRoutePage } from '../pages/owner/EmergencyRoutePage';
import { emergencyRequestService } from '../services/emergencyRequestService';
import { emergencyRouteService } from '../services/emergencyRouteService';
import { clinicLocationService } from '../services/clinicLocationService';

vi.mock('../services/emergencyRequestService', () => ({
  emergencyRequestService: {
    getEmergencyRequest: vi.fn(),
  },
}));

vi.mock('../services/emergencyRouteService', () => ({
  emergencyRouteService: {
    estimateRoute: vi.fn(),
  },
}));

vi.mock('../services/clinicLocationService', () => ({
  clinicLocationService: {
    searchNearbyClinics: vi.fn(),
  },
}));

const buildEmergencyRequest = (overrides = {}) => ({
  emergencyRequestId: 'EMG-000001',
  requestLocation: { type: 'Point', coordinates: [79.9933, 7.0873] },
  matchingRadiusKm: 25,
  ...overrides,
});

const buildClinic = (overrides = {}) => ({
  clinicId: 'CLI-000001',
  name: 'Gampaha Veterinary Clinic',
  location: { type: 'Point', coordinates: [79.9696, 7.084] },
  distanceKm: 2.6,
  isOpenNow: true,
  emergencyAvailable: true,
  capacityStatus: 'available',
  ...overrides,
});

const buildEstimate = (overrides = {}) => ({
  distanceKm: 2.64,
  estimatedTravelMinutes: 5,
  averageSpeedKmh: 30,
  calculationType: 'direct_distance_estimate',
  disclaimer: 'This is an estimated direct-distance result. Actual road distance, traffic conditions and travel time may vary.',
  ...overrides,
});

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/owner/emergencies/EMG-000001/route']}>
      <Routes>
        <Route path="/owner/emergencies/:emergencyRequestId/route" element={<EmergencyRoutePage />} />
      </Routes>
    </MemoryRouter>
  );
}

describe('EmergencyRoutePage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders the owner marker, clinic marker, polyline and disclaimer once a clinic is selected', async () => {
    emergencyRequestService.getEmergencyRequest.mockResolvedValue(buildEmergencyRequest());
    clinicLocationService.searchNearbyClinics.mockResolvedValue([buildClinic()]);
    emergencyRouteService.estimateRoute.mockResolvedValue(buildEstimate());

    const user = userEvent.setup();
    const { container } = renderPage();

    await screen.findByText('Gampaha Veterinary Clinic');
    await user.click(screen.getByText('Gampaha Veterinary Clinic'));

    await waitFor(() => expect(emergencyRouteService.estimateRoute).toHaveBeenCalled());
    expect(await screen.findByText('2.64 km')).toBeInTheDocument();
    expect(screen.getByText('5 minutes')).toBeInTheDocument();
    expect(screen.getByText(/actual road distance/i)).toBeInTheDocument();

    expect(container.querySelectorAll('.leaflet-marker-icon').length).toBeGreaterThanOrEqual(2);
    expect(container.querySelector('path.leaflet-interactive')).toBeTruthy();
    expect(screen.getByText(/OpenStreetMap contributors/i)).toBeInTheDocument();
  });

  it('shows a message and no map when no clinic is selected yet', async () => {
    emergencyRequestService.getEmergencyRequest.mockResolvedValue(buildEmergencyRequest());
    clinicLocationService.searchNearbyClinics.mockResolvedValue([buildClinic()]);

    renderPage();

    expect(await screen.findByText(/select a nearby clinic/i)).toBeInTheDocument();
    expect(emergencyRouteService.estimateRoute).not.toHaveBeenCalled();
  });

  it('allows changing the selected clinic', async () => {
    emergencyRequestService.getEmergencyRequest.mockResolvedValue(buildEmergencyRequest());
    clinicLocationService.searchNearbyClinics.mockResolvedValue([
      buildClinic(),
      buildClinic({ clinicId: 'CLI-000002', name: 'Kelaniya Veterinary Clinic', distanceKm: 5.1 }),
    ]);
    emergencyRouteService.estimateRoute
      .mockResolvedValueOnce(buildEstimate())
      .mockResolvedValueOnce(buildEstimate({ distanceKm: 5.1, estimatedTravelMinutes: 10 }));

    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByText('Gampaha Veterinary Clinic'));
    await waitFor(() => expect(screen.getByText('2.64 km')).toBeInTheDocument());

    await user.click(screen.getByText('Kelaniya Veterinary Clinic'));
    await waitFor(() => expect(screen.getByText('5.1 km')).toBeInTheDocument());
    expect(screen.getByText('10 minutes')).toBeInTheDocument();
  });

  it('shows the no-results state when no emergency clinics are found', async () => {
    emergencyRequestService.getEmergencyRequest.mockResolvedValue(buildEmergencyRequest());
    clinicLocationService.searchNearbyClinics.mockResolvedValue([]);

    renderPage();

    expect(await screen.findByText(/no emergency clinics were found/i)).toBeInTheDocument();
  });

  it('shows the missing-location empty state when the emergency request has no location', async () => {
    emergencyRequestService.getEmergencyRequest.mockResolvedValue(
      buildEmergencyRequest({ requestLocation: undefined })
    );

    renderPage();

    expect(await screen.findByText(/select a valid emergency location/i)).toBeInTheDocument();
    expect(clinicLocationService.searchNearbyClinics).not.toHaveBeenCalled();
  });

  it('shows a server-error message when loading the emergency request fails', async () => {
    emergencyRequestService.getEmergencyRequest.mockRejectedValue({ status: 500, message: 'Server error' });

    renderPage();

    expect(await screen.findByText(/unable to calculate the emergency route/i)).toBeInTheDocument();
  });

  it('shows an estimate error but keeps the clinic selector usable', async () => {
    emergencyRequestService.getEmergencyRequest.mockResolvedValue(buildEmergencyRequest());
    clinicLocationService.searchNearbyClinics.mockResolvedValue([buildClinic()]);
    emergencyRouteService.estimateRoute.mockRejectedValue({ status: 500, message: 'Server error' });

    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByText('Gampaha Veterinary Clinic'));

    expect(await screen.findByText(/unable to calculate the emergency route/i)).toBeInTheDocument();
    expect(screen.getAllByText('Gampaha Veterinary Clinic').length).toBeGreaterThan(0);
  });
});
