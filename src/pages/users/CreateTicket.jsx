import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  LoaderCircle,
  AlertCircle,
  ChevronDown,
  Check,
  Lightbulb,
  Send,
} from "lucide-react";
import { useCreateTicketMutation } from "../../services/RTK/ticketApi";

const priorityOptions = [
  { value: "low", label: "Low", hint: "No rush", dot: "bg-slate-400" },
  { value: "medium", label: "Medium", hint: "Normal", dot: "bg-amber-400" },
  { value: "high", label: "High", hint: "Blocking me", dot: "bg-orange-500" },
  { value: "urgent", label: "Urgent", hint: "Critical", dot: "bg-red-500" },
];

const tips = [
  "Say what you expected, and what happened instead.",
  "Mention any error message exactly as you saw it.",
  "List what you've already tried.",
  "Save Urgent for issues that fully block your work.",
];

const DESCRIPTION_MAX = 5000;
const DESCRIPTION_MIN = 10;

/* ---------- Design tokens (shared across the portal) ---------- */
const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600";

const labelClass = "mb-1.5 block text-[13px] font-medium text-slate-700";

const CreateTicket = () => {
  const navigate = useNavigate();
  const [createTicket, { isLoading }] = useCreateTicketMutation();
  const [apiError, setApiError] = useState("");

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: {
      subject: "",
      category: "",
      priority: "medium",
      description: "",
    },
  });

  const description = watch("description") || "";
  const subject = watch("subject") || "";
  const selectedPriority = watch("priority");

  const inputClass = (error) =>
    `w-full rounded-xl border bg-white px-4 py-3 text-sm text-slate-900 outline-none transition duration-200 placeholder:text-slate-400 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500 ${
      error
        ? "border-red-400 focus:border-red-500 focus:ring-4 focus:ring-red-500/10"
        : "border-slate-200 hover:border-slate-300 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10"
    }`;

  const onSubmit = async (data) => {
    setApiError("");

    try {
      const result = await createTicket({
        Subject: data.subject.trim(),
        Category: data.category,
        Priority: data.priority,
        Description: data.description.trim(),
      }).unwrap();

      const ticket = result?.ticket ?? result?.data?.ticket ?? result?.data;

      if (!ticket?._id) {
        setApiError(
          "Your request was sent, but we didn't get a ticket ID back. Please check the My Tickets page."
        );
        return;
      }

      reset();
      navigate(`/user/tickets/${ticket._id}`);
    } catch (error) {
      setApiError(
        error?.data?.message ||
          error?.data?.error ||
          error?.message ||
          "We couldn't create your ticket. Please try again."
      );
    }
  };

  const FieldError = ({ id, error }) =>
    error ? (
      <p id={id} className="mt-1.5 flex items-center gap-1.5 text-xs text-red-600">
        <AlertCircle size={13} className="shrink-0" />
        {error.message}
      </p>
    ) : null;

  const descLen = description.length;
  const descTooShort = descLen > 0 && description.trim().length < DESCRIPTION_MIN;
  const descNearLimit = descLen >= DESCRIPTION_MAX * 0.9;

  return (
    <div className="space-y-6 pb-8">
      {/* Page heading */}
      <div>
        <Link
          to="/user/my-tickets"
          className={`inline-flex items-center gap-1.5 rounded-lg text-sm font-medium text-slate-500 transition hover:text-emerald-700 ${focusRing}`}
        >
          <ArrowLeft size={16} />
          Back to my tickets
        </Link>

        <h1 className="mt-3 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
          Raise a request
        </h1>

        <p className="mt-1.5 text-sm text-slate-500">
          Tell us what's going on and our team will pick it up.
        </p>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_320px]">
        {/* ---------- Form ---------- */}
        <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-12px_rgba(15,23,42,0.08)]">
          <div className="border-b border-slate-100 px-6 py-5 sm:px-8">
            <h2 className="text-lg font-semibold tracking-tight text-slate-900">
              Request details
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Fields marked with <span className="text-red-500">*</span> are required.
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-7 p-6 sm:p-8" noValidate>
            {/* API error */}
            {apiError && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                <AlertCircle size={18} className="mt-0.5 shrink-0" />
                <p>{apiError}</p>
              </div>
            )}

            {/* Subject */}
            <div>
              <div className="flex items-center justify-between gap-3">
                <label htmlFor="subject" className={labelClass}>
                  Subject <span className="text-red-500">*</span>
                </label>
                <span className="mb-1.5 text-xs text-slate-400">{subject.length}/150</span>
              </div>

              <input
                id="subject"
                type="text"
                maxLength={150}
                placeholder="Give your issue a short title"
                disabled={isLoading}
                aria-invalid={!!errors.subject}
                aria-describedby={errors.subject ? "subject-error" : undefined}
                className={inputClass(errors.subject)}
                {...register("subject", {
                  required: "Subject is required.",
                  validate: (value) => value.trim().length > 0 || "Subject cannot be empty.",
                  maxLength: {
                    value: 150,
                    message: "Subject cannot exceed 150 characters.",
                  },
                })}
              />

              <FieldError id="subject-error" error={errors.subject} />
            </div>

            {/* Category */}
            <div>
              <label htmlFor="category" className={labelClass}>
                Category <span className="text-red-500">*</span>
              </label>

              <div className="relative">
                <select
                  id="category"
                  disabled={isLoading}
                  aria-invalid={!!errors.category}
                  aria-describedby={errors.category ? "category-error" : undefined}
                  className={`${inputClass(errors.category)} appearance-none pr-11`}
                  {...register("category", {
                    required: "Please select a category.",
                  })}
                >
                  <option value="">Select category</option>
                  <option value="Technical Issue">Technical Issue</option>
                  <option value="Account & Login">Account &amp; Login</option>
                  <option value="Billing & Payment">Billing &amp; Payment</option>
                  <option value="General Inquiry">General Inquiry</option>
                  <option value="Other">Other</option>
                </select>

                <ChevronDown
                  size={16}
                  className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
                />
              </div>

              <FieldError id="category-error" error={errors.category} />
            </div>

            {/* Priority */}
            <fieldset>
              <legend className={labelClass}>
                How urgent is it? <span className="text-red-500">*</span>
              </legend>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {priorityOptions.map((option) => {
                  const checked = selectedPriority === option.value;

                  return (
                    <label
                      key={option.value}
                      className={`relative block ${
                        isLoading ? "cursor-not-allowed opacity-60" : "cursor-pointer"
                      }`}
                    >
                      <input
                        type="radio"
                        value={option.value}
                        disabled={isLoading}
                        className="peer sr-only"
                        {...register("priority", {
                          required: "Please select a priority.",
                          validate: (value) =>
                            ["low", "medium", "high", "urgent"].includes(value) ||
                            "Please select a valid priority.",
                        })}
                      />

                      <div
                        className={`rounded-2xl border p-3.5 transition duration-200 peer-focus-visible:ring-4 peer-focus-visible:ring-emerald-600/20 ${
                          checked
                            ? "border-emerald-600 bg-emerald-50/70 shadow-[0_0_0_1px_rgb(5,150,105)]"
                            : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className={`h-2.5 w-2.5 rounded-full ${option.dot}`} />
                            <span className="text-sm font-semibold text-slate-900">
                              {option.label}
                            </span>
                          </div>

                          {checked && (
                            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-white">
                              <Check size={12} strokeWidth={3} />
                            </span>
                          )}
                        </div>

                        <p className="mt-1 text-xs text-slate-500">{option.hint}</p>
                      </div>
                    </label>
                  );
                })}
              </div>

              <FieldError id="priority-error" error={errors.priority} />
            </fieldset>

            {/* Description */}
            <div>
              <div className="flex items-center justify-between gap-3">
                <label htmlFor="description" className={labelClass}>
                  Description <span className="text-red-500">*</span>
                </label>

                <span
                  className={`mb-1.5 shrink-0 text-xs ${
                    descNearLimit ? "font-semibold text-amber-600" : "text-slate-400"
                  }`}
                >
                  {descLen}/{DESCRIPTION_MAX}
                </span>
              </div>

              <textarea
                id="description"
                rows={7}
                maxLength={DESCRIPTION_MAX}
                disabled={isLoading}
                placeholder="What happened, and what have you already tried?"
                aria-invalid={!!errors.description}
                aria-describedby="description-help"
                className={`${inputClass(errors.description)} resize-y leading-6`}
                {...register("description", {
                  required: "Description is required.",
                  validate: (value) =>
                    value.trim().length >= DESCRIPTION_MIN ||
                    "Please enter at least 10 characters.",
                  maxLength: {
                    value: DESCRIPTION_MAX,
                    message: "Description cannot exceed 5000 characters.",
                  },
                })}
              />

              {errors.description ? (
                <FieldError id="description-help" error={errors.description} />
              ) : (
                <p
                  id="description-help"
                  className={`mt-1.5 text-xs ${descTooShort ? "text-amber-600" : "text-slate-500"}`}
                >
                  {descTooShort
                    ? `Add a little more detail (at least ${DESCRIPTION_MIN} characters).`
                    : "The more detail you share, the faster we can help."}
                </p>
              )}
            </div>

            {/* Form actions */}
            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:justify-end">
              <Link
                to="/user/my-tickets"
                className={`inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition duration-200 hover:border-slate-300 hover:bg-slate-50 active:scale-[0.98] ${focusRing}`}
              >
                Cancel
              </Link>

              <button
                type="submit"
                disabled={isLoading}
                className={`inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-6 py-3 text-sm font-semibold text-white shadow-sm shadow-emerald-900/10 transition duration-200 hover:bg-emerald-800 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100 ${focusRing}`}
              >
                {isLoading ? (
                  <LoaderCircle size={16} className="animate-spin" />
                ) : (
                  <Send size={16} />
                )}

                {isLoading ? "Sending..." : "Submit request"}
              </button>
            </div>
          </form>
        </div>

        {/* ---------- Side panel ---------- */}
        <aside
          className="relative overflow-hidden rounded-3xl p-6 text-white shadow-[0_20px_50px_-20px_rgba(6,78,59,0.55)] lg:sticky lg:top-[100px]"
          style={{
            backgroundColor: "var(--brand-900)",
            backgroundImage:
              "radial-gradient(circle at 15% 10%, color-mix(in srgb, var(--brand-400) 35%, transparent), transparent 45%), radial-gradient(circle at 90% 90%, color-mix(in srgb, var(--brand-500) 30%, transparent), transparent 42%), linear-gradient(135deg, var(--brand-900), var(--brand-700))",
          }}
        >
          <div className="relative">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 text-emerald-100 ring-1 ring-white/20">
              <Lightbulb size={19} />
            </span>

            <h3 className="mt-4 text-lg font-semibold tracking-tight">Get a faster answer</h3>

            <p className="mt-1.5 text-sm leading-6 text-emerald-50/75">
              A few details up front save everyone a round of questions.
            </p>

            <ul className="mt-5 space-y-3.5 text-sm leading-6 text-emerald-50/90">
              {tips.map((tip) => (
                <li key={tip} className="flex gap-3">
                  <span className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/15 text-emerald-200">
                    <Check size={12} strokeWidth={3} />
                  </span>
                  {tip}
                </li>
              ))}
            </ul>

            <div className="mt-6 rounded-2xl border border-white/15 bg-white/10 p-4 text-xs leading-5 text-emerald-50/80 backdrop-blur">
              After you submit, you'll land on your ticket where you can follow replies.
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};

export default CreateTicket;