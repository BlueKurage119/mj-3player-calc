import { MdCheckbox } from '@material/web/checkbox/checkbox.js';
import { useEffect, useLayoutEffect, useRef } from 'react';
import type React from 'react';
import { setRef } from './ref-utils';

const REGISTERED = [MdCheckbox] as const;

export const __registered = REGISTERED;

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'md-checkbox': {
        ref?: React.Ref<MdCheckbox> | undefined;
        className?: string | undefined;
        id?: string | undefined;
        checked?: boolean | undefined;
        disabled?: boolean | undefined;
        'aria-label'?: string | undefined;
      };
    }
  }
}

export interface CheckboxProps {
  ref?: React.Ref<HTMLElement> | undefined;
  id?: string | undefined;
  checked: boolean;
  disabled?: boolean | undefined;
  /** aria-label として md-checkbox に渡す(ChoiceDialogRow の Radio と同じく、label で包む場合も付ける) */
  label?: string | undefined;
  onCheckedChange: (checked: boolean) => void;
  className?: string | undefined;
}

export function Checkbox(props: CheckboxProps): React.JSX.Element {
  const { ref, id, checked, disabled, label, onCheckedChange, className } =
    props;
  const innerRef = useRef<MdCheckbox | null>(null);

  const handleRef = (el: MdCheckbox | null) => {
    innerRef.current = el;
    setRef(ref, el);
  };

  useLayoutEffect(() => {
    if (innerRef.current) {
      innerRef.current.checked = checked;
    }
  });

  useEffect(() => {
    const el = innerRef.current;
    if (!el) {
      return;
    }

    const handleChange = () => {
      onCheckedChange(el.checked);
    };

    el.addEventListener('change', handleChange);
    return () => {
      el.removeEventListener('change', handleChange);
    };
  }, [onCheckedChange]);

  return (
    <md-checkbox
      ref={handleRef}
      id={id}
      checked={checked}
      disabled={disabled}
      aria-label={label}
      className={className}
    />
  );
}
