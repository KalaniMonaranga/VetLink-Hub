import { describe, it, expect, vi, afterEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { useBrowserLocation } from '../hooks/useBrowserLocation';

describe('useBrowserLocation', () => {
  const originalGeolocation = navigator.geolocation;

  afterEach(() => {
    Object.defineProperty(navigator, 'geolocation', {
      value: originalGeolocation,
      configurable: true,
    });
  });

  it('does not request location automatically on mount', () => {
    const getCurrentPosition = vi.fn();
    Object.defineProperty(navigator, 'geolocation', {
      value: { getCurrentPosition },
      configurable: true,
    });

    renderHook(() => useBrowserLocation());

    expect(getCurrentPosition).not.toHaveBeenCalled();
  });

  it('reports success with coordinates when permission is granted', async () => {
    const getCurrentPosition = vi.fn((success) => {
      success({ coords: { latitude: 7.8731, longitude: 80.7718, accuracy: 20 } });
    });
    Object.defineProperty(navigator, 'geolocation', {
      value: { getCurrentPosition },
      configurable: true,
    });

    const { result } = renderHook(() => useBrowserLocation());

    act(() => {
      result.current.requestLocation();
    });

    await waitFor(() => expect(result.current.status).toBe('success'));
    expect(result.current.coords).toEqual({ latitude: 7.8731, longitude: 80.7718, accuracy: 20 });
  });

  it('reports a denied status and friendly error on permission denial', async () => {
    const getCurrentPosition = vi.fn((_success, error) => {
      error({ code: 1, PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 });
    });
    Object.defineProperty(navigator, 'geolocation', {
      value: { getCurrentPosition },
      configurable: true,
    });

    const { result } = renderHook(() => useBrowserLocation());

    act(() => {
      result.current.requestLocation();
    });

    await waitFor(() => expect(result.current.status).toBe('denied'));
    expect(result.current.isDenied).toBe(true);
    expect(result.current.error).toMatch(/denied/i);
  });

  it('falls back gracefully when geolocation is unsupported', () => {
    Object.defineProperty(navigator, 'geolocation', {
      value: undefined,
      configurable: true,
    });

    const { result } = renderHook(() => useBrowserLocation());
    expect(result.current.isSupported).toBe(false);

    act(() => {
      result.current.requestLocation();
    });

    expect(result.current.status).toBe('error');
    expect(result.current.error).toMatch(/does not support/i);
  });
});
