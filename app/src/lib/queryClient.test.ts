import { describe, expect, it } from "vitest";
import { ownerDependentKeys, ownerScopes, queryClient } from "./queryClient";

const retryDelay = () => {
  const { retryDelay: delay } = queryClient.getDefaultOptions().queries ?? {};

  if (typeof delay !== "function") {
    throw new Error("retryDelay is not configured as a function");
  }

  return delay;
};

describe("queryClient", () => {
  it("retryDelay_earlyAttempts_backsOffExponentially", () => {
    const delay = retryDelay();

    expect(delay(0, new Error("boom"))).toBe(1000);
    expect(delay(1, new Error("boom"))).toBe(2000);
    expect(delay(2, new Error("boom"))).toBe(4000);
  });

  it("retryDelay_lateAttempts_isCappedAtEightSeconds", () => {
    const delay = retryDelay();

    expect(delay(3, new Error("boom"))).toBe(8000);
    expect(delay(10, new Error("boom"))).toBe(8000);
  });

  it("challenges_dependOnOwnAscents_soTheyAreNeverServedAsFresh", () => {
    expect(ownerDependentKeys).toContainEqual(["social", "challenges"]);
    expect(queryClient.getQueryDefaults(["social", "challenges"]).staleTime).toBe(0);
  });

  it("mutations_withoutNetwork_failInsteadOfWaitingPaused", () => {
    expect(queryClient.getDefaultOptions().mutations?.networkMode).toBe("always");
  });

  it("mutations_byDefault_doNotRetry", () => {
    expect(queryClient.getDefaultOptions().mutations?.retry).toBe(false);
  });

  it("catalogueData_isCachedForHalfAMinute", () => {
    expect(queryClient.getDefaultOptions().queries?.staleTime).toBe(30_000);
  });

  it("ownerData_isNeverServedStale", () => {
    for (const scope of ownerScopes) {
      expect(queryClient.getQueryDefaults([scope, "anything"]).staleTime).toBe(
        0,
      );
    }
  });
});
