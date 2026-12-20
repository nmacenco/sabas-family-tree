"use client";
// src/components/parent-child/remove-link-button.tsx
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { removeLink } from "@/lib/parent-child/api-client";

type RemoveLinkButtonProps = { linkId: string; personName: string };

export function RemoveLinkButton({ linkId, personName }: RemoveLinkButtonProps) {
  const t = useTranslations("parentChild.remove");
  const router = useRouter();

  async function confirmRemove() {
    const result = await removeLink(linkId);
    if (result.status === "failed") return t("error");
    router.refresh();
    return null;
  }

  return (
    <ConfirmDialog
      trigger={{
        label: t("button"),
        ariaLabel: t("buttonLabel", { name: personName }),
        variant: "secondary",
      }}
      title={t("confirmTitle", { name: personName })}
      body={t("confirmBody")}
      confirmLabel={t("confirm")}
      pendingLabel={t("removing")}
      cancelLabel={t("cancel")}
      onConfirm={confirmRemove}
    />
  );
}
