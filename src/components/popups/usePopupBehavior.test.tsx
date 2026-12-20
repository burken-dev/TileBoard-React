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

  it('only the topmost popup reacts to Escape when popups are stacked', () => {
    const firstClose = vi.fn();
    render(<Harness onClose={firstClose} />);
    const secondClose = vi.fn();
    render(<Harness onClose={secondClose} />);
    // The second popup is the topmost of the open-popups stack
    expect(document.activeElement?.textContent).toBe('första');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(firstClose).not.toHaveBeenCalled();
    expect(secondClose).toHaveBeenCalledTimes(1);
  });

  it('closes on Escape even when focus moved outside the popup', () => {
    const onClose = vi.fn();
    render(<Harness onClose={onClose} />);
    // Clicking non-focusable popup content drops focus to <body>; Escape
    // must still close the topmost popup.
    (document.activeElement as HTMLElement).blur();
    expect(document.activeElement).toBe(document.body);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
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
