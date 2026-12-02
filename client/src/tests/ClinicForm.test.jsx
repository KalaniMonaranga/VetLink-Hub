import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ClinicForm } from '../components/veterinarian/ClinicForm';

vi.mock('../components/maps/LocationPicker', () => ({
  LocationPicker: ({ onLocationConfirmed }) => (
    <button
      type="button"
      onClick={() => onLocationConfirmed({ latitude: 7.8731, longitude: 80.7718 })}
    >
      Mock Confirm Location
    </button>
  ),
}));

describe('ClinicForm location integration', () => {
  it('includes the selected GeoJSON location in the submitted payload', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<ClinicForm onSubmit={onSubmit} isSubmitting={false} submitLabel="Register Clinic" />);

    await user.type(screen.getByLabelText(/clinic name/i), 'Central Vet Clinic');
    await user.type(screen.getByLabelText(/registration number/i), 'REG-12345');

    await user.click(screen.getByRole('button', { name: /mock confirm location/i }));
    await user.click(screen.getByRole('button', { name: /register clinic/i }));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        location: { type: 'Point', coordinates: [80.7718, 7.8731] },
      })
    );
  });
});
