"use client";
// src/components/persons/delete-person-button.tsx
// Soft delete with explicit confirmation (docs/design/ux.md > Feedback).
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { deletePerson } from "@/lib/persons/api-client";

type DeletePersonButtonProps = { personId: string };

type DeleteState =
  { status: "idle" } | { status: "deleting" } | { status: "error"; message: string };

export function DeletePersonButton({ personId }: DeletePersonButtonProps) {
  const t = useTranslations("persons.delete");
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [state, setState] = useState<DeleteState>({ status: "idle" });

  async function confirmDelete() {
    setState({ status: "deleting" });
    const result = await deletePerson(personId);
    if (result.status === "deleted") {
      dialogRef.current?.close();
      router.push("/persons");
      router.refresh();
      return;
    }
    const message = result.code === "HAS_RELATIONSHIPS" ? t("hasRelationships") : t("error");
    setState({ status: "error", message });
  }

  const isDeleting = state.status === "deleting";

  return (
    <>
      <Button
        variant="danger"
        onClick={() => {
          setState({ status: "idle" });
          dialogRef.current?.showModal();
        }}
      >
        {t("button")}
      </Button>
      <dialog
        ref={dialogRef}
        aria-labelledby="delete-person-title"
        className="m-auto w-[min(32rem,calc(100%-2rem))] rounded-lg border border-border bg-background p-6 text-foreground backdrop:bg-foreground/40"
      >
        <div className="flex flex-col gap-4">
          <h2 id="delete-person-title" className="text-lg font-semibold">
            {t("confirmTitle")}
          </h2>
          <p className="text-muted-foreground">{t("confirmBody")}</p>
          {state.status === "error" ? <Alert tone="danger">{state.message}</Alert> : null}
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={() => dialogRef.current?.close()}>
              {t("cancel")}
            </Button>
            <Button
              variant="danger"
              disabled={isDeleting}
              aria-busy={isDeleting}
              onClick={() => void confirmDelete()}
            >
              {isDeleting ? t("deleting") : t("confirm")}
            </Button>
          </div>
        </div>
      </dialog>
    </>
  );
}
