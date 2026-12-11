import { useCallback } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ChevronRight,
  LoaderCircle,
  AlertCircle,
  RefreshCw,
  Ticket,
  Check,
} from "lucide-react";

import { useGetTicketByIdQuery } from "../../services/RTK/userApi";

import TicketInfo from "./ticket/TikcetInfo";
import TicketChat from "./ticket/TicketChat";
import ChatInput from "./ticket/ChatInput";

const getTicketFromResponse = (result) => {
  const candidates = [
    result?.ticket,
    result?.data?.ticket,
    result?.data?.data?.ticket,
    result?.data,
    result?.ticketData,
    result,
  ];

  return candidates.find(
    (item) =>
      item &&
      typeof item === "object" &&
      !Array.isArray(item) &&
      (item._id || item.id || item.ticketNumber || item.TicketNumber)
  );
};

const getValue = (obj, ...keys) => {
  for (const key of keys) {
    if (obj?.[key] !== undefined && obj?.[key] !== null) {
      return obj[key];
    }
  }

  return "";
};

const normalize = (value = "") =>
  String(value).toLowerCase().replaceAll("_", " ").trim();

/* display-only: progress steps shown in the header */
const progressSteps = ["Received", "In progress", "Resolved"];

const getStepIndex = (status) => {
  if (["resolved", "closed"].includes(status)) return 2;
  if (status === "in progress") return 1;
  return 0;
};

/* ---------- Design tokens (shared across the portal) ---------- */
const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600";

const primaryButton = `inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 text-sm font-semibold text-white shadow-sm shadow-emerald-900/10 transition duration-200 hover:bg-emerald-800 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 ${focusRing}`;

const cardClass =
  "rounded-3xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-12px_rgba(15,23,42,0.08)]";

/* solid chips: they sit on the emerald header */
const headerStatusStyle = {
  open: "bg-blue-50 text-blue-700",
  pending: "bg-amber-50 text-amber-700",
  "in progress": "bg-violet-50 text-violet-700",
  resolved: "bg-emerald-50 text-emerald-700",
  closed: "bg-slate-100 text-slate-600",
};

function LoadingScreen() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4">
      <div className={`w-full max-w-sm p-8 text-center ${cardClass}`}>
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50">
          <LoaderCircle size={30} className="animate-spin text-emerald-700" />
        </div>
        <h2 className="mt-4 font-semibold text-slate-900">Opening your ticket</h2>
        <p className="mt-2 text-sm text-slate-500">Getting the latest details...</p>
      </div>
    </div>
  );
}

function ErrorScreen({ message, onRetry }) {
  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4 py-8">
      <div className={`w-full max-w-md border-red-200 p-8 text-center ${cardClass}`}>
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
          <AlertCircle size={28} />
        </div>

        <h2 className="mt-4 text-xl font-semibold text-slate-900">
          We couldn't open this ticket
        </h2>

        <p className="mt-2 break-words text-sm leading-6 text-slate-500">{message}</p>

        <button type="button" onClick={onRetry} className={`${primaryButton} mt-5 px-5 py-3`}>
          <RefreshCw size={16} />
          Retry
        </button>

        <div>
          <Link
            to="/user/my-tickets"
            className={`mt-5 inline-flex items-center gap-2 rounded-lg text-sm font-medium text-slate-500 transition hover:text-emerald-700 ${focusRing}`}
          >
            <ArrowLeft size={15} />
            Back to my tickets
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function TicketDetail() {
  const { ticketId } = useParams();

  const {
    data: ticketResult,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useGetTicketByIdQuery(ticketId, {
    skip: !ticketId,
  });

  const handleRetry = useCallback(() => {
    refetch();
  }, [refetch]);

  if (!ticketId) {
    return (
      <ErrorScreen
        message="Ticket ID is missing from the URL."
        onRetry={() => window.history.back()}
      />
    );
  }

  if (isLoading) {
    return <LoadingScreen />;
  }

  const ticket = getTicketFromResponse(ticketResult);

  if (isError && !ticket) {
    return (
      <ErrorScreen
        message={
          error?.data?.message ||
          error?.data?.error ||
          error?.message ||
          "Something went wrong. Please try again."
        }
        onRetry={handleRetry}
      />
    );
  }

  if (!ticket) {
    return <ErrorScreen message="Ticket details were not found." onRetry={handleRetry} />;
  }

  const status = normalize(getValue(ticket, "status", "Status") || "open");

  const isClosed = ["closed", "resolved"].includes(status);

  const ticketNumber =
    getValue(ticket, "ticketNumber", "TicketNumber") ||
    `TKT-${String(ticket._id || ticketId).slice(-6).toUpperCase()}`;

  const subject = getValue(ticket, "subject", "Subject") || "Untitled ticket";

  const description = getValue(ticket, "description", "Description");

  const stepIndex = getStepIndex(status);

  return (
    <main className="w-full min-w-0">
      <div className="mx-auto w-full max-w-[1600px] pb-4">
        {/* Breadcrumb navigation */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <nav aria-label="Breadcrumb" className="flex min-w-0 flex-wrap items-center gap-2 text-sm">
            <Link
              to="/user/dashboard"
              className={`rounded text-slate-500 transition hover:text-emerald-700 ${focusRing}`}
            >
              Dashboard
            </Link>

            <ChevronRight size={15} className="text-slate-300" />

            <Link
              to="/user/my-tickets"
              className={`rounded text-slate-500 transition hover:text-emerald-700 ${focusRing}`}
            >
              My tickets
            </Link>

            <ChevronRight size={15} className="text-slate-300" />

            <span className="font-semibold text-slate-900" aria-current="page">
              {ticketNumber}
            </span>
          </nav>

          <Link
            to="/user/my-tickets"
            className={`inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition duration-200 hover:border-slate-300 hover:bg-slate-50 active:scale-[0.98] ${focusRing}`}
          >
            <ArrowLeft size={16} />
            All tickets
          </Link>
        </div>

        {/* Ticket header */}
        <section
          className="relative mb-6 overflow-hidden rounded-[28px] text-white shadow-[0_20px_50px_-20px_rgba(6,78,59,0.55)]"
          style={{
            backgroundColor: "var(--brand-900)",
            backgroundImage:
              "radial-gradient(circle at 15% 10%, color-mix(in srgb, var(--brand-400) 35%, transparent), transparent 45%), radial-gradient(circle at 90% 90%, color-mix(in srgb, var(--brand-500) 30%, transparent), transparent 42%), linear-gradient(135deg, var(--brand-900), var(--brand-700))",
          }}
        >
          <div className="relative flex flex-col justify-between gap-5 p-5 sm:flex-row sm:items-start sm:p-7">
            <div className="flex min-w-0 items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/15 text-emerald-100 ring-1 ring-white/20">
                <Ticket size={24} />
              </div>

              <div className="min-w-0">
                <div className="mb-2.5 flex flex-wrap items-center gap-2">
                  <span className="rounded-lg bg-white/15 px-2.5 py-1.5 font-mono text-xs font-semibold text-emerald-50 ring-1 ring-white/20">
                    {ticketNumber}
                  </span>

                  <span
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold capitalize ${
                      headerStatusStyle[status] || "bg-white text-slate-700"
                    }`}
                  >
                    {status}
                  </span>
                </div>

                <h1 className="break-words text-2xl font-semibold tracking-tight sm:text-3xl">
                  {subject}
                </h1>

                <p className="mt-2 text-sm text-emerald-50/75">
                  Follow progress and chat with our support team below.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleRetry}
              disabled={isFetching}
              className="inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-xl bg-white/15 px-4 py-2.5 text-sm font-semibold text-white ring-1 ring-white/20 backdrop-blur transition hover:bg-white/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-60"
            >
              <RefreshCw size={15} className={isFetching ? "animate-spin" : ""} />
              {isFetching ? "Refreshing..." : "Refresh"}
            </button>
          </div>

          {/* Progress */}
          <div className="relative border-t border-white/15 px-5 py-4 sm:px-7">
            <ol className="flex items-center" aria-label="Ticket progress">
              {progressSteps.map((step, index) => {
                const done = index <= stepIndex;
                const completed = index < stepIndex;
                const last = index === progressSteps.length - 1;

                return (
                  <li
                    key={step}
                    aria-current={index === stepIndex ? "step" : undefined}
                    className={`flex items-center ${last ? "" : "flex-1"}`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold transition-colors ${
                          done
                            ? "bg-white text-emerald-800"
                            : "border border-white/30 text-white/50"
                        }`}
                      >
                        {completed ? <Check size={13} strokeWidth={3} /> : index + 1}
                      </span>

                      <span
                        className={`text-xs font-medium sm:text-sm ${
                          done ? "text-white" : "text-white/50"
                        }`}
                      >
                        {step}
                      </span>
                    </div>

                    {!last && (
                      <span
                        className={`mx-3 h-px flex-1 sm:mx-4 ${
                          index < stepIndex ? "bg-white/70" : "bg-white/20"
                        }`}
                      />
                    )}
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        {isError && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
          >
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <p>
              We couldn't refresh this ticket. You're seeing the last information we loaded.
            </p>
          </div>
        )}

        {/* Details + conversation */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(280px,0.8fr)_minmax(0,1.7fr)]">
          <aside className="min-w-0">
            <div className="mb-4">
              <h2 className="text-lg font-semibold tracking-tight text-slate-900">
                About this ticket
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Status, priority and who's helping you
              </p>
            </div>

            <TicketInfo ticket={ticket} ticketId={ticketId} />
          </aside>

          {/* Conversation panel */}
          <section
            className={`flex min-h-[520px] min-w-0 flex-col overflow-hidden ${cardClass}`}
          >
            <div className="min-h-0 flex-1">
              <TicketChat ticketId={ticketId} initialMessage={description} />
            </div>

            <div className="shrink-0 border-t border-slate-100 bg-white p-3 sm:p-4">
              <ChatInput
                ticketId={ticketId}
                disabled={isClosed}
                onMessageSent={handleRetry}
              />
            </div>
          </section>
        </div>

        <footer className="py-6 text-center">
          <Link
            to="/user/my-tickets"
            className={`inline-flex items-center gap-2 rounded-lg text-sm font-semibold text-emerald-700 transition hover:text-emerald-900 ${focusRing}`}
          >
            <ArrowLeft size={15} />
            Back to my tickets
          </Link>
        </footer>
      </div>
    </main>
  );
}