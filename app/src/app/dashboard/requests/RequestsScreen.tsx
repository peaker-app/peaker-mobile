import { useSearchParams } from "react-router";
import { useTranslations } from "use-intl";
import { FollowRequestsPage } from "@/components/features/social/FollowRequestsPage";
import { parseRequestsTab } from "@/lib/social/followRequests";

export const RequestsScreen = () => {
  const t = useTranslations("social.requests");
  const [searchParams] = useSearchParams();
  const tab = parseRequestsTab(searchParams.get("tab") ?? undefined);

  return (
    <main className="flex flex-1 flex-col gap-6 p-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-xl leading-relaxed font-semibold text-start">{t("title")}</h1>
        <p className="text-sm leading-relaxed text-muted-foreground text-start">{t("intro")}</p>
      </header>
      <FollowRequestsPage tab={tab} />
    </main>
  );
};
