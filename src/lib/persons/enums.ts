// src/lib/persons/enums.ts
// UI-facing access to the person enum lists: components may not import @/db/* (lint), and
// src/db/schema/enums.ts stays the single source of the values.
export {
  DATE_PRECISION,
  NAME_STATUS,
  REVIEW_STATUS,
  SEX,
  type DatePrecision,
  type NameStatus,
  type ReviewStatus,
  type Sex,
} from "@/db/schema/enums";
