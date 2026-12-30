import { useQuery } from "@tanstack/react-query";
import { shouldRetry } from "@/hooks/usePagedQuery";
import { ApiError, apiFetch } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { useSessionState } from "@/lib/auth/session";
import { clubKey } from "@/lib/clubs/clubs";
import type { ClubDetailResponse } from "@/types/api";

const anonymousStaleTime = 300_000;

export const useClub = (slug: string) => {
  const { status } = useSessionState();

  return useQuery({
    queryKey: clubKey(slug),
    queryFn: () => apiFetch<ClubDetailResponse>(endpoints.social.clubBySlug(slug)),
    retry: shouldRetry,
    staleTime: status === "authenticated" ? 0 : anonymousStaleTime,
  });
};

export const isNotFound = (error: unknown): boolean => error instanceof ApiError && error.problem.status === 404;
