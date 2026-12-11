
import { useEffect, useRef, useState } from "react";
import {
  Bot,
  X,
  Send,
  MessageCircle,
  Sparkles,
  User,
  RotateCcw,
  Ticket,
  ArrowLeft,
  CheckCircle2,
  LoaderCircle,
  Headphones,
} from "lucide-react";

// Adjust this import path to your project
import { useCreateTicketMutation } from "../services/RTK/ticketApi";
import { API_URL } from "../services/api";

const AI_URL = `${API_URL}/ai/chat`;

const INITIAL_MESSAGE = {
  role: "assistant",
  content:
    "Hello! 👋 Welcome to our support center. Tell me about your issue, and I'll try to help. You can also create a support ticket right here.",
};

const QUICK_QUESTIONS = [
  "I need help with my account",
  "How do I check my ticket status?",
];

const EMPTY_FORM = {
  subject: "",
  description: "",
  category: "general",
  priority: "medium",
};

export default function AIChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [view, setView] = useState("chat");
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [input, setInput] = useState("");
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [createdTicket, setCreatedTicket] = useState(null);
  const [isAiLoading, setIsAiLoading] = useState(false);

  const [createTicket, { isLoading: isCreatingTicket }] =
    useCreateTicketMutation();

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const abortRef = useRef(null);

  useEffect(() => {
    if (isOpen && view === "chat") {
      messagesEndRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "end",
      });
    }
  }, [messages, isOpen, isAiLoading, view]);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  const openTicketForm = () => {
    setError("");
    setSuccess("");
    setCreatedTicket(null);

    // Prefill subject/description from the conversation when possible
    const userMessages = messages
      .filter((item) => item.role === "user")
      .map((item) => item.content);

    const lastUserMessage = userMessages[userMessages.length - 1] || "";

    setForm({
      ...EMPTY_FORM,
      subject: lastUserMessage.slice(0, 100),
      description: userMessages.join("\n\n").slice(0, 3000),
    });

    setView("ticket");
  };

  const backToChat = () => {
    setView("chat");
    setError("");
    setSuccess("");
  };

  const startNewChat = () => {
    abortRef.current?.abort();
    setMessages([INITIAL_MESSAGE]);
    setInput("");
    setForm(EMPTY_FORM);
    setError("");
    setSuccess("");
    setCreatedTicket(null);
    setIsAiLoading(false);
    setView("chat");
  };

  const sendMessage = async (text = input) => {
    const message = text.trim();

    if (!message || isAiLoading) return;

    const nextMessages = [
      ...messages,
      { role: "user", content: message },
    ];

    setMessages(nextMessages);
    setInput("");
    setError("");
    setIsAiLoading(true);

    // Send earlier messages as conversation history
    const history = messages
      .filter(
        (item) =>
          item.role === "user" || item.role === "assistant"
      )
      .filter((item) => item !== INITIAL_MESSAGE)
      .map((item) => ({
        role: item.role === "assistant" ? "model" : "user",
        parts: [{ text: item.content }],
      }));

    try {
      abortRef.current = new AbortController();

      const response = await fetch(AI_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ message, history }),
        signal: abortRef.current.signal,
      });

      const data = await response.json();

      if (!response.ok || data.success === false) {
        throw new Error(
          data.message || "Unable to get an AI response."
        );
      }

      const reply =
        data.reply ||
        data.response ||
        data.answer ||
        (typeof data.message === "string" ? data.message : "");

      if (!reply) {
        throw new Error("The AI response was empty.");
      }

      setMessages((previous) => [
        ...previous,
        { role: "assistant", content: reply },
      ]);
    } catch (err) {
      if (err.name === "AbortError") return;
      setError(err.message || "Something went wrong. Try again.");
    } finally {
      setIsAiLoading(false);
      abortRef.current = null;
    }
  };

  const handleChatSubmit = (event) => {
    event.preventDefault();
    sendMessage();
  };

  const handleTicketSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    const subject = form.subject.trim();
    const description = form.description.trim();

    if (!subject || !description) {
      setError("Please enter a subject and describe your issue.");
      return;
    }

    try {
      // Uses your existing POST /api/tickets mutation.
      const result = await createTicket({
  Subject: form.subject.trim(),
  Description: form.description.trim(),
  Category: form.category,
  Priority: form.priority,
}).unwrap();

      const ticket =
        result?.ticket ||
        result?.data?.ticket ||
        result?.data ||
        result;

      const ticketNumber =
        ticket?.TicketNumber ||
        ticket?.ticketNumber ||
        ticket?.ticket?.TicketNumber ||
        ticket?._id ||
        ticket?.id ||
        null;

      setCreatedTicket(ticketNumber);
      setSuccess(
        result?.message || "Your support ticket was created successfully!"
      );

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content: ticketNumber
            ? `Your support ticket has been created successfully. Ticket number: ${ticketNumber}`
            : "Your support ticket has been created successfully.",
        },
      ]);
    } catch (err) {
      setError(
        err?.data?.message ||
          err?.data?.error ||
          err?.error ||
          "Unable to create your ticket. Please try again."
      );
    }
  };

  const updateField = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
    setError("");
    setSuccess("");
  };

  return (
    <>
      {/* Floating launcher */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open AI support"
          className="fixed bottom-5 right-5 z-[9999] flex items-center gap-3 rounded-full border border-[#ead9a5] bg-white p-2 pr-5 shadow-[0_8px_35px_rgba(181,138,42,0.25)] transition hover:-translate-y-1 hover:shadow-xl"
        >
          <span className="relative flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-[#d8b65c] to-[#96701e] text-white">
            <MessageCircle size={23} />
            <span className="absolute right-0 top-0 h-3.5 w-3.5 rounded-full border-2 border-white bg-emerald-500" />
          </span>

          <span className="text-left">
            <span className="block text-sm font-bold text-gray-900">
              Need help?
            </span>
            <span className="block text-xs text-gray-500">
              Chat with our assistant
            </span>
          </span>

          <Sparkles size={16} className="text-[#b58a2a]" />
        </button>
      )}

      {/* Chat window */}
      {isOpen && (
        <section
          role="dialog"
          aria-label="AI support assistant"
          className="fixed bottom-4 right-4 z-[9999] flex h-[min(680px,calc(100dvh-32px))] w-[min(410px,calc(100vw-32px))] flex-col overflow-hidden rounded-2xl border border-[#ead9a5] bg-white shadow-[0_20px_70px_rgba(0,0,0,0.18)] sm:bottom-6 sm:right-6"
        >
          {/* Header */}
          <header className="shrink-0 border-b border-[#ead9a5] bg-gradient-to-r from-white to-[#fffaf0] px-4 py-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#d8b65c] to-[#96701e] text-white">
                  {view === "ticket" ? (
                    <Ticket size={23} />
                  ) : (
                    <Bot size={24} />
                  )}
                </div>

                <div className="min-w-0">
                  <h2 className="truncate text-sm font-bold text-gray-900">
                    {view === "ticket"
                      ? "Create Support Ticket"
                      : "AI Support Assistant"}
                  </h2>
                  <p className="mt-1 text-xs text-gray-500">
                    {view === "ticket"
                      ? "Tell us about your issue"
                      : "Online · Ready to help"}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={startNewChat}
                  title="New chat"
                  aria-label="New chat"
                  className="rounded-lg p-2 text-gray-500 transition hover:bg-[#fbf2d9] hover:text-[#96701e]"
                >
                  <RotateCcw size={17} />
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Close chat"
                  className="rounded-lg p-2 text-gray-500 transition hover:bg-[#fbf2d9] hover:text-[#96701e]"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {view === "chat" && (
              <button
                type="button"
                onClick={openTicketForm}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-[#ead9a5] bg-white py-2.5 text-sm font-semibold text-[#96701e] transition hover:bg-[#fbf2d9]"
              >
                <Ticket size={17} />
                Create a Support Ticket
              </button>
            )}
          </header>

          {/* Chat view */}
          {view === "chat" && (
            <>
              <div className="flex-1 space-y-4 overflow-y-auto bg-[#fffdf8] px-4 py-4">
                {messages.map((message, index) => {
                  const isUser = message.role === "user";

                  return (
                    <div
                      key={`${index}-${message.role}`}
                      className={`flex items-end gap-2 ${
                        isUser ? "justify-end" : "justify-start"
                      }`}
                    >
                      {!isUser && (
                        <div className="mb-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#ead9a5] bg-white text-[#96701e]">
                          <Bot size={17} />
                        </div>
                      )}

                      <div
                        className={`max-w-[82%] rounded-2xl px-3.5 py-3 text-sm leading-6 shadow-sm ${
                          isUser
                            ? "rounded-br-md bg-gradient-to-br from-[#b58a2a] to-[#96701e] text-white"
                            : "rounded-bl-md border border-[#eee4c8] bg-white text-gray-700"
                        }`}
                      >
                        <p className="whitespace-pre-wrap break-words">
                          {message.content}
                        </p>
                        <span
                          className={`mt-1 block text-[10px] ${
                            isUser ? "text-white/75" : "text-gray-400"
                          }`}
                        >
                          {isUser ? "You" : "AI Assistant"}
                        </span>
                      </div>

                      {isUser && (
                        <div className="mb-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gray-200 text-gray-600">
                          <User size={17} />
                        </div>
                      )}
                    </div>
                  );
                })}

                {isAiLoading && (
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <LoaderCircle
                      size={16}
                      className="animate-spin text-[#b58a2a]"
                    />
                    AI is thinking...
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {messages.length === 1 && !isAiLoading && (
                <div className="shrink-0 border-t border-[#f0e5c7] bg-white px-4 py-3">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                    Suggested questions
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {QUICK_QUESTIONS.map((question) => (
                      <button
                        key={question}
                        type="button"
                        onClick={() => sendMessage(question)}
                        className="rounded-full border border-[#ead9a5] bg-[#fffdf8] px-3 py-2 text-xs font-medium text-[#96701e] hover:bg-[#fbf2d9]"
                      >
                        {question}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <form
                onSubmit={handleChatSubmit}
                className="shrink-0 border-t border-[#ead9a5] bg-white p-3"
              >
                {error && (
                  <p className="mb-2 text-xs text-red-600">{error}</p>
                )}

                <div className="flex items-end gap-2 rounded-xl border border-[#ead9a5] bg-[#fffdf8] p-2 focus-within:ring-2 focus-within:ring-[#f5e8bf]">
                  <textarea
                    ref={inputRef}
                    rows={1}
                    value={input}
                    onChange={(e) => {
                      setInput(e.target.value);
                      setError("");
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        handleChatSubmit(e);
                      }
                    }}
                    placeholder="Type your message..."
                    aria-label="Type your message"
                    disabled={isAiLoading}
                    className="max-h-24 min-h-[38px] flex-1 resize-none bg-transparent px-2 py-2 text-sm text-gray-800 outline-none placeholder:text-gray-400"
                  />

                  <button
                    type="submit"
                    disabled={!input.trim() || isAiLoading}
                    aria-label="Send message"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#b58a2a] text-white hover:bg-[#96701e] disabled:cursor-not-allowed disabled:bg-gray-300"
                  >
                    {isAiLoading ? (
                      <LoaderCircle
                        size={18}
                        className="animate-spin"
                      />
                    ) : (
                      <Send size={18} />
                    )}
                  </button>
                </div>

                <p className="mt-2 text-center text-[10px] text-gray-400">
                 BitMax AI Support
                </p>
              </form>
            </>
          )}

          {/* Ticket form inside chatbot */}
          {view === "ticket" && (
            <form
              onSubmit={handleTicketSubmit}
              className="flex flex-1 flex-col overflow-y-auto bg-[#fffdf8]"
            >
              <div className="flex-1 space-y-4 p-4">
                <button
                  type="button"
                  onClick={backToChat}
                  className="flex items-center gap-2 text-xs font-semibold text-[#96701e] hover:text-[#b58a2a]"
                >
                  <ArrowLeft size={15} />
                  Back to chat
                </button>

                {success ? (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-center">
                    <CheckCircle2
                      size={42}
                      className="mx-auto mb-3 text-emerald-600"
                    />
                    <h3 className="font-bold text-emerald-800">
                      Ticket Created!
                    </h3>
                    <p className="mt-2 text-sm leading-6 text-emerald-700">
                      {success}
                    </p>
                    {createdTicket && (
                      <p className="mt-3 rounded-lg bg-white p-3 text-sm font-bold text-gray-800">
                        Ticket No: {createdTicket}
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={backToChat}
                      className="mt-4 rounded-lg bg-[#b58a2a] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#96701e]"
                    >
                      Return to Chat
                    </button>
                  </div>
                ) : (
                  <>
                    <div>
                      <h3 className="text-base font-bold text-gray-900">
                        How can we help?
                      </h3>
                      <p className="mt-1 text-xs leading-5 text-gray-500">
                        Fill in the details below to submit your support
                        request.
                      </p>
                    </div>

                    <div>
                      <label
                        htmlFor="ticket-subject"
                        className="mb-1.5 block text-sm font-semibold text-gray-700"
                      >
                        Subject <span className="text-red-500">*</span>
                      </label>
                      <input
                        id="ticket-subject"
                        required
                        maxLength={150}
                        value={form.subject}
                        onChange={(e) =>
                          updateField("subject", e.target.value)
                        }
                        placeholder="Briefly describe your issue"
                        className="w-full rounded-lg border border-[#ead9a5] bg-white px-3 py-3 text-sm text-gray-800 outline-none focus:border-[#c5a044] focus:ring-2 focus:ring-[#f5e8bf]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="ticket-description"
                        className="mb-1.5 block text-sm font-semibold text-gray-700"
                      >
                        Description <span className="text-red-500">*</span>
                      </label>
                      <textarea
                        id="ticket-description"
                        required
                        rows={5}
                        maxLength={5000}
                        value={form.description}
                        onChange={(e) =>
                          updateField("description", e.target.value)
                        }
                        placeholder="Explain your issue in detail..."
                        className="w-full resize-y rounded-lg border border-[#ead9a5] bg-white px-3 py-3 text-sm text-gray-800 outline-none focus:border-[#c5a044] focus:ring-2 focus:ring-[#f5e8bf]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="ticket-category"
                        className="mb-1.5 block text-sm font-semibold text-gray-700"
                      >
                        Category
                      </label>
                      <select
                        id="ticket-category"
                        value={form.category}
                        onChange={(e) =>
                          updateField("category", e.target.value)
                        }
                        className="w-full rounded-lg border border-[#ead9a5] bg-white px-3 py-3 text-sm text-gray-800 outline-none focus:border-[#c5a044]"
                      >
                        <option value="general">General</option>
                        <option value="support">Support</option>
                        <option value="it">IT</option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="ticket-priority"
                        className="mb-1.5 block text-sm font-semibold text-gray-700"
                      >
                        Priority
                      </label>
                      <select
                        id="ticket-priority"
                        value={form.priority}
                        onChange={(e) =>
                          updateField("priority", e.target.value)
                        }
                        className="w-full rounded-lg border border-[#ead9a5] bg-white px-3 py-3 text-sm text-gray-800 outline-none focus:border-[#c5a044]"
                      >
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                        <option value="urgent">Urgent</option>
                      </select>
                    </div>

                    {error && (
                      <p
                        role="alert"
                        className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600"
                      >
                        {error}
                      </p>
                    )}
                  </>
                )}
              </div>

              {!success && (
                <div className="sticky bottom-0 border-t border-[#ead9a5] bg-white p-4">
                  <button
                    type="submit"
                    disabled={isCreatingTicket}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#b58a2a] to-[#96701e] px-4 py-3 text-sm font-bold text-white shadow-md shadow-[#b58a2a]/20 transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isCreatingTicket ? (
                      <>
                        <LoaderCircle
                          size={18}
                          className="animate-spin"
                        />
                        Creating Ticket...
                      </>
                    ) : (
                      <>
                        <Headphones size={18} />
                        Submit Ticket
                      </>
                    )}
                  </button>
                  <p className="mt-2 text-center text-[10px] text-gray-400">
                    Your request will be sent to our support team.
                  </p>
                </div>
              )}
            </form>
          )}
        </section>
      )}
    </>
  );
}
