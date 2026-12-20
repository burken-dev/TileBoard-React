import { cleanup, fireEvent, render } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(() => cleanup());
import { usePopupBehavior } from './usePopupBehavior';

function Harness({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  usePopupBehavior(ref, onClose);
  return (
    <div ref={ref} data-testid="popup">
      <button type="button">första</button>
      <button type="button">sista</button>
    </div>
  );
}

describe('usePopupBehavior', () => {
  it('closes on Escape', () => {
    const onClose = vi.fn();
    render(<Harness onClose={onClose} />);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('only the focused popup reacts to Escape when popups are stacked', () => {
    const firstClose = vi.fn();
    render(<Harness onClose={firstClose} />);
    const secondClose = vi.fn();
    render(<Harness onClose={secondClose} />);
    // The second popup moved focus into itself on mount
    expect(document.activeElement?.textContent).toBe('första');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(firstClose).not.toHaveBeenCalled();
    expect(secondClose).toHaveBeenCalledTimes(1);
  });

  it('moves focus into the popup on mount', () => {
    render(<Harness onClose={() => {}} />);
    expect(document.activeElement?.textContent).toBe('första');
  });

  it('wraps Tab from last to first focusable', () => {
    const { getByText } = render(<Harness onClose={() => {}} />);
    const last = getByText('sista');
    last.focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(document.activeElement?.textContent).toBe('första');
  });

  it('restores focus on unmount', () => {
    const outside = document.createElement('button');
    outside.textContent = 'utanför';
    document.body.appendChild(outside);
    outside.focus();
    expect(document.activeElement).toBe(outside);
    const { unmount } = render(<Harness onClose={() => {}} />);
    unmount();
    expect(document.activeElement).toBe(outside);
    outside.remove();
  });
});
