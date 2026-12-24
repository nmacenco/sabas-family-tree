"use client";
// src/components/partnerships/link-partner-form.tsx
// Chooses an existing person and the union data. Validates with the API schema before sending;
// the life-date rules run only in the API, which reads both persons.
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";
import { PersonPicker } from "@/components/persons/person-picker";
import { Button } from "@/components/ui/button";
import { LinkButton } from "@/components/ui/link-button";
import { usePartnershipForm } from "@/hooks/use-partnership-form";
import { addPartnership } from "@/lib/partnerships/api-client";
import {
  EMPTY_PARTNERSHIP_FORM,
  issuesToPartnershipErrors,
  toUnionPayload,
} from "@/lib/partnerships/form-values";
import { createPartnershipSchema } from "@/lib/partnerships/validators";
import type { PersonListItem } from "@/lib/persons/dto";
import { PartnershipFields } from "./partnership-fields";
import { PartnershipFormAlerts } from "./partnership-form-alerts";

type LinkPartnerFormProps = { personId: string; candidates: readonly PersonListItem[] };

export function LinkPartnerForm({ personId, candidates }: LinkPartnerFormProps) {
  const t = useTranslations("partnerships");
  const router = useRouter();
  const [partnerId, setPartnerId] = useState<string | null>(null);
  const form = usePartnershipForm(EMPTY_PARTNERSHIP_FORM);
  const personHref = `/persons/${personId}`;

  function failureMessage(code: string): string {
    if (code === "DUPLICATE") return t("errors.duplicate");
    if (code === "NOT_FOUND") return t("errors.notFound");
    return t("errors.generic");
  }

  async function submit() {
    if (partnerId === null) return form.setState({ status: "missingSelection" });
    const payload = { personAId: personId, personBId: partnerId, ...toUnionPayload(form.values) };
    const check = createPartnershipSchema.safeParse(payload);
    if (!check.success) return form.showErrors(issuesToPartnershipErrors(check.error.issues), null);

    form.setState({ status: "submitting" });
    const result = await addPartnership(payload);
    switch (result.status) {
      case "saved":
        router.push(personHref);
        router.refresh();
        return;
      case "invalid":
        return form.showErrors(result.fieldErrors, null);
      case "failed":
        return form.showErrors({}, failureMessage(result.code));
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submit();
  }

  const isMissingSelection = form.state.status === "missingSelection";

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
      <PartnershipFormAlerts formError={form.formError} hasFieldErrors={form.hasFieldErrors} />
      <PersonPicker
        name="partner"
        legend={t("form.candidates")}
        candidates={candidates}
        selectedId={partnerId}
        onSelect={(id) => {
          setPartnerId(id);
          if (isMissingSelection) form.setState({ status: "idle" });
        }}
        error={isMissingSelection ? t("form.selectPerson") : form.errorText("personBId")}
      />
      <PartnershipFields values={form.values} errorText={form.errorText} onChange={form.onChange} />
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <LinkButton href={personHref} variant="secondary">
          {t("form.cancel")}
        </LinkButton>
        <Button type="submit" disabled={form.isSubmitting} aria-busy={form.isSubmitting}>
          {form.isSubmitting ? t("form.submitting") : t("form.submit")}
        </Button>
      </div>
    </form>
  );
}
