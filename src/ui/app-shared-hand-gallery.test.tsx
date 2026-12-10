// @vitest-environment happy-dom
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';

vi.mock('./tile/TileGallery', () => ({
  default: () => <div data-testid="tile-gallery" />
}));

describe('Issue #215: ギャラリーモード', () => {
  afterEach(() => {
    cleanup();
    window.history.replaceState(null, '', '/');
  });

  it('AC-12: ?gallery=tiles では牌姿のローダーが動かず、ハッシュが残る', async () => {
    window.history.replaceState(null, '', '/?gallery=tiles#v=1&h=1p');
    const { findByTestId } = render(<App />);
    await findByTestId('tile-gallery');
    expect(window.location.hash).toBe('#v=1&h=1p');
  });
});
