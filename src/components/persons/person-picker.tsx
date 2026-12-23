// src/components/persons/person-picker.tsx
// Radio list to choose one person. Rendered inside a client form; the form owns the selection.
import { useId } from "react";
import type { PersonListItem } from "@/lib/persons/dto";
import { PersonLifespan } from "./person-lifespan";
import { PersonName } from "./person-name";

type PersonPickerProps = {
  name: string;
  legend: string;
  candidates: readonly PersonListItem[];
  selectedId: string | null;
  onSelect: (personId: string) => void;
  error?: string;
};

export function PersonPicker({
  name,
  legend,
  candidates,
  selectedId,
  onSelect,
  error,
}: PersonPickerProps) {
  const errorId = useId();
  return (
    <fieldset aria-describedby={error ? errorId : undefined} className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-medium text-foreground">{legend}</legend>
      {error ? (
        <p id={errorId} role="alert" className="text-sm text-danger">
          {error}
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
              name={name}
              value={person.id}
              checked={selectedId === person.id}
              onChange={() => onSelect(person.id)}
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
  );
}
