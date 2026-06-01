"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getCurrentUser, ROLE_KEY, TOKEN_KEY } from "../lib/auth";
import NotificationBell from "./notification/NotificationBell";

export default function AppHeader() {
  const mainAppBase = (
    process.env.NEXT_PUBLIC_MAIN_APP_URL || "http://localhost:3000"
  ).replace(/\/$/, "");
  const [role, setRole] = useState<string | null>(null);

  useEffect(() => {
    const user = getCurrentUser();
    const r =
      (user?.role as string | undefined) || localStorage.getItem(ROLE_KEY);
    setRole(r || null);
  }, []);

  const exitToMainApp = () => {
    if (typeof window === "undefined") return;
    window.location.href = `${mainAppBase}/`;
  };

  const logoutToMainApp = () => {
    if (typeof window === "undefined") return;
    localStorage.removeItem(ROLE_KEY);
    localStorage.removeItem(TOKEN_KEY);
    window.location.href = `${mainAppBase}/login`;
  };

  return (
    <div
      style={{
        position: "sticky",
        top: 0,
        zIndex: 50,
        background: "rgba(7, 11, 18, 0.88)",
        backdropFilter: "blur(12px)",
        WebkitBackdropFilter: "blur(12px)",
        borderBottom: "1px solid rgba(255,255,255,0.07)",
      }}
    >
      <div
        style={{
          maxWidth: 1200,
          margin: "0 auto",
          padding: "0 24px",
          height: 56,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
        }}
      >
        {/* Left: wordmark + role pill */}
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <Link
            href="/"
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              textDecoration: "none",
            }}
          >
            {/* Logo mark */}
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: 7,
                background: "hsl(203, 73%, 55%)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <rect
                  x="1"
                  y="1"
                  width="5"
                  height="5"
                  rx="1.2"
                  fill="white"
                  fillOpacity="0.95"
                />
                <rect
                  x="8"
                  y="1"
                  width="5"
                  height="5"
                  rx="1.2"
                  fill="white"
                  fillOpacity="0.6"
                />
                <rect
                  x="1"
                  y="8"
                  width="5"
                  height="5"
                  rx="1.2"
                  fill="white"
                  fillOpacity="0.6"
                />
                <rect
                  x="8"
                  y="8"
                  width="5"
                  height="5"
                  rx="1.2"
                  fill="white"
                  fillOpacity="0.35"
                />
              </svg>
            </div>
            <span
              style={{
                fontWeight: 800,
                fontSize: 15,
                color: "#f0f6ff",
                letterSpacing: "-0.01em",
              }}
            >
              GenAI DR
            </span>
          </Link>

          {/* Divider */}
          <div
            style={{
              width: 1,
              height: 16,
              background: "rgba(255,255,255,0.12)",
            }}
          />
          
          {/* Ticket Icon */}
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <Link href="/" style={{ fontWeight: 800, letterSpacing: 0.2 }}>
              🎫 Tickets
            </Link>
          </div>

          {/* Role pill */}
          {role && (
            <span
              style={{
                fontSize: 11,
                fontWeight: 600,
                color: "hsl(203.77, 87.60%, 62%)",
                background: "hsla(203.77, 87.60%, 52.55%, 0.12)",
                border: "1px solid hsla(203.77, 87.60%, 52.55%, 0.22)",
                borderRadius: 99,
                padding: "2px 10px",
                letterSpacing: "0.04em",
                textTransform: "uppercase",
              }}
            >
              {role}
            </span>
          )}
        </div>

        {/* Right: actions */}
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {role === "technician" && <NotificationBell />}

          {role === "radiologist" && (
            <button
              onClick={exitToMainApp}
              style={{
                padding: "6px 16px",
                fontSize: 13,
                fontWeight: 600,
                color: "rgba(255,255,255,0.65)",
                background: "rgba(255,255,255,0.06)",
                border: "1px solid rgba(255,255,255,0.10)",
                borderRadius: 8,
                cursor: "pointer",
                transition: "background 0.15s, color 0.15s",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = "rgba(255,255,255,0.10)";
                e.currentTarget.style.color = "#fff";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = "rgba(255,255,255,0.06)";
                e.currentTarget.style.color = "rgba(255,255,255,0.65)";
              }}
            >
              Exit
            </button>
          )}

          {role === "technician" && (
            <button
              onClick={logoutToMainApp}
              style={{
                padding: "6px 16px",
                fontSize: 13,
                fontWeight: 600,
                color: "rgba(255,255,255,0.65)",
                background: "rgba(255,255,255,0.06)",
                border: "1px solid rgba(255,255,255,0.10)",
                borderRadius: 8,
                cursor: "pointer",
                transition: "background 0.15s, color 0.15s",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = "rgba(255,255,255,0.10)";
                e.currentTarget.style.color = "#fff";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = "rgba(255,255,255,0.06)";
                e.currentTarget.style.color = "rgba(255,255,255,0.65)";
              }}
            >
              Logout
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
