import { useState } from "react";
import { Send, LoaderCircle, AlertCircle } from "lucide-react";
import { useUserReplyToTicketMutation } from "../../../services/RTK/userApi";

export default function ChatInput({
  ticketId,
  onMessageSent,
  disabled = false,
}) {
  const [message, setMessage] = useState("");
  const [sendError, setSendError] = useState("");
  const [sendReply, { isLoading }] = useUserReplyToTicketMutation();

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!message.trim() || !ticketId || isLoading || disabled) return;

    setSendError("");

    try {
      await sendReply({ ticketId, message: message.trim() }).unwrap();
      setMessage("");
      await onMessageSent?.();
    } catch (err) {
      const text = err?.data?.message || "Your message could not be sent.";
      console.error(text);
      setSendError(text);
    }
  };

  return (
    <div>
      {sendError && (
        <div
          role="alert"
          className="mb-2 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700"
        >
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <p>{sendError} Please try again.</p>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className={`flex items-center gap-2 rounded-2xl border p-2 transition duration-200 ${
          disabled
            ? "border-dashed border-slate-300 bg-slate-100/70"
            : "border-slate-200 bg-white focus-within:border-emerald-600 focus-within:ring-4 focus-within:ring-emerald-600/10"
        }`}
      >
        <input
          type="text"
          value={message}
          onChange={(e) => {
            setMessage(e.target.value);
            if (sendError) setSendError("");
          }}
          aria-label="Write a reply to support"
          placeholder={
            disabled
              ? "This ticket is closed, so replies are turned off."
              : "Write a reply to support..."
          }
          disabled={disabled || isLoading || !ticketId}
          className="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-sm text-slate-800 outline-none placeholder:text-slate-400 disabled:cursor-not-allowed"
        />

        <button
          type="submit"
          disabled={!message.trim() || !ticketId || isLoading || disabled}
          className="flex h-11 shrink-0 items-center gap-2 rounded-xl bg-emerald-700 px-4 text-sm font-semibold text-white shadow-sm shadow-emerald-900/10 transition duration-200 hover:bg-emerald-800 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none"
        >
          {isLoading ? (
            <LoaderCircle size={16} className="animate-spin" />
          ) : (
            <Send size={16} />
          )}
          <span className="hidden sm:inline">{isLoading ? "Sending..." : "Send"}</span>
        </button>
      </form>
    </div>
  );
}