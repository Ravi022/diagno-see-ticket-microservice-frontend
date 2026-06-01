"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "../lib/api";

interface TicketDetailsModalProps {
  ticket: any;
  onClose: () => void;
  role: "radiologist" | "technician";
}

const BLUE = "hsl(203.77, 87.60%, 52.55%)";

function metaRow(label: string, value: React.ReactNode) {
  return (
    <div style={{ display: "flex", gap: 12, fontSize: 13 }} key={String(label)}>
      <span style={{ color: "rgba(255,255,255,0.38)", minWidth: 148, flexShrink: 0 }}>{label}</span>
      <span style={{ color: "#e2eaf5" }}>{value}</span>
    </div>
  );
}

function FileBlock({
  label,
  file,
  fallbackId,
  onDownload,
  downloadLabel,
  emptyMsg,
  fallbackNote,
}: {
  label: string;
  file: any;
  fallbackId?: string | null;
  onDownload: (id: string, name: string) => void;
  downloadLabel: string;
  emptyMsg: string;
  fallbackNote?: string;
}) {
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
          {fallbackNote && <div style={{ marginTop: 4, fontSize: 11, color: "rgba(255,255,255,0.22)" }}>{fallbackNote}</div>}
        </div>
      ) : (
        <div style={{ fontSize: 13, color: "rgba(255,255,255,0.28)" }}>{emptyMsg}</div>
      )}
      {resolvedId && (
        <button
          onClick={() => onDownload(String(resolvedId), file?.originalName || "download.dcm")}
          style={{
            marginTop: resolvedId && !file ? 8 : 0,
            padding: "7px 16px",
            fontSize: 12,
            fontWeight: 600,
            color: "#fff",
            background: BLUE,
            border: "none",
            borderRadius: 7,
            cursor: "pointer",
            transition: "opacity 0.15s",
          }}
          onMouseEnter={e => (e.currentTarget.style.opacity = "0.85")}
          onMouseLeave={e => (e.currentTarget.style.opacity = "1")}
        >
          {downloadLabel}
        </button>
      )}
    </div>
  );
}

export default function TicketDetailsModal({ ticket, onClose, role }: TicketDetailsModalProps) {
  const [loading, setLoading] = useState(false);
  const [originalFile, setOriginalFile] = useState<any>(null);
  const [processedFile, setProcessedFile] = useState<any>(null);
  const [processedFileId, setProcessedFileId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchFiles = async () => {
      setLoading(true);
      setError(null);

      try {
        if (ticket?.processedFileId) {
          setProcessedFileId(String(ticket.processedFileId));
          try {
            const data = await apiFetch(`/api/${role}/file/${ticket.processedFileId}`);
            if (data) setProcessedFile(data);
          } catch (e: any) {
            console.warn("Failed to fetch processed file:", ticket.processedFileId, e?.message);
          }
        }

        if (ticket?.fileId) {
          try {
            const origData = await apiFetch(`/api/${role}/file/${ticket.fileId}`);
            if (origData) {
              setOriginalFile(origData);
              const pFileId = origData?.processedFileId;
              if (pFileId) {
                setProcessedFileId(String(pFileId));
                try {
                  const pData = await apiFetch(`/api/${role}/file/${pFileId}`);
                  if (pData) setProcessedFile(pData);
                } catch (e: any) {
                  console.warn("Failed to fetch processed file:", pFileId, e?.message);
                }
              }
            }
          } catch (e: any) {
            console.warn("Failed to fetch original file:", e?.message);
            setOriginalFile(null);
          }

          if (ticket?.scanId && !processedFileId) {
            try {
              const scanData = await apiFetch(`/api/${role}/scan/${ticket.scanId}/files`);
              if (scanData?.processedFileId) {
                const pId = String(scanData.processedFileId);
                setProcessedFileId(pId);
                try {
                  const pData = await apiFetch(`/api/${role}/file/${pId}`);
                  if (pData) setProcessedFile(pData);
                } catch (e: any) {
                  console.warn("Scan processed file fetch failed:", pId, e?.message);
                }
              }
            } catch (e: any) {
              console.warn("Could not fetch processedFileId from scan:", e?.message);
            }
          }
        } else if (ticket?.scanId) {
          try {
            const scanData = await apiFetch(`/api/${role}/scan/${ticket.scanId}/files`);
            if (scanData?.fileId) {
              try {
                const origData = await apiFetch(`/api/${role}/file/${scanData.fileId}`);
                if (origData) {
                  setOriginalFile(origData);
                  const scanPId = scanData?.processedFileId
                    ? String(scanData.processedFileId)
                    : origData?.processedFileId
                    ? String(origData.processedFileId)
                    : null;
                  if (scanPId) {
                    setProcessedFileId(scanPId);
                    try {
                      const pData = await apiFetch(`/api/${role}/file/${scanPId}`);
                      if (pData) setProcessedFile(pData);
                    } catch (e: any) {
                      console.warn("Processed file fetch failed:", scanPId, e?.message);
                    }
                  }
                }
              } catch (e: any) {
                console.warn("Failed to fetch original file from scan:", e?.message);
              }
            }
          } catch (e: any) {
            console.warn("Could not fetch files from scan:", e?.message);
          }
        }
      } catch (e: any) {
        console.warn("Error loading file information:", e?.message);
        if (e?.message && !e.message.includes("not found") && !e.message.includes("404")) {
          setError(e.message);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchFiles();
  }, [ticket, role]);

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

  const crFallbackId = ticket?.fileId ? String(ticket.fileId) : null;
  const drFallbackId = processedFileId || (originalFile?.processedFileId ? String(originalFile.processedFileId) : null) || (ticket?.processedFileId ? String(ticket.processedFileId) : null);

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
          <div style={{ fontWeight: 800, fontSize: 18, color: "#f0f6ff" }}>Ticket Details</div>
          <button
            onClick={onClose}
            style={{
              padding: "6px 16px",
              fontSize: 13,
              fontWeight: 600,
              color: "rgba(255,255,255,0.6)",
              background: "rgba(255,255,255,0.06)",
              border: "1px solid rgba(255,255,255,0.12)",
              borderRadius: 8,
              cursor: "pointer",
              transition: "background 0.15s",
            }}
            onMouseEnter={e => (e.currentTarget.style.background = "rgba(255,255,255,0.10)")}
            onMouseLeave={e => (e.currentTarget.style.background = "rgba(255,255,255,0.06)")}
          >
            Close
          </button>
        </div>

        {error && error !== "Failed to load file information" && (
          <div style={{
            padding: "10px 14px",
            background: "rgba(239,68,68,0.08)",
            border: "1px solid rgba(239,68,68,0.22)",
            borderRadius: 8,
            marginBottom: 20,
            fontSize: 13,
            color: "#f87171",
          }}>
            {error}
          </div>
        )}

        <div style={{ display: "grid", gap: 24 }}>
          {/* Ticket Info */}
          <section>
            <div style={{ fontWeight: 700, fontSize: 11, letterSpacing: "0.08em", textTransform: "uppercase", color: BLUE, marginBottom: 12 }}>
              Ticket Information
            </div>
            <div style={{
              background: "rgba(255,255,255,0.03)",
              border: "1px solid rgba(255,255,255,0.07)",
              borderRadius: 10,
              padding: "14px 16px",
              display: "grid",
              gap: 10,
            }}>
              {metaRow("Ticket ID", `#${String(ticket?._id || "").slice(-8)}`)}
              {metaRow("Status", ticket?.status || "—")}
              {metaRow("Issue Type", ticket?.issueType || "—")}
              {metaRow("Token ID", ticket?.tokenId || "—")}
              {ticket?.description && metaRow("Description", ticket.description)}
              {metaRow("Created At", ticket?.createdAt ? new Date(ticket.createdAt).toLocaleString() : "—")}
            </div>
          </section>

          {/* Scan Metadata */}
          {ticket?.scanMeta && (
            <section>
              <div style={{ fontWeight: 700, fontSize: 11, letterSpacing: "0.08em", textTransform: "uppercase", color: BLUE, marginBottom: 12 }}>
                Scan Metadata
              </div>
              <div style={{
                background: "rgba(255,255,255,0.03)",
                border: "1px solid rgba(255,255,255,0.07)",
                borderRadius: 10,
                padding: "14px 16px",
                display: "grid",
                gap: 10,
              }}>
                {ticket.scanMeta.software && metaRow("Software", ticket.scanMeta.software)}
                {ticket.scanMeta.manufacturing && metaRow("Manufacturing", ticket.scanMeta.manufacturing)}
                {ticket.scanMeta.processingTime && metaRow("Processing Time", `${ticket.scanMeta.processingTime}ms`)}
              </div>
            </section>
          )}

          {/* DICOM Files */}
          <section>
            <div style={{ fontWeight: 700, fontSize: 11, letterSpacing: "0.08em", textTransform: "uppercase", color: BLUE, marginBottom: 12 }}>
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
                  fallbackId={crFallbackId}
                  onDownload={handleDownload}
                  downloadLabel="Download CR File"
                  emptyMsg="CR (Original) file not available for this ticket."
                  fallbackNote="File details unavailable, but download may still work."
                />
                <FileBlock
                  label="DR (Processed) File"
                  file={processedFile}
                  fallbackId={drFallbackId}
                  onDownload={handleDownload}
                  downloadLabel="Download DR File"
                  emptyMsg="DR (Processed) file not available for this ticket."
                  fallbackNote="File details not loaded, but download is available."
                />
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}