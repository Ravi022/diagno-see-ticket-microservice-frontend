export default function TicketStatusBadge({ status }: { status: string }) {
  const s = status || "open";
  const style: import("react").CSSProperties =
    s === "completed"
      ? { borderColor: "rgba(52,211,153,0.35)", color: "var(--success)", background: "rgba(16,185,129,0.12)" }
      : s === "in-progress"
        ? { borderColor: "rgba(251,191,36,0.35)", color: "var(--warning)", background: "rgba(251,191,36,0.10)" }
        : { borderColor: "rgba(248,113,113,0.35)", color: "var(--danger)", background: "rgba(248,113,113,0.10)" };

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 8,
        border: "1px solid",
        borderRadius: 999,
        padding: "6px 10px",
        fontSize: 12,
        fontWeight: 700,
        ...style,
      }}
    >
      <span
        style={{
          width: 8,
          height: 8,
          borderRadius: 99,
          background: "currentColor",
          opacity: 0.9,
        }}
      />
      {s}
    </span>
  );
}


