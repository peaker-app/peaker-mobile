import { useQuery } from "@tanstack/react-query";
import { shouldRetry } from "@/hooks/usePagedQuery";
import { apiFetch, buildQuery } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import type { KudoSummary } from "@/lib/social/kudos";
import type { KudosResponse } from "@/types/api";

export const kudoSummaryKey = (ascentId: string) => ["social", "kudo-summary", ascentId] as const;

export const useKudoSummary = (ascentId: string) =>
  useQuery({
    queryKey: kudoSummaryKey(ascentId),
    queryFn: async (): Promise<KudoSummary> => {
      const kudos = await apiFetch<KudosResponse>(`${endpoints.social.kudos(ascentId)}${buildQuery({ page: 1, size: 1 })}`);

      return { count: kudos.count, hasKudoed: kudos.hasKudoed };
    },
    retry: shouldRetry,
  });
