import { BellRingIcon } from "lucide-react";
import { toast } from "sonner";
import { useTranslations } from "use-intl";
import { Button } from "@/components/ui/Button";
import { useProblemMessage } from "@/hooks/useProblemToast";
import { push } from "@/lib/native/push";
import { usePushSettings } from "./usePushSettings";

export const PushPermissionCard = () => {
  const t = useTranslations("push");
  const toMessage = useProblemMessage();
  const { ready, active, declined, blocked, enable } = usePushSettings();

  if (!ready || active || declined) {
    return null;
  }

  const activate = () =>
    enable.mutate(undefined, {
      onSuccess: (enabled) => (enabled ? toast.success(t("enabled")) : undefined),
      onError: (error) => toast.error(toMessage(error)),
    });

  return (
    <section aria-labelledby="push-card-title" className="flex flex-col gap-3 rounded-md border border-border bg-card p-4">
      <h2 id="push-card-title" className="flex items-center gap-2 font-semibold text-start">
        <BellRingIcon aria-hidden className="size-5 text-primary" />
        {t("card.title")}
      </h2>
      <p className="text-sm leading-relaxed text-muted-foreground text-start">
        {t(blocked ? "blocked" : "card.description")}
      </p>
      {blocked ? (
        <Button variant="outline" className="self-start" onClick={() => void push.openSettings()}>
          {t("openSettings")}
        </Button>
      ) : (
        <Button variant="primary" className="self-start" disabled={enable.isPending} onClick={activate}>
          {t("card.activate")}
        </Button>
      )}
    </section>
  );
};
