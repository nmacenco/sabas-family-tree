// src/lib/persons/list-columns.ts
// Columns behind PersonListRow, shared by the person list and the relatives of a person.
import { persons } from "@/db/schema";

export const personListColumns = {
  id: persons.id,
  givenName: persons.givenName,
  familyName: persons.familyName,
  nameStatus: persons.nameStatus,
  birthDate: persons.birthDate,
  birthDatePrecision: persons.birthDatePrecision,
  deathDate: persons.deathDate,
  deathDatePrecision: persons.deathDatePrecision,
  inTree: persons.inTree,
};
