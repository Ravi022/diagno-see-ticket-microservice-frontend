import React from "react";
import "./globals.css";
import AppHeader from "../components/AppHeader";
import NotificationWrapper from "../components/notification/NotificationWrapper";

export const metadata = {
  title: "Diagno-See Tickets",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <NotificationWrapper>
          <AppHeader />
          <div className="container">{children}</div>
        </NotificationWrapper>
      </body>
    </html>
  );
}


