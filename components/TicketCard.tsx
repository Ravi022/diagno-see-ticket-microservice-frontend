"use client";

import { Trash2 } from "lucide-react";
import TicketStatusBadge from "./TicketStatusBadge";

export default function TicketCard({
  ticket,
  onSelect,
  onSeeDetails,
  onDelete,
  selected,
}: {
  ticket: any;
  onSelect?: () => void;
  onSeeDetails?: () => void;
  onDelete?: () => void;
  selected?: boolean;
}) {
  const isOpen = ticket?.status === "open";

  return (
    <div
      onClick={() => onSelect?.()}
      style={{
        width: "100%",
        textAlign: "left",
        background: "#0d1117",
        border: selected
          ? "1.5px solid hsl(203.77, 87.60%, 52.55%)"
          : "1px solid rgba(255,255,255,0.08)",
        borderRadius: 12,
        padding: "16px 18px",
        cursor: onSelect ? "pointer" : "default",
        transition: "border-color 0.15s, box-shadow 0.15s",
        boxShadow: selected
          ? "0 0 0 3px hsla(203.77, 87.60%, 52.55%, 0.15)"
          : "none",
      }}
    >
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 700, fontSize: 14, color: "#f0f6ff", lineHeight: 1.3 }}>
            {ticket?.issueType || "Ticket"}
          </div>
          <div style={{ fontSize: 11, marginTop: 5, color: "rgba(255,255,255,0.38)", letterSpacing: "0.01em" }}>
            #{String(ticket?._id || "").slice(-6)}&nbsp;&nbsp;·&nbsp;&nbsp;token:&nbsp;{ticket?.tokenId || "—"}
          </div>
        </div>

        <div style={{ display: "flex", gap: 8, alignItems: "center", flexShrink: 0 }}>
          {onSeeDetails && (
            <button
              onClick={(e) => { e.stopPropagation(); onSeeDetails(); }}
              style={{
                padding: "5px 12px",
                fontSize: 12,
                fontWeight: 600,
                color: "rgba(220,232,245,0.75)",
                background: "rgba(30,41,59,0.70)",
                border: "1px solid rgba(255,255,255,0.09)",
                borderRadius: 7,
                cursor: "pointer",
                transition: "background 0.15s, color 0.15s",
                whiteSpace: "nowrap",
              }}
              onMouseEnter={e => {
                e.currentTarget.style.background = "rgba(30,41,59,0.95)";
                e.currentTarget.style.color = "rgba(220,232,245,0.95)";
              }}
              onMouseLeave={e => {
                e.currentTarget.style.background = "rgba(30,41,59,0.70)";
                e.currentTarget.style.color = "rgba(220,232,245,0.75)";
              }}
            >
              See Details
            </button>
          )}
          {isOpen && onDelete && (
            <button
              onClick={(e) => { e.stopPropagation(); onDelete(); }}
              title="Delete ticket"
              style={{
                padding: "5px 10px",
                fontSize: 12,
                color: "rgba(252,165,165,0.80)",
                background: "rgba(127,29,29,0.22)",
                border: "1px solid rgba(252,165,165,0.15)",
                borderRadius: 7,
                cursor: "pointer",
                transition: "background 0.15s",
              }}
              onMouseEnter={e => (e.currentTarget.style.background = "rgba(127,29,29,0.36)")}
              onMouseLeave={e => (e.currentTarget.style.background = "rgba(127,29,29,0.22)")}
            >
              <Trash2 size={14} />
            </button>
          )}
          <TicketStatusBadge status={ticket?.status || "open"} />
        </div>
      </div>

      {ticket?.description && (
        <div style={{
          marginTop: 12,
          fontSize: 13,
          color: "rgba(255,255,255,0.55)",
          lineHeight: 1.5,
          borderTop: "1px solid rgba(255,255,255,0.06)",
          paddingTop: 10,
        }}>
          {ticket.description}
        </div>
      )}

      {onSelect && (
        <div style={{ marginTop: 12 }}>
          <button
            onClick={(e) => { e.stopPropagation(); onSelect(); }}
            style={{
              width: "100%",
              padding: "8px 12px",
              fontSize: 12,
              fontWeight: 600,
              color: "#fff",
              background: "hsl(203, 69%, 23%)",
              border: "1px solid hsl(203.77, 87.60%, 20%)",
              borderRadius: 7,
              cursor: "pointer",
              transition: "background 0.15s",
            }}
            onMouseEnter={e => (e.currentTarget.style.background = "hsl(203.77, 87.60%, 23%)")}
            onMouseLeave={e => (e.currentTarget.style.background = "hsl(203.77, 87.60%, 23%)")}
          >
            View Ticket
          </button>
        </div>
      )}
    </div>
  );
}