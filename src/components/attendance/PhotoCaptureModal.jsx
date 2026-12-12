import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, RefreshCw, CheckCircle2, AlertTriangle, ShieldAlert, X } from "lucide-react";

export default function PhotoCaptureModal({
  open,
  mode = "CHECK_IN", // CHECK_IN | CHECK_OUT
  retentionHours = 24,
  submitting = false,
  onConfirm,
  onClose,
}) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const [cameraError, setCameraError] = useState("");
  const [cameraReady, setCameraReady] = useState(false);
  const [capturedDataUrl, setCapturedDataUrl] = useState("");
  const [submitError, setSubmitError] = useState("");

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        try {
          track.stop();
        } catch {
          /* ignore */
        }
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const startCamera = useCallback(async () => {
    stopCamera();

    if (!navigator?.mediaDevices?.getUserMedia) {
      setCameraError(
        "Camera access is not supported in this browser. Please use a modern browser with HTTPS or localhost."
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 960 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraError("");
      setCameraReady(true);
    } catch (err) {
      setCameraReady(false);
      if (err?.name === "NotAllowedError" || err?.name === "PermissionDeniedError") {
        setCameraError(
          "Camera permission was denied. Please allow camera access in your browser settings to verify attendance."
        );
      } else if (err?.name === "NotFoundError" || err?.name === "DevicesNotFoundError") {
        setCameraError(
          "No camera device was detected. Connect a webcam or camera to complete attendance verification."
        );
      } else {
        setCameraError(err?.message || "Unable to access camera.");
      }
    }
  }, [stopCamera]);

  useEffect(() => {
    if (!open) {
      stopCamera();
      return undefined;
    }

    if (!capturedDataUrl) {
      startCamera();
    }

    return () => {
      stopCamera();
    };
  }, [open, capturedDataUrl, startCamera, stopCamera]);

  const handleCapture = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) {
      setCameraError("Camera preview is not ready yet. Wait a second and try again.");
      return;
    }

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const dataUrl = canvas.toDataURL("image/jpeg", 0.86);
    setCapturedDataUrl(dataUrl);
    stopCamera();
  };

  const handleRetake = () => {
    setCapturedDataUrl("");
    setCameraReady(false);
    setCameraError("");
    setSubmitError("");
  };

  const handleConfirm = async () => {
    if (!capturedDataUrl) {
      setSubmitError("Capture a photo before confirming.");
      return;
    }
    setSubmitError("");
    try {
      await onConfirm(capturedDataUrl);
      stopCamera();
      setCapturedDataUrl("");
    } catch (err) {
      setSubmitError(
        err?.data?.message || err?.message || "Photo upload failed. Attendance was not updated."
      );
    }
  };

  if (!open) return null;

  const isCheckOut = mode === "CHECK_OUT";
  const title = isCheckOut ? "Check-Out Photo Verification" : "Check-In Photo Verification";
  const actionLabel = isCheckOut ? "Confirm Check-Out" : "Confirm Check-In";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
    >
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700">
              <Camera size={19} />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900 sm:text-lg">
                {title}
              </h2>
              <p className="text-xs text-slate-500">
                Live camera photo is mandatory to complete {isCheckOut ? "check-out" : "check-in"}.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </div>

        {/* Privacy notice */}
        <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-sky-200/80 bg-sky-50/70 px-3.5 py-2.5 text-xs text-sky-900">
          <ShieldAlert size={16} className="mt-0.5 shrink-0 text-sky-700" />
          <p>
            Photos are captured explicitly for attendance verification in private temporary
            storage and are <strong>automatically deleted after {retentionHours} hour(s)</strong>.
          </p>
        </div>

        {/* Camera Stage */}
        <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-slate-950">
          {cameraError ? (
            <div className="flex min-h-[260px] flex-col items-center justify-center p-6 text-center text-white">
              <AlertTriangle size={30} className="text-amber-400" />
              <p className="mt-3 text-sm font-semibold">Camera Unavailable</p>
              <p className="mt-1 max-w-sm text-xs leading-5 text-slate-300">
                {cameraError}
              </p>
              <button
                type="button"
                onClick={startCamera}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-slate-900 hover:bg-slate-100"
              >
                <RefreshCw size={13} />
                Retry Camera
              </button>
            </div>
          ) : capturedDataUrl ? (
            <img
              src={capturedDataUrl}
              alt="Captured attendance preview"
              className="aspect-video w-full object-cover"
            />
          ) : (
            <div className="relative aspect-video w-full">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="h-full w-full -scale-x-100 object-cover"
              />
              {!cameraReady && (
                <div className="absolute inset-0 flex items-center justify-center bg-slate-950/70 text-xs text-white">
                  Starting camera...
                </div>
              )}
            </div>
          )}
        </div>

        {submitError && (
          <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700">
            {submitError}
          </div>
        )}

        {/* Controls */}
        <div className="mt-5 flex flex-wrap justify-end gap-2.5">
          <button
            type="button"
            disabled={submitting}
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            Cancel
          </button>

          {!capturedDataUrl ? (
            <button
              type="button"
              disabled={Boolean(cameraError) || !cameraReady}
              onClick={handleCapture}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-900 px-5 py-2.5 text-xs font-semibold text-white hover:brightness-110 disabled:opacity-50"
            >
              <Camera size={15} />
              Capture Photo
            </button>
          ) : (
            <>
              <button
                type="button"
                disabled={submitting}
                onClick={handleRetake}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                <RefreshCw size={14} />
                Retake
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirm}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                <CheckCircle2 size={15} />
                {submitting ? "Uploading..." : actionLabel}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
