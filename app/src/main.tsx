import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "@/app/App";
import { connectAppFocus } from "@/lib/native/appFocus";
import { startOfflineSync } from "@/lib/offline/connectivity";
import { useOfflineQueue } from "@/lib/offline/queue";
import { forgetCacheWhenSessionEnds } from "@/lib/offline/sessionCache";
import { useEmailConfirmation } from "@/stores/emailConfirmation";
import { usePreferences } from "@/stores/preferences";
import { usePushPreference } from "@/stores/pushPreference";
import "@/styles/globals.css";

const container = document.getElementById("root");

if (!container) {
  throw new Error("Missing #root container in index.html");
}

connectAppFocus();
forgetCacheWhenSessionEnds();
void usePreferences.hydrate();
void usePushPreference.hydrate();
void useEmailConfirmation.hydrate();
void useOfflineQueue.hydrate().then(startOfflineSync);

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
