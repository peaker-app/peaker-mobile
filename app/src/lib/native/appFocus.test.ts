import { focusManager } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { connectAppFocus, followAppState, type AppStateSource } from "./appFocus";

const sourceWith = () => {
  let listener: ((state: { isActive: boolean }) => void) | undefined;
  const remove = vi.fn().mockResolvedValue(undefined);
  const source: AppStateSource = {
    addListener: (_event, next) => {
      listener = next;

      return Promise.resolve({ remove });
    },
  };

  return { source, remove, emit: (isActive: boolean) => listener?.({ isActive }) };
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe("appFocus", () => {
  it("followAppState_forwardsEachChangeAndRemovesTheListener", async () => {
    const { source, remove, emit } = sourceWith();
    const handleFocus = vi.fn();

    const cleanup = followAppState(source)(handleFocus);
    emit(false);
    emit(true);
    cleanup();
    await Promise.resolve();

    expect(handleFocus.mock.calls).toEqual([[false], [true]]);
    expect(remove).toHaveBeenCalled();
  });

  it("connectAppFocus_onlyTakesOverFocusOnANativePlatform", () => {
    const setEventListener = vi.spyOn(focusManager, "setEventListener");
    const { source } = sourceWith();

    connectAppFocus(source, false);
    expect(setEventListener).not.toHaveBeenCalled();

    connectAppFocus(source, true);
    expect(setEventListener).toHaveBeenCalledTimes(1);
  });
});
