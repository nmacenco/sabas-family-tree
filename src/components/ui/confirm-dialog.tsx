"use client";
// src/components/ui/confirm-dialog.tsx
// Button that asks for explicit confirmation before a destructive action
// (docs/design/ux.md > Feedback).
import { useId, useRef, useState } from "react";
import { Alert } from "./alert";
import { Button } from "./button";
import type { ButtonVariant } from "./button-styles";

type ConfirmDialogProps = {
  trigger: { label: string; ariaLabel?: string; variant?: ButtonVariant };
  title: string;
  body: string;
  confirmLabel: string;
  pendingLabel: string;
  cancelLabel: string;
  /** Resolves to the error to show, or to `null` on success, which closes the dialog. */
  onConfirm: () => Promise<string | null>;
};

type ConfirmState =
  { status: "idle" } | { status: "pending" } | { status: "error"; message: string };

export function ConfirmDialog({
  trigger,
  title,
  body,
  confirmLabel,
  pendingLabel,
  cancelLabel,
  onConfirm,
}: ConfirmDialogProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [state, setState] = useState<ConfirmState>({ status: "idle" });

  async function confirm() {
    setState({ status: "pending" });
    const message = await onConfirm();
    if (message === null) {
      setState({ status: "idle" });
      dialogRef.current?.close();
      return;
    }
    setState({ status: "error", message });
  }

  const isPending = state.status === "pending";

  return (
    <>
      <Button
        variant={trigger.variant ?? "danger"}
        aria-label={trigger.ariaLabel}
        disabled={isPending}
        onClick={() => {
          setState({ status: "idle" });
          dialogRef.current?.showModal();
        }}
      >
        {trigger.label}
      </Button>
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        onCancel={(event) => {
          if (isPending) event.preventDefault();
        }}
        className="m-auto w-[min(32rem,calc(100%-2rem))] rounded-lg border border-border bg-background p-6 text-foreground backdrop:bg-foreground/40"
      >
        <div className="flex flex-col gap-4">
          <h2 id={titleId} className="text-lg font-semibold">
            {title}
          </h2>
          <p className="text-muted-foreground">{body}</p>
          {state.status === "error" ? <Alert tone="danger">{state.message}</Alert> : null}
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button
              variant="secondary"
              disabled={isPending}
              onClick={() => dialogRef.current?.close()}
            >
              {cancelLabel}
            </Button>
            <Button
              variant="danger"
              disabled={isPending}
              aria-busy={isPending}
              onClick={() => void confirm()}
            >
              {isPending ? pendingLabel : confirmLabel}
            </Button>
          </div>
        </div>
      </dialog>
    </>
  );
}
