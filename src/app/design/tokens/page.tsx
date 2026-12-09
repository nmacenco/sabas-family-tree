import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { cn } from "@/lib/cn";

// Página de desarrollo: solo fuera de producción. Las clases son literales para que
// Tailwind las genere; la paleta completa llega por @source inline en globals.css.
const SEMANTIC_TOKENS = [
  { name: "background", swatch: "bg-background", key: "background" },
  { name: "foreground", swatch: "bg-foreground", key: "foreground" },
  { name: "surface", swatch: "bg-surface", key: "surface" },
  { name: "surface-muted", swatch: "bg-surface-muted", key: "surfaceMuted" },
  { name: "border", swatch: "bg-border", key: "border" },
  { name: "muted-foreground", swatch: "bg-muted-foreground", key: "mutedForeground" },
  { name: "primary", swatch: "bg-primary", key: "primary" },
  { name: "primary-foreground", swatch: "bg-primary-foreground", key: "primaryForeground" },
  { name: "accent", swatch: "bg-accent", key: "accent" },
  { name: "success", swatch: "bg-success", key: "success" },
  { name: "warning", swatch: "bg-warning", key: "warning" },
  { name: "danger", swatch: "bg-danger", key: "danger" },
  { name: "ring", swatch: "bg-ring", key: "ring" },
] as const;

const PALETTES = ["brand", "neutral", "success", "warning", "danger"] as const;
const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const;

export default async function DesignTokensPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  const t = await getTranslations("design.tokens");

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-10 p-8">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-muted-foreground">{t("description")}</p>
      </header>

      <section className="flex flex-col gap-4">
        <h2 className="text-xl font-semibold">{t("semanticTitle")}</h2>
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-3">
          {SEMANTIC_TOKENS.map((token) => (
            <li key={token.name} className="flex flex-col gap-2">
              <div className={cn("h-16 rounded-md border border-border", token.swatch)} />
              <p className="text-sm font-medium">{`--${token.name}`}</p>
              <p className="text-xs text-muted-foreground">{t(`semantic.${token.key}`)}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-6">
        <h2 className="text-lg font-semibold text-foreground">{t("sampleTitle")}</h2>
        <p className="text-foreground">{t("sampleBody")}</p>
        <p className="text-muted-foreground">{t("sampleMuted")}</p>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {t("sampleButton")}
          </button>
          <span className="rounded-md bg-accent px-3 py-1 text-sm text-foreground">
            {t("semantic.accent")}
          </span>
          <span className="text-sm font-medium text-success">{t("semantic.success")}</span>
          <span className="text-sm font-medium text-warning">{t("semantic.warning")}</span>
          <span className="text-sm font-medium text-danger">{t("semantic.danger")}</span>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-xl font-semibold">{t("primitiveTitle")}</h2>
        {PALETTES.map((palette) => (
          <div key={palette} className="flex flex-col gap-1">
            <p className="text-sm font-medium">{palette}</p>
            <div className="grid grid-cols-11 gap-1">
              {STEPS.map((step) => (
                <div key={step} className="flex flex-col gap-1">
                  <div
                    className={cn(
                      "h-10 rounded-sm border border-border",
                      `bg-palette-${palette}-${step}`,
                    )}
                  />
                  <p className="text-center text-xs text-muted-foreground">{step}</p>
                </div>
              ))}
            </div>
          </div>
        ))}
      </section>
    </main>
  );
}
