"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";

export interface ScanInputProps {
  onScan: (value: string) => void;
  placeholder?: string;
  autoFocus?: boolean;
  disabled?: boolean;
  label?: string;
  hint?: string;
}

export type ScanInputHandle = {
  submitValue: (value: string) => void;
  focus: () => void;
  setDraft: (value: string) => void;
};

export const ScanInput = forwardRef<ScanInputHandle, ScanInputProps>(function ScanInput(
  {
    onScan,
    placeholder = "Type value here…",
    autoFocus = true,
    disabled = false,
    label,
    hint = "Type manually and press Enter or tap Continue.",
  },
  ref,
) {
  const inputRef = useRef<HTMLInputElement>(null);

  useImperativeHandle(ref, () => ({
    submitValue(value: string) {
      const el = inputRef.current;
      if (!el || disabled) return;
      const v = value.trim();
      if (!v) return;
      onScan(v);
      el.value = "";
      el.focus();
    },
    setDraft(value: string) {
      const el = inputRef.current;
      if (!el || disabled) return;
      el.value = value;
      el.focus();
    },
    focus() {
      inputRef.current?.focus();
    },
  }));

  useEffect(() => {
    if (autoFocus && inputRef.current && !disabled) {
      inputRef.current.focus();
    }
  }, [autoFocus, disabled]);

  function fire(): void {
    const el = inputRef.current;
    if (!el) return;
    const v = el.value.trim();
    if (!v) return;
    onScan(v);
    el.value = "";
    el.focus();
  }

  return (
    <fieldset className="block border-0 p-0 m-0" disabled={disabled}>
      {label ? (
        <legend className="block text-sm font-medium text-gray-700 mb-2">{label}</legend>
      ) : null}
      {hint ? <p className="text-xs text-gray-500 mb-2">{hint}</p> : null}
      <div className="flex gap-2">
        <input
          ref={inputRef}
          type="text"
          inputMode="text"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          disabled={disabled}
          placeholder={placeholder}
          className="flex-1 text-lg p-4 min-h-[48px] rounded-lg border-2 border-gray-300 focus:border-blue-600 focus:outline-none disabled:bg-gray-100"
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              fire();
            }
          }}
        />
        <button
          type="button"
          disabled={disabled}
          onClick={fire}
          className="shrink-0 min-h-[48px] min-w-[88px] px-4 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700 disabled:opacity-50"
        >
          Continue
        </button>
      </div>
    </fieldset>
  );
});
