import { useSearchParams } from "react-router";
import { useTranslations } from "use-intl";
import { ClimberSearch } from "@/components/features/social/ClimberSearch";
import { parseClimberSearch } from "@/lib/social/climberSearch";

export const ClimbersScreen = () => {
  const t = useTranslations("social.search");
  const [searchParams] = useSearchParams();
  const initial = parseClimberSearch(Object.fromEntries(searchParams));

  return (
    <main className="flex flex-1 flex-col gap-4 p-6">
      <h1 className="text-xl leading-relaxed font-semibold text-start">
        {t("title")}
      </h1>
      <p className="leading-relaxed text-muted-foreground text-start">{t("intro")}</p>
      <ClimberSearch initial={initial} />
    </main>
  );
};
