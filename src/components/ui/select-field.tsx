// src/components/ui/select-field.tsx
import type { SelectHTMLAttributes } from "react";
import { cn } from "@/lib/cn";
import { controlClasses, describedBy, FormField } from "./form-field";

export type SelectOption = { value: string; label: string };

type SelectFieldProps = SelectHTMLAttributes<HTMLSelectElement> & {
  id: string;
  label: string;
  options: readonly SelectOption[];
  error?: string;
  hint?: string;
};

export function SelectField({
  id,
  label,
  options,
  error,
  hint,
  className,
  ...props
}: SelectFieldProps) {
  return (
    <FormField id={id} label={label} error={error} hint={hint}>
      <select
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, { error, hint })}
        className={cn(controlClasses, className)}
        {...props}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </FormField>
  );
}
