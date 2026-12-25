import { useParams } from "react-router";
import { useTranslations } from "use-intl";
import { ClubLoader } from "@/app/clubs/ClubLoader";
import { ClubForm } from "@/components/features/clubs/ClubForm";
import { DeleteClubSection } from "@/components/features/clubs/DeleteClubSection";
import { AvatarUploader } from "@/components/features/settings/AvatarUploader";
import { endpoints } from "@/lib/api/endpoints";
import { canManage } from "@/lib/clubs/clubs";
import type { ClubDetailResponse } from "@/types/api";

const EditClub = ({ club }: { club: ClubDetailResponse }) => {
  const t = useTranslations("clubs.form");

  return (
    <main className="flex flex-1 flex-col gap-8 p-6">
      <h1 className="text-xl leading-relaxed font-semibold text-start">{t("editTitle")}</h1>
      <AvatarUploader
        avatarUrl={club.avatarUrl}
        displayName={club.name}
        target={{ endpoint: endpoints.social.clubAvatar(club.id), namespace: "clubs.avatar" }}
      />
      <ClubForm club={club} />
      {club.myRole === "Owner" ? <DeleteClubSection club={club} /> : null}
    </main>
  );
};

export const EditClubScreen = () => {
  const { slug = "" } = useParams();

  return (
    <ClubLoader slug={slug} accepts={(club) => canManage(club.myRole)}>
      {(club) => <EditClub club={club} />}
    </ClubLoader>
  );
};
