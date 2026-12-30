import type { Locale } from "@/i18n/config";
import { apiFetch } from "@/lib/api/client";
import { getSessionState } from "@/lib/auth/sessionStore";
import { installationId, usePushPreference } from "@/stores/pushPreference";

const devicePath = (id: string): string => `social/me/push-devices/${id}`;

export const registerPushDevice = (token: string, locale: Locale): Promise<void> =>
  apiFetch<void>(devicePath(installationId()), {
    method: "PUT",
    body: JSON.stringify({ token, platform: "Android", locale }),
  });

export const removePushDevice = (): Promise<void> =>
  apiFetch<void>(devicePath(installationId()), { method: "DELETE" });

export const releasePushDevice = async (): Promise<void> => {
  const { enabled, ownerId } = usePushPreference.getState();

  if (enabled && ownerId === getSessionState().session?.userId) {
    await removePushDevice().catch(() => undefined);
  }
};
