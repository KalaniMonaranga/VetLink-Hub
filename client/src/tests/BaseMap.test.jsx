import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { BaseMap } from '../components/maps/BaseMap';

describe('BaseMap', () => {
  it('renders the map container', () => {
    const { container } = render(<BaseMap />);
    expect(container.querySelector('.leaflet-container')).toBeTruthy();
  });

  it('shows the OpenStreetMap attribution', async () => {
    render(<BaseMap />);
    const attribution = await screen.findByText(/OpenStreetMap contributors/i);
    expect(attribution).toBeInTheDocument();
  });

  it('applies the configured height to the container', () => {
    const { container } = render(<BaseMap height={250} />);
    const wrapper = container.querySelector('.base-map');
    expect(wrapper.style.height).toBe('250px');
  });
});
