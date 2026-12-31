import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { jwt } from "@/test/authHarness";

const preferencesRemove = vi.fn().mockResolvedValue(undefined);

vi.mock("@capacitor/preferences", () => ({
  Preferences: {
    get: () => Promise.resolve({ value: null }),
    set: () => Promise.resolve(),
    remove: (options: unknown) => preferencesRemove(options),
  },
}));

const { markAnonymous, markAuthenticated } = await import(
  "@/lib/auth/sessionStore"
);
const { clearTokens } = await import("@/lib/auth/tokenStore");
const { queryClient } = await import("@/lib/queryClient");
const { queryCacheKey } = await import("./persister");
const { forgetCacheWhenSessionEnds } = await import("./sessionCache");

let stop: () => void;

beforeEach(() => {
  vi.clearAllMocks();
  stop = forgetCacheWhenSessionEnds();
  markAuthenticated(jwt({ sub: "u-1", email: "ana@peaker.app" }));
  queryClient.setQueryData(["profile", "me"], { displayName: "Ana" });
});

afterEach(() => {
  stop();
  queryClient.clear();
});

describe("forgetCacheWhenSessionEnds", () => {
  it("sessionEnds_theNextAccountDoesNotInheritTheCache", async () => {
    await clearTokens();

    expect(queryClient.getQueryData(["profile", "me"])).toBeUndefined();
    expect(preferencesRemove).toHaveBeenCalledWith({ key: queryCacheKey });
  });

  it("startsOffline_theCacheSurvivesBecauseTheSessionHasNotEnded", () => {
    markAnonymous();

    expect(queryClient.getQueryData(["profile", "me"])).toBeDefined();
  });
});
