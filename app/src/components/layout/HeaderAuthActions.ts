import { useSessionState as useSessionStore } from "@/lib/auth/session";

export interface SessionStateResponse {
  authenticated: boolean;
  userId: string | null;
  email: string | null;
  emailVerified: boolean | null;
}

export const useSessionState = (): { data: SessionStateResponse | undefined } => {
  const { status, session } = useSessionStore();

  if (status === "unknown") {
    return { data: undefined };
  }

  return {
    data: {
      authenticated: status === "authenticated",
      userId: session?.userId ?? null,
      email: session?.email ?? null,
      emailVerified: session?.emailVerified ?? null,
    },
  };
};
