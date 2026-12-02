import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LocationPicker } from '../components/maps/LocationPicker';

vi.mock('../services/locationService', () => ({
  locationService: {
    searchAddress: vi.fn(),
    reverseGeocode: vi.fn(),
  },
}));

describe('LocationPicker', () => {
  const originalGeolocation = navigator.geolocation;

  beforeEach(() => {
    Object.defineProperty(navigator, 'geolocation', {
      value: undefined,
      configurable: true,
    });
  });

  afterEach(() => {
    Object.defineProperty(navigator, 'geolocation', {
      value: originalGeolocation,
      configurable: true,
    });
  });

  it('rejects invalid manual coordinates on confirm', async () => {
    const onLocationConfirmed = vi.fn();
    render(<LocationPicker onLocationConfirmed={onLocationConfirmed} />);

    const confirmButton = screen.getByRole('button', { name: /confirm location/i });
    expect(confirmButton).toBeDisabled();
    expect(onLocationConfirmed).not.toHaveBeenCalled();
  });

  it('confirms a manually entered valid location and emits GeoJSON [lng, lat]', async () => {
    const user = userEvent.setup();
    const onLocationConfirmed = vi.fn();
    render(<LocationPicker onLocationConfirmed={onLocationConfirmed} />);

    await user.type(screen.getByLabelText(/^latitude$/i), '7.0873');
    await user.type(screen.getByLabelText(/^longitude$/i), '79.9933');

    const confirmButton = screen.getByRole('button', { name: /confirm location/i });
    await waitFor(() => expect(confirmButton).not.toBeDisabled());
    await user.click(confirmButton);

    expect(onLocationConfirmed).toHaveBeenCalledWith({
      latitude: 7.0873,
      longitude: 79.9933,
      geoJson: { type: 'Point', coordinates: [79.9933, 7.0873] },
    });
  });

  it('resets the selected location', async () => {
    const user = userEvent.setup();
    render(<LocationPicker onLocationConfirmed={vi.fn()} />);

    const latInput = screen.getByLabelText(/^latitude$/i);
    const lngInput = screen.getByLabelText(/^longitude$/i);
    await user.type(latInput, '7.0873');
    await user.type(lngInput, '79.9933');

    await user.click(screen.getByRole('button', { name: /reset/i }));

    expect(latInput).toHaveValue(null);
    expect(lngInput).toHaveValue(null);
  });

  it('updates the marker/coordinates when the map is clicked', async () => {
    const onLocationConfirmed = vi.fn();
    const { container } = render(<LocationPicker onLocationConfirmed={onLocationConfirmed} />);

    const mapContainer = container.querySelector('.leaflet-container');
    fireEvent.click(mapContainer, { clientX: 100, clientY: 100 });

    await waitFor(() => {
      const latInput = screen.getByLabelText(/^latitude$/i);
      expect(latInput.value).not.toBe('');
    });
  });
});
