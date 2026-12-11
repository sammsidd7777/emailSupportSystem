import {
  Ticket,
  CalendarDays,
  Tag,
  UserRound,
  Flag,
  FileText,
  CircleDot,
  ShieldCheck,
  Copy,
  Check,
  Clock3,
} from "lucide-react";
import { useState } from "react";

const getValue = (obj, ...keys) => {
  for (const key of keys) {
    if (obj?.[key] !== undefined && obj?.[key] !== null) {
      return obj[key];
    }
  }
  return "";
};

const normalize = (value = "") =>
  String(value).replaceAll("_", " ").trim().toLowerCase();

const formatLabel = (value) => {
  const text = String(value || "").trim();
  if (!text) return "Not available";

  return text
    .replaceAll("_", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
};

const formatDate = (date) => {
  if (!date) return "Date unavailable";

  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "Date unavailable";

  return parsed.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

/* Solid chips: they sit on the emerald summary panel */
const statusStyles = {
  open: "bg-blue-50 text-blue-700",
  pending: "bg-amber-50 text-amber-700",
  "in progress": "bg-violet-50 text-violet-700",
  resolved: "bg-emerald-50 text-emerald-700",
  closed: "bg-slate-100 text-slate-600",
};

const priorityDots = {
  low: "bg-slate-400",
  medium: "bg-amber-400",
  high: "bg-orange-500",
  urgent: "bg-red-500",
};

const cardClass =
  "overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-12px_rgba(15,23,42,0.08)]";

function InfoItem({ icon: Icon, label, value, children }) {
  return (
    <div className="flex min-w-0 items-center gap-3.5 px-5 py-4">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-100">
        <Icon size={18} />
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-xs text-slate-500">{label}</p>

        {children ?? (
          <p
            className="mt-0.5 break-words text-sm font-semibold text-slate-900"
            title={String(value || "")}
          >
            {value || "Not available"}
          </p>
        )}
      </div>
    </div>
  );
}

export default function TicketInfo({ ticket, ticketId }) {
  const [copied, setCopied] = useState(false);

  if (!ticket) {
    return (
      <div className={`flex min-h-64 flex-col items-center justify-center p-8 text-center ${cardClass}`}>
        <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
          <Ticket size={27} />
        </div>
        <h2 className="font-semibold text-slate-900">Ticket not found</h2>
        <p className="mt-1 text-sm text-slate-500">
          We couldn't find the details for this ticket.
        </p>
      </div>
    );
  }

  const id = getValue(ticket, "_id", "id") || ticketId;

  const ticketNumber =
    getValue(ticket, "TicketNumber", "ticketNumber", "ticketToken", "TicketToken") ||
    (id ? `TKT-${String(id).slice(-6).toUpperCase()}` : "N/A");

  const token = getValue(ticket, "token", "Token", "ticketToken", "TicketToken");

  const subject = getValue(ticket, "Subject", "subject") || "Untitled ticket";

  const description =
    getValue(ticket, "Description", "description") || "No description provided.";

  const status = normalize(getValue(ticket, "Status", "status") || "open");

  const priority = normalize(getValue(ticket, "Priority", "priority") || "medium");

  const category = getValue(ticket, "Category", "category");

  const categoryName =
    typeof category === "object" ? getValue(category, "Name", "name", "title") : category;

  const assignedAgent = getValue(
    ticket,
    "AssignedTo",
    "assignedTo",
    "AssignedAgent",
    "assignedAgent",
    "assignedAgentId"
  );

  const agentName =
    typeof assignedAgent === "object"
      ? getValue(assignedAgent, "Name", "name", "FullName", "fullName", "Email", "email")
      : assignedAgent;

  const createdAt = getValue(ticket, "createdAt", "CreatedAt", "createdOn");

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(String(ticketNumber));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section className="min-w-0 space-y-5">
      {/* Summary panel */}
      <div
        className="relative isolate overflow-hidden rounded-3xl text-white shadow-[0_20px_50px_-20px_rgba(6,78,59,0.55)]"
        style={{
          backgroundColor: "var(--brand-900)",
          backgroundImage:
            "radial-gradient(circle at 15% 10%, color-mix(in srgb, var(--brand-400) 35%, transparent), transparent 45%), radial-gradient(circle at 90% 90%, color-mix(in srgb, var(--brand-500) 30%, transparent), transparent 42%), linear-gradient(135deg, var(--brand-900), var(--brand-700))",
        }}
      >
        <div className="p-5 sm:p-6">
          <p className="text-xs text-emerald-100/70">Your request</p>

          <h1 className="mt-1.5 break-words text-lg font-semibold leading-snug tracking-tight sm:text-xl">
            {subject}
          </h1>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              title="Copy ticket number"
              aria-label={`Copy ticket number ${ticketNumber}`}
              className="inline-flex items-center gap-2 rounded-lg bg-white/15 px-3 py-2 font-mono text-xs font-semibold text-emerald-50 ring-1 ring-white/20 transition hover:bg-white/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <CircleDot size={14} className="text-emerald-200" />
              {ticketNumber}
              {copied ? (
                <Check size={14} className="text-emerald-200" />
              ) : (
                <Copy size={13} className="text-white/60" />
              )}
            </button>

            <span
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold capitalize ${
                statusStyles[status] || "bg-white text-slate-700"
              }`}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-current" />
              {status}
            </span>
          </div>

          {token && (
            <div className="mt-5 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur">
              <p className="text-xs text-emerald-100/70">Ticket token</p>
              <p className="mt-1 break-all font-mono text-sm text-emerald-50">{token}</p>
            </div>
          )}
        </div>
      </div>

      {/* Details list */}
      <div className={cardClass}>
        <div className="divide-y divide-slate-100">
          <InfoItem
            icon={Tag}
            label="Category"
            value={formatLabel(categoryName || "General")}
          />

          <InfoItem icon={Flag} label="Priority">
            <p className="mt-0.5 flex items-center gap-2 text-sm font-semibold capitalize text-slate-900">
              <span
                className={`h-2 w-2 rounded-full ${priorityDots[priority] || "bg-slate-400"}`}
              />
              {priority}
            </p>
          </InfoItem>

          <InfoItem
            icon={agentName ? ShieldCheck : UserRound}
            label="Assigned agent"
            value={formatLabel(agentName || "Not assigned yet")}
          />

          <InfoItem icon={CalendarDays} label="Created on" value={formatDate(createdAt)} />
        </div>
      </div>

      {/* Description */}
      <div className={cardClass}>
        <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-100">
            <FileText size={19} />
          </div>

          <div className="min-w-0">
            <h2 className="font-semibold text-slate-900">What you reported</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              The original message sent with this ticket
            </p>
          </div>
        </div>

        <div className="p-4 sm:p-5">
          <div className="rounded-2xl bg-slate-50/80 p-4 ring-1 ring-inset ring-slate-100">
            <p className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-700">
              {description}
            </p>
          </div>

          <div className="mt-4 flex items-center gap-2 text-xs text-slate-400">
            <Clock3 size={14} />
            <span>Submitted {formatDate(createdAt)}</span>
          </div>
        </div>
      </div>
    </section>
  );
}