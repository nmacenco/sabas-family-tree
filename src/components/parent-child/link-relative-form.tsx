"use client";
// src/components/parent-child/link-relative-form.tsx
// Links an existing person as parent or child. The tree rules run only in the API: they need
// the whole tree.
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useId, useState, type FormEvent } from "react";
import { PersonLifespan } from "@/components/persons/person-lifespan";
import { PersonName } from "@/components/persons/person-name";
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
  const selectionErrorId = useId();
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
      <fieldset
        aria-describedby={missingSelection ? selectionErrorId : undefined}
        className="flex flex-col gap-2"
      >
        <legend className="mb-2 text-sm font-medium text-foreground">{t("form.candidates")}</legend>
        {missingSelection ? (
          <p id={selectionErrorId} role="alert" className="text-sm text-danger">
            {t("form.selectPerson")}
          </p>
        ) : null}
        <div className="flex flex-col divide-y divide-border rounded-lg border border-border bg-surface">
          {candidates.map((person) => (
            <label
              key={person.id}
              className="flex min-h-12 cursor-pointer items-center gap-3 px-4 py-3 hover:bg-surface-muted"
            >
              <input
                type="radio"
                name="relative"
                value={person.id}
                checked={relativeId === person.id}
                onChange={() => {
                  setRelativeId(person.id);
                  if (missingSelection) setState({ status: "idle" });
                }}
                className="size-4 accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              />
              <span className="flex flex-1 flex-wrap items-baseline justify-between gap-2">
                <span className="text-foreground">
                  <PersonName name={person.name} isDoubtful={person.isDoubtful} />
                </span>
                <PersonLifespan birthYear={person.birthYear} deathYear={person.deathYear} />
              </span>
            </label>
          ))}
        </div>
      </fieldset>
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
