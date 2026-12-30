import { FlagIcon, InboxIcon, TrophyIcon, UsersIcon } from "lucide-react";
import { useTranslations } from "use-intl";
import { Button } from "@/components/ui/Button";
import { Link } from "@/i18n/navigation";

export const SocialShortcuts = () => {
  const nav = useTranslations("nav");

  return (
    <nav aria-label={nav("label")} className="flex flex-wrap gap-2">
      <Button asChild variant="outline" className="gap-2">
        <Link href="/climbers">
          <UsersIcon aria-hidden className="size-4" />
          {nav("climbers")}
        </Link>
      </Button>
      <Button asChild variant="outline" className="gap-2">
        <Link href="/dashboard/clubs">
          <FlagIcon aria-hidden className="size-4" />
          {nav("clubs")}
        </Link>
      </Button>
      <Button asChild variant="outline" className="gap-2">
        <Link href="/dashboard/challenges">
          <TrophyIcon aria-hidden className="size-4" />
          {nav("challenges")}
        </Link>
      </Button>
      <Button asChild variant="outline" className="gap-2">
        <Link href="/dashboard/requests">
          <InboxIcon aria-hidden className="size-4" />
          {nav("requests")}
        </Link>
      </Button>
    </nav>
  );
};
