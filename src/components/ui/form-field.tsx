// src/components/ui/form-field.tsx
// Label + control + hint/error. The control must set `aria-describedby={describedBy(...)}`.
import type { ReactNode } from "react";

export const controlClasses =
  "w-full min-h-10 rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground " +
  "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring " +
  "aria-invalid:border-danger";

export function errorId(id: string): string {
  return `${id}-error`;
}

export function hintId(id: string): string {
  return `${id}-hint`;
}

/** ids for `aria-describedby`, or undefined when there is nothing to describe. */
export function describedBy(id: string, { error, hint }: { error?: string; hint?: string }) {
  const ids = [hint ? hintId(id) : null, error ? errorId(id) : null].filter(Boolean);
  return ids.length > 0 ? ids.join(" ") : undefined;
}

type FormFieldProps = {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  children: ReactNode;
};

export function FormField({ id, label, error, hint, children }: FormFieldProps) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium text-foreground">
        {label}
      </label>
      {children}
      {hint ? (
        <p id={hintId(id)} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId(id)} className="text-sm text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
