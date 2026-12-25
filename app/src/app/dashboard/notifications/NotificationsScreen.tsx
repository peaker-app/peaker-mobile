import { useTranslations } from "use-intl";
import { PushPermissionCard } from "@/app/push/PushPermissionCard";
import { NotificationsPage } from "@/components/features/moderation/NotificationsPage";
import { legalEntity } from "@/lib/legal/entity";

export const NotificationsScreen = () => {
  const t = useTranslations("moderation.notifications");

  return (
    <main className="flex flex-1 flex-col gap-6 p-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-xl leading-relaxed font-semibold text-start">{t("title")}</h1>
        <p className="text-sm leading-relaxed text-muted-foreground text-start">{t("intro")}</p>
      </header>
      <PushPermissionCard />
      <NotificationsPage contactEmail={legalEntity.email} />
    </main>
  );
};
