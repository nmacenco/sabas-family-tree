"use client";
// src/components/partnerships/edit-partnership-form.tsx
// Validate the full form locally. The API checks the patch against the latest stored union.
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useRef, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { LinkButton } from "@/components/ui/link-button";
import { usePartnershipForm } from "@/hooks/use-partnership-form";
import { editPartnership } from "@/lib/partnerships/api-client";
import {
  issuesToPartnershipErrors,
  toUnionPayload,
  type PartnershipFormValues,
} from "@/lib/partnerships/form-values";
import { partnershipUnionSchema } from "@/lib/partnerships/validators";
import { PartnershipFields } from "./partnership-fields";
import { PartnershipFormAlerts } from "./partnership-form-alerts";

type EditPartnershipFormProps = {
  personId: string;
  partnershipId: string;
  initialValues: PartnershipFormValues;
};

export function EditPartnershipForm({
  personId,
  partnershipId,
  initialValues,
}: EditPartnershipFormProps) {
  const t = useTranslations("partnerships");
  const router = useRouter();
  const form = usePartnershipForm(initialValues);
  // A server refresh can replace the props while the user still has the original draft.
  const original = useRef(initialValues);
  const personHref = `/persons/${personId}`;

  async function submit() {
    const payload = toUnionPayload(form.values);
    const check = partnershipUnionSchema.safeParse(payload);
    if (!check.success) return form.showErrors(issuesToPartnershipErrors(check.error.issues), null);

    form.setState({ status: "submitting" });
    const patch = toUnionPayload(form.values, original.current);
    const result = await editPartnership(partnershipId, patch);
    switch (result.status) {
      case "saved":
        router.push(personHref);
        router.refresh();
        return;
      case "invalid":
        return form.showErrors(result.fieldErrors, null);
      case "failed":
        return form.showErrors(
          {},
          result.code === "NOT_FOUND" ? t("errors.editNotFound") : t("errors.generic"),
        );
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submit();
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
      <PartnershipFormAlerts formError={form.formError} hasFieldErrors={form.hasFieldErrors} />
      <PartnershipFields values={form.values} errorText={form.errorText} onChange={form.onChange} />
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <LinkButton href={personHref} variant="secondary">
          {t("form.cancel")}
        </LinkButton>
        <Button type="submit" disabled={form.isSubmitting} aria-busy={form.isSubmitting}>
          {form.isSubmitting ? t("form.submitting") : t("form.saveChanges")}
        </Button>
      </div>
    </form>
  );
}
