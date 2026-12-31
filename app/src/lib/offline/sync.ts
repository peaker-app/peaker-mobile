import { ApiError, apiUpload } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { isRetryable, problemCodes } from "@/lib/api/problem";
import type { PhotoCandidate } from "@/lib/ascents/photos";
import { submitAscent } from "@/lib/ascents/submitAscent";
import { getSessionState } from "@/lib/auth/sessionStore";
import { feedQueryKey } from "@/lib/feed/feedPage";
import { ownerScopes, queryClient } from "@/lib/queryClient";
import { isOwn } from "./ownQueue";
import { deletePhotos, readPhotos, type StoredPhoto } from "./photoStore";
import {
  dropQueuedAscent,
  forgetQueuedPhoto,
  markAttempted,
  markRejected,
  queuedAscents,
  type QueuedAscent,
} from "./queue";

type ReplayOutcome = "synced" | "rejected" | "unreachable";

const transientStatuses = new Set([401, 408, 429]);

let inFlight: Promise<void> | undefined;

const isRejection = (error: unknown): error is ApiError =>
  error instanceof ApiError &&
  !isRetryable(error.problem) &&
  !transientStatuses.has(error.problem.status);

const invalidateOwnerData = (): void => {
  for (const queryKey of [...ownerScopes.map((scope) => [scope]), feedQueryKey]) {
    void queryClient.invalidateQueries({ queryKey });
  }
};

const uploadUnlessRejected = async (
  ascentId: string,
  photo: PhotoCandidate,
): Promise<void> => {
  const body = new FormData();
  body.append("file", photo.file);

  try {
    await apiUpload(endpoints.ascents.photos(ascentId), body);
  } catch (error) {
    if (!isRejection(error)) {
      throw error;
    }
  } finally {
    URL.revokeObjectURL(photo.previewUrl);
  }
};

const settlePhoto = async (
  ascentId: string,
  entry: QueuedAscent,
  stored: StoredPhoto,
): Promise<void> => {
  const [photo] = await readPhotos([stored]);

  if (photo) {
    await uploadUnlessRejected(ascentId, photo);
  }

  await deletePhotos([stored]);
  forgetQueuedPhoto(entry.clientAscentId, stored.path);
};

const send = async (entry: QueuedAscent): Promise<ReplayOutcome> => {
  const { ascentId } = await submitAscent({ request: entry.request, photos: [] });

  for (const stored of entry.photos) {
    if (!isOwn(entry)) {
      return "unreachable";
    }

    await settlePhoto(ascentId, entry, stored);
  }

  dropQueuedAscent(entry.clientAscentId);

  return "synced";
};

const replay = async (entry: QueuedAscent): Promise<ReplayOutcome> => {
  markAttempted(entry.clientAscentId);

  try {
    return await send(entry);
  } catch (error) {
    if (!isRejection(error)) {
      return "unreachable";
    }

    const [code] = problemCodes(error.problem);
    markRejected(entry.clientAscentId, code ?? `status.${error.problem.status}`);

    return "rejected";
  }
};

const ownPending = (): QueuedAscent[] =>
  queuedAscents().filter((queued) => queued.status === "pending" && isOwn(queued));

const drainQueue = async (): Promise<void> => {
  let synced = 0;

  if (getSessionState().status !== "authenticated") {
    return;
  }

  for (const entry of ownPending()) {
    const outcome = isOwn(entry) ? await replay(entry) : "unreachable";

    if (outcome === "unreachable") {
      break;
    }

    synced += outcome === "synced" ? 1 : 0;
  }

  if (synced > 0) {
    invalidateOwnerData();
  }
};

export const syncQueuedAscents = async (): Promise<void> => {
  inFlight ??= drainQueue().finally(() => {
    inFlight = undefined;
  });

  return inFlight;
};
