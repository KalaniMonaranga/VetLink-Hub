import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ServiceListingForm } from '../components/marketplace/ServiceListingForm';

vi.mock('../components/maps/LocationPicker', () => ({
  LocationPicker: ({ onLocationConfirmed }) => (
    <button
      type="button"
      onClick={() => onLocationConfirmed({ latitude: 7.0873, longitude: 79.9933 })}
    >
      Mock Confirm Location
    </button>
  ),
}));

describe('ServiceListingForm location integration', () => {
  it('includes the selected GeoJSON location in the submitted payload', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(
      <ServiceListingForm
        onSubmit={onSubmit}
        isSubmitting={false}
        submitLabel="Create Listing"
      />
    );

    await user.type(screen.getByLabelText(/title/i), 'Mobile Grooming');
    await user.selectOptions(screen.getByLabelText(/category/i), 'grooming');
    await user.type(
      screen.getByLabelText(/description/i),
      'Full-service mobile grooming for dogs and cats at your doorstep.'
    );
    await user.click(screen.getByLabelText(/dog/i));
    await user.clear(screen.getByLabelText(/^price$/i));
    await user.type(screen.getByLabelText(/^price$/i), '25');
    await user.type(screen.getByLabelText(/^city$/i), 'Gampaha');

    await user.click(screen.getByRole('button', { name: /mock confirm location/i }));
    await user.click(screen.getByRole('button', { name: /create listing/i }));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        location: { type: 'Point', coordinates: [79.9933, 7.0873] },
      })
    );
  });
});
