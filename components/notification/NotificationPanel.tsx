"use client";

import { useEffect, useRef } from "react";
import { AppNotification, useNotifications } from "./NotificationContext";

const STYLES = `
  /* overlay */
  .np-overlay {
    position: fixed;
    inset: 0;
    z-index: 800;
    background: rgba(0,0,0,0);
    pointer-events: none;
    transition: background 0.25s;
  }
  .np-overlay.open {
    background: rgba(0,0,0,0.35);
    pointer-events: all;
  }

  /* panel */
  .np-panel {
    position: fixed;
    top: 0;
    right: 0;
    bottom: 0;
    width: 380px;
    max-width: 100vw;
    z-index: 801;
    background: rgba(12,19,35,0.97);
    border-left: 1px solid rgba(51,65,85,0.5);
    display: flex;
    flex-direction: column;
    transform: translateX(100%);
    transition: transform 0.28s cubic-bezier(0.4,0,0.2,1);
    backdrop-filter: blur(16px);
  }
  .np-panel.open {
    transform: translateX(0);
  }

  /* header */
  .np-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 18px 18px 14px;
    border-bottom: 1px solid rgba(51,65,85,0.3);
    flex-shrink: 0;
  }
  .np-header-left { display: flex; align-items: center; gap: 10px; }
  .np-header-icon {
    width: 34px;
    height: 34px;
    border-radius: 9px;
    background: rgba(37,99,235,0.15);
    border: 1px solid rgba(37,99,235,0.3);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 16px;
  }
  .np-header-title {
    font-size: 15px;
    font-weight: 800;
    color: #e2e8f0;
    letter-spacing: -0.2px;
  }
  .np-unread-badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 20px;
    height: 20px;
    border-radius: 999px;
    background: #ef4444;
    color: #fff;
    font-size: 11px;
    font-weight: 800;
    padding: 0 5px;
  }
  .np-header-actions { display: flex; gap: 6px; align-items: center; }
  .np-text-btn {
    padding: 5px 10px;
    border-radius: 7px;
    border: 1px solid rgba(51,65,85,0.45);
    background: transparent;
    color: #64748b;
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.15s;
    white-space: nowrap;
  }
  .np-text-btn:hover { color: #e2e8f0; border-color: rgba(100,116,139,0.5); }
  .np-close-btn {
    width: 30px;
    height: 30px;
    border-radius: 8px;
    border: 1px solid rgba(51,65,85,0.45);
    background: transparent;
    color: #64748b;
    font-size: 16px;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.15s;
  }
  .np-close-btn:hover { color: #e2e8f0; border-color: rgba(100,116,139,0.5); }

  /* list */
  .np-list {
    flex: 1;
    overflow-y: auto;
    padding: 10px 12px;
    display: flex;
    flex-direction: column;
    gap: 6px;
    scrollbar-width: thin;
    scrollbar-color: rgba(51,65,85,0.5) transparent;
  }

  /* empty state */
  .np-empty {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 10px;
    color: #475569;
    padding: 40px 24px;
  }
  .np-empty-icon {
    width: 56px;
    height: 56px;
    border-radius: 16px;
    background: rgba(51,65,85,0.18);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 26px;
  }
  .np-empty-text { font-size: 14px; font-weight: 600; color: #475569; }
  .np-empty-sub  { font-size: 12px; color: #334155; text-align: center; }

  /* notification row */
  .np-item {
    border-radius: 11px;
    border: 1px solid rgba(51,65,85,0.3);
    background: rgba(22,33,56,0.5);
    padding: 12px 13px;
    cursor: pointer;
    transition: all 0.15s;
    position: relative;
    overflow: hidden;
  }
  .np-item:hover {
    background: rgba(30,44,70,0.7);
    border-color: rgba(37,99,235,0.25);
  }
  .np-item.unread {
    border-left: 3px solid #2563eb;
    background: rgba(30,44,80,0.55);
  }
  .np-item.unread::before {
    content: '';
    position: absolute;
    top: 12px;
    right: 12px;
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: #3b82f6;
  }
  .np-item-row {
    display: flex;
    gap: 10px;
    align-items: flex-start;
  }
  .np-item-icon {
    width: 32px;
    height: 32px;
    border-radius: 8px;
    background: rgba(37,99,235,0.12);
    border: 1px solid rgba(37,99,235,0.22);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 15px;
    flex-shrink: 0;
    margin-top: 1px;
  }
  .np-item-body { flex: 1; min-width: 0; }
  .np-item-label {
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.07em;
    text-transform: uppercase;
    color: #3b82f6;
    margin-bottom: 2px;
  }
  .np-item-title {
    font-size: 13px;
    font-weight: 700;
    color: #e2e8f0;
    margin-bottom: 3px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .np-item.read .np-item-title { color: #94a3b8; font-weight: 600; }
  .np-item-meta {
    font-size: 12px;
    color: #64748b;
    line-height: 1.4;
  }
  .np-item-time {
    font-size: 11px;
    color: #334155;
    margin-top: 6px;
  }

  /* issue type chip inside item */
  .np-issue-chip {
    display: inline-block;
    padding: 2px 8px;
    border-radius: 999px;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.04em;
    margin-top: 5px;
  }
  .np-issue-quality  { background: rgba(99,102,241,0.15); color: #a5b4fc; border: 1px solid rgba(99,102,241,0.25); }
  .np-issue-interf   { background: rgba(251,191,36,0.12); color: #fcd34d; border: 1px solid rgba(251,191,36,0.25); }
  .np-issue-other    { background: rgba(100,116,139,0.15); color: #94a3b8; border: 1px solid rgba(100,116,139,0.25); }

  /* footer */
  .np-footer {
    padding: 12px 16px;
    border-top: 1px solid rgba(51,65,85,0.25);
    font-size: 11px;
    color: #334155;
    text-align: center;
    flex-shrink: 0;
  }
`;

function injectStyles() {
  if (typeof document === "undefined") return;
  if (document.getElementById("np-styles")) return;
  const el = document.createElement("style");
  el.id = "np-styles";
  el.textContent = STYLES;
  document.head.appendChild(el);
}

function issueChipClass(issueType: string) {
  if (issueType === "Image Quality") return "np-issue-chip np-issue-quality";
  if (issueType === "Interference")  return "np-issue-chip np-issue-interf";
  return "np-issue-chip np-issue-other";
}

function relativeTime(iso: string) {
  try {
    const diff = Date.now() - new Date(iso).getTime();
    if (diff < 60_000) return "Just now";
    if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m ago`;
    if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}h ago`;
    return new Date(iso).toLocaleDateString([], { day: "numeric", month: "short" });
  } catch { return ""; }
}

export default function NotificationPanel() {
  injectStyles();
  const { notifications, unreadCount, panelOpen, setPanelOpen, markRead, markAllRead, clearAll } =
    useNotifications();

  // close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") setPanelOpen(false); };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [setPanelOpen]);

  return (
    <>
      {/* dim overlay — click to close */}
      <div
        className={`np-overlay${panelOpen ? " open" : ""}`}
        onClick={() => setPanelOpen(false)}
        aria-hidden="true"
      />

      {/* slide-in panel */}
      <div
        className={`np-panel${panelOpen ? " open" : ""}`}
        role="dialog"
        aria-label="Notifications"
        aria-modal="true"
      >
        {/* header */}
        <div className="np-header">
          <div className="np-header-left">
            <div className="np-header-icon">🔔</div>
            <div>
              <div className="np-header-title">
                Notifications
                {unreadCount > 0 && (
                  <span className="np-unread-badge" style={{ marginLeft: 8 }}>
                    {unreadCount}
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="np-header-actions">
            {unreadCount > 0 && (
              <button className="np-text-btn" onClick={markAllRead}>
                Mark all read
              </button>
            )}
            {notifications.length > 0 && (
              <button className="np-text-btn" onClick={clearAll}>
                Clear all
              </button>
            )}
            <button
              className="np-close-btn"
              onClick={() => setPanelOpen(false)}
              aria-label="Close notifications"
            >
              ✕
            </button>
          </div>
        </div>

        {/* list or empty */}
        {notifications.length === 0 ? (
          <div className="np-empty">
            <div className="np-empty-icon">🔕</div>
            <div className="np-empty-text">No notifications yet</div>
            <div className="np-empty-sub">
              When a radiologist raises a new request, it will appear here.
            </div>
          </div>
        ) : (
          <div className="np-list">
            {notifications.map((notif) => (
              <NotifItem
                key={notif.id}
                notif={notif}
                onRead={() => markRead(notif.id)}
              />
            ))}
          </div>
        )}

        <div className="np-footer">
          Showing last {notifications.length} notification{notifications.length !== 1 ? "s" : ""}
        </div>
      </div>
    </>
  );
}

function NotifItem({ notif, onRead }: { notif: AppNotification; onRead: () => void }) {
  return (
    <div
      className={`np-item${notif.read ? " read" : " unread"}`}
      onClick={onRead}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") onRead(); }}
    >
      <div className="np-item-row">
        <div className="np-item-icon">🎫</div>
        <div className="np-item-body">
          <div className="np-item-label">New Request</div>
          <div className="np-item-title">{notif.issueType || notif.title}</div>
          <div className="np-item-meta">
            {notif.radiologistName && <span>{notif.radiologistName}</span>}
            {notif.radiologistName && notif.hospitalName && <span> · </span>}
            {notif.hospitalName && <span>{notif.hospitalName}</span>}
            {notif.tokenId && <div>Token: {notif.tokenId}</div>}
          </div>
          <div className={issueChipClass(notif.issueType)}>
            {notif.issueType || "Other"}
          </div>
          <div className="np-item-time">{relativeTime(notif.createdAt)}</div>
        </div>
      </div>
    </div>
  );
}