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
  Crown,
  Eye,
  EyeOff,
  BadgeCheck,
  Check,
  Circle,
} from "lucide-react";

import {
  useGetProfileQuery,
  useUpdateProfileMutation,
  useUpdateEmailMutation,
  useVerifyEmailOtpMutation,
  useChangePasswordMutation,
} from "../../services/RTK/userApi";

/* ---------- Normalize API response ---------- */
const normalizeUser = (payload) => {
  const raw = payload?.user || payload?.data?.user || payload?.data || payload || {};

  return {
    id: raw._id || raw.id || "",
    name: raw.Name ?? raw.name ?? "",
    email: raw.Email ?? raw.email ?? "",
    phone: raw.Phone ?? raw.phone ?? "",
    role: raw.Role ?? raw.role ?? "admin",
    status: raw.Status ?? raw.status ?? true,
    isVerified:
      raw.IsVerified ?? raw.isVerified ?? raw.EmailVerified ?? raw.emailVerified ?? false,
    createdAt: raw.createdAt || raw.created_at || "",
  };
};

const getErrorMessage = (error, fallback) =>
  error?.data?.message || error?.data?.error || error?.error || error?.message || fallback;

/* ---------- Design tokens ---------- */
const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 placeholder:text-slate-400 outline-none transition duration-200 hover:border-slate-300 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";

const labelClass = "mb-1.5 block text-[13px] font-medium text-slate-600";

const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-emerald-900/10 transition duration-200 hover:bg-emerald-800 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100";

const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition duration-200 hover:border-slate-300 hover:bg-slate-50 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100";

const panelClass =
  "rounded-3xl border border-slate-200/80 bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-12px_rgba(15,23,42,0.08)] sm:p-8";

/* ---------- Small building blocks ---------- */
function FormField({ label, icon: Icon, hint, className = "", children }) {
  return (
    <div className={className}>
      <label className={labelClass}>{label}</label>
      <div className="relative">
        {Icon && (
          <Icon
            size={16}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
        )}
        {children}
      </div>
      {hint && <p className="mt-1.5 text-xs text-slate-400">{hint}</p>}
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
        className={`${inputClass} ${icon ? "pl-10" : ""} pr-11`}
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? "Hide password" : "Show password"}
        className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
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
        <h2 className="text-lg font-semibold tracking-tight text-slate-900">{title}</h2>
        <p className="mt-1 max-w-md text-sm leading-relaxed text-slate-500">{description}</p>
      </div>
      {action}
    </div>
  );
}

function InfoItem({ icon: Icon, label, value, capitalize = false, className = "" }) {
  return (
    <div className={`rounded-2xl bg-slate-50/80 p-4 ${className}`}>
      <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
        <Icon size={14} className="text-emerald-700" />
        {label}
      </div>
      <p className={`mt-1.5 break-words text-sm font-semibold text-slate-900 ${capitalize ? "capitalize" : ""}`}>
        {value || "Not added"}
      </p>
    </div>
  );
}

function OtpInput({ value, onChange }) {
  const refs = useRef([]);
  const digits = Array.from({ length: 6 }, (_, i) => value[i] || "");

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
    <div className="flex gap-2.5 sm:gap-3" onPaste={handlePaste}>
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
          className={`h-14 w-11 rounded-xl border bg-white text-center text-xl font-semibold text-slate-900 outline-none transition duration-200 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10 sm:w-12 ${
            d ? "border-emerald-600/60 bg-emerald-50/50" : "border-slate-200"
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
    { text: "Too weak", bar: "bg-red-500", color: "text-red-600" },
    { text: "Weak", bar: "bg-red-500", color: "text-red-600" },
    { text: "Fair", bar: "bg-amber-500", color: "text-amber-600" },
    { text: "Good", bar: "bg-emerald-500", color: "text-emerald-600" },
    { text: "Strong", bar: "bg-emerald-600", color: "text-emerald-700" },
  ];
  const level = levels[score];

  if (!password) return null;

  return (
    <div className="rounded-2xl bg-slate-50/80 p-4 sm:col-span-2">
      <div className="flex items-center gap-3">
        <div className="flex flex-1 gap-1.5">
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
                i < score ? level.bar : "bg-slate-200"
              }`}
            />
          ))}
        </div>
        <span className={`text-xs font-semibold ${level.color}`}>{level.text}</span>
      </div>

      <ul className="mt-3 grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
        {rules.map((r) => (
          <li
            key={r.label}
            className={`flex items-center gap-2 text-xs ${r.ok ? "text-emerald-700" : "text-slate-500"}`}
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

function Toast({ type, text, onClose }) {
  const isError = type === "error";
  return (
    <div
      role={isError ? "alert" : "status"}
      className={`flex w-full max-w-sm items-start gap-3 rounded-2xl border bg-white p-4 shadow-xl shadow-slate-900/10 animate-[toastIn_.25s_ease-out] ${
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
      <p className="flex-1 text-sm leading-relaxed text-slate-700">{text}</p>
      <button
        type="button"
        onClick={onClose}
        aria-label="Dismiss"
        className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
      >
        <X size={16} />
      </button>
    </div>
  );
}

function ProfileSkeleton() {
  return (
    <main className="min-h-screen bg-slate-50 px-3 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl animate-pulse">
        <div className="mb-8 h-8 w-56 rounded-lg bg-slate-200" />
        <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
          <div className="h-[460px] rounded-3xl bg-slate-200/70" />
          <div className="space-y-5">
            <div className="h-12 w-full max-w-md rounded-xl bg-slate-200/70" />
            <div className="h-[380px] rounded-3xl bg-slate-200/70" />
          </div>
        </div>
      </div>
    </main>
  );
}

const TABS = [
  { id: "profile", label: "Personal details", icon: UserRound },
  { id: "email", label: "Email", icon: Mail },
  { id: "security", label: "Security", icon: LockKeyhole },
];

/* ---------- Page ---------- */
export default function AdminProfile() {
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

  const [form, setForm] = useState({ name: "", phone: "", password: "" });
  const [emailForm, setEmailForm] = useState({ newEmail: "", password: "" });
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [resendIn, setResendIn] = useState(0);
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
    const t = setTimeout(() => setMessage(""), 5000);
    return () => clearTimeout(t);
  }, [message]);

  useEffect(() => {
    if (!error) return;
    const t = setTimeout(() => setError(""), 7000);
    return () => clearTimeout(t);
  }, [error]);

  /* resend cooldown */
  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  /* close modal with Escape */
  useEffect(() => {
    if (!showPasswordModal) return;
    const onKey = (e) => e.key === "Escape" && !isSavingProfile && closePasswordModal();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showPasswordModal, isSavingProfile]);

  const initials = (user.name || "Admin")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  const isActive = user.status === true || String(user.status).toLowerCase() === "active";
  const isVerified = user.isVerified === true || String(user.isVerified).toLowerCase() === "true";

  const clearAlerts = () => {
    setMessage("");
    setError("");
  };

  const showError = (err, fallback) => setError(getErrorMessage(err, fallback));

  const formatDate = (date) => {
    if (!date) return "Not available";
    const parsed = new Date(date);
    if (Number.isNaN(parsed.getTime())) return "Not available";
    return parsed.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  };

  /* ---------- Update Profile ---------- */
  const handleUpdateProfile = (event) => {
    event.preventDefault();
    clearAlerts();

    if (!form.name.trim() || !form.phone.trim()) {
      setError("Please enter your name and phone number.");
      return;
    }

    setModalError("");
    setForm((prev) => ({ ...prev, password: "" }));
    setShowPasswordModal(true);
  };

  const closePasswordModal = () => {
    if (isSavingProfile) return;
    setShowPasswordModal(false);
    setModalError("");
    setForm((prev) => ({ ...prev, password: "" }));
  };

  const handleConfirmSave = async (event) => {
    event.preventDefault();
    setModalError("");

    if (!form.password) {
      setModalError("Enter your current password to continue.");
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
      setForm((prev) => ({ ...prev, password: "" }));
      setMessage(result?.message || "Admin profile updated successfully.");
      setEditing(false);

      await refetch();
    } catch (err) {
      setModalError(getErrorMessage(err, "Could not update admin profile."));
    }
  };

  /* ---------- Change Email ---------- */
  const handleRequestEmailOtp = async (event) => {
    event.preventDefault();
    clearAlerts();

    const newEmail = emailForm.newEmail.trim().toLowerCase();

    if (newEmail === user.email.trim().toLowerCase()) {
      setError("Enter an email different from your current email.");
      return;
    }

    if (!newEmail || !emailForm.password) {
      setError("Enter your new email and current password.");
      return;
    }

    try {
      const result = await updateEmail({ newEmail, password: emailForm.password }).unwrap();

      setOtpSent(true);
      setOtp("");
      setResendIn(30);
      setMessage(result?.message || "Verification OTP sent to your new email.");
    } catch (err) {
      showError(err, "Could not send verification OTP.");
    }
  };

  const handleVerifyEmailOtp = async (event) => {
    event.preventDefault();
    clearAlerts();

    if (!/^\d{6}$/.test(otp)) {
      setError("Enter the 6-digit verification OTP.");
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

  /* ---------- Change Password ---------- */
  const handleChangePassword = async (event) => {
    event.preventDefault();
    clearAlerts();

    const { currentPassword, newPassword, confirmPassword } = passwordForm;

    if (!currentPassword || !newPassword || !confirmPassword) {
      setError("Please fill in all password fields.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("New password and confirmation do not match.");
      return;
    }

    if (newPassword.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (currentPassword === newPassword) {
      setError("New password must differ from the current password.");
      return;
    }

    try {
      const result = await changePassword({ currentPassword, newPassword }).unwrap();

      setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setMessage(result?.message || "Password changed successfully.");
    } catch (err) {
      showError(err, "Could not change password.");
    }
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

  /* ---------- Loading ---------- */
  if (isProfileLoading) return <ProfileSkeleton />;

  /* ---------- Error ---------- */
  if (profileError && !profileResponse) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-slate-50 px-4 py-10">
        <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
            <AlertCircle size={26} />
          </span>
          <h2 className="mt-5 text-lg font-semibold text-slate-900">Could not load your profile</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-500">
            {getErrorMessage(profileError, "Please check your connection and try again.")}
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
    <main className="min-h-screen bg-slate-50 px-3 py-8 text-slate-800 sm:px-6 lg:px-8">
      <style>{`
        @keyframes toastIn { from { opacity: 0; transform: translateY(-8px) } to { opacity: 1; transform: none } }
        @keyframes modalIn { from { opacity: 0; transform: translateY(10px) scale(.98) } to { opacity: 1; transform: none } }
        @media (prefers-reduced-motion: reduce) { * { animation: none !important; transition: none !important; } }
      `}</style>

      {/* Toasts */}
      <div className="pointer-events-none fixed inset-x-3 top-4 z-[110] flex flex-col items-end gap-3 sm:inset-x-auto sm:right-6">
        <div className="pointer-events-auto w-full max-w-sm">
          {message && <Toast type="success" text={message} onClose={() => setMessage("")} />}
        </div>
        <div className="pointer-events-auto w-full max-w-sm">
          {error && <Toast type="error" text={error} onClose={() => setError("")} />}
        </div>
      </div>

      <div className="mx-auto max-w-6xl">
        {/* Page Header */}
        <header className="mb-8 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
              Admin profile
            </h1>
            <p className="mt-1.5 text-sm text-slate-500">
              Manage your account details, email and password.
            </p>
          </div>

          {isProfileFetching && (
            <span className="flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-xs font-medium text-emerald-700 shadow-sm ring-1 ring-slate-200">
              <RefreshCw size={13} className="animate-spin" />
              Syncing
            </span>
          )}
        </header>

        <div className="grid items-start gap-6 lg:grid-cols-[340px_1fr]">
          {/* Identity Card */}
          <aside className="lg:sticky lg:top-6">
            <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-12px_rgba(15,23,42,0.1)]">
              <div
                className="relative h-32 bg-emerald-900"
                style={{
                  backgroundImage:
                    "radial-gradient(circle at 20% 20%, color-mix(in srgb, var(--brand-400) 35%, transparent), transparent 45%), radial-gradient(circle at 85% 80%, color-mix(in srgb, var(--brand-500) 30%, transparent), transparent 40%), linear-gradient(135deg, var(--brand-900), var(--brand-700))",
                }}
              >
                <span className="absolute right-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold capitalize text-white backdrop-blur">
                  <Crown size={13} />
                  {user.role}
                </span>
              </div>

              <div className="px-6 pb-7">
                <div className="relative -mt-12 w-fit">
                  <div className="flex h-24 w-24 items-center justify-center rounded-full bg-emerald-700 text-3xl font-semibold text-white ring-4 ring-white shadow-lg shadow-emerald-900/20">
                    {initials}
                  </div>
                  <span
                    title={isActive ? "Active" : "Inactive"}
                    className={`absolute bottom-1 right-1 h-5 w-5 rounded-full ring-4 ring-white ${
                      isActive ? "bg-emerald-500" : "bg-slate-400"
                    }`}
                  />
                </div>

                <h2 className="mt-4 break-words text-xl font-semibold tracking-tight text-slate-900">
                  {user.name || "Admin"}
                </h2>
                <p className="mt-0.5 break-all text-sm text-slate-500">
                  {user.email || "Email not available"}
                </p>

                <div className="mt-5 flex flex-wrap gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
                      isActive ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        isActive ? "bg-emerald-500" : "bg-slate-400"
                      }`}
                    />
                    {isActive ? "Active account" : "Inactive account"}
                  </span>

                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
                      isVerified ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    {isVerified ? <BadgeCheck size={13} /> : <AlertCircle size={13} />}
                    {isVerified ? "Email verified" : "Email not verified"}
                  </span>
                </div>

                <dl className="mt-6 divide-y divide-slate-100 border-t border-slate-100 text-sm">
                  <div className="flex items-center justify-between gap-3 py-3.5">
                    <dt className="text-slate-500">Phone</dt>
                    <dd className="font-medium text-slate-900">{user.phone || "Not added"}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 pt-3.5">
                    <dt className="text-slate-500">Member since</dt>
                    <dd className="font-medium text-slate-900">{formatDate(user.createdAt)}</dd>
                  </div>
                </dl>
              </div>
            </div>
          </aside>

          {/* Main Content */}
          <div className="min-w-0">
            {/* Tabs */}
            <nav
              role="tablist"
              aria-label="Admin account sections"
              className="mb-5 inline-flex max-w-full gap-1 overflow-x-auto rounded-2xl bg-slate-200/60 p-1"
            >
              {TABS.map(({ id, label, icon: Icon }) => {
                const active = tab === id;
                return (
                  <button
                    key={id}
                    role="tab"
                    type="button"
                    aria-selected={active}
                    onClick={() => {
                      setTab(id);
                      clearAlerts();
                    }}
                    className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 ${
                      active
                        ? "bg-white text-emerald-800 shadow-sm"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <Icon size={16} />
                    {label}
                  </button>
                );
              })}
            </nav>

            {/* Personal Details */}
            {tab === "profile" && (
              <section className={panelClass}>
                <PanelHeading
                  title="Personal details"
                  description="Your name and phone number are shown across the admin panel."
                  action={
                    !editing && (
                      <button type="button" onClick={startEditing} className={secondaryButton}>
                        <Pencil size={15} />
                        Edit details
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
                            value={form.name}
                            onChange={(e) => setForm({ ...form, name: e.target.value })}
                            required
                            autoFocus
                            maxLength={100}
                            className={`${inputClass} pl-10`}
                            placeholder="Enter your name"
                          />
                        </FormField>

                        <FormField label="Phone number" icon={Phone}>
                          <input
                            type="tel"
                            value={form.phone}
                            onChange={(e) => setForm({ ...form, phone: e.target.value })}
                            required
                            maxLength={20}
                            className={`${inputClass} pl-10`}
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
                    <InfoItem icon={ShieldCheck} label="Role" value={user.role} capitalize />
                    <InfoItem
                      icon={BadgeCheck}
                      label="Account status"
                      value={isActive ? "Active" : "Inactive"}
                    />
                    <InfoItem
                      icon={CalendarDays}
                      label="Account created"
                      value={formatDate(user.createdAt)}
                    />
                  </div>

                  {editing ? (
                    <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-6">
                      <p className="text-xs text-slate-500">
                        You will confirm with your password before changes are saved.
                      </p>
                      <div className="flex gap-3">
                        <button
                          type="button"
                          onClick={cancelEditing}
                          disabled={isSavingProfile}
                          className={secondaryButton}
                        >
                          Cancel
                        </button>
                        <button type="submit" disabled={isSavingProfile} className={primaryButton}>
                          <Save size={16} />
                          Save changes
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-6 text-xs text-slate-400">
                      To change your email, open the Email tab.
                    </p>
                  )}
                </form>
              </section>
            )}

            {/* Email Settings */}
            {tab === "email" && (
              <section className={panelClass}>
                <PanelHeading
                  title="Change email address"
                  description="We will send a 6-digit code to your new email to confirm it is yours."
                />

                <div className="mb-6 flex items-center gap-3 rounded-2xl bg-slate-50/80 p-4">
                  <span className="rounded-xl bg-white p-2.5 text-emerald-700 shadow-sm ring-1 ring-slate-200">
                    <Mail size={18} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500">Current email</p>
                    <p className="truncate text-sm font-semibold text-slate-900">{user.email}</p>
                  </div>
                </div>

                {!otpSent ? (
                  <form onSubmit={handleRequestEmailOtp} className="grid gap-5 sm:grid-cols-2">
                    <FormField label="New email address" icon={Mail}>
                      <input
                        type="email"
                        required
                        value={emailForm.newEmail}
                        onChange={(e) => setEmailForm({ ...emailForm, newEmail: e.target.value })}
                        className={`${inputClass} pl-10`}
                        placeholder="admin@example.com"
                      />
                    </FormField>

                    <PasswordField
                      label="Current password"
                      icon={LockKeyhole}
                      required
                      autoComplete="current-password"
                      value={emailForm.password}
                      onChange={(e) => setEmailForm({ ...emailForm, password: e.target.value })}
                      placeholder="Enter current password"
                    />

                    <div className="sm:col-span-2">
                      <button type="submit" disabled={isRequestingOtp} className={primaryButton}>
                        {isRequestingOtp ? (
                          <RefreshCw size={16} className="animate-spin" />
                        ) : (
                          <Mail size={16} />
                        )}
                        {isRequestingOtp ? "Sending code..." : "Send verification code"}
                      </button>
                    </div>
                  </form>
                ) : (
                  <form onSubmit={handleVerifyEmailOtp} className="space-y-6">
                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 text-sm leading-relaxed text-emerald-900">
                      Code sent to{" "}
                      <strong className="break-all font-semibold">{emailForm.newEmail}</strong>.
                      It may take a minute to arrive.
                    </div>

                    <div>
                      <label className={labelClass}>Verification code</label>
                      <OtpInput value={otp} onChange={setOtp} />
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
                        disabled={isRequestingOtp || resendIn > 0}
                        className={secondaryButton}
                      >
                        <RefreshCw size={16} className={isRequestingOtp ? "animate-spin" : ""} />
                        {resendIn > 0 ? `Resend in ${resendIn}s` : "Resend code"}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setOtpSent(false);
                          setOtp("");
                          clearAlerts();
                        }}
                        className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
                      >
                        Use a different email
                      </button>
                    </div>
                  </form>
                )}
              </section>
            )}

            {/* Security */}
            {tab === "security" && (
              <section className={panelClass}>
                <PanelHeading
                  title="Change password"
                  description="Choose a password you do not use anywhere else. You will stay signed in on this device."
                />

                <form onSubmit={handleChangePassword}>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <PasswordField
                      label="Current password"
                      icon={LockKeyhole}
                      className="sm:col-span-2"
                      required
                      autoComplete="current-password"
                      value={passwordForm.currentPassword}
                      onChange={(e) =>
                        setPasswordForm({ ...passwordForm, currentPassword: e.target.value })
                      }
                      placeholder="Enter current password"
                    />

                    <PasswordField
                      label="New password"
                      icon={KeyRound}
                      minLength={8}
                      required
                      autoComplete="new-password"
                      value={passwordForm.newPassword}
                      onChange={(e) =>
                        setPasswordForm({ ...passwordForm, newPassword: e.target.value })
                      }
                      placeholder="At least 8 characters"
                    />

                    <PasswordField
                      label="Confirm new password"
                      icon={KeyRound}
                      minLength={8}
                      required
                      autoComplete="new-password"
                      value={passwordForm.confirmPassword}
                      onChange={(e) =>
                        setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })
                      }
                      placeholder="Re-enter new password"
                    />

                    <PasswordStrength
                      password={passwordForm.newPassword}
                      confirm={passwordForm.confirmPassword}
                    />
                  </div>

                  <div className="mt-8 flex justify-end border-t border-slate-100 pt-6">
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
              </section>
            )}
          </div>
        </div>

        <footer className="mt-10 pb-4 text-center text-xs text-slate-400">
          Email Support System · Administrator account
        </footer>
      </div>

      {/* Password Confirmation Modal */}
      {showPasswordModal && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
          onMouseDown={(e) => e.target === e.currentTarget && closePasswordModal()}
        >
          <form
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-password-title"
            onSubmit={handleConfirmSave}
            className="w-full max-w-md animate-[modalIn_.2s_ease-out] rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700">
                  <LockKeyhole size={20} />
                </span>
                <div>
                  <h3 id="admin-password-title" className="text-lg font-semibold text-slate-900">
                    Confirm it is you
                  </h3>
                  <p className="mt-0.5 text-sm text-slate-500">
                    Enter your password to save these changes.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={closePasswordModal}
                aria-label="Close"
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={18} />
              </button>
            </div>

            {modalError && (
              <div
                role="alert"
                className="mt-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700"
              >
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                <p>{modalError}</p>
              </div>
            )}

            <div className="mt-5">
              <PasswordField
                label="Current password"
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
                {isSavingProfile ? "Saving..." : "Confirm and save"}
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}