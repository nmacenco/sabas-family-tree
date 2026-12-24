// src/components/partnerships/partnership-form-alerts.tsx
// Top of the union forms: the general error, or a summary when only fields have errors.
import { useTranslations } from "next-intl";
import { Alert } from "@/components/ui/alert";

type PartnershipFormAlertsProps = { formError: string | undefined; hasFieldErrors: boolean };

export function PartnershipFormAlerts({ formError, hasFieldErrors }: PartnershipFormAlertsProps) {
  const t = useTranslations("partnerships.form");
  if (formError) return <Alert tone="danger">{formError}</Alert>;
  return hasFieldErrors ? <Alert tone="danger">{t("fixErrors")}</Alert> : null;
}
