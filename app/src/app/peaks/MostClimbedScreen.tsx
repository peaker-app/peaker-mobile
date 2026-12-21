import { useSearchParams } from "react-router";
import { useTranslations } from "use-intl";
import {
  pageSize,
  parsePeakQuery,
} from "@/app/[locale]/(public)/peaks/searchParams";
import { PagedErrorState } from "@/app/PagedErrorState";
import { parsePageParam } from "@/app/pageParam";
import { EmptyState } from "@/components/feedback/EmptyState";
import { PeakCard } from "@/components/features/peaks/PeakCard";
import { PeakPagination } from "@/components/features/peaks/PeakPagination";
import { Skeleton } from "@/components/ui/Skeleton";
import { usePagedQuery } from "@/hooks/usePagedQuery";
import { endpoints } from "@/lib/api/endpoints";
import { usePeaksByIds } from "@/lib/peaks/peaksByIds";
import { toRankedCard } from "@/lib/peaks/rankedCard";
import type { MostClimbedPeakResponse, PagedResponse } from "@/types/api";

const rankingPath = "/peaks/most-climbed";

const RankingSkeleton = () => (
  <ul className="grid grid-cols-1 gap-3">
    {Array.from({ length: pageSize }, (_unused, index) => (
      <li key={index}>
        <Skeleton className="h-24 w-full" />
      </li>
    ))}
  </ul>
);

const RankedPeaks = ({
  ranking,
  page,
}: {
  ranking: PagedResponse<MostClimbedPeakResponse>;
  page: number;
}) => {
  const t = useTranslations("peaks.mostClimbed");
  const peaks = usePeaksByIds(ranking.items.map((entry) => entry.peakId));

  if (ranking.items.length === 0) {
    return <EmptyState title={t("empty")} description={t("emptyHint")} />;
  }

  return (
    <>
      <ol className="grid grid-cols-1 gap-3">
        {ranking.items.map((entry) => (
          <PeakCard key={entry.peakId} peak={toRankedCard(entry, peaks.get(entry.peakId))} />
        ))}
      </ol>
      <PeakPagination
        query={{ ...parsePeakQuery({}), page }}
        totalPages={ranking.totalPages}
        path={rankingPath}
      />
    </>
  );
};

type RankingQuery = ReturnType<typeof usePagedQuery<MostClimbedPeakResponse>>;

const RankingBody = ({ ranking, page }: { ranking: RankingQuery; page: number }) => {
  if (ranking.isError) {
    return (
      <PagedErrorState
        error={ranking.error}
        firstPagePath={rankingPath}
        onRetry={() => void ranking.refetch()}
      />
    );
  }

  return ranking.isPending ? <RankingSkeleton /> : <RankedPeaks ranking={ranking.data} page={page} />;
};

export const MostClimbedScreen = () => {
  const t = useTranslations("peaks.mostClimbed");
  const [params] = useSearchParams();
  const page = parsePageParam(params.get("page"));

  const ranking = usePagedQuery<MostClimbedPeakResponse>(
    ["ascents", "mostClimbedPeaks"],
    endpoints.ascents.mostClimbedPeaks,
    { page, size: pageSize },
  );

  return (
    <main className="flex flex-1 flex-col gap-4 p-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-xl leading-relaxed font-semibold text-start">{t("title")}</h1>
        <p className="text-sm leading-relaxed text-muted-foreground text-start">
          {t("subtitle")}
        </p>
      </header>
      <RankingBody ranking={ranking} page={page} />
    </main>
  );
};
