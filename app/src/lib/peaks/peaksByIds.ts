import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import type { PagedResponse, PeakListItemResponse } from "@/types/api";

export const maxPeaksPerRequest = 100;

const noPeaks: ReadonlyMap<string, PeakListItemResponse> = new Map();

export const uniquePeakIds = (ids: readonly string[]): string[] =>
  [...new Set(ids)].slice(0, maxPeaksPerRequest);

export const peaksByIdsPath = (ids: readonly string[]): string => {
  const search = new URLSearchParams({ size: String(ids.length) });

  for (const id of ids) {
    search.append("ids", id);
  }

  return `${endpoints.peaks.list}?${search.toString()}`;
};

const fetchPeaksByIds = async (
  ids: readonly string[],
): Promise<ReadonlyMap<string, PeakListItemResponse>> => {
  const page = await apiFetch<PagedResponse<PeakListItemResponse>>(peaksByIdsPath(ids));

  return new Map(page.items.map((peak) => [peak.id, peak]));
};

export const usePeaksByIds = (
  ids: readonly string[],
): ReadonlyMap<string, PeakListItemResponse> => {
  const unique = uniquePeakIds(ids);
  const peaks = useQuery({
    queryKey: ["peaks", "byIds", unique],
    queryFn: () => fetchPeaksByIds(unique),
    enabled: unique.length > 0,
    retry: false,
  });

  return peaks.data ?? noPeaks;
};
