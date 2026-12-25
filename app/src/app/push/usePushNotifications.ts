import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect } from "react";
import { useNavigate } from "react-router";
import { useLocale, useTranslations } from "use-intl";
import type { Locale } from "@/i18n/config";
import { useSessionState } from "@/lib/auth/session";
import { notificationsQueryKey } from "@/lib/moderation/notifications";
import { isPushAvailable, push } from "@/lib/native/push";
import { markNotificationRead, unreadNotificationsKey } from "@/lib/notifications/inbox";
import { registerPushDevice } from "@/lib/push/devices";
import { usePushPreference } from "@/stores/pushPreference";

const inboxRoute = "/dashboard/notifications";

const appRoute = /^\/(?!\/)/;

export const routeOfPush = (path: string | undefined): string => (path && appRoute.test(path) ? path : inboxRoute);

const usePushRegistration = (): void => {
  const { session } = useSessionState();
  const locale = useLocale() as Locale;
  const channelName = useTranslations("push")("channel");
  const userId = session?.userId;
  const registered = usePushPreference((state) => state.enabled && state.ownerId === userId);
  const active = isPushAvailable() && userId !== undefined && registered;

  useEffect(() => {
    if (!active) {
      return;
    }

    const stop = push.onToken((token) => void registerPushDevice(token, locale).catch(() => undefined));
    void push.register(channelName).catch(() => undefined);

    return stop;
  }, [active, locale, channelName]);
};

const useInboxRefresh = () => {
  const queryClient = useQueryClient();

  return useCallback(async (): Promise<void> => {
    await queryClient.invalidateQueries({ queryKey: unreadNotificationsKey });
    await queryClient.invalidateQueries({ queryKey: notificationsQueryKey });
  }, [queryClient]);
};

export const usePushNotifications = (): void => {
  const navigate = useNavigate();
  const refreshInbox = useInboxRefresh();

  usePushRegistration();

  useEffect(() => (isPushAvailable() ? push.onReceived(() => void refreshInbox()) : undefined), [refreshInbox]);

  useEffect(() => {
    if (!isPushAvailable()) {
      return;
    }

    return push.onOpened(({ path, notificationId }) => {
      void navigate(routeOfPush(path));

      if (notificationId) {
        void markNotificationRead(notificationId).then(refreshInbox, () => undefined);
      }
    });
  }, [navigate, refreshInbox]);
};
