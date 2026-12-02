import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MapErrorFallback } from '../components/maps/MapErrorFallback';

describe('MapErrorFallback', () => {
  it('shows a useful error message', () => {
    render(<MapErrorFallback message="Map tiles could not be loaded." />);
    expect(screen.getByRole('alert')).toHaveTextContent(/could not be loaded/i);
  });

  it('falls back to a default message when none is given', () => {
    render(<MapErrorFallback />);
    expect(screen.getByRole('alert')).toHaveTextContent(/could not be loaded/i);
  });

  it('invokes onRetry when the retry button is clicked', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    render(<MapErrorFallback onRetry={onRetry} />);

    await user.click(screen.getByRole('button', { name: /retry/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
