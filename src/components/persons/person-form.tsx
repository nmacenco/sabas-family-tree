"use client";
// src/components/persons/person-form.tsx
// Shared create/edit form. Validates with the API schema before sending; the API validates
// again (and, for PATCH, against the merged record).
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { LinkButton } from "@/components/ui/link-button";
import { savePerson } from "@/lib/persons/api-client";
import {
  issuesToFieldErrors,
  suggestsNotLiving,
  toPersonPayload,
  type FieldErrors,
  type PersonFormValues,
} from "@/lib/persons/form-values";
import { createPersonSchema } from "@/lib/persons/validators";
import { LifeEventSection, NameSection, NotesSection, StatusSection } from "./person-form-sections";

type PersonFormProps = {
  /** Absent: create (POST). Present: edit (PATCH). */
  personId?: string;
  initialValues: PersonFormValues;
  cancelHref: string;
};

type SubmitState =
  | { status: "idle" }
  | { status: "submitting" }
  | { status: "error"; fieldErrors: FieldErrors; formError: string | null };

export function PersonForm({ personId, initialValues, cancelHref }: PersonFormProps) {
  const t = useTranslations("persons.form");
  const translate = useTranslations();
  const router = useRouter();
  const [values, setValues] = useState(initialValues);
  const [state, setState] = useState<SubmitState>({ status: "idle" });

  const fieldErrors = state.status === "error" ? state.fieldErrors : {};
  const errorText = (field: string) => {
    const key = fieldErrors[field];
    return key ? translate(key) : undefined;
  };
  const onChange = (patch: Partial<PersonFormValues>) =>
    setValues((current) => ({ ...current, ...patch }));

  function showErrors(errors: FieldErrors, formError: string | null) {
    setState({ status: "error", fieldErrors: errors, formError });
  }

  async function submit() {
    const payload = toPersonPayload(values);
    const check = createPersonSchema.safeParse(payload);
    if (!check.success) return showErrors(issuesToFieldErrors(check.error.issues), null);

    setState({ status: "submitting" });
    const result = await savePerson(payload, personId);
    switch (result.status) {
      case "saved":
        router.push(`/persons/${result.id}`);
        router.refresh();
        return;
      case "invalid":
        return showErrors(result.fieldErrors, null);
      case "failed":
        return showErrors({}, result.code === "NOT_FOUND" ? t("notFound") : t("saveError"));
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submit();
  }

  const isSubmitting = state.status === "submitting";
  const formError =
    state.status === "error" ? (state.formError ?? errorText("form") ?? null) : null;
  const hasFieldErrors = Object.keys(fieldErrors).length > 0;
  const sectionProps = { values, errorText, onChange };

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
      {formError ? <Alert tone="danger">{formError}</Alert> : null}
      {!formError && hasFieldErrors ? <Alert tone="danger">{t("fixErrors")}</Alert> : null}
      <NameSection {...sectionProps} />
      <StatusSection {...sectionProps} />
      <LifeEventSection {...sectionProps} event="birth" />
      <LifeEventSection {...sectionProps} event="death" />
      {suggestsNotLiving(values) ? (
        <Alert tone="warning" className="flex flex-wrap items-center justify-between gap-3">
          <span>{t("deathSuggestsNotLiving")}</span>
          <Button variant="secondary" onClick={() => onChange({ isLiving: "no" })}>
            {t("markNotLiving")}
          </Button>
        </Alert>
      ) : null}
      <NotesSection {...sectionProps} />
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <LinkButton href={cancelHref} variant="secondary">
          {t("cancel")}
        </LinkButton>
        <Button type="submit" disabled={isSubmitting} aria-busy={isSubmitting}>
          {isSubmitting ? t("submitting") : t("submit")}
        </Button>
      </div>
    </form>
  );
}
