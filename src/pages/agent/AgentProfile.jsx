import { useEffect, useMemo, useRef, useState } from "react";
import {
  UserRound,
  Mail,
  Phone,
  CalendarDays,
  ShieldCheck,
  Pencil,
  LockKeyhole,
  Save,
  X,
  KeyRound,
  CheckCircle2,
  RefreshCw,
  AlertCircle,
  Eye,
  EyeOff,
  Check,
  Circle,
  Copy,
} from "lucide-react";
import { useSelector } from "react-redux";
import { selectIsImpersonating } from "../../services/authSlice";

import {
  useGetProfileQuery,
  useUpdateProfileMutation,
  useUpdateEmailMutation,
  useVerifyEmailOtpMutation,
  useChangePasswordMutation,
} from "../../services/RTK/userApi";

// Normalize different API response formats
const normalizeUser = (payload) => {
  const raw = payload?.user || payload?.data?.user || payload?.data || payload || {};

  return {
    id: raw._id || raw.id || "",
    name: raw.Name ?? raw.name ?? "",
    email: raw.Email ?? raw.email ?? "",
    phone: raw.Phone ?? raw.phone ?? "",
    role: raw.Role ?? raw.role ?? "customer",
    createdAt: raw.createdAt || raw.created_at || "",
  };
};

const getErrorMessage = (error, fallback) =>
  error?.data?.message ||
  error?.data?.error ||
  error?.error ||
  error?.message ||
  fallback;

/* ---------- Design tokens: pastel gradient + white glass + black pills ---------- */
const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black/60";

const inputClass =
  "w-full rounded-full border border-white/80 bg-white/90 px-5 py-3 text-sm text-neutral-800 placeholder:text-neutral-400 outline-none transition duration-200 hover:border-black/10 focus:border-black/30 focus:ring-4 focus:ring-black/5 disabled:cursor-not-allowed disabled:bg-neutral-50 disabled:text-neutral-500";

const labelClass = "mb-1.5 block text-[13px] font-medium text-neutral-600";

const primaryButton = `inline-flex items-center justify-center gap-2 rounded-full bg-brand-900 px-5 py-3 text-sm font-medium text-white transition duration-200 hover:bg-neutral-800 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-neutral-400 disabled:active:scale-100 ${focusRing}`;

const secondaryButton = `inline-flex items-center justify-center gap-2 rounded-full border border-white/80 bg-white/80 px-5 py-3 text-sm font-medium text-neutral-800 transition duration-200 hover:bg-white active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100 ${focusRing}`;

const panelClass =
  "rounded-[28px] border border-white/80 bg-gradient-to-b from-white/85 to-white/55 p-6 shadow-[0_8px_40px_rgba(120,110,160,0.08)] backdrop-blur sm:p-8";

const styles = `
@keyframes toastIn { from { opacity: 0; transform: translateY(-8px) } to { opacity: 1; transform: none } }
@keyframes modalIn { from { opacity: 0; transform: translateY(10px) scale(.98) } to { opacity: 1; transform: none } }
@keyframes panelIn { from { opacity: 0; transform: translateY(6px) } to { opacity: 1; transform: none } }
@keyframes toastBar { from { transform: scaleX(1) } to { transform: scaleX(0) } }
@media (prefers-reduced-motion: reduce) { * { animation: none !important; transition: none !important; } }
`;

/* ---------- Building blocks ---------- */
function FormField({ label, icon: Icon, hint, className = "", children }) {
  return (
    <div className={className}>
      <label className={labelClass}>{label}</label>
      <div className="relative">
        {Icon && (
          <Icon
            size={16}
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400"
          />
        )}
        {children}
      </div>
      {hint && <p className="mt-1.5 text-xs text-neutral-400">{hint}</p>}
    </div>
  );
}

function PasswordField({ label, icon, className, ...props }) {
  const [show, setShow] = useState(false);

  return (
    <FormField label={label} icon={icon} className={className}>
      <input
        {...props}
        type={show ? "text" : "password"}
        className={`${inputClass} ${icon ? "pl-11" : ""} pr-12`}
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? "Hide password" : "Show password"}
        className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-2 text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-700"
      >
        {show ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </FormField>
  );
}

function PanelHeading({ title, description, action }) {
  return (
    <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
      <div>
        <h2 className="text-2xl font-medium tracking-tight">{title}</h2>
        <p className="mt-1 max-w-md text-sm leading-relaxed text-neutral-500">
          {description}
        </p>
      </div>
      {action}
    </div>
  );
}

function InfoItem({ icon: Icon, label, value, capitalize = false }) {
  return (
    <div className="rounded-3xl border border-white/80 bg-white/70 p-4">
      <div className="flex items-center gap-2 text-xs text-neutral-400">
        <Icon size={14} strokeWidth={1.8} />
        {label}
      </div>
      <p
        className={`mt-1.5 break-words text-sm font-medium text-neutral-900 ${
          capitalize ? "capitalize" : ""
        }`}
      >
        {value || "Not added"}
      </p>
    </div>
  );
}

function Stepper({ step }) {
  const steps = ["New email", "Verify code"];
  return (
    <ol className="mb-8 flex items-center" aria-label="Progress">
      {steps.map((label, i) => {
        const done = i < step;
        const current = i === step;
        return (
          <li key={label} className="flex flex-1 items-center last:flex-none">
            <div className="flex items-center gap-2.5">
              <span
                aria-current={current ? "step" : undefined}
                className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-medium transition-colors duration-300 ${
                  done
                    ? "bg-brand-900 text-white"
                    : current
                      ? "bg-white text-neutral-900 ring-2 ring-black"
                      : "bg-white/70 text-neutral-400"
                }`}
              >
                {done ? <Check size={14} /> : i + 1}
              </span>
              <span
                className={`text-sm font-medium ${
                  current || done ? "text-neutral-900" : "text-neutral-400"
                }`}
              >
                {label}
              </span>
            </div>
            {i < steps.length - 1 && (
              <span
                className={`mx-3 h-px flex-1 transition-colors duration-300 ${
                  done ? "bg-black" : "bg-black/10"
                }`}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}

function OtpInput({ value, onChange }) {
  const refs = useRef([]);
  const digits = Array.from({ length: 6 }, (_, i) => value[i] || "");

  useEffect(() => {
    refs.current[0]?.focus();
  }, []);

  const handleChange = (i, e) => {
    const digit = e.target.value.replace(/\D/g, "").slice(-1);
    const next = [...digits];
    next[i] = digit;
    onChange(next.join(""));
    if (digit && i < 5) refs.current[i + 1]?.focus();
  };

  const handleKeyDown = (i, e) => {
    if (e.key === "Backspace" && !digits[i] && i > 0) {
      const next = [...digits];
      next[i - 1] = "";
      onChange(next.join(""));
      refs.current[i - 1]?.focus();
    }
    if (e.key === "ArrowLeft" && i > 0) refs.current[i - 1]?.focus();
    if (e.key === "ArrowRight" && i < 5) refs.current[i + 1]?.focus();
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;
    onChange(pasted);
    refs.current[Math.min(pasted.length, 5)]?.focus();
  };

  return (
    <div className="flex gap-2 sm:gap-3" onPaste={handlePaste}>
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => (refs.current[i] = el)}
          value={d}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          maxLength={1}
          aria-label={`Digit ${i + 1}`}
          onChange={(e) => handleChange(i, e)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onFocus={(e) => e.target.select()}
          className={`h-14 min-w-0 flex-1 rounded-2xl border bg-white text-center text-xl font-medium text-neutral-900 outline-none transition duration-200 focus:border-black/40 focus:ring-4 focus:ring-black/5 sm:max-w-[3.25rem] ${
            d ? "border-black/40" : "border-white/80"
          }`}
        />
      ))}
    </div>
  );
}

function PasswordStrength({ password, confirm }) {
  const rules = [
    { ok: password.length >= 8, label: "At least 8 characters" },
    { ok: /[a-z]/.test(password) && /[A-Z]/.test(password), label: "Upper and lower case letters" },
    { ok: /\d/.test(password), label: "A number" },
    { ok: /[^A-Za-z0-9]/.test(password), label: "A symbol" },
  ];
  const score = rules.filter((r) => r.ok).length;
  const levels = [
    { text: "Too weak", bar: "bg-red-400", color: "text-red-600" },
    { text: "Weak", bar: "bg-red-400", color: "text-red-600" },
    { text: "Fair", bar: "bg-orange-300", color: "text-orange-600" },
    { text: "Good", bar: "bg-emerald-400", color: "text-emerald-600" },
    { text: "Strong", bar: "bg-emerald-500", color: "text-emerald-700" },
  ];
  const level = levels[score];

  if (!password) return null;

  return (
    <div
      className="rounded-3xl border border-white/80 bg-white/70 p-4 sm:col-span-2"
      aria-live="polite"
    >
      <div className="flex items-center gap-3">
        <div className="flex flex-1 gap-1.5">
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
                i < score ? level.bar : "bg-neutral-200"
              }`}
            />
          ))}
        </div>
        <span className={`text-xs font-medium ${level.color}`}>{level.text}</span>
      </div>

      <ul className="mt-3 grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
        {rules.map((r) => (
          <li
            key={r.label}
            className={`flex items-center gap-2 text-xs ${
              r.ok ? "text-emerald-700" : "text-neutral-500"
            }`}
          >
            {r.ok ? <Check size={13} /> : <Circle size={13} />}
            {r.label}
          </li>
        ))}
        {confirm && (
          <li
            className={`flex items-center gap-2 text-xs ${
              password === confirm ? "text-emerald-700" : "text-red-600"
            }`}
          >
            {password === confirm ? <Check size={13} /> : <X size={13} />}
            {password === confirm ? "Passwords match" : "Passwords do not match"}
          </li>
        )}
      </ul>
    </div>
  );
}

function Toast({ type, text, onClose, duration }) {
  const isError = type === "error";
  return (
    <div
      role={isError ? "alert" : "status"}
      className={`relative flex w-full max-w-sm items-start gap-3 overflow-hidden rounded-3xl border bg-white p-4 shadow-xl shadow-black/10 animate-[toastIn_.25s_ease-out] ${
        isError ? "border-red-200" : "border-emerald-200"
      }`}
    >
      <span
        className={`mt-0.5 rounded-full p-1 ${
          isError ? "bg-red-50 text-red-600" : "bg-emerald-50 text-emerald-700"
        }`}
      >
        {isError ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
      </span>
      <p className="flex-1 text-sm leading-relaxed text-neutral-700">{text}</p>
      <button
        type="button"
        onClick={onClose}
        aria-label="Dismiss"
        className="rounded-full p-1 text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-700"
      >
        <X size={16} />
      </button>
      <span
        className={`absolute inset-x-0 bottom-0 h-0.5 origin-left ${
          isError ? "bg-red-400" : "bg-emerald-500"
        }`}
        style={{ animation: `toastBar ${duration}ms linear forwards` }}
      />
    </div>
  );
}

function ProfileSkeleton() {
  return (
    <main className="mx-auto max-w-6xl animate-pulse space-y-5">
      <div className="h-56 rounded-[28px] bg-white/60" />
      <div className="h-12 w-full max-w-md rounded-full bg-white/60" />
      <div className="h-[360px] rounded-[28px] bg-white/60" />
    </main>
  );
}

const TABS = [
  { id: "profile", label: "Personal details", short: "Details", icon: UserRound },
  { id: "email", label: "Email", short: "Email", icon: Mail },
  { id: "security", label: "Password", short: "Password", icon: LockKeyhole },
];

const MESSAGE_MS = 5000;
const ERROR_MS = 7000;

/* ---------- Page ---------- */
export default function AgentProfile() {
  const isImpersonating = useSelector(selectIsImpersonating);
  const {
    data: profileResponse,
    isLoading: isProfileLoading,
    isFetching: isProfileFetching,
    error: profileError,
    refetch,
  } = useGetProfileQuery();

  const [updateProfile, { isLoading: isSavingProfile }] = useUpdateProfileMutation();
  const [updateEmail, { isLoading: isRequestingOtp }] = useUpdateEmailMutation();
  const [verifyEmailOtp, { isLoading: isVerifyingOtp }] = useVerifyEmailOtpMutation();
  const [changePassword, { isLoading: isChangingPassword }] = useChangePasswordMutation();

  const [tab, setTab] = useState("profile");
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const [form, setForm] = useState({ name: "", phone: "", password: "" });
  const [emailForm, setEmailForm] = useState({ newEmail: "", password: "" });
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [modalError, setModalError] = useState("");
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const user = useMemo(() => normalizeUser(profileResponse), [profileResponse]);

  useEffect(() => {
    if (!profileResponse) return;
    setForm({ name: user.name, phone: String(user.phone ?? ""), password: "" });
  }, [profileResponse, user.name, user.phone]);

  /* auto-dismiss toasts */
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(""), MESSAGE_MS);
    return () => clearTimeout(t);
  }, [message]);

  useEffect(() => {
    if (!error) return;
    const t = setTimeout(() => setError(""), ERROR_MS);
    return () => clearTimeout(t);
  }, [error]);

  /* close modal with Escape */
  useEffect(() => {
    if (!showPasswordModal) return;
    const onKey = (e) => e.key === "Escape" && closePasswordModal();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showPasswordModal, isSavingProfile]);

  const initials = (user.name || "User")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  /* display-only: has anything actually changed while editing? */
  const isDirty =
    form.name.trim() !== user.name.trim() ||
    form.phone.trim() !== String(user.phone ?? "").trim();

  const clearAlerts = () => {
    setMessage("");
    setError("");
  };

  const showError = (err, fallback) => setError(getErrorMessage(err, fallback));

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(user.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard unavailable: ignore */
    }
  };

  const onTabKeyDown = (event) => {
    const index = TABS.findIndex((t) => t.id === tab);
    let next = index;
    if (event.key === "ArrowRight") next = (index + 1) % TABS.length;
    else if (event.key === "ArrowLeft") next = (index - 1 + TABS.length) % TABS.length;
    else return;

    event.preventDefault();
    setTab(TABS[next].id);
    clearAlerts();
    document.getElementById(`tab-${TABS[next].id}`)?.focus();
  };

  // Step 1: validate name/phone, then ask for the password in a popup
  const handleUpdateProfile = (event) => {
    event.preventDefault();
    clearAlerts();

    if (!form.name.trim() || !form.phone.trim()) {
      setError("Please enter your name and phone number.");
      return;
    }

    setModalError("");
    setForm((f) => ({ ...f, password: "" }));
    setShowPasswordModal(true);
  };

  const closePasswordModal = () => {
    if (isSavingProfile) return;
    setShowPasswordModal(false);
    setModalError("");
    setForm((f) => ({ ...f, password: "" }));
  };

  // Step 2: send name + phone + password to the backend
  const handleConfirmSave = async (event) => {
    event.preventDefault();
    setModalError("");

    if (!form.password) {
      setModalError("Enter your password to continue.");
      return;
    }

    const cleanName = form.name.trim();
    const cleanPhone = form.phone.trim();

    try {
      const result = await updateProfile({
        name: cleanName,
        phone: cleanPhone,
        Name: cleanName,
        Phone: cleanPhone,
        password: form.password,
      }).unwrap();

      setShowPasswordModal(false);
      setForm((f) => ({ ...f, password: "" }));
      setMessage(result?.message || "Profile updated successfully.");
      setEditing(false);
      await refetch();
    } catch (err) {
      setModalError(getErrorMessage(err, "Could not update your profile."));
    }
  };

  // Request email change OTP
  const handleRequestEmailOtp = async (event) => {
    event.preventDefault();
    clearAlerts();

    const newEmail = emailForm.newEmail.trim().toLowerCase();

    if (newEmail === user.email.trim().toLowerCase()) {
      setError("Enter an email address different from your current email.");
      return;
    }

    if (!newEmail || !emailForm.password) {
      setError("Enter your new email and current password.");
      return;
    }

    try {
      const result = await updateEmail({
        newEmail,
        password: emailForm.password,
      }).unwrap();

      setOtpSent(true);
      setOtp("");
      setMessage(result?.message || "Verification OTP sent to your new email.");
    } catch (err) {
      showError(err, "Could not send the verification code.");
    }
  };

  // Verify email OTP
  const handleVerifyEmailOtp = async (event) => {
    event.preventDefault();
    clearAlerts();

    if (!/^\d{6}$/.test(otp)) {
      setError("Enter the 6-digit OTP sent to your new email.");
      return;
    }

    try {
      const result = await verifyEmailOtp({ otp }).unwrap();

      setMessage(result?.message || "Email updated successfully.");
      setOtpSent(false);
      setOtp("");
      setEmailForm({ newEmail: "", password: "" });

      await refetch();
    } catch (err) {
      showError(err, "OTP verification failed.");
    }
  };

  // Change password
  const handleChangePassword = async (event) => {
    event.preventDefault();
    clearAlerts();

    if (
      !passwordForm.currentPassword ||
      !passwordForm.newPassword ||
      !passwordForm.confirmPassword
    ) {
      setError("Please fill in all password fields.");
      return;
    }

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setError("New password and confirmation do not match.");
      return;
    }

    if (passwordForm.newPassword.length < 8) {
      setError("Your new password must contain at least 8 characters.");
      return;
    }

    if (passwordForm.currentPassword === passwordForm.newPassword) {
      setError("Your new password must differ from the current password.");
      return;
    }

    try {
      const result = await changePassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      }).unwrap();

      setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setMessage(result?.message || "Password changed successfully.");
    } catch (err) {
      showError(err, "Could not change your password.");
    }
  };

  const formatDate = (date) => {
    if (!date) return "Not available";
    const parsed = new Date(date);
    if (Number.isNaN(parsed.getTime())) return "Not available";
    return parsed.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const startEditing = () => {
    setForm({ name: user.name, phone: String(user.phone ?? ""), password: "" });
    setEditing(true);
    clearAlerts();
  };

  const cancelEditing = () => {
    setEditing(false);
    setForm({ name: user.name, phone: String(user.phone ?? ""), password: "" });
    clearAlerts();
  };

  if (isProfileLoading) {
    return (
      <>
        <style>{styles}</style>
        <ProfileSkeleton />
      </>
    );
  }

  if (profileError && !profileResponse) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center px-4 py-10">
        <div className="w-full max-w-md rounded-[28px] border border-white/80 bg-white/70 p-8 text-center backdrop-blur">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-100 text-red-500">
            <AlertCircle size={26} />
          </span>
          <h2 className="mt-5 text-lg font-medium">Could not load profile</h2>
          <p className="mt-2 text-sm leading-relaxed text-neutral-500">
            {getErrorMessage(profileError, "Please sign in and try again.")}
          </p>
          <button type="button" onClick={() => refetch()} className={`${primaryButton} mt-6`}>
            <RefreshCw size={16} />
            Try again
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="text-neutral-900">
      <style>{styles}</style>

      {/* Toasts */}
      <div className="pointer-events-none fixed inset-x-3 top-4 z-[110] flex flex-col items-end gap-3 sm:inset-x-auto sm:right-6">
        <div className="pointer-events-auto w-full max-w-sm">
          {message && (
            <Toast type="success" text={message} duration={MESSAGE_MS} onClose={() => setMessage("")} />
          )}
        </div>
        <div className="pointer-events-auto w-full max-w-sm">
          {error && <Toast type="error" text={error} duration={ERROR_MS} onClose={() => setError("")} />}
        </div>
      </div>

      {/* Password confirmation modal */}
      {showPasswordModal && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/30 p-4 backdrop-blur-sm"
          onMouseDown={(e) => e.target === e.currentTarget && closePasswordModal()}
        >
          <form
            role="dialog"
            aria-modal="true"
            aria-labelledby="pw-modal-title"
            onSubmit={handleConfirmSave}
            className="w-full max-w-md animate-[modalIn_.2s_ease-out] rounded-[28px] border border-white/80 bg-gradient-to-br from-[#fdeee6] via-white to-[#e8eefc] p-6 shadow-2xl sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-900 text-white">
                  <LockKeyhole size={19} />
                </span>
                <div>
                  <h3 id="pw-modal-title" className="text-lg font-medium">
                    Confirm your password
                  </h3>
                  <p className="mt-0.5 text-sm text-neutral-500">
                    Enter your password to save these changes.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={closePasswordModal}
                aria-label="Close"
                className="rounded-full bg-white/80 p-2 text-neutral-500 transition hover:bg-white hover:text-neutral-800"
              >
                <X size={16} />
              </button>
            </div>

            {/* what will be saved */}
            <dl className="mt-5 space-y-2 rounded-3xl border border-white/80 bg-white/70 p-4 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-neutral-500">Name</dt>
                <dd className="break-words text-right font-medium">{form.name.trim()}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-neutral-500">Phone</dt>
                <dd className="break-words text-right font-medium">{form.phone.trim()}</dd>
              </div>
            </dl>

            {modalError && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2 rounded-2xl border border-red-200 bg-[#fdeceb] px-3 py-2.5 text-sm text-red-700"
              >
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                <p>{modalError}</p>
              </div>
            )}

            <div className="mt-5">
              <PasswordField
                label="Password"
                icon={LockKeyhole}
                autoFocus
                autoComplete="current-password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Enter your password"
              />
            </div>

            <div className="mt-7 flex justify-end gap-3">
              <button
                type="button"
                onClick={closePasswordModal}
                disabled={isSavingProfile}
                className={secondaryButton}
              >
                Cancel
              </button>
              <button type="submit" disabled={isSavingProfile} className={primaryButton}>
                {isSavingProfile ? (
                  <RefreshCw size={16} className="animate-spin" />
                ) : (
                  <CheckCircle2 size={16} />
                )}
                {isSavingProfile ? "Saving..." : "Proceed"}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="mx-auto max-w-6xl space-y-6">
        {isProfileFetching && (
          <div className="flex justify-end">
            <span className="flex items-center gap-2 rounded-full border border-white/80 bg-white/80 px-3 py-1.5 text-xs font-medium text-neutral-600">
              <RefreshCw size={13} className="animate-spin" />
              Syncing
            </span>
          </div>
        )}

        {/* ---------- Profile hero ---------- */}
        <section className="overflow-hidden rounded-[28px] border border-white/80 bg-gradient-to-br from-[#fdeee6] via-[#f6f2fc] to-[#e2ebfc] p-5 sm:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center">
            {/* Identity */}
            <div className="flex items-center gap-5 lg:w-[360px] lg:shrink-0">
              <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-[28px] bg-brand-900 text-3xl font-medium text-white sm:h-28 sm:w-28 sm:text-4xl">
                {initials}
              </div>

              <div className="min-w-0">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1 text-xs font-medium capitalize text-neutral-700">
                  <ShieldCheck size={13} />
                  {user.role}
                </span>
                <h1 className="mt-2 break-words text-3xl font-medium leading-tight tracking-tight">
                  {user.name || "Your name"}
                </h1>
                <p className="mt-1 text-sm text-neutral-500">Support Agent</p>
              </div>
            </div>

            {/* Info tiles */}
            <div className="grid flex-1 gap-3 sm:grid-cols-3">
              <div className="min-w-0 rounded-3xl border border-white/80 bg-white/70 p-4">
                <div className="flex items-center justify-between gap-2">
                  <Mail size={16} className="text-neutral-500" strokeWidth={1.8} />
                  {user.email && (
                    <button
                      type="button"
                      onClick={copyEmail}
                      aria-label="Copy email address"
                      className={`rounded-full p-1.5 text-neutral-400 transition hover:bg-white hover:text-neutral-700 ${focusRing}`}
                    >
                      {copied ? (
                        <Check size={14} className="text-emerald-600" />
                      ) : (
                        <Copy size={14} />
                      )}
                    </button>
                  )}
                </div>
                <p className="mt-2 text-xs text-neutral-400">Email</p>
                <p className="mt-0.5 break-all text-sm font-medium">
                  {user.email || "Not available"}
                </p>
              </div>

              <div className="min-w-0 rounded-3xl border border-white/80 bg-white/70 p-4">
                <Phone size={16} className="text-neutral-500" strokeWidth={1.8} />
                <p className="mt-2 text-xs text-neutral-400">Mobile Phone</p>
                <p className="mt-0.5 text-sm font-medium">{user.phone || "Not added"}</p>
              </div>

              <div className="min-w-0 rounded-3xl border border-white/80 bg-white/70 p-4">
                <CalendarDays size={16} className="text-neutral-500" strokeWidth={1.8} />
                <p className="mt-2 text-xs text-neutral-400">Member since</p>
                <p className="mt-0.5 text-sm font-medium">{formatDate(user.createdAt)}</p>
              </div>
            </div>
          </div>

          {/* Quick actions */}
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => {
                setTab("profile");
                startEditing();
              }}
              className={primaryButton}
            >
              <Pencil size={15} />
              Edit profile
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("security");
                clearAlerts();
              }}
              className={secondaryButton}
            >
              <LockKeyhole size={15} />
              Change password
            </button>
          </div>
        </section>

        {/* ---------- Tabs ---------- */}
        <nav
          role="tablist"
          aria-label="Account sections"
          onKeyDown={onTabKeyDown}
          className="flex flex-wrap gap-2"
        >
          {TABS.map(({ id, label, short, icon: Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                id={`tab-${id}`}
                role="tab"
                type="button"
                aria-selected={active}
                aria-controls={`panel-${id}`}
                tabIndex={active ? 0 : -1}
                onClick={() => {
                  setTab(id);
                  clearAlerts();
                }}
                className={`inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium transition duration-200 ${focusRing} ${
                  active
                    ? "bg-brand-900 text-white"
                    : "border border-white/80 bg-white/70 text-neutral-600 hover:bg-white"
                }`}
              >
                <Icon size={16} className="hidden sm:block" />
                <span className="sm:hidden">{short}</span>
                <span className="hidden sm:inline">{label}</span>
              </button>
            );
          })}
        </nav>

        {/* Personal details */}
        {tab === "profile" && (
          <section
            id="panel-profile"
            role="tabpanel"
            aria-labelledby="tab-profile"
            className={`${panelClass} animate-[panelIn_.25s_ease-out]`}
          >
            <PanelHeading
              title="Personal details"
              description="The name and phone number on your account."
              action={
                !editing &&
                !isImpersonating && (
                  <button type="button" onClick={startEditing} className={secondaryButton}>
                    <Pencil size={15} />
                    Edit profile
                  </button>
                )
              }
            />

            <form onSubmit={handleUpdateProfile}>
              <div className="grid gap-4 sm:grid-cols-2">
                {editing ? (
                  <>
                    <FormField label="Full name" icon={UserRound}>
                      <input
                        name="name"
                        autoComplete="name"
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        required
                        autoFocus
                        maxLength={100}
                        className={`${inputClass} pl-11`}
                        placeholder="Enter your name"
                      />
                    </FormField>

                    <FormField label="Phone number" icon={Phone}>
                      <input
                        name="phone"
                        type="tel"
                        autoComplete="tel"
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        required
                        maxLength={20}
                        className={`${inputClass} pl-11`}
                        placeholder="Enter phone number"
                      />
                    </FormField>
                  </>
                ) : (
                  <>
                    <InfoItem icon={UserRound} label="Full name" value={user.name} />
                    <InfoItem icon={Phone} label="Phone number" value={user.phone} />
                  </>
                )}

                <InfoItem icon={Mail} label="Email address" value={user.email} />
                <InfoItem icon={ShieldCheck} label="Account role" value={user.role} capitalize />
                <InfoItem
                  icon={CalendarDays}
                  label="Member since"
                  value={formatDate(user.createdAt)}
                />
              </div>

              {editing ? (
                <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-black/5 pt-6">
                  <p
                    className={`flex items-center gap-2 text-xs ${
                      isDirty ? "text-orange-700" : "text-neutral-500"
                    }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${
                        isDirty ? "bg-orange-400" : "bg-neutral-300"
                      }`}
                    />
                    {isDirty ? "Unsaved changes" : "No changes yet"}
                  </p>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={cancelEditing}
                      className={secondaryButton}
                      disabled={isSavingProfile}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSavingProfile || !isDirty}
                      className={primaryButton}
                    >
                      <Save size={16} />
                      Save changes
                    </button>
                  </div>
                </div>
              ) : (
                <p className="mt-6 text-xs text-neutral-400">
                  To change your email, open the Email tab.
                </p>
              )}
            </form>
          </section>
        )}

        {/* Change email */}
        {tab === "email" && (
          <section
            id="panel-email"
            role="tabpanel"
            aria-labelledby="tab-email"
            className={`${panelClass} animate-[panelIn_.25s_ease-out]`}
          >
            <PanelHeading
              title="Change email address"
              description="We'll send a one-time password to your new email to confirm it."
            />

            {isImpersonating ? (
              <div className="flex items-start gap-3 rounded-3xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                <AlertCircle size={18} className="mt-0.5 shrink-0 text-amber-700" />
                <span>
                  Email changes are restricted while an Admin is viewing this account in
                  Temporary Agent Access mode.
                </span>
              </div>
            ) : (
              <>

            <Stepper step={otpSent ? 1 : 0} />

            <div className="mb-6 flex items-center gap-3 rounded-3xl border border-white/80 bg-white/70 p-4">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-neutral-600">
                <Mail size={17} />
              </span>
              <div className="min-w-0">
                <p className="text-xs text-neutral-400">Current email</p>
                <p className="truncate text-sm font-medium">{user.email}</p>
              </div>
            </div>

            {!otpSent ? (
              <form onSubmit={handleRequestEmailOtp} className="grid gap-5 sm:grid-cols-2">
                <FormField label="New email address" icon={Mail}>
                  <input
                    type="email"
                    autoComplete="email"
                    required
                    value={emailForm.newEmail}
                    onChange={(e) => setEmailForm({ ...emailForm, newEmail: e.target.value })}
                    className={`${inputClass} pl-11`}
                    placeholder="you@example.com"
                  />
                </FormField>

                <PasswordField
                  label="Current password"
                  icon={LockKeyhole}
                  autoComplete="current-password"
                  required
                  value={emailForm.password}
                  onChange={(e) => setEmailForm({ ...emailForm, password: e.target.value })}
                  placeholder="Confirm your password"
                />

                <div className="sm:col-span-2">
                  <button type="submit" disabled={isRequestingOtp} className={primaryButton}>
                    {isRequestingOtp ? (
                      <RefreshCw size={16} className="animate-spin" />
                    ) : (
                      <Mail size={16} />
                    )}
                    {isRequestingOtp ? "Sending OTP..." : "Send verification OTP"}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleVerifyEmailOtp} className="space-y-6">
                <div className="rounded-3xl bg-[#e3f5e7] p-4 text-sm leading-relaxed text-emerald-900">
                  Enter the 6-digit code sent to{" "}
                  <strong className="break-all font-semibold">{emailForm.newEmail}</strong>.
                </div>

                <div>
                  <label className={labelClass}>6-digit OTP</label>
                  <OtpInput value={otp} onChange={setOtp} />
                  <p className="mt-2 text-xs text-neutral-400">
                    You can paste the whole code into the first box.
                  </p>
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="submit"
                    disabled={isVerifyingOtp || otp.length !== 6}
                    className={primaryButton}
                  >
                    {isVerifyingOtp ? (
                      <RefreshCw size={16} className="animate-spin" />
                    ) : (
                      <CheckCircle2 size={16} />
                    )}
                    {isVerifyingOtp ? "Verifying..." : "Verify and update email"}
                  </button>

                  <button
                    type="button"
                    onClick={handleRequestEmailOtp}
                    disabled={isRequestingOtp}
                    className={secondaryButton}
                  >
                    <RefreshCw size={16} className={isRequestingOtp ? "animate-spin" : ""} />
                    Resend OTP
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setOtpSent(false);
                      setOtp("");
                      clearAlerts();
                    }}
                    className={`rounded-full px-4 py-3 text-sm font-medium text-neutral-500 transition hover:bg-white/80 hover:text-neutral-800 ${focusRing}`}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
              </>
            )}
          </section>
        )}

        {/* Change password */}
        {tab === "security" && (
          <section
            id="panel-security"
            role="tabpanel"
            aria-labelledby="tab-security"
            className={`${panelClass} animate-[panelIn_.25s_ease-out]`}
          >
            <PanelHeading
              title="Change password"
              description="Use at least 8 characters, and a password you don't use elsewhere."
            />

            {isImpersonating ? (
              <div className="flex items-start gap-3 rounded-3xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                <AlertCircle size={18} className="mt-0.5 shrink-0 text-amber-700" />
                <span>
                  Password and security changes are disabled during Temporary Agent Access
                  impersonation mode.
                </span>
              </div>
            ) : (
            <form onSubmit={handleChangePassword}>
              <div className="grid gap-5 sm:grid-cols-2">
                <PasswordField
                  label="Current password"
                  icon={LockKeyhole}
                  className="sm:col-span-2"
                  autoComplete="current-password"
                  required
                  value={passwordForm.currentPassword}
                  onChange={(e) =>
                    setPasswordForm({ ...passwordForm, currentPassword: e.target.value })
                  }
                  placeholder="Current password"
                />

                <PasswordField
                  label="New password"
                  icon={KeyRound}
                  autoComplete="new-password"
                  minLength={8}
                  required
                  value={passwordForm.newPassword}
                  onChange={(e) =>
                    setPasswordForm({ ...passwordForm, newPassword: e.target.value })
                  }
                  placeholder="At least 8 characters"
                />

                <PasswordField
                  label="Confirm new password"
                  icon={KeyRound}
                  autoComplete="new-password"
                  minLength={8}
                  required
                  value={passwordForm.confirmPassword}
                  onChange={(e) =>
                    setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })
                  }
                  placeholder="Repeat new password"
                />

                <PasswordStrength
                  password={passwordForm.newPassword}
                  confirm={passwordForm.confirmPassword}
                />
              </div>

              <div className="mt-8 flex justify-end border-t border-black/5 pt-6">
                <button type="submit" disabled={isChangingPassword} className={primaryButton}>
                  {isChangingPassword ? (
                    <RefreshCw size={16} className="animate-spin" />
                  ) : (
                    <KeyRound size={16} />
                  )}
                  {isChangingPassword ? "Updating..." : "Update password"}
                </button>
              </div>
            </form>
            )}
          </section>
        )}

        <footer className="pb-2 text-center text-xs text-neutral-400">
          BitMax Support System. Keep your account information up to date.
        </footer>
      </div>
    </main>
  );
}