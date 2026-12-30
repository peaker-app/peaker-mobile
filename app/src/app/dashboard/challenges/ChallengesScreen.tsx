import { useTranslations } from "use-intl";
import { ChallengesPage } from "@/components/features/challenges/ChallengesPage";

export const ChallengesScreen = () => {
  const t = useTranslations("challenges.page");

  return (
    <main className="flex flex-1 flex-col gap-6 p-6">
      <h1 className="text-xl leading-relaxed font-semibold text-start">{t("heading")}</h1>
      <ChallengesPage now={new Date().toISOString()} />
    </main>
  );
};
