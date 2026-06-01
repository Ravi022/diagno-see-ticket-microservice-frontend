// "use client";

// import { useEffect, useMemo, useRef, useState } from "react";
// import { useRoleGuard } from "../../../lib/useRoleGuard";
// import { apiFetch } from "../../../lib/api";
// import TicketCard from "../../../components/TicketCard";
// import TicketStatusBadge from "../../../components/TicketStatusBadge";
// import TicketDetailsModal from "../../../components/TicketDetailsModal";
// import { getSocket } from "../../../lib/socket";

// type Status = "all" | "open" | "in-progress" | "completed";

// export default function TechnicianDashboard() {
//   useRoleGuard("technician");

//   const [summary, setSummary] = useState<any[]>([]);
//   const [tickets, setTickets] = useState<any[]>([]);
//   const [selected, setSelected] = useState<any | null>(null);
//   const [messages, setMessages] = useState<any[]>([]);

//   const [status, setStatus] = useState<Status>("all");
//   const [q, setQ] = useState("");
//   const [hospitalId, setHospitalId] = useState<string>("");
//   const [radiologistId, setRadiologistId] = useState<string>("");
//   const [loading, setLoading] = useState(false);
//   const [loadingMessages, setLoadingMessages] = useState(false);
//   const [sending, setSending] = useState(false);
//   const [text, setText] = useState("");

//   const [showTicketDetails, setShowTicketDetails] = useState(false);
//   const [selectedTicketForDetails, setSelectedTicketForDetails] = useState<any | null>(null);

//   const [ticketsPage, setTicketsPage] = useState(1);
//   const [ticketsTotal, setTicketsTotal] = useState(0);
//   const [loadingMoreTickets, setLoadingMoreTickets] = useState(false);

//   const messagesEndRef = useRef<HTMLDivElement | null>(null);

//   const loadSummary = async () => {
//     const data = await apiFetch(`/api/technician/dashboard/summary`);
//     setSummary(Array.isArray(data) ? data : []);
//   };

//   const loadTickets = async (page: number = 1, append: boolean = false) => {
//     if (append) setLoadingMoreTickets(true);
//     else setLoading(true);
//     try {
//       const params = new URLSearchParams();
//       params.set("page", String(page));
//       params.set("limit", "20");
//       if (status !== "all") params.set("status", status);
//       if (hospitalId) params.set("hospitalId", hospitalId);
//       if (radiologistId) params.set("radiologistId", radiologistId);
//       if (q.trim()) params.set("q", q.trim());
//       const data = await apiFetch(`/api/technician/tickets?${params.toString()}`);
//       const items = data?.items || [];
//       const total = data?.total ?? items.length;
//       if (append) {
//         setTickets((prev) => [...prev, ...items]);
//       } else {
//         setTickets(items);
//       }
//       setTicketsTotal(total);
//       setTicketsPage(page);
//     } finally {
//       setLoading(false);
//       setLoadingMoreTickets(false);
//     }
//   };

//   const loadMessages = async (ticketId: string) => {
//     setLoadingMessages(true);
//     try {
//       const data = await apiFetch(`/api/technician/tickets/${ticketId}/messages`);
//       setMessages(Array.isArray(data) ? data : []);
//     } finally {
//       setLoadingMessages(false);
//     }
//   };

//   useEffect(() => {
//     loadSummary().catch(() => {});
//     loadTickets(1, false).catch(() => {});
//     // eslint-disable-next-line react-hooks/exhaustive-deps
//   }, []);

//   useEffect(() => {
//     setTicketsPage(1);
//     loadTickets(1, false).catch(() => {});
//     // eslint-disable-next-line react-hooks/exhaustive-deps
//   }, [status, hospitalId, radiologistId, q]);

//   useEffect(() => {
//     if (!selected?._id) {
//       setMessages([]);
//       return;
//     }
    
//     loadMessages(selected._id).catch(() => {});

//     const socket = getSocket();
//     if (!socket) return;

//     // Ensure socket is connected before emitting
//     if (!socket.connected) {
//       socket.connect();
//     }

//     socket.emit("joinTicket", { ticketId: selected._id });
//     const onNew = (msg: any) => {
//       if (String(msg?.ticketId) === String(selected._id)) {
//         setMessages((prev) => [...prev, msg]);
//       }
//     };
//     socket.on("chat:new", onNew);

//     return () => {
//       if (socket && socket.connected) {
//         socket.emit("leaveTicket", { ticketId: selected._id });
//       }
//       socket.off("chat:new", onNew);
//     };
//   }, [selected?._id]);

//   useEffect(() => {
//     messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
//   }, [messages.length]);

//   const filteredCount = useMemo(() => tickets.length, [tickets]);

//   const groupedSummary = useMemo(() => {
//     const m = new Map<string, { hospitalId: string; hospitalLabel: string; rows: any[] }>();
//     for (const row of summary || []) {
//       const hid = String(row?.hospitalId || "");
//       const key = hid || String(row?.hospital || "unknown-hospital");
//       const hospitalLabel = row?.hospital || row?.hospitalId || "—";
//       const existing = m.get(key);
//       if (!existing) {
//         m.set(key, { hospitalId: hid, hospitalLabel, rows: [row] });
//       } else {
//         existing.rows.push(row);
//       }
//     }
//     const groups = Array.from(m.values());
//     // stable sorting: highest total tickets first, then name
//     groups.sort((a, b) => {
//       const at = a.rows.reduce((sum, r) => sum + Number(r?.ticketCount || 0), 0);
//       const bt = b.rows.reduce((sum, r) => sum + Number(r?.ticketCount || 0), 0);
//       if (bt !== at) return bt - at;
//       return String(a.hospitalLabel).localeCompare(String(b.hospitalLabel));
//     });
//     // sort radiologists within each hospital by ticketCount desc
//     for (const g of groups) {
//       g.rows.sort((r1, r2) => Number(r2?.ticketCount || 0) - Number(r1?.ticketCount || 0));
//     }
//     return groups;
//   }, [summary]);

//   const changeStatus = async (next: Status) => {
//     if (!selected?._id) return;
//     await apiFetch(`/api/technician/tickets/${selected._id}/status`, {
//       method: "PATCH",
//       body: JSON.stringify({ status: next }),
//     });
//     const updated = await apiFetch(`/api/technician/tickets/${selected._id}`);
//     setSelected(updated);
//     await loadTickets(1, false);
//     await loadSummary();
//   };

//   const sendMessage = async () => {
//     if (!selected?._id || !text.trim()) return;
//     setSending(true);
//     try {
//       const trimmed = text.trim();
//       setText("");

//       const socket = getSocket();
//       if (socket && socket.connected) {
//         socket.emit("chat:send", { ticketId: selected._id, text: trimmed });
//         // rely on "chat:new" for consistent ordering + persistence
//         return;
//       }

//       // Fallback to REST if socket isn't available
//       const msg = await apiFetch(`/api/technician/tickets/${selected._id}/messages`, {
//         method: "POST",
//         body: JSON.stringify({ text: trimmed }),
//       });
//       setMessages((prev) => [...prev, msg]);
//     } finally {
//       setSending(false);
//     }
//   };

//   return (
//     <div>
//       <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 12 }}>
//         <div>
//           <div style={{ fontSize: 22, fontWeight: 900 }}>Technician Dashboard</div>
//           <div className="muted" style={{ marginTop: 6 }}>
//             Summary + tickets list + ticket detail + chat.
//           </div>
//         </div>
//         <button
//           className="btn"
//           onClick={() => {
//             loadSummary().catch(() => {});
//             loadTickets(1, false).catch(() => {});
//             if (selected?._id) loadMessages(selected._id).catch(() => {});
//           }}
//         >
//           ↻ Refresh
//         </button>
//       </div>

//       <div className="card" style={{ marginTop: 14 }}>
//         <div style={{ fontWeight: 800, marginBottom: 10 }}>Hospital / Radiologist Summary</div>
//         {summary.length === 0 ? (
//           <div className="muted">No summary rows yet (will appear as tickets are created).</div>
//         ) : (
//           <div style={{ overflow: "auto" }}>
//             <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
//               <thead>
//                 <tr style={{ textAlign: "left", color: "var(--text-secondary)" }}>
//                   <th style={{ padding: "10px 8px", borderBottom: "1px solid var(--border)" }}>Hospital</th>
//                   <th style={{ padding: "10px 8px", borderBottom: "1px solid var(--border)" }}>Radiologist</th>
//                   <th style={{ padding: "10px 8px", borderBottom: "1px solid var(--border)" }}>Ticket Raised</th>
//                 </tr>
//               </thead>
//               <tbody>
//                 {groupedSummary.flatMap((group, gi) =>
//                   group.rows.map((row, ri) => {
//                     const isSelected =
//                       String(hospitalId) === String(row?.hospitalId || "") &&
//                       String(radiologistId) === String(row?.radiologistId || "");
//                     const baseRowStyle: React.CSSProperties = {
//                       cursor: "pointer",
//                       background: isSelected ? "rgba(37, 99, 235, 0.10)" : "transparent",
//                     };

//                     return (
//                       <tr
//                         key={`${gi}-${ri}-${row?.radiologistId || "r"}`}
//                         onClick={() => {
//                           setHospitalId(String(row.hospitalId || ""));
//                           setRadiologistId(String(row.radiologistId || ""));
//                           setStatus("all");
//                           setQ("");
//                           setSelected(null);
//                           setMessages([]);
//                         }}
//                         style={baseRowStyle}
//                         title="Click to filter tickets"
//                       >
//                         {ri === 0 ? (
//                           <td
//                             rowSpan={group.rows.length}
//                             style={{
//                               padding: "10px 8px",
//                               borderBottom: "1px solid rgba(51,65,85,0.5)",
//                               verticalAlign: "top",
//                               fontWeight: 800,
//                             }}
//                           >
//                             {group.hospitalLabel}
//                             <div className="muted" style={{ fontSize: 12, marginTop: 6 }}>
//                               {group.rows.reduce((sum, r) => sum + Number(r?.ticketCount || 0), 0)} total tickets
//                             </div>
//                           </td>
//                         ) : null}

//                         <td style={{ padding: "10px 8px", borderBottom: "1px solid rgba(51,65,85,0.5)" }}>
//                           {row.radiologist || row.radiologistId || "—"}
//                         </td>
//                         <td
//                           style={{
//                             padding: "10px 8px",
//                             borderBottom: "1px solid rgba(51,65,85,0.5)",
//                             fontWeight: 800,
//                           }}
//                         >
//                           {row.ticketCount ?? 0}
//                         </td>
//                       </tr>
//                     );
//                   })
//                 )}
//               </tbody>
//             </table>
//           </div>
//         )}
//       </div>

//       <div className="grid2" style={{ marginTop: 14 }}>
//         <div className="card">
//           <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
//             <div style={{ fontWeight: 800 }}>Tickets List</div>
//             <div className="muted" style={{ fontSize: 12 }}>
//               showing {filteredCount}
//             </div>
//           </div>

//           <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
//             <select className="select" value={status} onChange={(e) => setStatus(e.target.value as Status)}>
//               <option value="all">All</option>
//               <option value="open">Open</option>
//               <option value="in-progress">In Progress</option>
//               <option value="completed">Completed</option>
//             </select>
//             <input className="input" placeholder="Search by token ID…" value={q} onChange={(e) => setQ(e.target.value)} />
//             <button className="btn btnLight" onClick={() => loadTickets(1, false)}>
//               Search
//             </button>
//             {(hospitalId || radiologistId) && (
//               <button
//                 className="btn"
//                 onClick={() => {
//                   setHospitalId("");
//                   setRadiologistId("");
//                   loadTickets(1, false).catch(() => {});
//                 }}
//                 title="Clear hospital/radiologist filter"
//               >
//                 Clear Filter
//               </button>
//             )}
//           </div>

//           <div style={{ marginTop: 12, display: "grid", gap: 10, maxHeight: 520, overflow: "auto" }}>
//             {loading ? (
//               <div className="muted">Loading…</div>
//             ) : tickets.length === 0 ? (
//               <div className="muted">No tickets found.</div>
//             ) : (
//               tickets.map((t) => (
//                 <TicketCard
//                   key={t._id}
//                   ticket={t}
//                   selected={selected?._id === t._id}
//                   onSelect={() => setSelected(t)}
//                   onSeeDetails={() => {
//                     setSelectedTicketForDetails(t);
//                     setShowTicketDetails(true);
//                   }}
//                 />
//               ))
//             )}
//           </div>

//           {tickets.length > 0 && tickets.length < ticketsTotal && (
//             <div style={{ marginTop: 12, display: "flex", justifyContent: "center" }}>
//               <button
//                 className="btn btnLight"
//                 disabled={loadingMoreTickets}
//                 onClick={() => {
//                   const nextPage = ticketsPage + 1;
//                   loadTickets(nextPage, true);
//                 }}
//               >
//                 {loadingMoreTickets ? "Loading…" : "Load more"}
//               </button>
//             </div>
//           )}
//         </div>

//         <div className="card">
//           <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
//             <div style={{ fontWeight: 800 }}>Ticket Detail</div>
//             {selected && <TicketStatusBadge status={selected.status} />}
//           </div>

//           {!selected ? (
//             <div className="muted" style={{ marginTop: 12 }}>
//               Select a ticket from the left.
//             </div>
//           ) : (
//             <>
//               <div style={{ marginTop: 12, color: "var(--text-secondary)", fontSize: 13 }}>
//                 <div>
//                   <b>Ticket</b> #{String(selected._id).slice(-8)}
//                 </div>
//                 <div className="muted" style={{ marginTop: 6 }}>
//                   token: {selected.tokenId || "—"} · issue: <b>{selected.issueType}</b>
//                 </div>
//                 {selected.description && <div style={{ marginTop: 10 }}>{selected.description}</div>}
//               </div>

//               <div style={{ marginTop: 14, display: "flex", gap: 10, flexWrap: "wrap" }}>
//                 <button className="btn" onClick={() => changeStatus("open")}>
//                   Mark Open
//                 </button>
//                 <button className="btn" onClick={() => changeStatus("in-progress")}>
//                   Mark In Progress
//                 </button>
//                 <button className="btn" onClick={() => changeStatus("completed")}>
//                   Mark Completed
//                 </button>
//               </div>

//               <div className="card" style={{ marginTop: 14, padding: 12, background: "rgba(15,23,42,0.55)" }}>
//                 <div style={{ fontWeight: 800, marginBottom: 10 }}>Chat</div>
//                 <div style={{ maxHeight: 260, overflow: "auto", display: "grid", gap: 8 }}>
//                   {loadingMessages ? (
//                     <div className="muted">Loading messages…</div>
//                   ) : messages.length === 0 ? (
//                     <div className="muted">No messages yet.</div>
//                   ) : (
//                     messages.map((m) => (
//                       <div
//                         key={m._id || `${m.senderId}-${m.createdAt}-${m.text}`}
//                         style={{
//                           border: "1px solid rgba(51,65,85,0.55)",
//                           borderRadius: 12,
//                           padding: "10px 10px",
//                         }}
//                       >
//                         <div className="muted" style={{ fontSize: 12, marginBottom: 6 }}>
//                           {m.senderRole} · {m.createdAt ? new Date(m.createdAt).toLocaleString() : ""}
//                         </div>
//                         <div style={{ fontSize: 13, lineHeight: 1.35 }}>{m.text}</div>
//                       </div>
//                     ))
//                   )}
//                   <div ref={messagesEndRef} />
//                 </div>

//                 <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
//                   <input
//                     className="input"
//                     value={text}
//                     onChange={(e) => setText(e.target.value)}
//                     placeholder="Type a message…"
//                     onKeyDown={(e) => {
//                       if (e.key === "Enter") sendMessage().catch(() => {});
//                     }}
//                   />
//                   <button className="btn btnPrimary" disabled={sending} onClick={() => sendMessage().catch(() => {})}>
//                     {sending ? "Sending…" : "Send"}
//                   </button>
//                 </div>
//               </div>
//             </>
//           )}
//         </div>
//       </div>

//       {showTicketDetails && selectedTicketForDetails && (
//         <TicketDetailsModal
//           ticket={selectedTicketForDetails}
//           onClose={() => {
//             setShowTicketDetails(false);
//             setSelectedTicketForDetails(null);
//           }}
//           role="technician"
//         />
//       )}
//     </div>
//   );
// }




// "use client";

// import { useEffect, useMemo, useRef, useState } from "react";
// import { useRoleGuard } from "../../../lib/useRoleGuard";
// import { apiFetch } from "../../../lib/api";
// import TicketCard from "../../../components/TicketCard";
// import TicketStatusBadge from "../../../components/TicketStatusBadge";
// import TicketDetailsModal from "../../../components/TicketDetailsModal";
// import { getSocket } from "../../../lib/socket";

// type Status = "all" | "open" | "in-progress" | "completed";
// type IssueFilter = "all" | "Image Quality" | "Interference" | "Other";

// /* ─── styles ──────────────────────────────────────────────────────────────── */
// const STYLES = `
//   .td-root {
//     --blue: #2563eb;
//     --blue-dim: rgba(37,99,235,0.12);
//     --blue-border: rgba(37,99,235,0.30);
//     --blue-msg: #1d4ed8;
//     --surface: rgba(15,23,42,0.60);
//     --surface-raised: rgba(22,33,56,0.72);
//     --border: rgba(51,65,85,0.45);
//     --border-light: rgba(51,65,85,0.25);
//     --text: #e2e8f0;
//     --muted: #64748b;
//     font-family: inherit;
//   }

//   .td-layout {
//     display: grid;
//     grid-template-rows: auto auto 1fr;
//     gap: 16px;
//     min-height: calc(100vh - 80px);
//   }

//   /* ── header ── */
//   .td-header {
//     display: flex;
//     align-items: center;
//     justify-content: space-between;
//     gap: 16px;
//     padding-bottom: 12px;
//     border-bottom: 1px solid var(--border-light);
//   }
//   .td-header-title { font-size: 20px; font-weight: 800; letter-spacing: -0.3px; color: var(--text); }
//   .td-header-sub { font-size: 12px; color: var(--muted); margin-top: 2px; }

//   /* ── summary ── */
//   .td-summary-card {
//     background: var(--surface);
//     border: 1px solid var(--border);
//     border-radius: 14px;
//     overflow: hidden;
//   }
//   .td-summary-title {
//     display: flex;
//     align-items: center;
//     gap: 10px;
//     font-size: 11px;
//     font-weight: 700;
//     letter-spacing: 0.08em;
//     text-transform: uppercase;
//     color: var(--muted);
//     padding: 14px 16px 10px;
//     border-bottom: 1px solid var(--border-light);
//   }
//   .td-summary-table { width: 100%; border-collapse: collapse; font-size: 13px; }
//   .td-summary-table th {
//     padding: 8px 14px;
//     text-align: left;
//     font-size: 11px;
//     font-weight: 600;
//     letter-spacing: 0.06em;
//     text-transform: uppercase;
//     color: var(--muted);
//     background: rgba(15,23,42,0.3);
//     border-bottom: 1px solid var(--border-light);
//   }
//   .td-summary-table td {
//     padding: 10px 14px;
//     border-bottom: 1px solid var(--border-light);
//     color: var(--text);
//     vertical-align: middle;
//   }
//   .td-summary-table tr:last-child td { border-bottom: none; }
//   .td-summary-row { cursor: pointer; transition: background 0.15s; }
//   .td-summary-row:hover { background: rgba(37,99,235,0.06); }
//   .td-summary-row.active { background: var(--blue-dim); }
//   .td-hospital-name { font-weight: 700; color: var(--text); }
//   .td-hospital-meta { font-size: 11px; color: var(--muted); margin-top: 2px; }
//   .td-count-pill {
//     display: inline-flex;
//     align-items: center;
//     justify-content: center;
//     min-width: 32px;
//     height: 22px;
//     padding: 0 8px;
//     border-radius: 999px;
//     background: var(--blue-dim);
//     border: 1px solid var(--blue-border);
//     color: #60a5fa;
//     font-size: 12px;
//     font-weight: 700;
//   }

//   /* ── workspace ── */
//   .td-workspace {
//     display: grid;
//     grid-template-columns: 360px 1fr;
//     gap: 14px;
//     align-items: start;
//   }
//   .td-panel {
//     background: var(--surface);
//     border: 1px solid var(--border);
//     border-radius: 14px;
//     overflow: hidden;
//   }
//   .td-panel-header {
//     display: flex;
//     align-items: center;
//     justify-content: space-between;
//     gap: 10px;
//     padding: 14px 16px 12px;
//     border-bottom: 1px solid var(--border-light);
//   }
//   .td-panel-title {
//     font-size: 13px;
//     font-weight: 700;
//     letter-spacing: 0.04em;
//     text-transform: uppercase;
//     color: var(--muted);
//   }
//   .td-panel-count { font-size: 12px; color: var(--muted); }

//   /* ── filter tabs ── */
//   .td-filters {
//     display: flex;
//     gap: 6px;
//     padding: 10px 14px;
//     border-bottom: 1px solid var(--border-light);
//     background: rgba(15,23,42,0.25);
//     flex-wrap: wrap;
//   }
//   .td-filter-tab {
//     padding: 4px 11px;
//     border-radius: 999px;
//     font-size: 12px;
//     font-weight: 600;
//     border: 1px solid var(--border);
//     background: transparent;
//     color: var(--muted);
//     cursor: pointer;
//     transition: all 0.15s;
//   }
//   .td-filter-tab:hover { color: var(--text); border-color: rgba(100,116,139,0.6); }
//   .td-filter-tab.active { background: var(--blue-dim); border-color: var(--blue-border); color: #60a5fa; }

//   /* ── issue filter row ── */
//   .td-issue-row {
//     display: flex;
//     gap: 6px;
//     padding: 8px 14px;
//     border-bottom: 1px solid var(--border-light);
//     background: rgba(15,23,42,0.15);
//     flex-wrap: wrap;
//     align-items: center;
//   }
//   .td-issue-label { font-size: 11px; color: var(--muted); font-weight: 600; letter-spacing: 0.05em; text-transform: uppercase; margin-right: 2px; }
//   .td-issue-chip {
//     padding: 3px 10px;
//     border-radius: 999px;
//     font-size: 11px;
//     font-weight: 600;
//     border: 1px solid var(--border);
//     background: transparent;
//     color: var(--muted);
//     cursor: pointer;
//     transition: all 0.15s;
//   }
//   .td-issue-chip:hover { color: var(--text); }
//   .td-issue-chip.active-quality  { background: rgba(99,102,241,0.15); border-color: rgba(99,102,241,0.4); color: #a5b4fc; }
//   .td-issue-chip.active-interf   { background: rgba(251,191,36,0.12); border-color: rgba(251,191,36,0.4); color: #fcd34d; }
//   .td-issue-chip.active-other    { background: rgba(100,116,139,0.15); border-color: rgba(100,116,139,0.4); color: #94a3b8; }
//   .td-issue-chip.active-all      { background: var(--blue-dim); border-color: var(--blue-border); color: #60a5fa; }

//   /* search */
//   .td-search-row {
//     display: flex;
//     gap: 8px;
//     padding: 10px 14px;
//     border-bottom: 1px solid var(--border-light);
//   }
//   .td-search-input {
//     flex: 1;
//     padding: 7px 11px;
//     border-radius: 8px;
//     border: 1px solid var(--border);
//     background: rgba(15,23,42,0.5);
//     color: var(--text);
//     font-size: 13px;
//   }
//   .td-search-input::placeholder { color: var(--muted); }
//   .td-search-input:focus { outline: none; border-color: var(--blue-border); background: rgba(37,99,235,0.05); }
//   .td-clear-filter {
//     padding: 6px 10px;
//     border-radius: 8px;
//     border: 1px solid var(--border);
//     background: transparent;
//     color: var(--muted);
//     font-size: 12px;
//     cursor: pointer;
//     white-space: nowrap;
//     transition: all 0.15s;
//   }
//   .td-clear-filter:hover { color: var(--text); border-color: rgba(100,116,139,0.6); }

//   /* ticket list */
//   .td-ticket-list {
//     padding: 10px;
//     max-height: 520px;
//     overflow-y: auto;
//     display: flex;
//     flex-direction: column;
//     gap: 6px;
//     scrollbar-width: thin;
//     scrollbar-color: rgba(51,65,85,0.5) transparent;
//   }
//   .td-load-more {
//     padding: 10px 14px 12px;
//     display: flex;
//     justify-content: center;
//     border-top: 1px solid var(--border-light);
//   }

//   /* ── detail panel ── */
//   .td-detail-body { padding: 16px; display: flex; flex-direction: column; gap: 14px; }
//   .td-detail-empty {
//     padding: 56px 24px;
//     display: flex;
//     flex-direction: column;
//     align-items: center;
//     gap: 10px;
//   }
//   .td-detail-empty-icon {
//     width: 52px;
//     height: 52px;
//     border-radius: 14px;
//     background: rgba(51,65,85,0.2);
//     display: flex;
//     align-items: center;
//     justify-content: center;
//     font-size: 24px;
//   }
//   .td-detail-meta {
//     display: grid;
//     grid-template-columns: 1fr 1fr;
//     gap: 8px;
//   }
//   .td-meta-cell {
//     background: var(--surface-raised);
//     border: 1px solid var(--border-light);
//     border-radius: 10px;
//     padding: 10px 12px;
//   }
//   .td-meta-label { font-size: 10px; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; color: var(--muted); margin-bottom: 4px; }
//   .td-meta-value { font-size: 14px; font-weight: 600; color: var(--text); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

//   .td-description {
//     padding: 11px 13px;
//     border-radius: 10px;
//     background: rgba(15,23,42,0.4);
//     border: 1px solid var(--border-light);
//     font-size: 13px;
//     color: #94a3b8;
//     line-height: 1.5;
//   }

//   /* ── status actions ── */
//   .td-actions { display: grid; grid-template-columns: repeat(3,1fr); gap: 8px; }
//   .td-action-btn {
//     padding: 9px 0;
//     border-radius: 9px;
//     border: 1px solid var(--border);
//     background: rgba(15,23,42,0.4);
//     font-size: 12px;
//     font-weight: 600;
//     cursor: pointer;
//     transition: all 0.15s;
//     text-align: center;
//     display: flex;
//     flex-direction: column;
//     align-items: center;
//     gap: 4px;
//     line-height: 1;
//   }
//   .td-action-btn .td-btn-icon { font-size: 15px; }
//   .td-action-btn .td-btn-label { font-size: 11px; letter-spacing: 0.03em; }

//   /* current status highlight */
//   .td-action-btn.current-open   { background: rgba(248,113,113,0.12); border-color: rgba(248,113,113,0.4); color: #fca5a5; }
//   .td-action-btn.current-progress { background: rgba(251,191,36,0.12); border-color: rgba(251,191,36,0.4); color: #fde68a; }
//   .td-action-btn.current-done   { background: rgba(52,211,153,0.12); border-color: rgba(52,211,153,0.4); color: #6ee7b7; }

//   /* idle state colors */
//   .td-action-btn.idle-open   { color: #64748b; }
//   .td-action-btn.idle-open:hover   { background: rgba(248,113,113,0.08); border-color: rgba(248,113,113,0.3); color: #f87171; }
//   .td-action-btn.idle-progress { color: #64748b; }
//   .td-action-btn.idle-progress:hover { background: rgba(251,191,36,0.08); border-color: rgba(251,191,36,0.3); color: #fbbf24; }
//   .td-action-btn.idle-done   { color: #64748b; }
//   .td-action-btn.idle-done:hover   { background: rgba(52,211,153,0.08); border-color: rgba(52,211,153,0.3); color: #34d399; }

//   .td-view-btn {
//     padding: 9px 0;
//     border-radius: 9px;
//     border: 1px solid var(--border);
//     background: rgba(15,23,42,0.35);
//     color: #94a3b8;
//     font-size: 12px;
//     font-weight: 600;
//     cursor: pointer;
//     text-align: center;
//     transition: all 0.15s;
//     width: 100%;
//   }
//   .td-view-btn:hover { border-color: rgba(100,116,139,0.5); color: var(--text); background: rgba(30,41,59,0.5); }

//   /* ══════════════════════════════════════════
//      CHAT  —  WhatsApp-style
//   ══════════════════════════════════════════ */
//   .td-chat {
//     border: 1px solid var(--border-light);
//     border-radius: 14px;
//     overflow: hidden;
//     display: flex;
//     flex-direction: column;
//   }
//   .td-chat-header {
//     padding: 11px 14px;
//     display: flex;
//     align-items: center;
//     gap: 10px;
//     border-bottom: 1px solid var(--border-light);
//     background: rgba(15,23,42,0.55);
//   }
//   .td-chat-avatar {
//     width: 32px;
//     height: 32px;
//     border-radius: 50%;
//     background: var(--blue-dim);
//     border: 1px solid var(--blue-border);
//     display: flex;
//     align-items: center;
//     justify-content: center;
//     font-size: 14px;
//     flex-shrink: 0;
//   }
//   .td-chat-header-info { flex: 1; min-width: 0; }
//   .td-chat-header-name { font-size: 13px; font-weight: 700; color: var(--text); }
//   .td-chat-header-sub  { font-size: 11px; color: var(--muted); }

//   /* subtle tiled-dot background like WA dark */
//   .td-chat-messages {
//     padding: 14px 12px;
//     min-height: 200px;
//     max-height: 300px;
//     overflow-y: auto;
//     display: flex;
//     flex-direction: column;
//     gap: 6px;
//     background-color: rgba(10,17,34,0.55);
//     background-image: radial-gradient(rgba(51,65,85,0.18) 1px, transparent 1px);
//     background-size: 18px 18px;
//     scrollbar-width: thin;
//     scrollbar-color: rgba(51,65,85,0.5) transparent;
//   }

//   /* date divider */
//   .td-date-divider {
//     display: flex;
//     align-items: center;
//     gap: 8px;
//     margin: 6px 0;
//   }
//   .td-date-divider span {
//     font-size: 10px;
//     color: var(--muted);
//     background: rgba(15,23,42,0.7);
//     border: 1px solid var(--border-light);
//     padding: 2px 10px;
//     border-radius: 999px;
//     white-space: nowrap;
//   }
//   .td-date-divider::before, .td-date-divider::after {
//     content: '';
//     flex: 1;
//     height: 1px;
//     background: var(--border-light);
//   }

//   /* bubble wrapper */
//   .td-bubble-row {
//     display: flex;
//     align-items: flex-end;
//     gap: 6px;
//   }
//   .td-bubble-row.mine   { justify-content: flex-end; }
//   .td-bubble-row.theirs { justify-content: flex-start; }

//   /* avatar dot for incoming */
//   .td-bubble-dot {
//     width: 24px;
//     height: 24px;
//     border-radius: 50%;
//     background: rgba(37,99,235,0.2);
//     border: 1px solid rgba(37,99,235,0.3);
//     flex-shrink: 0;
//     display: flex;
//     align-items: center;
//     justify-content: center;
//     font-size: 10px;
//     font-weight: 700;
//     color: #93c5fd;
//     margin-bottom: 2px;
//   }

//   /* bubble */
//   .td-bubble {
//     max-width: 72%;
//     padding: 8px 11px 6px;
//     border-radius: 12px;
//     position: relative;
//     word-break: break-word;
//   }
//   /* mine — blue right-aligned */
//   .td-bubble.mine {
//     background: #1e3a8a;
//     border: 1px solid rgba(37,99,235,0.35);
//     border-bottom-right-radius: 3px;
//     color: #dbeafe;
//   }
//   /* theirs — dark slate left-aligned */
//   .td-bubble.theirs {
//     background: rgba(30,41,59,0.85);
//     border: 1px solid rgba(51,65,85,0.5);
//     border-bottom-left-radius: 3px;
//     color: #e2e8f0;
//   }
//   .td-bubble-role {
//     font-size: 10px;
//     font-weight: 700;
//     letter-spacing: 0.05em;
//     text-transform: uppercase;
//     margin-bottom: 3px;
//     opacity: 0.65;
//   }
//   .td-bubble.mine   .td-bubble-role { color: #93c5fd; }
//   .td-bubble.theirs .td-bubble-role { color: #94a3b8; }
//   .td-bubble-text { font-size: 13px; line-height: 1.45; }
//   .td-bubble-time {
//     font-size: 10px;
//     margin-top: 4px;
//     text-align: right;
//     opacity: 0.5;
//   }
//   .td-bubble.mine   .td-bubble-time { color: #bfdbfe; }
//   .td-bubble.theirs .td-bubble-time { color: #94a3b8; }

//   /* ── input bar ── */
//   .td-chat-input-row {
//     display: flex;
//     gap: 8px;
//     padding: 10px 12px;
//     border-top: 1px solid var(--border-light);
//     background: rgba(15,23,42,0.55);
//     align-items: center;
//   }
//   .td-chat-input {
//     flex: 1;
//     padding: 9px 13px;
//     border-radius: 22px;
//     border: 1px solid var(--border);
//     background: rgba(22,33,56,0.8);
//     color: var(--text);
//     font-size: 13px;
//     outline: none;
//     transition: border-color 0.15s;
//   }
//   .td-chat-input::placeholder { color: var(--muted); }
//   .td-chat-input:focus { border-color: var(--blue-border); }
//   .td-send-btn {
//     width: 36px;
//     height: 36px;
//     border-radius: 50%;
//     background: var(--blue);
//     border: none;
//     color: #fff;
//     font-size: 15px;
//     cursor: pointer;
//     display: flex;
//     align-items: center;
//     justify-content: center;
//     flex-shrink: 0;
//     transition: opacity 0.15s, transform 0.1s;
//   }
//   .td-send-btn:disabled { opacity: 0.35; cursor: not-allowed; }
//   .td-send-btn:hover:not(:disabled) { opacity: 0.85; }
//   .td-send-btn:active:not(:disabled) { transform: scale(0.92); }

//   /* generic */
//   .td-btn {
//     padding: 7px 14px;
//     border-radius: 8px;
//     border: 1px solid var(--border);
//     background: rgba(15,23,42,0.5);
//     color: var(--text);
//     font-size: 13px;
//     font-weight: 600;
//     cursor: pointer;
//     transition: all 0.15s;
//     white-space: nowrap;
//   }
//   .td-btn:hover { border-color: rgba(100,116,139,0.6); background: rgba(30,41,59,0.7); }
//   .td-empty { color: var(--muted); font-size: 13px; padding: 6px 0; }

//   @media (max-width: 900px) { .td-workspace { grid-template-columns: 1fr; } }
// `;

// function injectStyles() {
//   if (typeof document === "undefined") return;
//   if (document.getElementById("td-styles")) return;
//   const el = document.createElement("style");
//   el.id = "td-styles";
//   el.textContent = STYLES;
//   document.head.appendChild(el);
// }

// // /* ── helpers ── */
// // function fmtTime(iso: string) {
// //   if (!iso) return "";
// //   const d = new Date(iso);
// //   return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
// // }
// // function fmtDateDivider(iso: string) {
// //   if (!iso) return "";
// //   const d = new Date(iso);
// //   const today = new Date();
// //   const yesterday = new Date(today);
// //   yesterday.setDate(today.getDate() - 1);
// //   if (d.toDateString() === today.toDateString()) return "Today";
// //   if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
// //   return d.toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" });
// // }
// // function initials(role: string) {
// //   if (!role) return "?";
// //   return role.slice(0, 2).toUpperCase();
// // }

// // /* ─── component ───────────────────────────────────────────────────────────── */
// // export default function TechnicianDashboard() {
// //   useRoleGuard("technician");
// //   injectStyles();

// //   const [summary, setSummary] = useState<any[]>([]);
// //   const [tickets, setTickets] = useState<any[]>([]);
// //   const [selected, setSelected] = useState<any | null>(null);
// //   const [messages, setMessages] = useState<any[]>([]);

// //   const [status, setStatus] = useState<Status>("all");
// //   const [issueFilter, setIssueFilter] = useState<IssueFilter>("all");
// //   const [q, setQ] = useState("");
// //   const [hospitalId, setHospitalId] = useState("");
// //   const [radiologistId, setRadiologistId] = useState("");
// //   const [loading, setLoading] = useState(false);
// //   const [loadingMessages, setLoadingMessages] = useState(false);
// //   const [sending, setSending] = useState(false);
// //   const [text, setText] = useState("");

// //   const [showTicketDetails, setShowTicketDetails] = useState(false);
// //   const [selectedTicketForDetails, setSelectedTicketForDetails] = useState<any | null>(null);

// //   const [ticketsPage, setTicketsPage] = useState(1);
// //   const [ticketsTotal, setTicketsTotal] = useState(0);
// //   const [loadingMoreTickets, setLoadingMoreTickets] = useState(false);

// //   // "technician" role = the logged-in user → their messages go right
// //   const MY_ROLE = "technician";

// //   const messagesEndRef = useRef<HTMLDivElement | null>(null);

// //   /* ── loaders ── */
// //   const loadSummary = async () => {
// //     const data = await apiFetch(`/api/technician/dashboard/summary`);
// //     setSummary(Array.isArray(data) ? data : []);
// //   };

// //   const loadTickets = async (page = 1, append = false) => {
// //     append ? setLoadingMoreTickets(true) : setLoading(true);
// //     try {
// //       const params = new URLSearchParams();
// //       params.set("page", String(page));
// //       params.set("limit", "20");
// //       if (status !== "all") params.set("status", status);
// //       if (issueFilter !== "all") params.set("issueType", issueFilter);
// //       if (hospitalId) params.set("hospitalId", hospitalId);
// //       if (radiologistId) params.set("radiologistId", radiologistId);
// //       if (q.trim()) params.set("q", q.trim());
// //       const data = await apiFetch(`/api/technician/tickets?${params.toString()}`);
// //       const items = data?.items || [];
// //       setTicketsTotal(data?.total ?? items.length);
// //       setTicketsPage(page);
// //       append ? setTickets((p) => [...p, ...items]) : setTickets(items);
// //     } finally {
// //       setLoading(false);
// //       setLoadingMoreTickets(false);
// //     }
// //   };

// //   const loadMessages = async (ticketId: string) => {
// //     setLoadingMessages(true);
// //     try {
// //       const data = await apiFetch(`/api/technician/tickets/${ticketId}/messages`);
// //       setMessages(Array.isArray(data) ? data : []);
// //     } finally {
// //       setLoadingMessages(false);
// //     }
// //   };

// //   useEffect(() => {
// //     loadSummary().catch(() => {});
// //     loadTickets(1, false).catch(() => {});
// //     // eslint-disable-next-line react-hooks/exhaustive-deps
// //   }, []);

// //   useEffect(() => {
// //     setTicketsPage(1);
// //     loadTickets(1, false).catch(() => {});
// //     // eslint-disable-next-line react-hooks/exhaustive-deps
// //   }, [status, issueFilter, hospitalId, radiologistId, q]);

// //   useEffect(() => {
// //     if (!selected?._id) { setMessages([]); return; }
// //     loadMessages(selected._id).catch(() => {});
// //     const socket = getSocket();
// //     if (!socket) return;
// //     if (!socket.connected) socket.connect();
// //     socket.emit("joinTicket", { ticketId: selected._id });
// //     const onNew = (msg: any) => {
// //       if (String(msg?.ticketId) === String(selected._id)) setMessages((p) => [...p, msg]);
// //     };
// //     socket.on("chat:new", onNew);
// //     return () => {
// //       if (socket?.connected) socket.emit("leaveTicket", { ticketId: selected._id });
// //       socket.off("chat:new", onNew);
// //     };
// //   }, [selected?._id]);

// //   useEffect(() => {
// //     messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
// //   }, [messages.length]);

// //   const groupedSummary = useMemo(() => {
// //     const m = new Map<string, { hospitalId: string; hospitalLabel: string; rows: any[] }>();
// //     for (const row of summary) {
// //       const hid = String(row?.hospitalId || "");
// //       const key = hid || String(row?.hospital || "unknown");
// //       const hospitalLabel = row?.hospital || row?.hospitalId || "—";
// //       const existing = m.get(key);
// //       existing ? existing.rows.push(row) : m.set(key, { hospitalId: hid, hospitalLabel, rows: [row] });
// //     }
// //     const groups = Array.from(m.values());
// //     groups.sort((a, b) => {
// //       const at = a.rows.reduce((s, r) => s + Number(r?.ticketCount || 0), 0);
// //       const bt = b.rows.reduce((s, r) => s + Number(r?.ticketCount || 0), 0);
// //       return bt !== at ? bt - at : a.hospitalLabel.localeCompare(b.hospitalLabel);
// //     });
// //     for (const g of groups) g.rows.sort((r1, r2) => Number(r2?.ticketCount || 0) - Number(r1?.ticketCount || 0));
// //     return groups;
// //   }, [summary]);

// //   /* group messages by date for dividers */
// //   const groupedMessages = useMemo(() => {
// //     const groups: { date: string; msgs: any[] }[] = [];
// //     for (const msg of messages) {
// //       const d = fmtDateDivider(msg.createdAt);
// //       if (!groups.length || groups[groups.length - 1].date !== d) {
// //         groups.push({ date: d, msgs: [msg] });
// //       } else {
// //         groups[groups.length - 1].msgs.push(msg);
// //       }
// //     }
// //     return groups;
// //   }, [messages]);

// //   const changeStatus = async (next: Status) => {
// //     if (!selected?._id) return;
// //     await apiFetch(`/api/technician/tickets/${selected._id}/status`, {
// //       method: "PATCH",
// //       body: JSON.stringify({ status: next }),
// //     });
// //     const updated = await apiFetch(`/api/technician/tickets/${selected._id}`);
// //     setSelected(updated);
// //     await loadTickets(1, false);
// //     await loadSummary();
// //   };

// //   const sendMessage = async () => {
// //     if (!selected?._id || !text.trim()) return;
// //     setSending(true);
// //     try {
// //       const trimmed = text.trim();
// //       setText("");
// //       const socket = getSocket();
// //       if (socket?.connected) {
// //         socket.emit("chat:send", { ticketId: selected._id, text: trimmed });
// //         return;
// //       }
// //       const msg = await apiFetch(`/api/technician/tickets/${selected._id}/messages`, {
// //         method: "POST",
// //         body: JSON.stringify({ text: trimmed }),
// //       });
// //       setMessages((p) => [...p, msg]);
// //     } finally {
// //       setSending(false);
// //     }
// //   };

// //   const hasFilter = hospitalId || radiologistId;
// //   const curStatus = selected?.status || "";

// //   const issueChipClass = (val: IssueFilter) => {
// //     if (issueFilter !== val) return "td-issue-chip";
// //     if (val === "all") return "td-issue-chip active-all";
// //     if (val === "Image Quality") return "td-issue-chip active-quality";
// //     if (val === "Interference") return "td-issue-chip active-interf";
// //     return "td-issue-chip active-other";
// //   };

// //   /* ── render ── */
// //   return (
// //     <div className="td-root">
// //       <div className="td-layout">

// //         {/* Header */}
// //         <div className="td-header">
// //           <div>
// //             <div className="td-header-title">Technician Dashboard</div>
// //             <div className="td-header-sub">
// //               {hasFilter
// //                 ? `Filtered · ${tickets.length} of ${ticketsTotal} tickets`
// //                 : `${ticketsTotal} total tickets`}
// //             </div>
// //           </div>
// //           <button
// //             className="td-btn"
// //             onClick={() => {
// //               loadSummary().catch(() => {});
// //               loadTickets(1, false).catch(() => {});
// //               if (selected?._id) loadMessages(selected._id).catch(() => {});
// //             }}
// //           >
// //             ↻ Refresh
// //           </button>
// //         </div>

// //         {/* Summary */}
// //         {summary.length > 0 && (
// //           <div className="td-summary-card">
// //             <div className="td-summary-title">
// //               Hospital · Radiologist Overview
// //               {hasFilter && (
// //                 <button
// //                   className="td-clear-filter"
// //                   style={{ marginLeft: "auto" }}
// //                   onClick={() => { setHospitalId(""); setRadiologistId(""); }}
// //                 >
// //                   ✕ Clear filter
// //                 </button>
// //               )}
// //             </div>
// //             <div style={{ overflowX: "auto" }}>
// //               <table className="td-summary-table">
// //                 <thead>
// //                   <tr>
// //                     <th>Hospital</th>
// //                     <th>Radiologist</th>
// //                     <th style={{ textAlign: "right" }}>Tickets</th>
// //                   </tr>
// //                 </thead>
// //                 <tbody>
// //                   {groupedSummary.flatMap((group, gi) =>
// //                     group.rows.map((row, ri) => {
// //                       const isActive =
// //                         String(hospitalId) === String(row?.hospitalId || "") &&
// //                         String(radiologistId) === String(row?.radiologistId || "");
// //                       return (
// //                         <tr
// //                           key={`${gi}-${ri}-${row?.radiologistId || "r"}`}
// //                           className={`td-summary-row${isActive ? " active" : ""}`}
// //                           onClick={() => {
// //                             setHospitalId(String(row.hospitalId || ""));
// //                             setRadiologistId(String(row.radiologistId || ""));
// //                             setStatus("all");
// //                             setQ("");
// //                             setSelected(null);
// //                             setMessages([]);
// //                           }}
// //                           title="Click to filter tickets"
// //                         >
// //                           {ri === 0 ? (
// //                             <td rowSpan={group.rows.length} style={{ verticalAlign: "top", borderRight: "1px solid rgba(51,65,85,0.25)" }}>
// //                               <div className="td-hospital-name">{group.hospitalLabel}</div>
// //                               <div className="td-hospital-meta">
// //                                 {group.rows.reduce((s, r) => s + Number(r?.ticketCount || 0), 0)} total
// //                               </div>
// //                             </td>
// //                           ) : null}
// //                           <td>{row.radiologist || row.radiologistId || "—"}</td>
// //                           <td style={{ textAlign: "right" }}>
// //                             <span className="td-count-pill">{row.ticketCount ?? 0}</span>
// //                           </td>
// //                         </tr>
// //                       );
// //                     })
// //                   )}
// //                 </tbody>
// //               </table>
// //             </div>
// //           </div>
// //         )}

// //         {/* Workspace */}
// //         <div className="td-workspace">

// //           {/* LEFT — ticket list */}
// //           <div className="td-panel">
// //             <div className="td-panel-header">
// //               <span className="td-panel-title">Tickets</span>
// //               <span className="td-panel-count">{tickets.length} shown</span>
// //             </div>

// //             {/* status tabs */}
// //             <div className="td-filters">
// //               {(["all", "open", "in-progress", "completed"] as Status[]).map((s) => (
// //                 <button
// //                   key={s}
// //                   className={`td-filter-tab${status === s ? " active" : ""}`}
// //                   onClick={() => setStatus(s)}
// //                 >
// //                   {s === "all" ? "All" : s === "in-progress" ? "In Progress" : s.charAt(0).toUpperCase() + s.slice(1)}
// //                 </button>
// //               ))}
// //             </div>

// //             {/* issue type filter */}
// //             <div className="td-issue-row">
// //               <span className="td-issue-label">Issue</span>
// //               {(["all", "Image Quality", "Interference", "Other"] as IssueFilter[]).map((v) => (
// //                 <button
// //                   key={v}
// //                   className={issueChipClass(v)}
// //                   onClick={() => setIssueFilter(v)}
// //                 >
// //                   {v === "all" ? "Any" : v}
// //                 </button>
// //               ))}
// //             </div>

// //             {/* search */}
// //             <div className="td-search-row">
// //               <input
// //                 className="td-search-input"
// //                 placeholder="Search tickets…"
// //                 value={q}
// //                 onChange={(e) => setQ(e.target.value)}
// //                 onKeyDown={(e) => { if (e.key === "Enter") loadTickets(1, false); }}
// //               />
// //               {hasFilter && (
// //                 <button
// //                   className="td-clear-filter"
// //                   onClick={() => { setHospitalId(""); setRadiologistId(""); }}
// //                   title="Clear hospital/radiologist filter"
// //                 >
// //                   ✕ Filter
// //                 </button>
// //               )}
// //             </div>

// //             {/* list */}
// //             <div className="td-ticket-list">
// //               {loading ? (
// //                 <div className="td-empty">Loading…</div>
// //               ) : tickets.length === 0 ? (
// //                 <div className="td-empty">No tickets match your filters.</div>
// //               ) : (
// //                 tickets.map((t) => (
// //                   <TicketCard
// //                     key={t._id}
// //                     ticket={t}
// //                     selected={selected?._id === t._id}
// //                     onSelect={() => setSelected(t)}
// //                     onSeeDetails={() => {
// //                       setSelectedTicketForDetails(t);
// //                       setShowTicketDetails(true);
// //                     }}
// //                   />
// //                 ))
// //               )}
// //             </div>

// //             {tickets.length > 0 && tickets.length < ticketsTotal && (
// //               <div className="td-load-more">
// //                 <button
// //                   className="td-btn"
// //                   disabled={loadingMoreTickets}
// //                   onClick={() => loadTickets(ticketsPage + 1, true)}
// //                 >
// //                   {loadingMoreTickets ? "Loading…" : `Load more · ${ticketsTotal - tickets.length} remaining`}
// //                 </button>
// //               </div>
// //             )}
// //           </div>

// //           {/* RIGHT — detail + chat */}
// //           <div className="td-panel">
// //             <div className="td-panel-header">
// //               <span className="td-panel-title">Ticket Detail</span>
// //               {selected && <TicketStatusBadge status={selected.status} />}
// //             </div>

// //             {!selected ? (
// //               <div className="td-detail-empty">
// //                 <div className="td-detail-empty-icon">🎫</div>
// //                 <div style={{ fontSize: 14, fontWeight: 600, color: "var(--muted)" }}>No ticket selected</div>
// //                 <div style={{ fontSize: 12, color: "var(--muted)", textAlign: "center", maxWidth: 200 }}>
// //                   Pick a ticket from the list to view details and chat.
// //                 </div>
// //               </div>
// //             ) : (
// //               <div className="td-detail-body">

// //                 {/* meta grid */}
// //                 <div className="td-detail-meta">
// //                   <div className="td-meta-cell">
// //                     <div className="td-meta-label">Ticket ID</div>
// //                     <div className="td-meta-value">#{String(selected._id).slice(-8)}</div>
// //                   </div>
// //                   <div className="td-meta-cell">
// //                     <div className="td-meta-label">Token</div>
// //                     <div className="td-meta-value">{selected.tokenId || "—"}</div>
// //                   </div>
// //                   <div className="td-meta-cell" style={{ gridColumn: "1 / -1" }}>
// //                     <div className="td-meta-label">Issue Type</div>
// //                     <div className="td-meta-value">{selected.issueType || "—"}</div>
// //                   </div>
// //                 </div>

// //                 {selected.description && (
// //                   <div className="td-description">{selected.description}</div>
// //                 )}

// //                 {/* ── status actions ── */}
// //                 <div className="td-actions">
// //                   <button
// //                     className={`td-action-btn ${curStatus === "open" ? "current-open" : "idle-open"}`}
// //                     onClick={() => changeStatus("open")}
// //                     title="Set status to Open"
// //                   >
// //                     <span className="td-btn-icon">🔴</span>
// //                     <span className="td-btn-label">Open</span>
// //                   </button>
// //                   <button
// //                     className={`td-action-btn ${curStatus === "in-progress" ? "current-progress" : "idle-progress"}`}
// //                     onClick={() => changeStatus("in-progress")}
// //                     title="Set status to In Progress"
// //                   >
// //                     <span className="td-btn-icon">🟡</span>
// //                     <span className="td-btn-label">In Progress</span>
// //                   </button>
// //                   <button
// //                     className={`td-action-btn ${curStatus === "completed" ? "current-done" : "idle-done"}`}
// //                     onClick={() => changeStatus("completed")}
// //                     title="Set status to Completed"
// //                   >
// //                     <span className="td-btn-icon">🟢</span>
// //                     <span className="td-btn-label">Completed</span>
// //                   </button>
// //                 </div>

// //                 {/* view details */}
// //                 <button
// //                   className="td-view-btn"
// //                   onClick={() => {
// //                     setSelectedTicketForDetails(selected);
// //                     setShowTicketDetails(true);
// //                   }}
// //                 >
// //                   View DICOM Files &amp; Full Details
// //                 </button>

// //                 {/* ══ CHAT ══ */}
// //                 <div className="td-chat">
// //                   {/* chat header */}
// //                   <div className="td-chat-header">
// //                     <div className="td-chat-avatar">💬</div>
// //                     <div className="td-chat-header-info">
// //                       <div className="td-chat-header-name">Ticket #{String(selected._id).slice(-8)}</div>
// //                       <div className="td-chat-header-sub">{messages.length} message{messages.length !== 1 ? "s" : ""}</div>
// //                     </div>
// //                   </div>

// //                   {/* messages */}
// //                   <div className="td-chat-messages">
// //                     {loadingMessages ? (
// //                       <div className="td-empty" style={{ textAlign: "center", padding: "24px 0" }}>Loading messages…</div>
// //                     ) : messages.length === 0 ? (
// //                       <div className="td-empty" style={{ textAlign: "center", padding: "24px 0" }}>No messages yet. Start the conversation.</div>
// //                     ) : (
// //                       groupedMessages.map((group) => (
// //                         <div key={group.date}>
// //                           <div className="td-date-divider"><span>{group.date}</span></div>
// //                           {group.msgs.map((m) => {
// //                             const isMine = m.senderRole === MY_ROLE;
// //                             return (
// //                               <div
// //                                 key={m._id || `${m.senderId}-${m.createdAt}-${m.text}`}
// //                                 className={`td-bubble-row ${isMine ? "mine" : "theirs"}`}
// //                               >
// //                                 {!isMine && (
// //                                   <div className="td-bubble-dot">{initials(m.senderRole)}</div>
// //                                 )}
// //                                 <div className={`td-bubble ${isMine ? "mine" : "theirs"}`}>
// //                                   {!isMine && (
// //                                     <div className="td-bubble-role">{m.senderRole}</div>
// //                                   )}
// //                                   <div className="td-bubble-text">{m.text}</div>
// //                                   <div className="td-bubble-time">{fmtTime(m.createdAt)}</div>
// //                                 </div>
// //                               </div>
// //                             );
// //                           })}
// //                         </div>
// //                       ))
// //                     )}
// //                     <div ref={messagesEndRef} />
// //                   </div>

// //                   {/* input */}
// //                   <div className="td-chat-input-row">
// //                     <input
// //                       className="td-chat-input"
// //                       value={text}
// //                       onChange={(e) => setText(e.target.value)}
// //                       placeholder="Type a message…"
// //                       onKeyDown={(e) => { if (e.key === "Enter") sendMessage().catch(() => {}); }}
// //                     />
// //                     <button
// //                       className="td-send-btn"
// //                       disabled={sending || !text.trim()}
// //                       onClick={() => sendMessage().catch(() => {})}
// //                       title="Send"
// //                     >
// //                       {sending ? "…" : "➤"}
// //                     </button>
// //                   </div>
// //                 </div>

// //               </div>
// //             )}
// //           </div>
// //         </div>
// //       </div>

// //       {showTicketDetails && selectedTicketForDetails && (
// //         <TicketDetailsModal
// //           ticket={selectedTicketForDetails}
// //           onClose={() => { setShowTicketDetails(false); setSelectedTicketForDetails(null); }}
// //           role="technician"
// //         />
// //       )}
// //     </div>
// //   );
// // }





"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRoleGuard } from "../../../lib/useRoleGuard";
import { apiFetch } from "../../../lib/api";
import TicketCard from "../../../components/TicketCard";
import TicketStatusBadge from "../../../components/TicketStatusBadge";
import TicketDetailsModal from "../../../components/TicketDetailsModal";
import { getSocket } from "../../../lib/socket";

type Status = "all" | "open" | "in-progress" | "completed";
type IssueFilter = "all" | "Image Quality" | "Interference" | "Other";

/* ── helpers ── */
function fmtTime(iso: string) {
  if (!iso) return "";
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}
function fmtDateDivider(iso: string) {
  if (!iso) return "";
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
  return d.toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" });
}
function initials(role: string) {
  if (!role) return "?";
  return role.slice(0, 2).toUpperCase();
}

/* ─── component ───────────────────────────────────────────────────────────── */
export default function TechnicianDashboard() {
  useRoleGuard("technician");

  const [summary, setSummary] = useState<any[]>([]);
  const [tickets, setTickets] = useState<any[]>([]);
  const [selected, setSelected] = useState<any | null>(null);
  const [messages, setMessages] = useState<any[]>([]);

  const [status, setStatus] = useState<Status>("all");
  const [issueFilter, setIssueFilter] = useState<IssueFilter>("all");
  const [q, setQ] = useState("");
  const [hospitalId, setHospitalId] = useState("");
  const [radiologistId, setRadiologistId] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [text, setText] = useState("");

  const [showTicketDetails, setShowTicketDetails] = useState(false);
  const [selectedTicketForDetails, setSelectedTicketForDetails] = useState<any | null>(null);

  const [ticketsPage, setTicketsPage] = useState(1);
  const [ticketsTotal, setTicketsTotal] = useState(0);
  const [loadingMoreTickets, setLoadingMoreTickets] = useState(false);

  const MY_ROLE = "technician";
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  /* ── loaders ── */
  const loadSummary = async () => {
    const data = await apiFetch(`/api/technician/dashboard/summary`);
    setSummary(Array.isArray(data) ? data : []);
  };

  const loadTickets = async (page = 1, append = false) => {
    append ? setLoadingMoreTickets(true) : setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set("page", String(page));
      params.set("limit", "20");
      if (status !== "all") params.set("status", status);
      if (issueFilter !== "all") params.set("issueType", issueFilter);
      if (hospitalId) params.set("hospitalId", hospitalId);
      if (radiologistId) params.set("radiologistId", radiologistId);
      if (q.trim()) params.set("q", q.trim());
      const data = await apiFetch(`/api/technician/tickets?${params.toString()}`);
      const items = data?.items || [];
      setTicketsTotal(data?.total ?? items.length);
      setTicketsPage(page);
      append ? setTickets((p) => [...p, ...items]) : setTickets(items);
    } finally {
      setLoading(false);
      setLoadingMoreTickets(false);
    }
  };

  const loadMessages = async (ticketId: string) => {
    setLoadingMessages(true);
    try {
      const data = await apiFetch(`/api/technician/tickets/${ticketId}/messages`);
      setMessages(Array.isArray(data) ? data : []);
    } finally {
      setLoadingMessages(false);
    }
  };

  useEffect(() => {
    loadSummary().catch(() => {});
    loadTickets(1, false).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setTicketsPage(1);
    loadTickets(1, false).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, issueFilter, hospitalId, radiologistId, q]);

  useEffect(() => {
    if (!selected?._id) { setMessages([]); return; }
    loadMessages(selected._id).catch(() => {});
    const socket = getSocket();
    if (!socket) return;
    if (!socket.connected) socket.connect();
    socket.emit("joinTicket", { ticketId: selected._id });
    const onNew = (msg: any) => {
      if (String(msg?.ticketId) === String(selected._id)) setMessages((p) => [...p, msg]);
    };
    socket.on("chat:new", onNew);
    return () => {
      if (socket?.connected) socket.emit("leaveTicket", { ticketId: selected._id });
      socket.off("chat:new", onNew);
    };
  }, [selected?._id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const groupedSummary = useMemo(() => {
    const m = new Map<string, { hospitalId: string; hospitalLabel: string; rows: any[] }>();
    for (const row of summary) {
      const hid = String(row?.hospitalId || "");
      const key = hid || String(row?.hospital || "unknown");
      const hospitalLabel = row?.hospital || row?.hospitalId || "—";
      const existing = m.get(key);
      existing ? existing.rows.push(row) : m.set(key, { hospitalId: hid, hospitalLabel, rows: [row] });
    }
    const groups = Array.from(m.values());
    groups.sort((a, b) => {
      const at = a.rows.reduce((s, r) => s + Number(r?.ticketCount || 0), 0);
      const bt = b.rows.reduce((s, r) => s + Number(r?.ticketCount || 0), 0);
      return bt !== at ? bt - at : a.hospitalLabel.localeCompare(b.hospitalLabel);
    });
    for (const g of groups) g.rows.sort((r1, r2) => Number(r2?.ticketCount || 0) - Number(r1?.ticketCount || 0));
    return groups;
  }, [summary]);

  /* group messages by date for dividers */
  const groupedMessages = useMemo(() => {
    const groups: { date: string; msgs: any[] }[] = [];
    for (const msg of messages) {
      const d = fmtDateDivider(msg.createdAt);
      if (!groups.length || groups[groups.length - 1].date !== d) {
        groups.push({ date: d, msgs: [msg] });
      } else {
        groups[groups.length - 1].msgs.push(msg);
      }
    }
    return groups;
  }, [messages]);

  const changeStatus = async (next: Status) => {
    if (!selected?._id) return;
    await apiFetch(`/api/technician/tickets/${selected._id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status: next }),
    });
    const updated = await apiFetch(`/api/technician/tickets/${selected._id}`);
    setSelected(updated);
    await loadTickets(1, false);
    await loadSummary();
  };

  const sendMessage = async () => {
    if (!selected?._id || !text.trim()) return;
    setSending(true);
    try {
      const trimmed = text.trim();
      setText("");
      const socket = getSocket();
      if (socket?.connected) {
        socket.emit("chat:send", { ticketId: selected._id, text: trimmed });
        return;
      }
      const msg = await apiFetch(`/api/technician/tickets/${selected._id}/messages`, {
        method: "POST",
        body: JSON.stringify({ text: trimmed }),
      });
      setMessages((p) => [...p, msg]);
    } finally {
      setSending(false);
    }
  };

  const hasFilter = hospitalId || radiologistId;
  const curStatus = selected?.status || "";

  /* ── render ── */
  return (
    <div>
      {/* ── Header ── */}
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 12 }}>
        <div>
          <div style={{ fontSize: 22, fontWeight: 900 }}>Technician Dashboard</div>
          <div className="muted" style={{ marginTop: 6 }}>
            {hasFilter
              ? `Filtered · ${tickets.length} of ${ticketsTotal} tickets`
              : `${ticketsTotal} total tickets`}
          </div>
        </div>
        <button
          className="btn"
          onClick={() => {
            loadSummary().catch(() => {});
            loadTickets(1, false).catch(() => {});
            if (selected?._id) loadMessages(selected._id).catch(() => {});
          }}
        >
          ↻ Refresh
        </button>
      </div>

      {/* ── Summary Table ── */}
      {summary.length > 0 && (
        <div className="card" style={{ marginTop: 14 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 10 }}>
            <div style={{ fontWeight: 800 }}>Hospital · Radiologist Overview</div>
            {hasFilter && (
              <button
                className="btn"
                onClick={() => { setHospitalId(""); setRadiologistId(""); }}
              >
                ✕ Clear filter
              </button>
            )}
          </div>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr style={{ textAlign: "left", color: "var(--text-secondary)" }}>
                  <th style={{ padding: "10px 8px", borderBottom: "1px solid var(--border)" }}>Hospital</th>
                  <th style={{ padding: "10px 8px", borderBottom: "1px solid var(--border)" }}>Radiologist</th>
                  <th style={{ padding: "10px 8px", borderBottom: "1px solid var(--border)", textAlign: "right" }}>Tickets</th>
                </tr>
              </thead>
              <tbody>
                {groupedSummary.flatMap((group, gi) => {
                  // Hospital is "active" if it matches the hospitalId filter
                  // (regardless of whether a specific radiologist is also selected)
                  const isHospitalActive = String(hospitalId) === String(group.hospitalId) && hospitalId !== "";

                  return group.rows.map((row, ri) => {
                    // Radiologist row is active only when BOTH hospital AND this specific radiologist match
                    const isRadActive =
                      isHospitalActive &&
                      String(radiologistId) === String(row?.radiologistId || "") &&
                      radiologistId !== "";

                    return (
                      <tr
                        key={`${gi}-${ri}-${row?.radiologistId || "r"}`}
                        style={{
                          cursor: "pointer",
                          // Highlight the row if this radiologist is active,
                          // OR if the hospital is active but no specific radiologist is pinned
                          background: isRadActive
                            ? "rgba(37,99,235,0.14)"
                            : (isHospitalActive && !radiologistId)
                              ? "rgba(37,99,235,0.07)"
                              : "transparent",
                        }}
                      >
                        {/* ── Hospital cell (rowSpan) — only rendered once per group ── */}
                        {ri === 0 ? (
                          <td
                            rowSpan={group.rows.length}
                            onClick={(e) => {
                              e.stopPropagation();
                              // Clicking the hospital filters by hospital only, clears radiologist
                              setHospitalId(String(group.hospitalId || ""));
                              setRadiologistId("");
                              setStatus("all");
                              setQ("");
                              setSelected(null);
                              setMessages([]);
                            }}
                            title="Click to filter by this hospital"
                            style={{
                              padding: "10px 8px",
                              borderBottom: "1px solid rgba(51,65,85,0.5)",
                              verticalAlign: "top",
                              fontWeight: 800,
                              borderRight: "1px solid rgba(51,65,85,0.25)",
                              // Hospital cell gets its own highlight that persists across all rowSpan rows
                              background: isHospitalActive
                                ? "rgba(37,99,235,0.13)"
                                : "transparent",
                              transition: "background 0.15s",
                            }}
                          >
                            <span style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 5,
                              color: isHospitalActive ? "#93c5fd" : "inherit",
                            }}>
                              {isHospitalActive && (
                                <span style={{ fontSize: 8, color: "#60a5fa" }}>●</span>
                              )}
                              {group.hospitalLabel}
                            </span>
                            <div className="muted" style={{ fontSize: 11, marginTop: 2 }}>
                              {group.rows.reduce((s, r) => s + Number(r?.ticketCount || 0), 0)} total
                            </div>
                          </td>
                        ) : null}

                        {/* ── Radiologist cell ── */}
                        <td
                          onClick={(e) => {
                            e.stopPropagation();
                            // Clicking a radiologist filters by hospital + this radiologist
                            setHospitalId(String(row.hospitalId || ""));
                            setRadiologistId(String(row.radiologistId || ""));
                            setStatus("all");
                            setQ("");
                            setSelected(null);
                            setMessages([]);
                          }}
                          title="Click to filter by this radiologist"
                          style={{
                            padding: "10px 8px",
                            borderBottom: "1px solid rgba(51,65,85,0.5)",
                            color: isRadActive ? "#93c5fd" : "inherit",
                            transition: "color 0.15s",
                          }}
                        >
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                            {isRadActive && (
                              <span style={{ fontSize: 8, color: "#60a5fa" }}>●</span>
                            )}
                            {row.radiologist || row.radiologistId || "—"}
                          </span>
                        </td>

                        {/* ── Ticket count cell ── */}
                        <td
                          style={{ padding: "10px 8px", borderBottom: "1px solid rgba(51,65,85,0.5)", textAlign: "right" }}
                          onClick={(e) => {
                            // Count cell clicks the radiologist row too
                            e.stopPropagation();
                            setHospitalId(String(row.hospitalId || ""));
                            setRadiologistId(String(row.radiologistId || ""));
                            setStatus("all");
                            setQ("");
                            setSelected(null);
                            setMessages([]);
                          }}
                        >
                          <span style={{
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            minWidth: 32,
                            height: 22,
                            padding: "0 8px",
                            borderRadius: 999,
                            background: isRadActive ? "rgba(37,99,235,0.22)" : "rgba(37,99,235,0.12)",
                            border: `1px solid ${isRadActive ? "rgba(37,99,235,0.5)" : "rgba(37,99,235,0.30)"}`,
                            color: "#60a5fa",
                            fontSize: 12,
                            fontWeight: 700,
                          }}>
                            {row.ticketCount ?? 0}
                          </span>
                        </td>
                      </tr>
                    );
                  });
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Workspace ── */}
      <div className="grid2" style={{ marginTop: 14 }}>

        {/* LEFT — ticket list */}
        <div className="card">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
            <div style={{ fontWeight: 800 }}>Tickets</div>
            <div className="muted" style={{ fontSize: 12 }}>{tickets.length} shown</div>
          </div>

          {/* Status filter tabs — pill toggle matching radiologist scan filter style */}
          <div style={{ marginTop: 12, display: "flex", gap: 6, flexWrap: "wrap" }}>
            <div style={{
              display: "flex",
              background: "rgba(15,23,42,0.55)",
              border: "1px solid rgba(51,65,85,0.6)",
              borderRadius: 8,
              overflow: "hidden",
            }}>
              {(["all", "open", "in-progress", "completed"] as Status[]).map((s) => (
                <button
                  key={s}
                  onClick={() => setStatus(s)}
                  style={{
                    padding: "5px 12px",
                    fontSize: 12,
                    fontWeight: 600,
                    border: "none",
                    borderRadius: 0,
                    cursor: "pointer",
                    transition: "background 0.15s, color 0.15s",
                    background: status === s ? "var(--accent, #6366f1)" : "transparent",
                    color: status === s ? "#fff" : "var(--text-secondary, #94a3b8)",
                  }}
                >
                  {s === "all" ? "All" : s === "in-progress" ? "In Progress" : s.charAt(0).toUpperCase() + s.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {/* Issue type filter */}
          <div style={{ marginTop: 8, display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
            <span className="muted" style={{ fontSize: 11, fontWeight: 600, letterSpacing: "0.05em", textTransform: "uppercase", marginRight: 2 }}>Issue</span>
            {(["all", "Image Quality", "Interference", "Other"] as IssueFilter[]).map((v) => (
              <button
                key={v}
                onClick={() => setIssueFilter(v)}
                className="btn"
                style={{
                  padding: "3px 10px",
                  fontSize: 11,
                  fontWeight: 600,
                  background: issueFilter === v ? "rgba(37,99,235,0.12)" : "transparent",
                  borderColor: issueFilter === v ? "rgba(37,99,235,0.4)" : undefined,
                  color: issueFilter === v ? "#60a5fa" : undefined,
                }}
              >
                {v === "all" ? "Any" : v}
              </button>
            ))}
          </div>

          {/* Search + clear filter */}
          <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
            <input
              className="input"
              placeholder="Search tickets…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") loadTickets(1, false); }}
              style={{ flex: 1 }}
            />
            {hasFilter && (
              <button
                className="btn"
                onClick={() => { setHospitalId(""); setRadiologistId(""); }}
                title="Clear hospital/radiologist filter"
              >
                ✕ Filter
              </button>
            )}
          </div>

          {/* Ticket list */}
          <div style={{ marginTop: 12, display: "grid", gap: 10, maxHeight: 520, overflow: "auto" }}>
            {loading ? (
              <div className="muted">Loading…</div>
            ) : tickets.length === 0 ? (
              <div className="muted">No tickets match your filters.</div>
            ) : (
              tickets.map((t) => (
                <TicketCard
                  key={t._id}
                  ticket={t}
                  selected={selected?._id === t._id}
                  onSelect={() => setSelected(t)}
                  onSeeDetails={() => {
                    setSelectedTicketForDetails(t);
                    setShowTicketDetails(true);
                  }}
                />
              ))
            )}
          </div>

          {tickets.length > 0 && tickets.length < ticketsTotal && (
            <div style={{ marginTop: 12, display: "flex", justifyContent: "center" }}>
              <button
                className="btn btnLight"
                disabled={loadingMoreTickets}
                onClick={() => loadTickets(ticketsPage + 1, true)}
              >
                {loadingMoreTickets ? "Loading…" : `Load more · ${ticketsTotal - tickets.length} remaining`}
              </button>
            </div>
          )}
        </div>

        {/* RIGHT — detail + chat */}
        <div className="card">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
            <div style={{ fontWeight: 800 }}>Ticket Detail</div>
            {selected && <TicketStatusBadge status={selected.status} />}
          </div>

          {!selected ? (
            <div className="muted" style={{ marginTop: 12 }}>
              Select a ticket from the list to view details and chat.
            </div>
          ) : (
            <>
              {/* Meta */}
              <div style={{ marginTop: 12, color: "var(--text-secondary)", fontSize: 13 }}>
                <div><b>Ticket</b> #{String(selected._id).slice(-8)}</div>
                <div className="muted" style={{ marginTop: 6 }}>
                  token: {selected.tokenId || "—"} · issue: <b>{selected.issueType}</b>
                </div>
                {selected.description && (
                  <div style={{ marginTop: 10 }}>{selected.description}</div>
                )}
              </div>

              {/* Status actions */}
              <div style={{ marginTop: 14, display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button
                  className="btn"
                  onClick={() => changeStatus("open")}
                  style={curStatus === "open" ? { background: "rgba(248,113,113,0.12)", borderColor: "rgba(248,113,113,0.4)", color: "#fca5a5" } : {}}
                >
                  🔴 Open
                </button>
                <button
                  className="btn"
                  onClick={() => changeStatus("in-progress")}
                  style={curStatus === "in-progress" ? { background: "rgba(251,191,36,0.12)", borderColor: "rgba(251,191,36,0.4)", color: "#fde68a" } : {}}
                >
                  🟡 In Progress
                </button>
                <button
                  className="btn"
                  onClick={() => changeStatus("completed")}
                  style={curStatus === "completed" ? { background: "rgba(52,211,153,0.12)", borderColor: "rgba(52,211,153,0.4)", color: "#6ee7b7" } : {}}
                >
                  🟢 Completed
                </button>
                <button
                  className="btn btnLight"
                  onClick={() => {
                    setSelectedTicketForDetails(selected);
                    setShowTicketDetails(true);
                  }}
                  style={{ marginLeft: "auto" }}
                >
                  View DICOM Files &amp; Full Details
                </button>
              </div>

              {/* ══ Chat (WhatsApp-style) ══ */}
              <div
                className="card"
                style={{ marginTop: 14, padding: 0, background: "rgba(15,23,42,0.55)", overflow: "hidden" }}
              >
                {/* Chat header */}
                <div style={{
                  padding: "11px 14px",
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  borderBottom: "1px solid var(--border)",
                  background: "rgba(15,23,42,0.3)",
                }}>
                  <div style={{
                    width: 32, height: 32, borderRadius: "50%",
                    background: "rgba(37,99,235,0.15)",
                    border: "1px solid rgba(37,99,235,0.3)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: 14, flexShrink: 0,
                  }}>
                    💬
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 700 }}>Ticket #{String(selected._id).slice(-8)}</div>
                    <div className="muted" style={{ fontSize: 11 }}>
                      {messages.length} message{messages.length !== 1 ? "s" : ""}
                    </div>
                  </div>
                </div>

                {/* Messages */}
                <div style={{
                  padding: "14px 12px",
                  minHeight: 180,
                  maxHeight: 280,
                  overflowY: "auto",
                  display: "flex",
                  flexDirection: "column",
                  gap: 6,
                  backgroundImage: "radial-gradient(rgba(51,65,85,0.18) 1px, transparent 1px)",
                  backgroundSize: "18px 18px",
                }}>
                  {loadingMessages ? (
                    <div className="muted" style={{ textAlign: "center", padding: "24px 0" }}>Loading messages…</div>
                  ) : messages.length === 0 ? (
                    <div className="muted" style={{ textAlign: "center", padding: "24px 0" }}>No messages yet. Start the conversation.</div>
                  ) : (
                    groupedMessages.map((group) => (
                      <div key={group.date}>
                        {/* Date divider */}
                        <div style={{ display: "flex", alignItems: "center", gap: 8, margin: "6px 0" }}>
                          <div style={{ flex: 1, height: 1, background: "var(--border)" }} />
                          <span style={{
                            fontSize: 10, color: "var(--text-secondary)",
                            background: "rgba(15,23,42,0.7)",
                            border: "1px solid var(--border)",
                            padding: "2px 10px", borderRadius: 999,
                          }}>
                            {group.date}
                          </span>
                          <div style={{ flex: 1, height: 1, background: "var(--border)" }} />
                        </div>

                        {group.msgs.map((m) => {
                          const isMine = m.senderRole === MY_ROLE;
                          return (
                            <div
                              key={m._id || `${m.senderId}-${m.createdAt}-${m.text}`}
                              style={{
                                display: "flex",
                                alignItems: "flex-end",
                                gap: 6,
                                justifyContent: isMine ? "flex-end" : "flex-start",
                                marginBottom: 4,
                              }}
                            >
                              {/* Avatar dot for incoming */}
                              {!isMine && (
                                <div style={{
                                  width: 24, height: 24, borderRadius: "50%",
                                  background: "rgba(37,99,235,0.2)",
                                  border: "1px solid rgba(37,99,235,0.3)",
                                  flexShrink: 0,
                                  display: "flex", alignItems: "center", justifyContent: "center",
                                  fontSize: 10, fontWeight: 700, color: "#93c5fd",
                                  marginBottom: 2,
                                }}>
                                  {initials(m.senderRole)}
                                </div>
                              )}
                              <div style={{
                                maxWidth: "72%",
                                padding: "8px 11px 6px",
                                borderRadius: 12,
                                wordBreak: "break-word",
                                ...(isMine ? {
                                  background: "#1e3a8a",
                                  border: "1px solid rgba(37,99,235,0.35)",
                                  borderBottomRightRadius: 3,
                                  color: "#dbeafe",
                                } : {
                                  background: "rgba(30,41,59,0.85)",
                                  border: "1px solid rgba(51,65,85,0.5)",
                                  borderBottomLeftRadius: 3,
                                  color: "#e2e8f0",
                                }),
                              }}>
                                {!isMine && (
                                  <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.05em", textTransform: "uppercase", marginBottom: 3, opacity: 0.65, color: "#94a3b8" }}>
                                    {m.senderRole}
                                  </div>
                                )}
                                <div style={{ fontSize: 13, lineHeight: 1.45 }}>{m.text}</div>
                                <div style={{ fontSize: 10, marginTop: 4, textAlign: "right", opacity: 0.5, color: isMine ? "#bfdbfe" : "#94a3b8" }}>
                                  {fmtTime(m.createdAt)}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ))
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Input bar */}
                <div style={{
                  display: "flex",
                  gap: 8,
                  padding: "10px 12px",
                  borderTop: "1px solid var(--border)",
                  background: "rgba(15,23,42,0.3)",
                  alignItems: "center",
                }}>
                  <input
                    className="input"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Type a message…"
                    style={{ flex: 1, borderRadius: 22 }}
                    onKeyDown={(e) => { if (e.key === "Enter") sendMessage().catch(() => {}); }}
                  />
                  <button
                    className="btn btnPrimary"
                    disabled={sending || !text.trim()}
                    onClick={() => sendMessage().catch(() => {})}
                    style={{
                      width: 36, height: 36, borderRadius: "50%",
                      padding: 0, flexShrink: 0,
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontSize: 15,
                    }}
                    title="Send"
                  >
                    {sending ? "…" : "➤"}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {showTicketDetails && selectedTicketForDetails && (
        <TicketDetailsModal
          ticket={selectedTicketForDetails}
          onClose={() => { setShowTicketDetails(false); setSelectedTicketForDetails(null); }}
          role="technician"
        />
      )}
    </div>
  );
}