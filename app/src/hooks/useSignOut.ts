"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useRouter } from "@/i18n/navigation";
import {
  revokeEverySession,
  signOut as revokeSession,
} from "@/lib/auth/session";
import { useEmailConfirmation } from "@/stores/emailConfirmation";
import { useProblemToast } from "./useProblemToast";

export const useSignOut = () => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const reportProblem = useProblemToast();
  const [pending, setPending] = useState(false);
  const clearUnconfirmed = useEmailConfirmation((state) => state.clear);

  const signOut = async () => {
    setPending(true);
    router.replace("/");
    await revokeSession();
    queryClient.clear();
    clearUnconfirmed();
  };

  const signOutEverywhere = async () => {
    setPending(true);

    try {
      await revokeEverySession();
    } catch (error) {
      setPending(false);
      reportProblem(error);
      return;
    }

    await signOut();
  };

  return { pending, signOut, signOutEverywhere };
};
