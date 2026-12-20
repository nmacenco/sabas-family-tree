// src/components/ui/pagination.tsx
// Previous/next links. Texts arrive already translated.
import { LinkButton } from "./link-button";

type PaginationProps = {
  label: string;
  status: string;
  previousLabel: string;
  nextLabel: string;
  previousHref: string | null;
  nextHref: string | null;
};

export function Pagination({
  label,
  status,
  previousLabel,
  nextLabel,
  previousHref,
  nextHref,
}: PaginationProps) {
  return (
    <nav aria-label={label} className="flex flex-wrap items-center justify-between gap-3">
      {previousHref ? (
        <LinkButton href={previousHref} variant="secondary">
          {previousLabel}
        </LinkButton>
      ) : (
        <span />
      )}
      <p className="text-sm text-muted-foreground">{status}</p>
      {nextHref ? (
        <LinkButton href={nextHref} variant="secondary">
          {nextLabel}
        </LinkButton>
      ) : (
        <span />
      )}
    </nav>
  );
}
