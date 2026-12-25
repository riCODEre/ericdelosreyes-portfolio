"use client";

import { ReactNode, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import { apiClient } from "@/app/services";
import { isUnauthorized, SESSION_EXPIRED_PARAM } from "../services";

type Props = {
  children: ReactNode;
};

type AuthState = "checking" | "ok" | "unreachable";

export default function AdminLayout({ children }: Props) {
  const router = useRouter();
  const [authState, setAuthState] = useState<AuthState>("checking");

  // While the dashboard is open, any 401 from a save/add/delete means the
  // session cookie expired: send the owner back to login instead of showing
  // a generic "save failed" that can never succeed on retry.
  useEffect(() => {
    const interceptorId = apiClient.interceptors.response.use(undefined, (error: unknown) => {
      const url = axios.isAxiosError(error) ? error.config?.url ?? "" : "";
      if (isUnauthorized(error) && !url.startsWith("/auth/")) {
        router.replace(`/fixer?${SESSION_EXPIRED_PARAM}=1`);
      }
      return Promise.reject(error);
    });

    return () => {
      apiClient.interceptors.response.eject(interceptorId);
    };
  }, [router]);

  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        await apiClient.get("/auth/me");
        if (mounted) {
          setAuthState("ok");
        }
      } catch (error) {
        console.error("Auth check failed:", error);
        if (!mounted) return;
        // Only a 401 means "not logged in". A timeout or server error must not
        // bounce a logged-in owner to the login page.
        if (isUnauthorized(error)) {
          router.replace("/fixer");
        } else {
          setAuthState("unreachable");
        }
      }
    })();

    return () => {
      mounted = false;
    };
  }, [router]);

  if (authState === "checking") {
    return <main className="p-6 text-gray-500">Checking authentication...</main>;
  }

  if (authState === "unreachable") {
    return <main className="p-6 text-gray-500">Could not reach the server to check your login. Refresh the page to try again.</main>;
  }

  return <>{children}</>;
}
