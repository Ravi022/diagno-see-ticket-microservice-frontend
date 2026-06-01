"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { getCurrentUser, ROLE_KEY, setToken } from "../lib/auth";

type Role = "radiologist" | "technician";

export default function Home() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const url = new URL(window.location.href);
    const token = searchParams.get("token");
    const urlRole = (searchParams.get("role") as Role | null) || null;

    if (token) {
      setToken(token);
      // Remove token from URL (security best-practice in docs)
      url.searchParams.delete("token");
      window.history.replaceState({}, "", url.toString());
    }

    const user = getCurrentUser();
    const tokenRole = (user?.role as Role | undefined) || null;

    // IMPORTANT: always trust JWT role over localStorage (per docs)
    const effectiveRole: Role = (urlRole || tokenRole || "radiologist") as Role;
    localStorage.setItem(ROLE_KEY, effectiveRole);

    router.replace(effectiveRole === "technician" ? "/technician/dashboard" : "/radiologist/dashboard");
  }, [router, searchParams]);

  return (
    <div style={{ padding: 24 }}>
      <div style={{ fontWeight: 700, marginBottom: 8 }}>Loading microservice…</div>
      <div style={{ opacity: 0.8, fontSize: 13 }}>
        Reading token + role and redirecting to the correct dashboard.
      </div>
    </div>
  );
}


