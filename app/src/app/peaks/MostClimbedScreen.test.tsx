import { screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { jsonResponse } from "@/test/authHarness";
import { renderWithProviders } from "@/test/renderWithProviders";
import type { MostClimbedPeakResponse, PagedResponse } from "@/types/api";

const { MostClimbedScreen } = await import("./MostClimbedScreen");

const teide: MostClimbedPeakResponse = {
  peakId: "11111111-1111-1111-1111-111111111111",
  peakName: "Teide",
  peakAltitudeMeters: 3715,
  ascentCount: 12,
};

const ranking = (
  items: MostClimbedPeakResponse[],
): PagedResponse<MostClimbedPeakResponse> => ({
  items,
  page: 1,
  size: 24,
  totalCount: items.length,
  totalPages: 1,
});

const fetchMock = vi.spyOn(globalThis, "fetch");

const requestedUrls = (): string[] => fetchMock.mock.calls.map((call) => String(call[0]));

const routeTo = (rankingResponse: Response) => {
  fetchMock.mockImplementation((input) =>
    Promise.resolve(
      String(input).includes("/peaks/most-climbed")
        ? rankingResponse
        : jsonResponse({
            items: [{ id: teide.peakId, name: "Teide", altitudeMeters: 3715, countryCode: "ES", region: null }],
            page: 1,
            size: 1,
            totalCount: 1,
            totalPages: 1,
          }),
    ),
  );
};

beforeEach(() => {
  routeTo(jsonResponse(ranking([teide])));
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("MostClimbedScreen", () => {
  it("mostClimbedScreen_withRankedPeaks_listsThemWithTheirAscentCount", async () => {
    renderWithProviders(<MostClimbedScreen />, { route: "/peaks/most-climbed" });

    expect(await screen.findByText("12 ascents")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Teide/ })).toHaveAttribute("href", `/peaks/${teide.peakId}`);
    expect(screen.getByRole("heading", { level: 1, name: "Most climbed peaks" })).toBeInTheDocument();
  });

  it("mostClimbedScreen_withRankedPeaks_asksTheCatalogueForThemInOneCall", async () => {
    renderWithProviders(<MostClimbedScreen />, { route: "/peaks/most-climbed" });

    await screen.findByText("12 ascents");

    expect(requestedUrls().filter((url) => url.includes(`/peaks?size=1&ids=${teide.peakId}`))).not.toHaveLength(0);
  });

  it("mostClimbedScreen_noPublicAscentsYet_saysSoInsteadOfAnEmptyList", async () => {
    routeTo(jsonResponse(ranking([])));

    renderWithProviders(<MostClimbedScreen />, { route: "/peaks/most-climbed" });

    expect(await screen.findByText("There are no public ascents yet.")).toBeInTheDocument();
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("mostClimbedScreen_rankingFails_showsAnErrorNotAnEmptyList", async () => {
    routeTo(jsonResponse({ title: "Boom" }, 400));

    renderWithProviders(<MostClimbedScreen />, { route: "/peaks/most-climbed" });

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(screen.queryByText("There are no public ascents yet.")).toBeNull();
  });
});
