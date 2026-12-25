import { useTranslations } from "use-intl";
import { UnconfirmedEmailBanner } from "@/components/features/dashboard/UnconfirmedEmailBanner";
import { FeedPage } from "@/components/features/feed/FeedPage";
import { NotificationBell } from "@/components/layout/NotificationBell";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/Tabs";
import { DashboardGreeting } from "./DashboardGreeting";
import { DashboardStats } from "./DashboardStats";
import { RecentAscents } from "./RecentAscents";
import { SocialShortcuts } from "./SocialShortcuts";

export const DashboardScreen = () => {
  const nav = useTranslations("nav");
  const feed = useTranslations("feed");

  return (
    <main className="flex flex-1 flex-col gap-6 p-6">
      <div className="flex items-start justify-between gap-3">
        <DashboardGreeting />
        <NotificationBell />
      </div>
      <UnconfirmedEmailBanner />
      <SocialShortcuts />
      <Tabs defaultValue="feed">
        <TabsList aria-label={nav("home")}>
          <TabsTrigger value="feed">{feed("title")}</TabsTrigger>
          <TabsTrigger value="activity">{nav("dashboard")}</TabsTrigger>
        </TabsList>
        <TabsContent value="feed" className="flex flex-col gap-4">
          <p className="text-sm leading-relaxed text-muted-foreground text-start">{feed("intro")}</p>
          <FeedPage initialPage={null} />
        </TabsContent>
        <TabsContent value="activity" className="flex flex-col gap-6">
          <DashboardStats />
          <RecentAscents />
        </TabsContent>
      </Tabs>
    </main>
  );
};
