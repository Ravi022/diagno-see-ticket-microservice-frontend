"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { getSocket, disconnectSocket } from "../../lib/socket";
import { getToken, getCurrentUser } from "../../lib/auth";
import { apiFetch } from "../../lib/api";

/* ─── types ─────────────────────────────────────────────────────────────── */
export interface AppNotification {
  id: string;
  ticketId: string;
  title: string; 
  body: string; 
  issueType: string;
  hospitalName?: string;
  radiologistName?: string;
  tokenId?: string;
  createdAt: string; // ISO
  read: boolean;
}

interface NotificationCtx {
  notifications: AppNotification[];
  unreadCount: number;
  panelOpen: boolean;
  setPanelOpen: (v: boolean) => void;
  markRead: (id: string) => void;
  markAllRead: () => void;
  clearAll: () => void;
}

/* ─── context ────────────────────────────────────────────────────────────── */
const NotificationContext = createContext<NotificationCtx>({
  notifications: [],
  unreadCount: 0,
  panelOpen: false,
  setPanelOpen: () => {},
  markRead: () => {},
  markAllRead: () => {},
  clearAll: () => {},
});

export function useNotifications() {
  return useContext(NotificationContext);
}

/* ─── audio helper (generates a short "ding" via Web Audio API) ─────────── */
function playNotificationSound() {
  try {
    const ctx = new (
      window.AudioContext || (window as any).webkitAudioContext
    )();

    // short two-tone ding
    const tones = [880, 1100];
    tones.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0, ctx.currentTime + i * 0.12);
      gain.gain.linearRampToValueAtTime(
        0.25,
        ctx.currentTime + i * 0.12 + 0.02,
      );
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        ctx.currentTime + i * 0.12 + 0.28,
      );

      osc.start(ctx.currentTime + i * 0.12);
      osc.stop(ctx.currentTime + i * 0.12 + 0.3);
    });
  } catch {
    // audio blocked or unavailable — silent fail
  }
}

/* ─── browser Notification permission ───────────────────────────────────── */
function requestBrowserNotifPermission() {
  if (typeof window === "undefined") return;
  if ("Notification" in window && Notification.permission === "default") {
    Notification.requestPermission().catch(() => {});
  }
}

function showBrowserNotif(title: string, body: string) {
  if (typeof window === "undefined") return;
  if (
    "Notification" in window &&
    Notification.permission === "granted" &&
    document.hidden
  ) {
    new Notification(title, { body, icon: "/favicon.ico" });
  }
}

function mapDBNotification(doc: any): AppNotification {
  const id = String(doc._id ??  doc.id ?? doc.notificationId ?? crypto.randomUUID());
  return {
    id,
    ticketId: String(doc.ticketId ?? ""),
    title: "New Radiologist Request",
    body: `${doc.issueType || "Issue"} . token${doc.tokenId || "-"}`,
    issueType: doc.issueType || "",
    hospitalName: doc.hospitalName,
    tokenId: doc.tokenId,
    createdAt: doc.createdAt ?? new Date().toISOString(),
    read: Boolean(doc.read),
  };
}

/* ─── provider ───────────────────────────────────────────────────────────── */
export function NotificationProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [panelOpen, setPanelOpen] = useState(false);
  const [socketReady, setSocketReady] = useState(false);
  const [token, setToken] = useState<string | null>(null);

  // Request browser notif permission on mount
  useEffect(() => {
    requestBrowserNotifPermission();
  }, []);

  // Fetch existing technician notifications on mount — only when user is a technician.
  useEffect(() => {
    const user = getCurrentUser();
    if (!user || user.role !== "technician") {
      // Not a technician — nothing to do here.
      return;
    }

    const loadNotifications = async () => {
      try {
        const data = await apiFetch("/api/technician/notifications");
        if (Array.isArray(data)) {
          setNotifications(data.map(mapDBNotification));
        }
      } catch (err) {
        console.error(
          "[Notification] failed to load saved notifications:",
          err,
        );
      }
    };

    loadNotifications();
  }, []);

  // Socket listener — fires when radiologist raises a new ticket
  useEffect(() => {
    // Only initialize socket for technicians.
    const user = getCurrentUser();
    if (!user || user.role !== "technician") {
      disconnectSocket();
      console.debug("[Notification] current user is not a technician — notifications disabled");
      return;
    }

    // Keep local token state in sync; if no token, ensure socket is disconnected.
    if (!token) {
      // try to read token from storage once
      const t = getToken();
      if (t) setToken(t);
      else {
        disconnectSocket();
        console.debug("[Notification] no token yet — socket disconnected");
        return;
      }
    }

    const socket = getSocket();
    if (!socket) {
      console.warn("[Notification] socket unavailable even after token present");
      return;
    }

    const onConnect = () => {
      console.debug("[Notification] socket connected", { id: socket.id });
      setSocketReady(true);
    };

    const onDisconnect = (reason: string) => {
      console.debug("[Notification] socket disconnected:", reason);
      setSocketReady(false);
    };

    const onError = (error: any) => {
      console.error("[Notification] socket connect_error:", error?.message ?? error);
      setSocketReady(false);
    };

    if (!socket.connected) {
      socket.connect();
    }

 
    const onNewTicket = (payload: any) => {
        console.log("RAW PAYLOAD:", payload);

      const notif = mapDBNotification({
        ...payload,
        _id: payload.notificationId,
        read: false,
      });

      console.debug("[Notification] received ticket:new", payload);
      // setNotifications((prev) => [notif, ...prev].slice(0, 50));
      setNotifications((prev) => {
        if (prev.some((n) => n.id === notif.id)) return prev;
        return [notif, ...prev].slice(0, 50);
      });
      playNotificationSound();
      showBrowserNotif(notif.title, notif.body);
    };

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("connect_error", onError);
    socket.on("ticket:new", onNewTicket);

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("connect_error", onError);
      socket.off("ticket:new", onNewTicket);
    };
    // Re-run this effect when token changes so a new socket is created after login
  }, [token]);

  // Keep token state in sync with localStorage for same-tab logins.
  useEffect(() => {
    let stopped = false;
    if (!token) {
      const interval = setInterval(() => {
        const t = getToken();
        if (t) {
          setToken(t);
          clearInterval(interval);
        }
      }, 500);

      return () => {
        stopped = true;
        clearInterval(interval);
      };
    }
    return () => {
      stopped = true;
    };
  }, [token]);

  // const markRead = useCallback((id: string) => {
  //   setNotifications((prev) =>
  //     prev.map((n) => (n.id === id ? { ...n, read: true } : n)),
  //   );
  // }, []);


  const markRead = useCallback(async (id: string) => {
    setNotifications((prev) => 
    prev.map((n) => ( n.id === id ? {...n, read:true} : n))
  );
  try{
    await apiFetch(`/api/technician/notifications/${id}/read`,{method: "PATCH"});
  } catch(e){
    console.error("[Notification] markRead failed", e)
  }
}, []);

  // const markAllRead = useCallback(() => {
  //   setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  // }, []);

  const markAllRead = useCallback( async () => {
    setNotifications((prev) => prev.map((n) => ({...n, read: true}))
  );
  try{
    await apiFetch("/api/technican/notifications/mark-all-read", {method: "PATCH"})
  } catch(e){
    console.error("[Notification] markAllRead failed:",e);
  }  
},[]);

  // const clearAll = useCallback(() => {
  //   setNotifications([]);
  // }, []);

const clearAll = useCallback(async() => {
  setNotifications([]);
  try{
    await apiFetch("/api/technician/notifications",{method: "DELETE"});
  }catch(e){
    console.error("[Notification] clearAll failed:",e);
  }
},[]);


  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        panelOpen,
        setPanelOpen,
        markRead,
        markAllRead,
        clearAll,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}
