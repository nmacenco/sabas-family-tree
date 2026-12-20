// src/components/ui/alert.tsx
// Status message. Color is never the only channel: the text carries the meaning.
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export type AlertTone = "info" | "warning" | "danger" | "success";

const TONES: Record<AlertTone, string> = {
  info: "border-border text-foreground",
  warning: "border-warning text-warning",
  danger: "border-danger text-danger",
  success: "border-success text-success",
};

type AlertProps = { tone?: AlertTone; children: ReactNode; className?: string };

export function Alert({ tone = "info", children, className }: AlertProps) {
  const isUrgent = tone === "danger" || tone === "warning";
  return (
    <div
      role={isUrgent ? "alert" : "status"}
      className={cn("rounded-md border bg-surface p-4 text-sm", TONES[tone], className)}
    >
      {children}
    </div>
  );
}
