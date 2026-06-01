"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useRoleGuard } from "../../../lib/useRoleGuard";
import { apiFetch } from "../../../lib/api";
import ScanCard from "../../../components/ScanCard";
import TicketCard from "../../../components/TicketCard";
import TicketStatusBadge from "../../../components/TicketStatusBadge";
import ScanDetailsModal from "../../../components/ScanDetailsModal";
import TicketDetailsModal from "../../../components/TicketDetailsModal";
import ScanFilter from "../../../components/scanFilter";
import { getSocket } from "../../../lib/socket";

type IssueType = "Image Quality" | "Report Issue" | "Interface" | "Other";
type ScanFilterMode = "recent-scans" | "ticket-raised";

export default function RadiologistDashboard() {
  useRoleGuard("radiologist");
  const router = useRouter();

  const [tickets, setTickets] = useState<any[]>([]);
  const [scans, setScans] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState<
    "all" | "open" | "in-progress" | "completed"
  >("all");
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [loadingScans, setLoadingScans] = useState(false);
  const [scansError, setScansError] = useState<string | null>(null);
  const [scanFilter, setScanFilter] = useState<ScanFilterMode>("recent-scans");
  const [scansPage, setScansPage] = useState(1);
  const [scansTotal, setScansTotal] = useState(0);
  const [hasMoreScans, setHasMoreScans] = useState(true);
  const [loadingMoreScans, setLoadingMoreScans] = useState(false);

  const [ticketsPage, setTicketsPage] = useState(1);
  const [ticketsTotal, setTicketsTotal] = useState(0);
  const [hasMoreTickets, setHasMoreTickets] = useState(true);
  const [loadingMoreTickets, setLoadingMoreTickets] = useState(false);

  const scansContainerRef = useRef<HTMLDivElement | null>(null);
  const ticketsContainerRef = useRef<HTMLDivElement | null>(null);
  const scansLoadingRef = useRef(false);
  const ticketsLoadingRef = useRef(false);
  const scansLastScrollTopRef = useRef(0);
  const ticketsLastScrollTopRef = useRef(0);
  const scansThrottleTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const ticketsThrottleTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const [selectedTicket, setSelectedTicket] = useState<any | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [text, setText] = useState("");
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const [showModal, setShowModal] = useState(false);
  const [selectedScan, setSelectedScan] = useState<any | null>(null);
  const [issueType, setIssueType] = useState<IssueType>("Image Quality");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [showScanDetails, setShowScanDetails] = useState(false);
  const [selectedScanForDetails, setSelectedScanForDetails] = useState<
    any | null
  >(null);
  const [showTicketDetails, setShowTicketDetails] = useState(false);
  const [selectedTicketForDetails, setSelectedTicketForDetails] = useState<
    any | null
  >(null);
  const [highlightedScanId, setHighlightedScanId] = useState<string | null>(
    null,
  );
  const highlightTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Helper to construct API path based on current scan filter
  const scansApiPath = (page: number, filter: ScanFilterMode) =>
    filter === "ticket-raised"
      ? `/api/radiologist/ticket-raised-scans?page=${page}&limit=10`
      : `/api/radiologist/recent-scans?page=${page}&limit=10`;

  const loadTickets = async (page: number = 1, append: boolean = false) => {
    if (append) {
      setLoadingMoreTickets(true);
      ticketsLoadingRef.current = true;
    } else {
      setLoadingTickets(true);
    }
    try {
      const data = await apiFetch(
        `/api/radiologist/tickets?status=${statusFilter}&page=${page}&limit=20`,
      );
      const items = data?.items || [];
      const total = data?.total ?? items.length;
      if (append) {
        // Deduplicate by _id to prevent duplicate keys
        setTickets((prev) => {
          const existingIds = new Set(prev.map((t) => String(t._id)));
          const newItems = items.filter(
            (item: any) => !existingIds.has(String(item._id)),
          );
          const updated = [...prev, ...newItems];
          setHasMoreTickets(updated.length < total);
          return updated;
        });
      } else {
        setTickets(items);
        setHasMoreTickets(items.length < total);
      }
      setTicketsTotal(total);
      setTicketsPage(page);
    } finally {
      setLoadingTickets(false);
      setLoadingMoreTickets(false);
      ticketsLoadingRef.current = false;
    }
  };

  const loadMessages = async (ticketId: string) => {
    setLoadingMessages(true);
    try {
      const data = await apiFetch(
        `/api/radiologist/tickets/${ticketId}/messages`,
      );
      setMessages(Array.isArray(data) ? data : []);
    } finally {
      setLoadingMessages(false);
    }
  };

  const loadScans = async (
    page: number,
    append: boolean,
    filter: ScanFilterMode = scanFilter,
  ) => {
    if (append) {
      setLoadingMoreScans(true);
      scansLoadingRef.current = true;
    } else {
      setLoadingScans(true);
      setScansError(null);
    }
    try {
      const data = await apiFetch(scansApiPath(page, filter));
      const items = data?.items || [];
      const total = data?.total ?? items.length;
      if (append) {
        // Deduplicate by _id to prevent duplicate keys
        setScans((prev) => {
          const existingIds = new Set(prev.map((s) => String(s._id)));
          const newItems = items.filter(
            (item: any) => !existingIds.has(String(item._id)),
          );
          const updated = [...prev, ...newItems];
          setHasMoreScans(updated.length < total);
          return updated;
        });
      } else {
        setScans(items);
        setHasMoreScans(items.length < total);
      }
      setScansTotal(total);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to load scans";
      setScansError(message);
      if (!append) setScans([]);
    } finally {
      setLoadingScans(false);
      setLoadingMoreScans(false);
      scansLoadingRef.current = false;
    }
  };

  // **** When the scan filter tab changes, reset and reload
  const handleScanFilterChange = (newFilter: ScanFilterMode) => {
    if (newFilter === scanFilter) return;
    setScanFilter(newFilter);
    setScansPage(1);
    setScans([]);
    setHasMoreScans(true);
    loadScans(1, false, newFilter);
  };

  const hardRefresh = async () => {
    // Always refresh "latest" by resetting to page 1
    setScansPage(1);
    setTicketsPage(1);
    setScans([]);
    setTickets([]);
    await Promise.all([loadScans(1, false), loadTickets(1, false)]);
    if (selectedTicket?._id) {
      await loadMessages(selectedTicket._id);
    }
  };

  useEffect(() => {
    setTicketsPage(1);
    setTickets([]);
    loadTickets(1, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  useEffect(() => {
    // initial load
    loadScans(1, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!selectedTicket?._id) {
      setMessages([]);
      return;
    }

    loadMessages(selectedTicket._id).catch(() => {});

    const socket = getSocket();
    if (!socket) return;

    // Ensure socket is connected before emitting
    if (!socket.connected) {
      socket.connect();
    }

    socket.emit("joinTicket", { ticketId: selectedTicket._id });
    const onNew = (msg: any) => {
      if (String(msg?.ticketId) === String(selectedTicket._id)) {
        setMessages((prev) => [...prev, msg]);
      }
    };
    socket.on("chat:new", onNew);

    return () => {
      if (socket && socket.connected) {
        socket.emit("leaveTicket", { ticketId: selectedTicket._id });
      }
      socket.off("chat:new", onNew);
    };
  }, [selectedTicket?._id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const scrollToScanById = (scanId?: string | null) => {
    if (!scanId) return;
    const container = scansContainerRef.current;
    if (!container) return;

    // Try to find the child element with the data-scan-id attribute
    const el = container.querySelector(`[data-scan-id="${scanId}"]`) as
      | HTMLElement
      | null;
    if (el) {
      // Scroll the container so the element is centered
      el.scrollIntoView({ behavior: "smooth", block: "center", inline: "nearest" });
      // Highlight the scan card
      setHighlightedScanId(scanId);
      if (highlightTimeoutRef.current) {
        clearTimeout(highlightTimeoutRef.current);
      }
      highlightTimeoutRef.current = setTimeout(() => {
        setHighlightedScanId(null);
        highlightTimeoutRef.current = null;
      }, 6000);
    }
  };

  useEffect(() => {
    return () => {
      if (highlightTimeoutRef.current) {
        clearTimeout(highlightTimeoutRef.current);
        highlightTimeoutRef.current = null;
      }
    };
  }, []);

  const handleTicketSelect = (t: any) => {
    setSelectedTicket(t);
    // ticket may store scan id in different places
    const scanId = t?.scanId || t?.scan?._id || t?.scan?._id || null;
    if (scanId) {
      // if the scan is not yet loaded, try to switch filter to recent-scans first
      // but here we attempt to scroll anyway
      scrollToScanById(String(scanId));
    }
  };

  // Infinite scroll for Recent Scans
  useEffect(() => {
    const container = scansContainerRef.current;
    if (!container) return;

    // Initialize scroll position
    scansLastScrollTopRef.current = container.scrollTop;

    const handleScroll = () => {
      // Throttle scroll events to improve performance
      if (scansThrottleTimeoutRef.current) return;
      scansThrottleTimeoutRef.current = setTimeout(() => {
        scansThrottleTimeoutRef.current = null;
      }, 150);

      if (scansLoadingRef.current || !hasMoreScans || loadingMoreScans) return;

      const { scrollTop, scrollHeight, clientHeight } = container;

      // Only trigger when scrolling DOWN (not up)
      const isScrollingDown = scrollTop > scansLastScrollTopRef.current;
      scansLastScrollTopRef.current = scrollTop;

      // Only load more when scrolling down and near bottom (within 150px)
      if (isScrollingDown && scrollHeight - scrollTop - clientHeight < 150) {
        setScansPage((prev) => {
          const nextPage = prev + 1;
          loadScans(nextPage, true).catch(() => {});
          return nextPage;
        });
      }
    };

    container.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      container.removeEventListener("scroll", handleScroll);
      if (scansThrottleTimeoutRef.current) {
        clearTimeout(scansThrottleTimeoutRef.current);
        scansThrottleTimeoutRef.current = null;
      }
    };
  }, [hasMoreScans, loadingMoreScans, scanFilter]);

  // Infinite scroll for My Tickets
  useEffect(() => {
    const container = ticketsContainerRef.current;
    if (!container) return;

    // Initialize scroll position
    ticketsLastScrollTopRef.current = container.scrollTop;

    const handleScroll = () => {
      // Throttle scroll events to improve performance
      if (ticketsThrottleTimeoutRef.current) return;
      ticketsThrottleTimeoutRef.current = setTimeout(() => {
        ticketsThrottleTimeoutRef.current = null;
      }, 150);

      if (ticketsLoadingRef.current || !hasMoreTickets || loadingMoreTickets)
        return;

      const { scrollTop, scrollHeight, clientHeight } = container;

      // Only trigger when scrolling DOWN (not up)
      const isScrollingDown = scrollTop > ticketsLastScrollTopRef.current;
      ticketsLastScrollTopRef.current = scrollTop;

      // Only load more when scrolling down and near bottom (within 150px)
      if (isScrollingDown && scrollHeight - scrollTop - clientHeight < 150) {
        setTicketsPage((prev) => {
          const nextPage = prev + 1;
          loadTickets(nextPage, true).catch(() => {});
          return nextPage;
        });
      }
    };

    container.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      container.removeEventListener("scroll", handleScroll);
      if (ticketsThrottleTimeoutRef.current) {
        clearTimeout(ticketsThrottleTimeoutRef.current);
        ticketsThrottleTimeoutRef.current = null;
      }
    };
  }, [hasMoreTickets, loadingMoreTickets, statusFilter]);

  const openCreateTicket = (scan: any) => {
    setSelectedScan(scan);
    setDescription("");
    setIssueType("Image Quality");
    setShowModal(true);
  };

  const submitTicket = async () => {
    setSubmitting(true);
    try {
      const hospitalId =
        selectedScan?.hospital?._id || selectedScan?.hospital || undefined;
      await apiFetch(`/api/radiologist/tickets`, {
        method: "POST",
        body: JSON.stringify({
          issueType,
          description,
          hospitalId,
          scanId: selectedScan?._id,
          scanMeta: selectedScan
            ? {
                software: selectedScan?.software,
                manufacturing: selectedScan?.manufacturing,
                processingTime: selectedScan?.processingTime,
              }
            : undefined,
        }),
      });
      setShowModal(false);
      await loadTickets(1, false);
      if (scanFilter === "ticket-raised") {
        setScansPage(1);
        setScans([]);
        loadScans(1, false, "ticket-raised");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const sendMessage = async () => {
    if (!selectedTicket?._id || !text.trim()) return;
    setSending(true);
    try {
      const trimmed = text.trim();
      setText("");

      const socket = getSocket();
      if (socket && socket.connected) {
        socket.emit("chat:send", {
          ticketId: selectedTicket._id,
          text: trimmed,
        });
        // rely on "chat:new" for consistent ordering + persistence
        return;
      }

      // Fallback to REST if socket isn't available
      const msg = await apiFetch(
        `/api/radiologist/tickets/${selectedTicket._id}/messages`,
        {
          method: "POST",
          body: JSON.stringify({ text: trimmed }),
        },
      );
      setMessages((prev) => [...prev, msg]);
    } finally {
      setSending(false);
    }
  };

  const deleteTicket = async (ticketId: string) => {
    if (
      !confirm(
        "Are you sure you want to delete this ticket? This action cannot be undone.",
      )
    ) {
      return;
    }

    try {
      await apiFetch(`/api/radiologist/tickets/${ticketId}`, {
        method: "DELETE",
      });

      // Remove the ticket from the list
      setTickets((prev) =>
        prev.filter((t) => String(t._id) !== String(ticketId)),
      );

      // If the deleted ticket was selected, clear the selection
      if (selectedTicket && String(selectedTicket._id) === String(ticketId)) {
        setSelectedTicket(null);
        setMessages([]);
      }

      // Update total count
      setTicketsTotal((prev) => Math.max(0, prev - 1));
    } catch (error: any) {
      alert(error?.message || "Failed to delete ticket");
    }
  };

  const ticketsCount = useMemo(() => tickets.length, [tickets]);
  const ticketsByStatus = useMemo(() => {
    const by = {
      open: [] as any[],
      "in-progress": [] as any[],
      completed: [] as any[],
    };
    for (const t of tickets) {
      const s = t?.status;
      if (s === "completed") by.completed.push(t);
      else if (s === "in-progress") by["in-progress"].push(t);
      else by.open.push(t);
    }
    return by;
  }, [tickets]);

  const scansLabel =
    scanFilter === "ticket-raised" ? "Ticket Raised Scans" : "Recent Scans";
  const scanEmptyMsg =
    scanFilter === "ticket-raised"
      ? "No ticket-raised scans found"
      : "No scans found";

  return (
    <div>
      <div
        style={{
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "space-between",
          gap: 12,
        }}
      >
        <div>
          <div style={{ fontSize: 22, fontWeight: 900 }}>
            Radiologist Dashboard
          </div>
          <div className="muted" style={{ marginTop: 6 }}>
            Recent scans + your tickets. Create a ticket from any scan.
          </div>
        </div>
        <button
          className="btn"
          onClick={() => {
            hardRefresh().catch(() => {});
          }}
        >
          ↻ Refresh
        </button>
      </div>

      <div className="grid2" style={{ marginTop: 14 }}>
        <div className="card">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
            }}
          >
            <div style={{ fontWeight: 800 }}>{scansLabel}</div>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              {/* ★ Pill-style toggle between the two filter modes */}
              <div
                style={{
                  display: "flex",
                  background: "rgba(15,23,42,0.55)",
                  border: "1px solid rgba(51,65,85,0.6)",
                  borderRadius: 8,
                  overflow: "hidden",
                }}
              >
                <button
                  onClick={() => handleScanFilterChange("recent-scans")}
                  style={{
                    padding: "5px 12px",
                    fontSize: 12,
                    fontWeight: 600,
                    border: "none",
                    borderRadius: 0,
                    cursor: "pointer",
                    transition: "background 0.15s, color 0.15s",
                    background:
                      scanFilter === "recent-scans"
                        ? "var(--accent, #6366f1)"
                        : "transparent",
                    color:
                      scanFilter === "recent-scans"
                        ? "#fff"
                        : "var(--text-secondary, #94a3b8)",
                  }}
                >
                  Recent
                </button>
                <button
                  onClick={() => handleScanFilterChange("ticket-raised")}
                  style={{
                    padding: "5px 12px",
                    fontSize: 12,
                    fontWeight: 600,
                    border: "none",
                    borderRadius: 0,
                    cursor: "pointer",
                    transition: "background 0.15s, color 0.15s",
                    background:
                      scanFilter === "ticket-raised"
                        ? "var(--accent, #6366f1)"
                        : "transparent",
                    color:
                      scanFilter === "ticket-raised"
                        ? "#fff"
                        : "var(--text-secondary, #94a3b8)",
                  }}
                >
                  Ticket Raised
                </button>
              </div>
              <div className="muted" style={{ fontSize: 12 }}>
                page {scansPage}
              </div>
            </div>
          </div>
          {/*Subtle description line under the toggle */}
          <div className="muted" style={{ fontSize: 11, marginTop: 4 }}>
            {scanFilter === "ticket-raised"
              ? "Showing scans for which you have already raised a ticket."
              : "Showing your most recently assigned scans."}
          </div>
          <div
            ref={scansContainerRef}
            style={{
              marginTop: 12,
              display: "grid",
              gap: 10,
              maxHeight: 520,
              overflow: "auto",
            }}
          >
            {loadingScans ? (
              <div className="muted">Loading scans…</div>
            ) : scansError ? (
              <div style={{ color: "var(--danger, #f87171)", fontSize: 13 }}>
                {scansError}
                <div className="muted" style={{ marginTop: 6 }}>
                  Ensure the main backend is running and the ticket microservice
                  uses <code>MAIN_BACKEND_API_URL=http://127.0.0.1:5000</code>.
                </div>
              </div>
            ) : scans.length === 0 ? (
              <div className="muted">No scans found.</div>
            ) : (
              <>
                {scans.map((s) => (
                  <ScanCard
                    key={s._id}
                    scan={s}
                    selected={String(highlightedScanId) === String(s._id)}
                    onSelect={scanFilter === "ticket-raised" ? undefined : () => openCreateTicket(s)}
                    onSeeDetails={() => {
                      setSelectedScanForDetails(s);
                      setShowScanDetails(true);
                    }}
                  />
                ))}
                {loadingMoreScans && (
                  <div
                    className="muted"
                    style={{ textAlign: "center", padding: "10px" }}
                  >
                    Loading more scans…
                  </div>
                )}
              </>
            )}
          </div>

          <div
            style={{
              marginTop: 12,
              display: "flex",
              justifyContent: "space-between",
              gap: 10,
            }}
          >
            <button
              className="btn"
              onClick={() => {
                setScansPage(1);
                setScans([]);
                loadScans(1, false);
              }}
            >
              ↻ Refresh scans
            </button>
            <button
              className="btn btnLight"
              disabled={!hasMoreScans || loadingMoreScans}
              onClick={() => {
                const next = scansPage + 1;
                setScansPage(next);
                loadScans(next, true);
              }}
            >
              {loadingMoreScans
                ? "Loading…"
                : hasMoreScans
                  ? "Load more"
                  : "No more"}
            </button>
          </div>
        </div>

        <div className="card">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
            }}
          >
            <div style={{ fontWeight: 800 }}>My Tickets</div>
            <div className="muted" style={{ fontSize: 12 }}>
              {ticketsCount} tickets
            </div>
          </div>

          <div
            style={{
              marginTop: 12,
              display: "flex",
              gap: 10,
              flexWrap: "wrap",
            }}
          >
            <select
              className="select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
            >
              <option value="all">All</option>
              <option value="open">Open</option>
              <option value="in-progress">In Progress</option>
              <option value="completed">Completed</option>
            </select>
            <button
              className="btn"
              onClick={() => {
                setTicketsPage(1);
                setTickets([]);
                loadTickets(1, false);
              }}
            >
              Reload
            </button>
          </div>

          <div
            ref={ticketsContainerRef}
            style={{
              marginTop: 12,
              display: "grid",
              gap: 10,
              maxHeight: 320,
              overflow: "auto",
            }}
          >
            {loadingTickets ? (
              <div className="muted">Loading tickets…</div>
            ) : tickets.length === 0 ? (
              <div className="muted">No tickets yet.</div>
            ) : (
              <>
                <div
                  style={{
                    fontWeight: 800,
                    fontSize: 13,
                    color: "var(--text-secondary)",
                  }}
                >
                  Pending / Open
                </div>
                {ticketsByStatus.open.length === 0 ? (
                  <div className="muted" style={{ fontSize: 13 }}>
                    No open tickets.
                  </div>
                ) : (
                  ticketsByStatus.open.map((t) => (
                      <TicketCard
                      key={t._id}
                      ticket={t}
                      selected={String(selectedTicket?._id) === String(t._id)}
                      onSelect={() => handleTicketSelect(t)}
                      onSeeDetails={() => {
                        setSelectedTicketForDetails(t);
                        setShowTicketDetails(true);
                      }}
                      onDelete={() => deleteTicket(t._id)}
                    />
                  ))
                )}

                <div
                  style={{
                    fontWeight: 800,
                    fontSize: 13,
                    color: "var(--text-secondary)",
                    marginTop: 6,
                  }}
                >
                  In Progress
                </div>
                {ticketsByStatus["in-progress"].length === 0 ? (
                  <div className="muted" style={{ fontSize: 13 }}>
                    No in-progress tickets.
                  </div>
                ) : (
                  ticketsByStatus["in-progress"].map((t) => (
                    <TicketCard
                      key={t._id}
                      ticket={t}
                      selected={String(selectedTicket?._id) === String(t._id)}
                      onSelect={() => handleTicketSelect(t)}
                      onSeeDetails={() => {
                        setSelectedTicketForDetails(t);
                        setShowTicketDetails(true);
                      }}
                      onDelete={() => deleteTicket(t._id)}
                    />
                  ))
                )}

                <div
                  style={{
                    fontWeight: 800,
                    fontSize: 13,
                    color: "var(--text-secondary)",
                    marginTop: 6,
                  }}
                >
                  Completed
                </div>
                {ticketsByStatus.completed.length === 0 ? (
                  <div className="muted" style={{ fontSize: 13 }}>
                    No completed tickets.
                  </div>
                ) : (
                  ticketsByStatus.completed.map((t) => (
                    <TicketCard
                      key={t._id}
                      ticket={t}
                      selected={String(selectedTicket?._id) === String(t._id)}
                      onSelect={() => handleTicketSelect(t)}
                      onSeeDetails={() => {
                        setSelectedTicketForDetails(t);
                        setShowTicketDetails(true);
                      }}
                      onDelete={() => deleteTicket(t._id)}
                    />
                  ))
                )}
                {loadingMoreTickets && (
                  <div
                    className="muted"
                    style={{ textAlign: "center", padding: "10px" }}
                  >
                    Loading more tickets…
                  </div>
                )}
              </>
            )}
          </div>

          {tickets.length > 0 && hasMoreTickets && (
            <div
              style={{
                marginTop: 12,
                display: "flex",
                justifyContent: "center",
              }}
            >
              <button
                className="btn btnLight"
                disabled={loadingMoreTickets}
                onClick={() => {
                  const next = ticketsPage + 1;
                  setTicketsPage(next);
                  loadTickets(next, true);
                }}
              >
                {loadingMoreTickets ? "Loading…" : "Load more"}
              </button>
            </div>
          )}

          <div
            className="card"
            style={{
              marginTop: 12,
              padding: 12,
              background: "rgba(15,23,42,0.55)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 10,
              }}
            >
              <div style={{ fontWeight: 800 }}>Ticket Detail</div>
              {selectedTicket && (
                <TicketStatusBadge status={selectedTicket.status} />
              )}
            </div>

            {!selectedTicket ? (
              <div className="muted" style={{ marginTop: 12 }}>
                Select a ticket to view details and chat.
              </div>
            ) : (
              <>
                <div
                  style={{
                    marginTop: 12,
                    color: "var(--text-secondary)",
                    fontSize: 13,
                  }}
                >
                  <div>
                    <b>Ticket</b> #{String(selectedTicket._id).slice(-8)}
                  </div>
                  <div className="muted" style={{ marginTop: 6 }}>
                    token: {selectedTicket.tokenId || "—"} · issue:{" "}
                    <b>{selectedTicket.issueType}</b>
                  </div>
                  {selectedTicket.description && (
                    <div style={{ marginTop: 10 }}>
                      {selectedTicket.description}
                    </div>
                  )}
                </div>

                <div style={{ marginTop: 14 }}>
                  <div style={{ fontWeight: 800, marginBottom: 10 }}>Chat</div>
                  <div
                    style={{
                      maxHeight: 220,
                      overflow: "auto",
                      display: "grid",
                      gap: 8,
                    }}
                  >
                    {loadingMessages ? (
                      <div className="muted">Loading messages…</div>
                    ) : messages.length === 0 ? (
                      <div className="muted">No messages yet.</div>
                    ) : (
                      messages.map((m) => (
                        <div
                          key={
                            m._id || `${m.senderId}-${m.createdAt}-${m.text}`
                          }
                          style={{
                            border: "1px solid rgba(51,65,85,0.55)",
                            borderRadius: 12,
                            padding: "10px 10px",
                          }}
                        >
                          <div
                            className="muted"
                            style={{ fontSize: 12, marginBottom: 6 }}
                          >
                            {m.senderRole} ·{" "}
                            {m.createdAt
                              ? new Date(m.createdAt).toLocaleString()
                              : ""}
                          </div>
                          <div style={{ fontSize: 13, lineHeight: 1.35 }}>
                            {m.text}
                          </div>
                        </div>
                      ))
                    )}
                    <div ref={messagesEndRef} />
                  </div>

                  <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
                    <input
                      className="input"
                      value={text}
                      onChange={(e) => setText(e.target.value)}
                      placeholder="Type a message…"
                      onKeyDown={(e) => {
                        if (e.key === "Enter") sendMessage().catch(() => {});
                      }}
                    />
                    <button
                      className="btn btnPrimary"
                      disabled={sending}
                      onClick={() => sendMessage().catch(() => {})}
                    >
                      {sending ? "Sending…" : "Send"}
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {showModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
            zIndex: 100,
          }}
        >
          <div
            className="card"
            style={{
              width: "100%",
              maxWidth: 720,
              background: "rgba(15, 23, 42, 0.98)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                gap: 10,
                alignItems: "center",
              }}
            >
              <div style={{ fontWeight: 900, fontSize: 18 }}>Create Ticket</div>

              <button className="btn" onClick={() => setShowModal(false)}>
                Close
              </button>
            </div>

            {selectedScan && (
              <div className="muted" style={{ marginTop: 8, fontSize: 13 }}>
                scan: {String(selectedScan?._id || "").slice(-8)}
              </div>
            )}

            <div className="grid2" style={{ marginTop: 12 }}>
              <div>
                <div
                  className="muted"
                  style={{ fontSize: 12, marginBottom: 6 }}
                >
                  Issue type
                </div>
                <select
                  className="select"
                  value={issueType}
                  onChange={(e) => setIssueType(e.target.value as any)}
                >
                  <option>Image Quality</option>
                  <option>Report Issue</option>
                  <option>Interface</option>
                  <option>Other</option>
                </select>
              </div>
              <div>
                <div
                  className="muted"
                  style={{ fontSize: 12, marginBottom: 6 }}
                >
                  Optional token ID
                </div>
                <input
                  className="input"
                  value={""}
                  placeholder="(not wired yet)"
                  disabled
                />
              </div>
            </div>

            <div style={{ marginTop: 12 }}>
              <div className="muted" style={{ fontSize: 12, marginBottom: 6 }}>
                Description
              </div>
              <textarea
                className="textarea"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div
              style={{
                marginTop: 14,
                display: "flex",
                justifyContent: "flex-end",
                gap: 10,
              }}
            >
              <button className="btn" onClick={() => setShowModal(false)}>
                Cancel
              </button>
              <button
                className="btn btnPrimary"
                disabled={submitting}
                onClick={submitTicket}
              >
                {submitting ? "Submitting…" : "Create ticket"}
              </button>
            </div>
          </div>
        </div>
      )}

      {showScanDetails && selectedScanForDetails && (
        <ScanDetailsModal
          scan={selectedScanForDetails}
          onClose={() => {
            setShowScanDetails(false);
            setSelectedScanForDetails(null);
          }}
          role="radiologist"
        />
      )}

      {showTicketDetails && selectedTicketForDetails && (
        <TicketDetailsModal
          ticket={selectedTicketForDetails}
          onClose={() => {
            setShowTicketDetails(false);
            setSelectedTicketForDetails(null);
          }}
          role="radiologist"
        />
      )}
    </div>
  );
}
