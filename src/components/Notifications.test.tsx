import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Notifications from './Notifications';
import { createAppStore, getAppStore } from '../store';
import type { TileBoardConfig } from '../config/types';

const config: TileBoardConfig = { serverUrl: 'http://h', pages: [{ groups: [] }] };

describe('Notifications', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    createAppStore(config);
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('renders notification with type class and HTML message', () => {
    const { container } = render(<Notifications />);
    getAppStore().addNotification({
      id: 1,
      type: 'warning',
      title: 'Careful',
      message: '<b>x</b>',
    });
    act(() => {
      vi.advanceTimersByTime(100);
    });
    const noty = container.querySelector('.noty');
    expect(noty?.classList.contains('-warning')).toBe(true);
    expect(noty?.classList.contains('-showed')).toBe(true);
    expect(container.querySelector('.noty-title')?.textContent).toBe('Careful');
    expect(container.querySelector('.noty-message')?.innerHTML).toBe('<b>x</b>');
  });

  it('renders lifetime bar', () => {
    const { container } = render(<Notifications />);
    act(() => {
      getAppStore().addNotification({ id: 2, message: 'm', lifetime: 3 });
    });
    const line = container.querySelector('.noty-lifetime-line') as HTMLElement;
    expect(line.style.animationDuration).toBe('3s');
  });

  it('shows clear-all and clears notifications', () => {
    const { container } = render(<Notifications />);
    act(() => {
      getAppStore().addNotification({ id: 3, message: 'a' });
      getAppStore().addNotification({ id: 4, message: 'b' });
    });
    expect(container.querySelector('.noties-button')).toBeTruthy();
    fireEvent.click(container.querySelector('.noties-button')!);
    expect(getAppStore().notifications).toHaveLength(0);
  });

  it('removes a single notification via close button', () => {
    const { container } = render(<Notifications />);
    act(() => {
      getAppStore().addNotification({ id: 5, message: 'solo' });
    });
    fireEvent.click(container.querySelector('.noty-close')!);
    expect(getAppStore().notifications).toHaveLength(0);
  });

  it('close control is a labelled button and container is aria-live', () => {
    const { container } = render(<Notifications />);
    act(() => {
      getAppStore().addNotification({ id: 90, message: 'hej' });
    });
    const close = container.querySelector('.noty-close')!;
    expect(close.tagName).toBe('BUTTON');
    expect(close.getAttribute('aria-label')).toBeTruthy();
    expect(container.querySelector('.noties-container')?.getAttribute('aria-live')).toBe(
      'polite',
    );
  });

  it('strips script and event-handler attributes from message HTML', () => {
    const { container } = render(<Notifications />);
    act(() => {
      getAppStore().addNotification({
        id: 6,
        message: '<img src="x" onerror="alert(1)"><script>alert(1)</script>säkert',
      });
    });
    const messages = container.querySelectorAll('.noty-message');
    const msg = messages[messages.length - 1]!;
    expect(msg.querySelector('script')).toBeNull();
    expect(msg.querySelector('img')?.getAttribute('onerror')).toBeNull();
    expect(msg.textContent).toContain('säkert');
  });

  it('keeps safe HTML in notification message', () => {
    const { container } = render(<Notifications />);
    act(() => {
      getAppStore().addNotification({
        id: 7,
        message: '<b>fet</b> <a href="https://example.com">länk</a>',
      });
    });
    const messages = container.querySelectorAll('.noty-message');
    const msg = messages[messages.length - 1]!;
    expect(msg.querySelector('b')?.textContent).toBe('fet');
    expect(msg.querySelector('a')?.getAttribute('href')).toBe('https://example.com');
  });
});