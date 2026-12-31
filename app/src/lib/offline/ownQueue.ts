import { getSessionState, useSessionState } from "@/lib/auth/sessionStore";
import {
  discardQueuedAscent,
  queuedAscents,
  useOfflineQueue,
  type QueuedAscent,
} from "./queue";

const isOwnedBy = (entry: QueuedAscent, userId: string | undefined): boolean =>
  userId !== undefined && entry.ownerId === userId;

export const isOwn = (entry: QueuedAscent): boolean =>
  isOwnedBy(entry, getSessionState().session?.userId);

export const useOwnQueuedAscents = (): QueuedAscent[] => {
  const userId = useSessionState().session?.userId;
  const entries = useOfflineQueue((state) => state.entries);

  return entries.filter((entry) => isOwnedBy(entry, userId));
};

export const discardOwnQueue = async (): Promise<void> => {
  for (const entry of queuedAscents().filter(isOwn)) {
    await discardQueuedAscent(entry.clientAscentId);
  }
};
