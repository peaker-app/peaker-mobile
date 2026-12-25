import { useTranslations } from "use-intl";
import { NoticeForm } from "@/components/features/moderation/NoticeForm";
import { Link } from "@/i18n/navigation";

export const NoticeScreen = () => {
  const t = useTranslations("moderation.notice");

  return (
    <main className="flex flex-1 flex-col gap-8 p-6">
      <header className="flex flex-col gap-3">
        <h1 className="text-xl leading-relaxed font-semibold text-start">{t("title")}</h1>
        <p className="leading-relaxed text-muted-foreground text-start">{t("intro")}</p>
        <p className="leading-relaxed text-muted-foreground text-start">{t("deadline")}</p>
        <p className="leading-relaxed text-muted-foreground text-start">
          {t.rich("dataUse", {
            privacy: (chunks) => (
              <Link href="/legal/privacy" className="font-medium text-foreground underline">
                {chunks}
              </Link>
            ),
          })}
        </p>
      </header>
      <NoticeForm />
    </main>
  );
};
