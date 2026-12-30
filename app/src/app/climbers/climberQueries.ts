import { useQuery } from "@tanstack/react-query";
import { shouldRetry } from "@/hooks/usePagedQuery";
import { apiFetch, buildQuery } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { useSessionState } from "@/lib/auth/session";
import type {
  FollowListItemResponse,
  PagedResponse,
  PublicProfileResponse,
  RelationshipSummaryResponse,
} from "@/types/api";

export type FollowListTab = "followers" | "following";

export const followListPageSize = 20;

const publicStaleTime = 300_000;

export const climberKey = (slug: string) => ["climber", slug] as const;

export const useClimberProfile = (slug: string) => {
  const { status } = useSessionState();

  return useQuery({
    queryKey: climberKey(slug),
    queryFn: () => apiFetch<PublicProfileResponse>(endpoints.profiles.bySlug(slug)),
    retry: shouldRetry,
    staleTime: status === "authenticated" ? 0 : publicStaleTime,
  });
};

export const useRelationshipSummary = (userId: string | undefined) =>
  useQuery({
    queryKey: ["social", "summary", userId],
    queryFn: () => apiFetch<RelationshipSummaryResponse>(endpoints.social.summary(userId ?? "")),
    enabled: userId !== undefined,
    retry: shouldRetry,
  });

const followListPath = (tab: FollowListTab, userId: string, page: number): string =>
  `${tab === "followers" ? endpoints.social.followers(userId) : endpoints.social.following(userId)}${buildQuery({
    page,
    size: followListPageSize,
  })}`;

export const useFollowList = (tab: FollowListTab, userId: string | undefined, page: number) =>
  useQuery({
    queryKey: ["social", "follow-list", tab, userId, page],
    queryFn: () => apiFetch<PagedResponse<FollowListItemResponse>>(followListPath(tab, userId ?? "", page)),
    enabled: userId !== undefined,
    retry: shouldRetry,
  });

export const parsePage = (raw: string | null): number => {
  const value = Number.parseInt(raw ?? "", 10);

  return Number.isFinite(value) && value > 1 ? value : 1;
};
