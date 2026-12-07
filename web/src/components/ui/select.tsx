'use client';

import clsx from 'clsx';
import { Check, ChevronDown } from 'lucide-react';
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

export interface SelectOption {
  value: string;
  label: string;
  /** Small text on the right of the option, e.g. a count. */
  hint?: string;
  icon?: ReactNode;
}

/**
 * A styled dropdown that replaces the browser's native <select>.
 *
 * Follows the WAI-ARIA "select-only combobox" pattern: focus stays on the
 * button, ↑ ↓ Home End move, Enter / Space pick, Esc closes, and typing a
 * letter jumps to the next option starting with it.
 *
 * Controlled (`value` + `onChange`) or uncontrolled (`defaultValue`). With
 * `name`, a hidden input carries the value so plain HTML forms and Server
 * Actions work unchanged.
 */
export function Select({
  options,
  value: controlled,
  defaultValue,
  onChange,
  name,
  id,
  placeholder,
  icon,
  align = 'start',
  size = 'md',
  className,
  buttonClassName,
  disabled,
  autoSubmit,
  'aria-label': ariaLabel,
}: {
  options: SelectOption[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  name?: string;
  id?: string;
  placeholder?: string;
  /** Shown at the left of the button, before the chosen label. */
  icon?: ReactNode;
  /** Which edge the menu lines up with; 'end' for dropdowns near the right edge. */
  align?: 'start' | 'end';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  buttonClassName?: string;
  disabled?: boolean;
  /** Submit the surrounding form when the value changes. */
  autoSubmit?: boolean;
  'aria-label'?: string;
}) {
  const autoId = useId();
  const buttonId = id ?? `${autoId}-button`;
  const listId = `${autoId}-list`;
  const [uncontrolled, setUncontrolled] = useState(defaultValue ?? options[0]?.value ?? '');
  const value = controlled ?? uncontrolled;
  const selectedIndex = options.findIndex((o) => o.value === value);
  const selected = options[selectedIndex];

  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [dropUp, setDropUp] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const hiddenRef = useRef<HTMLInputElement>(null);
  const typed = useRef({ text: '', at: 0 });

  function openMenu(index = selectedIndex >= 0 ? selectedIndex : 0) {
    if (disabled) return;
    setActive(index);
    setOpen(true);
  }

  function pick(index: number) {
    const option = options[index];
    setOpen(false);
    buttonRef.current?.focus();
    if (!option || option.value === value) return;
    if (controlled === undefined) setUncontrolled(option.value);
    onChange?.(option.value);
    if (autoSubmit) {
      // Let the hidden input re-render with the new value first.
      requestAnimationFrame(() => hiddenRef.current?.form?.requestSubmit());
    }
  }

  // Close on a click outside.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open]);

  // Open upwards when there isn't room below.
  useLayoutEffect(() => {
    if (!open || !buttonRef.current) return;
    const rect = buttonRef.current.getBoundingClientRect();
    const below = window.innerHeight - rect.bottom;
    setDropUp(below < 280 && rect.top > below);
  }, [open]);

  // Keep the active option in view.
  useEffect(() => {
    if (!open) return;
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [open, active]);

  function onKeyDown(e: React.KeyboardEvent<HTMLButtonElement>) {
    const last = options.length - 1;
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        if (!open) openMenu();
        else setActive((i) => Math.min(i + 1, last));
        return;
      case 'ArrowUp':
        e.preventDefault();
        if (!open) openMenu();
        else setActive((i) => Math.max(i - 1, 0));
        return;
      case 'Home':
        if (open) {
          e.preventDefault();
          setActive(0);
        }
        return;
      case 'End':
        if (open) {
          e.preventDefault();
          setActive(last);
        }
        return;
      case 'Enter':
      case ' ':
        e.preventDefault();
        if (open) pick(active);
        else openMenu();
        return;
      case 'Escape':
        if (open) {
          e.preventDefault();
          setOpen(false);
        }
        return;
      case 'Tab':
        if (open) setOpen(false);
        return;
    }
    // Type-ahead: letters jump to the next matching option.
    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const now = Date.now();
      typed.current.text = now - typed.current.at > 600 ? e.key : typed.current.text + e.key;
      typed.current.at = now;
      const needle = typed.current.text.toLocaleLowerCase();
      const start = open ? active : selectedIndex;
      const order = options.map((_, i) => (start + 1 + i) % options.length);
      const hit = order.find((i) => options[i].label.toLocaleLowerCase().startsWith(needle));
      if (hit !== undefined) {
        if (open) setActive(hit);
        else pick(hit);
      }
    }
  }

  const sizes = {
    sm: 'h-8 px-2.5 text-sm',
    md: 'h-10 px-3 text-sm',
    lg: 'h-11 px-3.5 text-base',
  } as const;

  return (
    <div ref={rootRef} className={clsx('relative', className)}>
      {name && <input ref={hiddenRef} type="hidden" name={name} value={value} />}
      <button
        ref={buttonRef}
        id={buttonId}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={onKeyDown}
        className={clsx(
          'group flex w-full items-center gap-2 rounded-md border bg-surface text-left text-ink transition',
          'border-line-strong hover:border-brand-400 focus-visible:border-brand-500 focus-visible:shadow-focus focus-visible:outline-none',
          open && 'border-brand-500 shadow-focus',
          disabled && 'cursor-not-allowed opacity-60',
          sizes[size],
          buttonClassName,
        )}
      >
        {(selected?.icon ?? icon) && (
          <span className="flex shrink-0 text-brand-600 [&_svg]:size-4">{selected?.icon ?? icon}</span>
        )}
        <span className={clsx('min-w-0 flex-1 truncate', !selected && 'text-ink-muted')}>
          {selected?.label ?? placeholder}
        </span>
        <ChevronDown
          aria-hidden
          className={clsx('size-4 shrink-0 text-ink-muted transition-transform duration-150', open && 'rotate-180 text-brand-600')}
        />
      </button>

      {open && (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          aria-labelledby={buttonId}
          tabIndex={-1}
          className={clsx(
            'popover-enter absolute z-40 max-h-72 min-w-full overflow-auto rounded-lg border border-line bg-surface p-1 shadow-raised',
            dropUp ? 'bottom-full mb-1.5 origin-bottom' : 'top-full mt-1.5 origin-top',
            align === 'end' ? 'right-0' : 'left-0',
          )}
        >
          {options.map((option, index) => {
            const isSelected = index === selectedIndex;
            return (
              <li
                key={option.value}
                id={`${listId}-${index}`}
                data-index={index}
                role="option"
                aria-selected={isSelected}
                onPointerDown={(e) => e.preventDefault()} // keep focus on the button
                onClick={() => pick(index)}
                onPointerMove={() => setActive(index)}
                className={clsx(
                  'flex cursor-pointer items-center gap-2.5 whitespace-nowrap rounded-md py-2 pl-2.5 pr-3 text-sm transition-colors',
                  index === active ? 'bg-brand-50 text-brand-800' : 'text-ink',
                  isSelected && 'font-semibold',
                )}
              >
                {option.icon && (
                  <span className={clsx('flex shrink-0 [&_svg]:size-4', isSelected ? 'text-brand-600' : 'text-ink-muted')}>
                    {option.icon}
                  </span>
                )}
                <span className="flex-1">{option.label}</span>
                {option.hint && <span className="text-xs font-normal text-ink-muted">{option.hint}</span>}
                <Check aria-hidden className={clsx('size-4 shrink-0 text-brand-600', !isSelected && 'invisible')} />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
