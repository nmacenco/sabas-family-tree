"use client";
// src/components/partnerships/link-partner-form.tsx
// Chooses an existing person and the union data. Validates with the API schema before sending;
// the life-date rules run only in the API, which reads both persons.
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";
import { PersonPicker } from "@/components/persons/person-picker";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { LinkButton } from "@/components/ui/link-button";
import { addPartnership } from "@/lib/partnerships/api-client";
import {
  EMPTY_PARTNERSHIP_FORM,
  issuesToPartnershipErrors,
  toUnionPayload,
  type PartnershipFieldErrors,
  type PartnershipFormValues,
} from "@/lib/partnerships/form-values";
import { createPartnershipSchema } from "@/lib/partnerships/validators";
import type { PersonListItem } from "@/lib/persons/dto";
import { PartnershipFields } from "./partnership-fields";

type LinkPartnerFormProps = { personId: string; candidates: readonly PersonListItem[] };

type SubmitState =
  | { status: "idle" }
  | { status: "submitting" }
  | { status: "missingSelection" }
  | { status: "error"; fieldErrors: PartnershipFieldErrors; formError: string | null };

export function LinkPartnerForm({ personId, candidates }: LinkPartnerFormProps) {
  const t = useTranslations("partnerships");
  const translate = useTranslations();
  const router = useRouter();
  const [partnerId, setPartnerId] = useState<string | null>(null);
  const [values, setValues] = useState<PartnershipFormValues>(EMPTY_PARTNERSHIP_FORM);
  const [state, setState] = useState<SubmitState>({ status: "idle" });
  const personHref = `/persons/${personId}`;

  const fieldErrors = state.status === "error" ? state.fieldErrors : {};
  const errorText = (field: string) => {
    const key = fieldErrors[field];
    return key ? translate(key) : undefined;
  };

  function failureMessage(code: string): string {
    if (code === "DUPLICATE") return t("errors.duplicate");
    if (code === "NOT_FOUND") return t("errors.notFound");
    return t("errors.generic");
  }

  function showErrors(errors: PartnershipFieldErrors, formError: string | null) {
    setState({ status: "error", fieldErrors: errors, formError });
  }

  async function submit() {
    if (partnerId === null) return setState({ status: "missingSelection" });
    const payload = { personAId: personId, personBId: partnerId, ...toUnionPayload(values) };
    const check = createPartnershipSchema.safeParse(payload);
    if (!check.success) return showErrors(issuesToPartnershipErrors(check.error.issues), null);

    setState({ status: "submitting" });
    const result = await addPartnership(payload);
    switch (result.status) {
      case "saved":
        router.push(personHref);
        router.refresh();
        return;
      case "invalid":
        return showErrors(result.fieldErrors, null);
      case "failed":
        return showErrors({}, failureMessage(result.code));
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submit();
  }

  const isSubmitting = state.status === "submitting";
  const formError = state.status === "error" ? (state.formError ?? errorText("form")) : undefined;
  const hasFieldErrors = Object.keys(fieldErrors).length > 0;

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
      {formError ? <Alert tone="danger">{formError}</Alert> : null}
      {!formError && hasFieldErrors ? <Alert tone="danger">{t("form.fixErrors")}</Alert> : null}
      <PersonPicker
        name="partner"
        legend={t("form.candidates")}
        candidates={candidates}
        selectedId={partnerId}
        onSelect={(id) => {
          setPartnerId(id);
          if (state.status === "missingSelection") setState({ status: "idle" });
        }}
        error={
          state.status === "missingSelection" ? t("form.selectPerson") : errorText("personBId")
        }
      />
      <PartnershipFields
        values={values}
        errorText={errorText}
        onChange={(patch) => setValues((current) => ({ ...current, ...patch }))}
      />
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <LinkButton href={personHref} variant="secondary">
          {t("form.cancel")}
        </LinkButton>
        <Button type="submit" disabled={isSubmitting} aria-busy={isSubmitting}>
          {isSubmitting ? t("form.submitting") : t("form.submit")}
        </Button>
      </div>
    </form>
  );
}
