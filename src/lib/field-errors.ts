// src/lib/field-errors.ts
// First error per form field, shared by the forms that show API and Zod issues next to fields.

/** Field name (as in the API payload) → i18n key of its first error. */
export type FieldErrorMap<Key extends string> = Partial<Record<string, Key>>;

type Issue = { path: ReadonlyArray<PropertyKey>; message: string };

/** Zod or rule issues → first error per field. Issues without a field go under `form`. */
export function firstErrorPerField<Key extends string>(
  issues: ReadonlyArray<Issue>,
  toKey: (message: string) => Key,
): FieldErrorMap<Key> {
  const errors: FieldErrorMap<Key> = {};
  for (const issue of issues) {
    const field = issue.path[0];
    const name = typeof field === "string" ? field : "form";
    errors[name] ??= toKey(issue.message);
  }
  return errors;
}
