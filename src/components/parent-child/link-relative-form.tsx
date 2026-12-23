"use client";
// src/components/parent-child/link-relative-form.tsx
// Links an existing person as parent or child. The tree rules run only in the API: they need
// the whole tree.
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";
import { PersonPicker } from "@/components/persons/person-picker";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { LinkButton } from "@/components/ui/link-button";
import { SelectField } from "@/components/ui/select-field";
import { createLink } from "@/lib/parent-child/api-client";
import { PARENT_CHILD_KIND, type ParentChildKind } from "@/lib/parent-child/enums";
import { toParentEdge, type RelativeRole } from "@/lib/parent-child/role";
import type { PersonListItem } from "@/lib/persons/dto";

type LinkRelativeFormProps = {
  personId: string;
  role: RelativeRole;
  candidates: readonly PersonListItem[];
};

type SubmitState =
  | { status: "idle" }
  | { status: "submitting" }
  | { status: "missingSelection" }
  | { status: "error"; message: string };

export function LinkRelativeForm({ personId, role, candidates }: LinkRelativeFormProps) {
  const t = useTranslations("parentChild");
  const translate = useTranslations();
  const router = useRouter();
  const [relativeId, setRelativeId] = useState<string | null>(null);
  const [kind, setKind] = useState<ParentChildKind>("biological");
  const [state, setState] = useState<SubmitState>({ status: "idle" });
  const personHref = `/persons/${personId}`;

  function failureMessage(code: string): string {
    if (code === "DUPLICATE") return t("errors.duplicate");
    if (code === "NOT_FOUND") return t("errors.notFound");
    return t("errors.generic");
  }

  async function submit() {
    if (relativeId === null) {
      setState({ status: "missingSelection" });
      return;
    }
    setState({ status: "submitting" });
    const result = await createLink({ ...toParentEdge(personId, relativeId, role), kind });
    switch (result.status) {
      case "saved":
        router.push(personHref);
        router.refresh();
        return;
      case "invalid":
        setState({ status: "error", message: translate(result.key) });
        return;
      case "failed":
        setState({ status: "error", message: failureMessage(result.code) });
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submit();
  }

  const missingSelection = state.status === "missingSelection";
  const isSubmitting = state.status === "submitting";

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
      <PersonPicker
        name="relative"
        legend={t("form.candidates")}
        candidates={candidates}
        selectedId={relativeId}
        onSelect={(id) => {
          setRelativeId(id);
          if (missingSelection) setState({ status: "idle" });
        }}
        error={missingSelection ? t("form.selectPerson") : undefined}
      />
      <SelectField
        id="link-kind"
        label={t("form.kind")}
        value={kind}
        options={PARENT_CHILD_KIND.map((value) => ({ value, label: t(`kind.${value}`) }))}
        onChange={(event) => {
          const next = PARENT_CHILD_KIND.find((value) => value === event.target.value);
          if (next) setKind(next);
        }}
      />
      {state.status === "error" ? <Alert tone="danger">{state.message}</Alert> : null}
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
