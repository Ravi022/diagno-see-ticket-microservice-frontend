"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "../lib/api";

interface ScanDetailsModalProps {
  scan: any;
  onClose: () => void;
  role: "radiologist" | "technician";
}

// ── Design tokens ──────────────────────────────────────────────
const PRIMARY        = "hsl(203.77, 87.60%, 42%)";
const PRIMARY_HOVER  = "hsl(203.77, 87.60%, 37%)";
const PRIMARY_BORDER = "hsl(203.77, 87.60%, 36%)";
const SECTION_LABEL  = "hsl(203.77, 87.60%, 52.55%)";

const metaRow = (label: string, value: React.ReactNode) => (
  <div style={{ display: "flex", gap: 12, fontSize: 13 }} key={String(label)}>
    <span style={{ color: "rgba(255,255,255,0.38)", minWidth: 148, flexShrink: 0 }}>{label}</span>
    <span style={{ color: "#e2eaf5" }}>{value}</span>
  </div>
);

export default function ScanDetailsModal({ scan, onClose, role }: ScanDetailsModalProps) {
  const [loading, setLoading] = useState(false);
  const [originalFile, setOriginalFile] = useState<any>(null);
  const [processedFile, setProcessedFile] = useState<any>(null);

  useEffect(() => {
    const fetchFiles = async () => {
      setLoading(true);
      try {
        const fileId = scan?.fileId?._id || scan?.fileId;
        const processedFileId = scan?.processedFileId?._id || scan?.processedFileId;

        if (fileId) {
          try {
            const data = await apiFetch(`/api/${role}/file/${fileId}`);
            if (data) setOriginalFile(data);
          } catch (e: any) {
            console.warn("Failed to fetch original file:", e?.message);
          }
        }
        if (processedFileId) {
          try {
            const data = await apiFetch(`/api/${role}/file/${processedFileId}`);
            if (data) setProcessedFile(data);
          } catch (e: any) {
            console.warn("Failed to fetch processed file:", e?.message);
          }
        }
      } finally {
        setLoading(false);
      }
    };
    fetchFiles();
  }, [scan, role]);

  const handleDownload = async (fileId: string | null | undefined, fileName: string) => {
    if (!fileId) { alert("File ID is not available"); return; }
    try {
      const data = await apiFetch(`/api/${role}/file/${fileId}/download`);
      if (data?.downloadUrl) {
        const link = document.createElement("a");
        link.href = data.downloadUrl;
        link.download = data.fileName || fileName || "download.dcm";
        link.target = "_blank";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } else {
        alert("Download URL not available");
      }
    } catch (err: any) {
      alert(`Failed to download: ${err.message || "Unknown error"}`);
    }
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.72)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
        zIndex: 100,
        backdropFilter: "blur(2px)",
      }}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: 800,
          maxHeight: "90vh",
          overflow: "auto",
          background: "#0d1117",
          border: "1px solid rgba(255,255,255,0.10)",
          borderRadius: 16,
          padding: "24px 28px",
        }}
      >
        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <div style={{ fontWeight: 800, fontSize: 18, color: "#f0f6ff" }}>Scan Details</div>
          {/* Ghost close button */}
          <button
            onClick={onClose}
            style={{
              padding: "6px 16px",
              fontSize: 13,
              fontWeight: 600,
              color: "rgba(180,200,224,0.6)",
              background: "transparent",
              border: "1px solid rgba(255,255,255,0.07)",
              borderRadius: 8,
              cursor: "pointer",
              transition: "background 0.15s, color 0.15s",
            }}
            onMouseEnter={e => {
              e.currentTarget.style.background = "rgba(30,41,59,0.70)";
              e.currentTarget.style.color = "rgba(220,232,245,0.9)";
            }}
            onMouseLeave={e => {
              e.currentTarget.style.background = "transparent";
              e.currentTarget.style.color = "rgba(180,200,224,0.6)";
            }}
          >
            Close
          </button>
        </div>

        <div style={{ display: "grid", gap: 24 }}>
          {/* Metadata */}
          <section>
            <div style={{ fontWeight: 700, fontSize: 11, letterSpacing: "0.08em", textTransform: "uppercase", color: SECTION_LABEL, marginBottom: 12 }}>
              Metadata
            </div>
            <div style={{
              background: "rgba(255,255,255,0.03)",
              border: "1px solid rgba(255,255,255,0.07)",
              borderRadius: 10,
              padding: "14px 16px",
              display: "grid",
              gap: 10,
            }}>
              {metaRow("Scan ID", `#${String(scan?._id || "").slice(-8)}`)}
              {metaRow("Software", scan?.software || "—")}
              {metaRow("Manufacturing", scan?.manufacturing || "—")}
              {metaRow("Institution", scan?.institution || "—")}
              {metaRow("Processing Time", scan?.processingTime ? `${scan.processingTime}ms` : "—")}
              {metaRow("Created At", scan?.createdAt ? new Date(scan.createdAt).toLocaleString() : "—")}
              {scan?.hospital && metaRow(
                "Hospital",
                scan.hospital?.hospitalName || scan.hospital?.name || `#${String(scan.hospital?._id || "").slice(-8)}`
              )}
            </div>
          </section>

          {/* DICOM Files */}
          <section>
            <div style={{ fontWeight: 700, fontSize: 11, letterSpacing: "0.08em", textTransform: "uppercase", color: SECTION_LABEL, marginBottom: 12 }}>
              DICOM Files
            </div>
            {loading ? (
              <div style={{ fontSize: 13, color: "rgba(255,255,255,0.35)", padding: "12px 16px" }}>
                Loading file information…
              </div>
            ) : (
              <div style={{ display: "grid", gap: 10 }}>
                <FileBlock
                  label="CR (Original) File"
                  file={originalFile}
                  fallbackId={scan?.fileId?._id || scan?.fileId}
                  onDownload={(id, name) => handleDownload(id, name)}
                  downloadLabel="Download CR File"
                  emptyMsg="CR (Original) file not available for this scan."
                />
                <FileBlock
                  label="DR (Processed) File"
                  file={processedFile}
                  fallbackId={scan?.processedFileId?._id || scan?.processedFileId}
                  onDownload={(id, name) => handleDownload(id, name)}
                  downloadLabel="Download DR File"
                  emptyMsg="DR (Processed) file not available for this scan."
                />
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

function FileBlock({
  label, file, fallbackId, onDownload, downloadLabel, emptyMsg,
}: {
  label: string;
  file: any;
  fallbackId: any;
  onDownload: (id: string, name: string) => void;
  downloadLabel: string;
  emptyMsg: string;
}) {
  const PRIMARY        = "hsl(203.77, 87.60%, 42%)";
  const PRIMARY_HOVER  = "hsl(203.77, 87.60%, 37%)";
  const PRIMARY_BORDER = "hsl(203.77, 87.60%, 36%)";

  const resolvedId = file?.id || fallbackId;

  return (
    <div style={{
      background: "rgba(255,255,255,0.03)",
      border: "1px solid rgba(255,255,255,0.07)",
      borderRadius: 10,
      padding: "14px 16px",
    }}>
      <div style={{ fontWeight: 700, fontSize: 13, color: "#c8d8ee", marginBottom: 10 }}>{label}</div>
      {file ? (
        <div style={{ display: "grid", gap: 5, fontSize: 12, color: "rgba(255,255,255,0.45)", marginBottom: 12 }}>
          <div><span style={{ color: "rgba(255,255,255,0.25)", marginRight: 6 }}>Name</span>{file.originalName || "—"}</div>
          <div><span style={{ color: "rgba(255,255,255,0.25)", marginRight: 6 }}>Size</span>{file.fileSize ? `${(file.fileSize / 1024).toFixed(2)} KB` : "—"}</div>
          <div><span style={{ color: "rgba(255,255,255,0.25)", marginRight: 6 }}>ID</span>{String(resolvedId || "").slice(-8)}</div>
        </div>
      ) : resolvedId ? (
        <div style={{ fontSize: 12, color: "rgba(255,255,255,0.35)", marginBottom: 12 }}>
          <div><span style={{ color: "rgba(255,255,255,0.22)", marginRight: 6 }}>ID</span>{String(resolvedId).slice(-8)}</div>
        </div>
      ) : (
        <div style={{ fontSize: 13, color: "rgba(255,255,255,0.28)", marginBottom: 12 }}>{emptyMsg}</div>
      )}
      {resolvedId && (
        <button
          onClick={() => onDownload(String(resolvedId), file?.originalName || "download.dcm")}
          style={{
            padding: "7px 16px",
            fontSize: 12,
            fontWeight: 600,
            color: "#fff",
            background: PRIMARY,
            border: `1px solid ${PRIMARY_BORDER}`,
            borderRadius: 7,
            cursor: "pointer",
            transition: "background 0.15s",
          }}
          onMouseEnter={e => (e.currentTarget.style.background = PRIMARY_HOVER)}
          onMouseLeave={e => (e.currentTarget.style.background = PRIMARY)}
        >
          {downloadLabel}
        </button>
      )}
    </div>
  );
}