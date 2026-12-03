// @vitest-environment happy-dom
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Checkbox } from './Checkbox';

if (
  typeof HTMLElement !== 'undefined' &&
  typeof HTMLElement.prototype.attachInternals !== 'function'
) {
  HTMLElement.prototype.attachInternals = function (): ElementInternals {
    return {
      form: null,
      labels: [] as unknown as NodeList,
      shadowRoot: this.shadowRoot,
      states: new Set() as unknown as CustomStateSet,
      validationMessage: '',
      validity: {} as ValidityState,
      willValidate: true,
      checkValidity: () => true,
      reportValidity: () => true,
      setFormValue: () => {},
      setValidity: () => {}
    } as unknown as ElementInternals;
  };
}

describe('I113: Checkbox ラッパー', () => {
  afterEach(() => {
    cleanup();
  });

  it('I113-CB01: checked プロパティが md-checkbox に反映される', () => {
    const { container, rerender } = render(
      <Checkbox checked={false} onCheckedChange={() => {}} />
    );
    const el = container.querySelector('md-checkbox') as
      | (HTMLElement & { checked: boolean })
      | null;
    expect(el).not.toBeNull();
    expect(el?.checked).toBe(false);

    rerender(<Checkbox checked={true} onCheckedChange={() => {}} />);
    expect(el?.checked).toBe(true);
  });

  it('I113-CB02: host の change イベントで onCheckedChange(el.checked) が呼ばれる', () => {
    const onCheckedChange = vi.fn();
    const { container } = render(
      <Checkbox checked={false} onCheckedChange={onCheckedChange} />
    );
    const el = container.querySelector('md-checkbox') as
      | (HTMLElement & { checked: boolean })
      | null;
    expect(el).not.toBeNull();
    if (!el) return;

    el.checked = true;
    el.dispatchEvent(new Event('change'));
    expect(onCheckedChange).toHaveBeenCalledTimes(1);
    expect(onCheckedChange).toHaveBeenCalledWith(true);

    el.checked = false;
    el.dispatchEvent(new Event('change'));
    expect(onCheckedChange).toHaveBeenCalledTimes(2);
    expect(onCheckedChange).toHaveBeenLastCalledWith(false);
  });

  it('I113-CB03: label が aria-label になりバレルから export されている', async () => {
    const { container } = render(
      <Checkbox checked={false} label="家ルール" onCheckedChange={() => {}} />
    );
    const el = container.querySelector('md-checkbox');
    expect(el?.getAttribute('aria-label')).toBe('家ルール');

    const barrel = await import('./index');
    expect(barrel.Checkbox).toBe(Checkbox);
  });
});
