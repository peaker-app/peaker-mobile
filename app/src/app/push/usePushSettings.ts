import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale } from "use-intl";
import type { Locale } from "@/i18n/config";
import { useSessionState } from "@/lib/auth/session";
import { isPushAvailable, push } from "@/lib/native/push";
import { registerPushDevice, removePushDevice } from "@/lib/push/devices";
import { silencePush } from "@/lib/push/silence";
import { usePushPreference } from "@/stores/pushPreference";

const permissionKey = ["device", "push-permission"] as const;

const usePushPermission = () =>
  useQuery({
    queryKey: permissionKey,
    queryFn: push.permission,
    enabled: isPushAvailable(),
    staleTime: 0,
    networkMode: "always",
    refetchOnWindowFocus: "always",
  });

const useEnablePush = (userId: string | undefined) => {
  const locale = useLocale() as Locale;
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (): Promise<boolean> => {
      const permission = await push.requestPermission();
      queryClient.setQueryData(permissionKey, permission);

      if (permission !== "granted") {
        return false;
      }

      await registerPushDevice(await push.obtainToken(), locale);
      usePushPreference.setState({ ownerId: userId, enabled: true });

      return true;
    },
  });
};

const useDisablePush = (userId: string | undefined) =>
  useMutation({
    mutationFn: async (): Promise<void> => {
      await removePushDevice();
      await silencePush();
      usePushPreference.setState({ ownerId: userId, enabled: false });
    },
  });

export const usePushSettings = () => {
  const { session } = useSessionState();
  const decided = usePushPreference((state) => state.ownerId === session?.userId);
  const enabled = usePushPreference((state) => state.enabled) && decided;
  const { data: permission } = usePushPermission();

  return {
    ready: isPushAvailable() && session !== undefined && permission !== undefined,
    active: enabled && permission === "granted",
    declined: decided && !enabled,
    blocked: permission === "denied",
    enable: useEnablePush(session?.userId),
    disable: useDisablePush(session?.userId),
  };
};
