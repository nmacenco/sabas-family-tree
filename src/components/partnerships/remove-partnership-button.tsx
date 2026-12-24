"use client";
// src/components/partnerships/remove-partnership-button.tsx
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { removePartnership } from "@/lib/partnerships/api-client";

type RemovePartnershipButtonProps = { partnershipId: string; partnerName: string };

export function RemovePartnershipButton({
  partnershipId,
  partnerName,
}: RemovePartnershipButtonProps) {
  const t = useTranslations("partnerships.remove");
  const router = useRouter();

  async function confirmRemove() {
    const result = await removePartnership(partnershipId);
    if (result.status === "failed") return t("error");
    router.refresh();
    return null;
  }

  return (
    <ConfirmDialog
      trigger={{
        label: t("button"),
        ariaLabel: t("buttonLabel", { name: partnerName }),
        variant: "secondary",
      }}
      title={t("confirmTitle", { name: partnerName })}
      body={t("confirmBody")}
      confirmLabel={t("confirm")}
      pendingLabel={t("removing")}
      cancelLabel={t("cancel")}
      onConfirm={confirmRemove}
    />
  );
}
