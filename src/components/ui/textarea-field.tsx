// src/components/ui/textarea-field.tsx
import type { TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/cn";
import { controlClasses, describedBy, FormField } from "./form-field";

type TextareaFieldProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  id: string;
  label: string;
  error?: string;
  hint?: string;
};

export function TextareaField({ id, label, error, hint, className, ...props }: TextareaFieldProps) {
  return (
    <FormField id={id} label={label} error={error} hint={hint}>
      <textarea
        id={id}
        rows={4}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, { error, hint })}
        className={cn(controlClasses, className)}
        {...props}
      />
    </FormField>
  );
}
