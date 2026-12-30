import { useId } from "react";
import { toast } from "sonner";
import { useTranslations } from "use-intl";
import { Button } from "@/components/ui/Button";
import { Label } from "@/components/ui/Label";
import { useProblemMessage } from "@/hooks/useProblemToast";
import { push } from "@/lib/native/push";
import { usePushSettings } from "./usePushSettings";

export const PushSwitch = () => {
  const t = useTranslations("push");
  const toMessage = useProblemMessage();
  const inputId = useId();
  const helpId = useId();
  const { ready, active, blocked, enable, disable } = usePushSettings();

  if (!ready) {
    return null;
  }

  const onError = (error: unknown) => toast.error(toMessage(error));
  const change = (next: boolean) =>
    next
      ? enable.mutate(undefined, { onSuccess: (enabled) => (enabled ? toast.success(t("enabled")) : undefined), onError })
      : disable.mutate(undefined, { onSuccess: () => toast.success(t("disabled")), onError });

  return (
    <div className="flex items-start gap-3 rounded-md border border-border p-6">
      <input
        id={inputId}
        type="checkbox"
        role="switch"
        checked={enable.isPending || (active && !disable.isPending)}
        disabled={blocked || enable.isPending || disable.isPending}
        onChange={(event) => change(event.target.checked)}
        aria-describedby={helpId}
        className="mt-1 size-4"
      />
      <div className="flex flex-col gap-1">
        <Label htmlFor={inputId}>{t("switch.label")}</Label>
        <p id={helpId} className="text-sm leading-relaxed text-muted-foreground text-start">
          {t(blocked ? "blocked" : "switch.help")}
        </p>
        {blocked ? (
          <Button variant="outline" size="sm" className="mt-2 self-start" onClick={() => void push.openSettings()}>
            {t("openSettings")}
          </Button>
        ) : null}
      </div>
    </div>
  );
};
