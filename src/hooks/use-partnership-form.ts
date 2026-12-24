"use client";
// src/hooks/use-partnership-form.ts
// Form state shared by adding and editing a union: values, submit status and field errors.
import { useTranslations } from "next-intl";
import { useState } from "react";
import type { PartnershipFieldErrors, PartnershipFormValues } from "@/lib/partnerships/form-values";

export type PartnershipSubmitState =
  | { status: "idle" }
  | { status: "submitting" }
  | { status: "missingSelection" }
  | { status: "error"; fieldErrors: PartnershipFieldErrors; formError: string | null };

export function usePartnershipForm(initialValues: PartnershipFormValues) {
  const translate = useTranslations();
  const [values, setValues] = useState(initialValues);
  const [state, setState] = useState<PartnershipSubmitState>({ status: "idle" });

  const fieldErrors = state.status === "error" ? state.fieldErrors : {};
  const errorText = (field: string) => {
    const key = fieldErrors[field];
    return key ? translate(key) : undefined;
  };
  const formError = state.status === "error" ? (state.formError ?? errorText("form")) : undefined;

  return {
    values,
    state,
    setState,
    errorText,
    formError,
    hasFieldErrors: Object.keys(fieldErrors).length > 0,
    isSubmitting: state.status === "submitting",
    onChange: (patch: Partial<PartnershipFormValues>) =>
      setValues((current) => ({ ...current, ...patch })),
    showErrors: (errors: PartnershipFieldErrors, message: string | null) =>
      setState({ status: "error", fieldErrors: errors, formError: message }),
  };
}
