"use client";

import { useNotifications } from "./NotificationContext";
import { CSSProperties, useEffect, useState } from "react";

export default function NotificationBell() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const { unreadCount, panelOpen, setPanelOpen } = useNotifications();

  if (!mounted) return null;

  const buttonStyle: CSSProperties = {
    position: "relative",
    width: 32,
    height: 32,
    borderRadius: 8,
    border: panelOpen
      ? "1px solid hsla(203.77, 87.60%, 52.55%, 0.45)"
      : "1px solid rgba(255,255,255,0.10)",
    background: panelOpen
      ? "hsla(203.77, 87.60%, 52.55%, 0.14)"
      : "rgba(255,255,255,0.06)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    cursor: "pointer",
    transition: "background 0.15s, border-color 0.15s",
    flexShrink: 0,
    outline: "none",
  };

  const badgeStyle: CSSProperties = {
    position: "absolute",
    top: -4,
    right: -4,
    minWidth: 16,
    height: 16,
    borderRadius: 999,
    background: "hsl(203.77, 87.60%, 52.55%)",
    border: "1.5px solid #070b12",
    color: "#fff",
    fontSize: 9,
    fontWeight: 800,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "0 3px",
    pointerEvents: "none",
    letterSpacing: "-0.02em",
  };

  return (
    <button
      style={buttonStyle}
      onClick={() => setPanelOpen(!panelOpen)}
      title={
        unreadCount > 0
          ? `${unreadCount} unread notification${unreadCount === 1 ? "" : "s"}`
          : "Notifications"
      }
      aria-label="Notifications"
      onMouseEnter={(e) => {
        if (!panelOpen) {
          e.currentTarget.style.background = "rgba(255,255,255,0.10)";
          e.currentTarget.style.borderColor = "rgba(255,255,255,0.18)";
        }
      }}
      onMouseLeave={(e) => {
        if (!panelOpen) {
          e.currentTarget.style.background = "rgba(255,255,255,0.06)";
          e.currentTarget.style.borderColor = "rgba(255,255,255,0.10)";
        }
      }}
    >
      {/* SVG bell icon — matches the AppHeader preview */}
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke={panelOpen ? "hsl(203.77, 87.60%, 65%)" : "rgba(255,255,255,0.55)"}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
        <path d="M13.73 21a2 2 0 0 1-3.46 0" />
      </svg>

      {unreadCount > 0 && (
        <span style={badgeStyle}>
          {unreadCount > 99 ? "99+" : unreadCount}
        </span>
      )}
    </button>
  );
}