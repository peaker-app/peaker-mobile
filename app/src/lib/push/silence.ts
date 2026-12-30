import { isPushAvailable, push } from "@/lib/native/push";
import { usePushPreference } from "@/stores/pushPreference";

export const silencePush = async (): Promise<void> => {
  if (isPushAvailable() && usePushPreference.getState().enabled) {
    await push.unregister().catch(() => undefined);
  }
};
