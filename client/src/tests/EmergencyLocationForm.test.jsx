import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EmergencyLocationForm } from '../components/emergency/EmergencyLocationForm';

describe('EmergencyLocationForm', () => {
  const originalGeolocation = navigator.geolocation;

  afterEach(() => {
    Object.defineProperty(navigator, 'geolocation', {
      value: originalGeolocation,
      configurable: true,
    });
  });

  it('allows manual location selection when geolocation is denied', async () => {
    const getCurrentPosition = vi.fn((_success, error) => {
      error({ code: 1, PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 });
    });
    Object.defineProperty(navigator, 'geolocation', {
      value: { getCurrentPosition },
      configurable: true,
    });

    const user = userEvent.setup();
    const onLocationChange = vi.fn();
    render(
      <EmergencyLocationForm
        location={{ latitude: '', longitude: '', addressText: '' }}
        onLocationChange={onLocationChange}
      />
    );

    await user.click(screen.getByRole('button', { name: /use my current location/i }));
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(/denied/i));

    await user.type(screen.getByLabelText(/^latitude$/i), '7.0873');
    expect(onLocationChange).toHaveBeenCalledWith(
      expect.objectContaining({ latitude: '7' })
    );
  });

  it('passes the location received from the parent form into manual fields', () => {
    render(
      <EmergencyLocationForm
        location={{ latitude: '7.0873', longitude: '79.9933', addressText: 'Gampaha' }}
        onLocationChange={vi.fn()}
      />
    );

    expect(screen.getByLabelText(/^latitude$/i)).toHaveValue(7.0873);
    expect(screen.getByLabelText(/^longitude$/i)).toHaveValue(79.9933);
  });

  it('updates the marker/coordinates when the map is clicked', async () => {
    const onLocationChange = vi.fn();
    const { container } = render(
      <EmergencyLocationForm
        location={{ latitude: '', longitude: '', addressText: '' }}
        onLocationChange={onLocationChange}
      />
    );

    const mapContainer = container.querySelector('.leaflet-container');
    fireEvent.click(mapContainer, { clientX: 50, clientY: 50 });

    await waitFor(() => expect(onLocationChange).toHaveBeenCalled());
  });
});
