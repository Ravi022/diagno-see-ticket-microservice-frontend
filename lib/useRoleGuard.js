"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { getCurrentUser, ROLE_KEY } from "./auth";

const VALID_ROLES = ["radiologist", "technician"];

export function useRoleGuard(allowedRole) {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    let role = null;
    const urlRole = searchParams.get("role");

    // URL role first
    if (urlRole && VALID_ROLES.includes(urlRole)) {
      role = urlRole;
      localStorage.setItem(ROLE_KEY, role);
    } else {
      // JWT role is source of truth (per docs)
      const user = getCurrentUser();
      if (user?.role && VALID_ROLES.includes(user.role)) {
        role = user.role;
        localStorage.setItem(ROLE_KEY, role);
      } else {
        // Fallback only if JWT decode fails
        const stored = localStorage.getItem(ROLE_KEY);
        if (stored && VALID_ROLES.includes(stored)) role = stored;
      }
    }

    if (!role) {
      router.replace("/");
      return;
    }

    if (role !== allowedRole) {
      router.replace(role === "technician" ? "/technician/dashboard" : "/radiologist/dashboard");
    }
  }, [allowedRole, router, searchParams]);
}


