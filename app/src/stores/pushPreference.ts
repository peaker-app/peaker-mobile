import { createPersistedStore } from "./persistedStore";

interface PushPreferenceState {
  installationId?: string;
  ownerId?: string;
  enabled: boolean;
}

export const pushPreferenceKey = "peaker-push";

export const usePushPreference = createPersistedStore<PushPreferenceState>(pushPreferenceKey, { enabled: false });

export const installationId = (): string => {
  const known = usePushPreference.getState().installationId;

  if (known) {
    return known;
  }

  const created = crypto.randomUUID();
  usePushPreference.setState({ installationId: created });

  return created;
};
