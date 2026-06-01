"use client";

import { useEffect, useRef, useState } from "react";
import { AppNotification, useNotifications } from "./NotificationContext";

const STYLES = `
  .nt-container {
    position: fixed;
    bottom: 24px;
    right: 24px;
    z-index: 9999;
    display: flex;
    flex-direction: column;
    gap: 10px;
    pointer-events: none;
  }
  .nt-toast {
    pointer-events: all;
    width: 320px;
    background: rgba(17,24,39,0.97);
    border: 1px solid rgba(37,99,235,0.35);
    border-left: 3px solid #2563eb;
    border-radius: 12px;
    padding: 13px 14px 12px;
    display: flex;
    gap: 11px;
    align-items: flex-start;
    backdrop-filter: blur(12px);
    box-shadow: 0 8px 32px rgba(0,0,0,0.45);
    animation: nt-slide-in 0.28s cubic-bezier(0.34,1.2,0.64,1) forwards;
  }
  .nt-toast.nt-leaving {
    animation: nt-slide-out 0.22s ease forwards;
  }
  @keyframes nt-slide-in {
    from { transform: translateX(120%); opacity: 0; }
    to   { transform: translateX(0);    opacity: 1; }
  }
  @keyframes nt-slide-out {
    from { transform: translateX(0);    opacity: 1; }
    to   { transform: translateX(120%); opacity: 0; }
  }
  .nt-icon-wrap {
    width: 36px;
    height: 36px;
    border-radius: 9px;
    background: rgba(37,99,235,0.15);
    border: 1px solid rgba(37,99,235,0.3);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 17px;
    flex-shrink: 0;
  }
  .nt-body { flex: 1; min-width: 0; }
  .nt-label {
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: #60a5fa;
    margin-bottom: 2px;
  }
  .nt-title {
    font-size: 13px;
    font-weight: 700;
    color: #e2e8f0;
    margin-bottom: 3px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .nt-sub {
    font-size: 12px;
    color: #64748b;
    line-height: 1.4;
  }
  .nt-time {
    font-size: 10px;
    color: #475569;
    margin-top: 5px;
  }
  .nt-close {
    background: none;
    border: none;
    color: #475569;
    cursor: pointer;
    font-size: 16px;
    line-height: 1;
    padding: 0;
    flex-shrink: 0;
    transition: color 0.1s;
  }
  .nt-close:hover { color: #94a3b8; }
  /* progress bar auto-dismiss */
  .nt-progress {
    position: absolute;
    bottom: 0;
    left: 0;
    height: 2px;
    background: rgba(37,99,235,0.5);
    border-radius: 0 0 0 12px;
    animation: nt-progress linear forwards;
  }
  .nt-toast { position: relative; overflow: hidden; }
  @keyframes nt-progress {
    from { width: 100%; }
    to   { width: 0%; }
  }
`;

function injectStyles() {
  if (typeof document === "undefined") return;
  if (document.getElementById("nt-styles")) return;
  const el = document.createElement("style");
  el.id = "nt-styles";
  el.textContent = STYLES;
  document.head.appendChild(el);
}

const TOAST_DURATION = 6000; // ms

interface ToastItem {
  notif: AppNotification;
  leaving: boolean;
}

function fmtTime(iso: string) {
  try {
    return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch { return ""; }
}

export default function NotificationToast() {
  injectStyles();
  const { notifications, markRead } = useNotifications();
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const seenIds = useRef<Set<string>>(new Set());

  // Watch for new unread notifications
  useEffect(() => {
    const latest = notifications[0];
    if (!latest || latest.read || seenIds.current.has(latest.id)) return;
    seenIds.current.add(latest.id);
    setToasts((prev) => [{ notif: latest, leaving: false }, ...prev].slice(0, 4));
  }, [notifications]);

  const dismiss = (id: string) => {
    // trigger leave animation, then remove
    setToasts((prev) => prev.map((t) => t.notif.id === id ? { ...t, leaving: true } : t));
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.notif.id !== id));
      markRead(id);
    }, 240);
  };

  if (toasts.length === 0) return null;

  return (
    <div className="nt-container" role="region" aria-label="Notifications">
      {toasts.map(({ notif, leaving }) => (
        <ToastCard
          key={notif.id}
          notif={notif}
          leaving={leaving}
          onDismiss={() => dismiss(notif.id)}
          duration={TOAST_DURATION}
        />
      ))}
    </div>
  );
}

function ToastCard({
  notif,
  leaving,
  onDismiss,
  duration,
}: {
  notif: AppNotification;
  leaving: boolean;
  onDismiss: () => void;
  duration: number;
}) {
  // auto-dismiss
  useEffect(() => {
    const t = setTimeout(onDismiss, duration);
    return () => clearTimeout(t);
  }, [onDismiss, duration]);

  return (
    <div className={`nt-toast${leaving ? " nt-leaving" : ""}`}>
      <div className="nt-icon-wrap">🎫</div>
      <div className="nt-body">
        <div className="nt-label">New Radiologist Request</div>
        <div className="nt-title">
          {notif.issueType || notif.title}
        </div>
        <div className="nt-sub">
          {notif.radiologistName && <span>{notif.radiologistName} · </span>}
          {notif.hospitalName && <span>{notif.hospitalName}</span>}
          {notif.tokenId && <div>Token: {notif.tokenId}</div>}
        </div>
        <div className="nt-time">{fmtTime(notif.createdAt)}</div>
      </div>
      <button className="nt-close" onClick={onDismiss} aria-label="Dismiss">✕</button>
      {/* progress bar */}
      <div
        className="nt-progress"
        style={{ animationDuration: `${duration}ms` }}
      />
    </div>
  );
}