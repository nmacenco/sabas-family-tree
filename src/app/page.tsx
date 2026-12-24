import { getTranslations } from "next-intl/server";
import { LinkButton } from "@/components/ui/link-button";

export default async function Home() {
  const t = await getTranslations("home");

  return (
    <main className="flex flex-1 w-full flex-col items-center justify-center gap-4 p-16 text-center">
      <h1 className="text-3xl font-semibold tracking-tight">{t("title")}</h1>
      <p className="max-w-md text-lg text-muted-foreground">{t("description")}</p>
      <div className="flex flex-wrap justify-center gap-3">
        <LinkButton href="/persons">{t("personsLink")}</LinkButton>
        <LinkButton href="/tree" variant="secondary">
          {t("treeLink")}
        </LinkButton>
      </div>
    </main>
  );
}
