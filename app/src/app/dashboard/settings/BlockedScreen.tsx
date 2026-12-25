import { useTranslations } from "use-intl";
import { BlockedUsersPage } from "@/components/features/social/BlockedUsersPage";

export const BlockedScreen = () => {
  const t = useTranslations("social.blocked");

  return (
    <main className="flex flex-1 flex-col gap-6 p-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-xl leading-relaxed font-semibold text-start">{t("title")}</h1>
        <p className="text-sm leading-relaxed text-muted-foreground text-start">{t("intro")}</p>
      </header>
      <BlockedUsersPage />
    </main>
  );
};
