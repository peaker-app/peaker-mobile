import { useTranslations } from "use-intl";
import { ClubForm } from "@/components/features/clubs/ClubForm";

export const NewClubScreen = () => {
  const t = useTranslations("clubs.form");

  return (
    <main className="flex flex-1 flex-col gap-6 p-6">
      <h1 className="text-xl leading-relaxed font-semibold text-start">{t("createTitle")}</h1>
      <ClubForm />
    </main>
  );
};
