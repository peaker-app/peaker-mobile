import { subscribeSessionEnd } from "@/lib/auth/sessionStore";
import { queryClient } from "@/lib/queryClient";
import { persistOptions } from "./persister";

const forgetCachedData = (): void => {
  queryClient.clear();
  void Promise.resolve(persistOptions.persister.removeClient()).catch(
    () => undefined,
  );
};

export const forgetCacheWhenSessionEnds = (): (() => void) =>
  subscribeSessionEnd(forgetCachedData);
