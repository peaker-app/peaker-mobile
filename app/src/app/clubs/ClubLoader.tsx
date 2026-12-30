import type { ReactNode } from "react";
import { NotFoundScreen } from "@/app/NotFoundScreen";
import { ErrorState } from "@/components/feedback/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useProblemMessage } from "@/hooks/useProblemToast";
import type { ClubDetailResponse } from "@/types/api";
import { isNotFound, useClub } from "./clubQueries";

export interface ClubLoaderProps {
  slug: string;
  accepts?: (club: ClubDetailResponse) => boolean;
  children: (club: ClubDetailResponse) => ReactNode;
}

export const ClubLoader = ({ slug, accepts = () => true, children }: ClubLoaderProps) => {
  const toMessage = useProblemMessage();
  const club = useClub(slug);

  if (club.isPending) {
    return (
      <main className="flex-1 p-6">
        <Skeleton aria-hidden className="h-40 w-full" />
      </main>
    );
  }

  if (club.isError && !isNotFound(club.error)) {
    return (
      <main className="flex-1 p-6">
        <ErrorState message={toMessage(club.error)} onRetry={() => void club.refetch()} />
      </main>
    );
  }

  return club.isSuccess && accepts(club.data) ? children(club.data) : <NotFoundScreen />;
};
