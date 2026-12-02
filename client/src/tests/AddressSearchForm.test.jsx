import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AddressSearchForm } from '../components/maps/AddressSearchForm';
import { locationService } from '../services/locationService';

vi.mock('../services/locationService', () => ({
  locationService: {
    searchAddress: vi.fn(),
  },
}));

describe('AddressSearchForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('does not call the search service while typing (no autocomplete)', async () => {
    const user = userEvent.setup();
    render(<AddressSearchForm onResultSelected={vi.fn()} />);

    await user.type(screen.getByLabelText(/address/i), 'Gampaha');

    expect(locationService.searchAddress).not.toHaveBeenCalled();
  });

  it('calls the search service only when the Search Address button is clicked', async () => {
    locationService.searchAddress.mockResolvedValue([
      { displayName: 'Gampaha, Sri Lanka', latitude: 7.0873, longitude: 79.9933, placeId: 1 },
    ]);
    const user = userEvent.setup();
    const onResultSelected = vi.fn();
    render(<AddressSearchForm onResultSelected={onResultSelected} />);

    await user.type(screen.getByLabelText(/address/i), 'Gampaha, Sri Lanka');
    await user.click(screen.getByRole('button', { name: /search address/i }));

    expect(locationService.searchAddress).toHaveBeenCalledTimes(1);
    expect(locationService.searchAddress).toHaveBeenCalledWith('Gampaha, Sri Lanka');

    const result = await screen.findByText('Gampaha, Sri Lanka');
    await user.click(result);
    expect(onResultSelected).toHaveBeenCalledWith(
      expect.objectContaining({ latitude: 7.0873, longitude: 79.9933 })
    );
  });

  it('shows a friendly message when address search is unavailable', async () => {
    locationService.searchAddress.mockRejectedValue({ message: 'The address lookup service is temporarily unavailable. Please try again.' });
    const user = userEvent.setup();
    render(<AddressSearchForm onResultSelected={vi.fn()} />);

    await user.type(screen.getByLabelText(/address/i), 'Colombo');
    await user.click(screen.getByRole('button', { name: /search address/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/unavailable/i);
  });
});
