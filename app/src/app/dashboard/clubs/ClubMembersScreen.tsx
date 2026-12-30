import { useParams } from "react-router";
import { useTranslations } from "use-intl";
import { ClubLoader } from "@/app/clubs/ClubLoader";
import { ClubMembersManager } from "@/components/features/clubs/ClubMembersManager";
import { Breadcrumb } from "@/components/layout/Breadcrumb";
import { canManage } from "@/lib/clubs/clubs";
import type { ClubDetailResponse } from "@/types/api";

const ClubMembers = ({ club }: { club: ClubDetailResponse }) => {
  const t = useTranslations("clubs.manage");
  const nav = useTranslations("nav");

  return (
    <main className="flex flex-1 flex-col gap-6 p-6">
      <Breadcrumb
        steps={[
          { label: nav("clubs"), href: "/dashboard/clubs" },
          { label: club.name, href: `/clubs/${club.slug}` },
          { label: t("title") },
        ]}
      />
      <h1 className="text-xl leading-relaxed font-semibold text-start">{t("title")}</h1>
      <ClubMembersManager club={club} />
    </main>
  );
};

export const ClubMembersScreen = () => {
  const { slug = "" } = useParams();

  return (
    <ClubLoader slug={slug} accepts={(club) => canManage(club.myRole)}>
      {(club) => <ClubMembers club={club} />}
    </ClubLoader>
  );
};
