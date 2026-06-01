"use client";

export default function ScanCard({
  scan,
  onSelect,
  onSeeDetails,
  selected,
}: {
  scan: any;
  onSelect?: () => void;
  onSeeDetails?: () => void;
  selected?: boolean;
}) {
  const hospitalName =
    scan?.hospital?.hospitalName ||
    scan?.hospital?.name ||
    scan?.hospitalName ||
    "Hospital";

  return (
    <div
      data-scan-id={scan?._id}
      style={{
        width: "100%",
        textAlign: "left",
        background: "#000",
        border: selected
          ? "1.5px solid hsl(203.77, 87.60%, 52.55%)"
          : "1px solid rgba(255,255,255,0.08)",
        borderRadius: 12,
        padding: "16px 18px",
        transition: "border-color 0.15s, box-shadow 0.15s",
        boxShadow: selected
          ? "0 0 0 3px hsla(203.77, 87.60%, 52.55%, 0.15)"
          : "none",
      }}
    >
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 700, fontSize: 14, color: "#f0f6ff", lineHeight: 1.3 }}>
            {hospitalName}
          </div>
          <div style={{ fontSize: 11, marginTop: 5, color: "rgba(255,255,255,0.38)", letterSpacing: "0.01em" }}>
            scan:&nbsp;{String(scan?._id || "").slice(-6)}&nbsp;&nbsp;·&nbsp;&nbsp;{scan?.processingTime ?? "—"}ms
          </div>
        </div>

        <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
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
          {onSelect && (
            <button
              onClick={(e) => { e.stopPropagation(); onSelect(); }}
              style={{
                padding: "5px 12px",
                fontSize: 12,
                fontWeight: 600,
                color: "#fff",
                background: "hsl(203.77, 87.60%, 42%)",
                border: "1px solid hsl(203.77, 87.60%, 36%)",
                borderRadius: 7,
                cursor: "pointer",
                transition: "background 0.15s",
                whiteSpace: "nowrap",
              }}
              onMouseEnter={e => (e.currentTarget.style.background = "hsl(203.77, 87.60%, 23%)")}
              onMouseLeave={e => (e.currentTarget.style.background = "hsl(203.77, 87.60%, 23%)")}
            >
              Create Ticket
            </button>
          )}
        </div>
      </div>

      <div style={{
        marginTop: 12,
        fontSize: 12,
        color: "rgba(255,255,255,0.38)",
        borderTop: "1px solid rgba(255,255,255,0.06)",
        paddingTop: 10,
        display: "flex",
        gap: 16,
      }}>
        <span>
          <span style={{ color: "rgba(255,255,255,0.22)", marginRight: 4 }}>software</span>
          {scan?.software || "—"}
        </span>
        <span>
          <span style={{ color: "rgba(255,255,255,0.22)", marginRight: 4 }}>mfg</span>
          {scan?.manufacturing || "—"}
        </span>
      </div>
    </div>
  );
}