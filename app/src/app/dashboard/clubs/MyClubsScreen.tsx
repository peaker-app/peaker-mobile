import { useTranslations } from "use-intl";
import { MyClubsPage } from "@/components/features/clubs/MyClubsPage";
import { Button } from "@/components/ui/Button";
import { Link } from "@/i18n/navigation";

export const MyClubsScreen = () => {
  const t = useTranslations("clubs.mine");

  return (
    <main className="flex flex-1 flex-col gap-6 p-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-2">
          <h1 className="text-xl leading-relaxed font-semibold text-start">{t("title")}</h1>
          <p className="text-sm leading-relaxed text-muted-foreground text-start">{t("intro")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link href="/clubs">{t("explore")}</Link>
          </Button>
          <Button asChild>
            <Link href="/dashboard/clubs/new">{t("create")}</Link>
          </Button>
        </div>
      </header>
      <MyClubsPage />
    </main>
  );
};
