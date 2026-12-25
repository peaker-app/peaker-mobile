import { beforeEach, describe, expect, it } from "vitest";
import { installationId, usePushPreference } from "./pushPreference";

beforeEach(() => {
  usePushPreference.setState({ installationId: undefined });
});

describe("installationId", () => {
  it("installationId_firstUse_isCreatedOnceAndKept", () => {
    const first = installationId();

    expect(first).toMatch(/^[0-9a-f-]{36}$/);
    expect(installationId()).toBe(first);
  });
});
