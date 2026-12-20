"use client";
// src/components/persons/delete-person-button.tsx
// Soft delete with explicit confirmation (docs/design/ux.md > Feedback).
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { deletePerson } from "@/lib/persons/api-client";

type DeletePersonButtonProps = { personId: string };

export function DeletePersonButton({ personId }: DeletePersonButtonProps) {
  const t = useTranslations("persons.delete");
  const router = useRouter();

  async function confirmDelete() {
    const result = await deletePerson(personId);
    if (result.status === "failed") {
      return result.code === "HAS_RELATIONSHIPS" ? t("hasRelationships") : t("error");
    }
    router.push("/persons");
    router.refresh();
    return null;
  }

  return (
    <ConfirmDialog
      trigger={{ label: t("button") }}
      title={t("confirmTitle")}
      body={t("confirmBody")}
      confirmLabel={t("confirm")}
      pendingLabel={t("deleting")}
      cancelLabel={t("cancel")}
      onConfirm={confirmDelete}
    />
  );
}
