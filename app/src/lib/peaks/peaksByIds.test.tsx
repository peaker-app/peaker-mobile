import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { jsonResponse } from "@/test/authHarness";
import { maxPeaksPerRequest, peaksByIdsPath, uniquePeakIds, usePeaksByIds } from "./peaksByIds";

const fetchMock = vi.spyOn(globalThis, "fetch");

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    {children}
  </QueryClientProvider>
);

afterEach(() => {
  vi.clearAllMocks();
});

describe("peaksByIdsPath", () => {
  it("peaksByIdsPath_repeatsTheIdsParameterAndSizesThePageToFit", () => {
    expect(peaksByIdsPath(["a", "b"])).toBe("peaks?size=2&ids=a&ids=b");
  });
});

describe("uniquePeakIds", () => {
  it("uniquePeakIds_repeatedIds_keepsEachOnceAndCapsTheRequest", () => {
    const many = Array.from({ length: maxPeaksPerRequest + 5 }, (_unused, index) => `id-${index}`);

    expect(uniquePeakIds(["a", "a", "b"])).toEqual(["a", "b"]);
    expect(uniquePeakIds(many)).toHaveLength(maxPeaksPerRequest);
  });
});

describe("usePeaksByIds", () => {
  it("usePeaksByIds_noIds_doesNotCallTheGateway", () => {
    const { result } = renderHook(() => usePeaksByIds([]), { wrapper });

    expect(result.current.size).toBe(0);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("usePeaksByIds_withIds_indexesThePeaksById", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ items: [{ id: "a", name: "Aneto" }] }));

    const { result } = renderHook(() => usePeaksByIds(["a"]), { wrapper });

    await waitFor(() => expect(result.current.get("a")).toMatchObject({ name: "Aneto" }));
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain("/peaks?size=1&ids=a");
  });

  it("usePeaksByIds_gatewayFailure_degradesToNoPeaks", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ title: "Boom" }, 503));

    const { result } = renderHook(() => usePeaksByIds(["a"]), { wrapper });

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(result.current.size).toBe(0);
  });
});
