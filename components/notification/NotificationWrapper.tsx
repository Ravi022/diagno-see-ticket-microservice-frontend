"use client";

/**
 * NotificationWrapper
 * Drop this around your dashboard layout children.
 * It wires up the provider, the toast layer, and the slide-in panel.
 * The NotificationBell is NOT rendered here — import it separately
 * into your navbar/header so it sits in the right spot.
 */

import { NotificationProvider } from "./NotificationContext";
import NotificationPanel from "./NotificationPanel";
import NotificationToast from "./NotificationToast";

export default function NotificationWrapper({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <NotificationProvider>
      {children}
      {/* Slide-in sidebar panel */}
      <NotificationPanel />
      {/* Bottom-right toast popups */}
      <NotificationToast />
    </NotificationProvider>
  );
}