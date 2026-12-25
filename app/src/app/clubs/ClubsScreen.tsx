import { useSearchParams } from "react-router";
import { useTranslations } from "use-intl";
import { ClubSearch } from "@/components/features/clubs/ClubSearch";
import { Button } from "@/components/ui/Button";
import { Link } from "@/i18n/navigation";
import { parseClimberSearch } from "@/lib/social/climberSearch";

export const ClubsScreen = () => {
  const t = useTranslations("clubs.search");
  const [searchParams] = useSearchParams();

  return (
    <main className="flex flex-1 flex-col gap-4 p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-2">
          <h1 className="text-xl leading-relaxed font-semibold text-start">{t("title")}</h1>
          <p className="leading-relaxed text-muted-foreground text-start">{t("intro")}</p>
        </div>
        <Button asChild>
          <Link href="/dashboard/clubs/new">{t("create")}</Link>
        </Button>
      </div>
      <ClubSearch initial={parseClimberSearch(Object.fromEntries(searchParams))} />
    </main>
  );
};
