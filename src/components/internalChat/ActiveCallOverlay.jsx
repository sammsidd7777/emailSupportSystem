import { useEffect, useRef, useState } from "react";
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  MonitorUp,
  MonitorOff,
  PhoneOff,
  Maximize2,
  Minimize2,
  Users,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";

function VideoTile({
  stream,
  name,
  avatar,
  muted = false,
  isSelf = false,
  audioEnabled = true,
  videoEnabled = true,
  screenSharing = false,
  connectionState = "connected",
  isActiveSpeaker = false,
}) {
  const videoRef = useRef(null);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    el.srcObject = stream || null;
  }, [stream]);

  const initials = String(name || "A")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();

  return (
    <div
      className={`relative flex aspect-video min-h-[180px] w-full items-center justify-center overflow-hidden rounded-2xl bg-slate-900 transition ${
        isActiveSpeaker
          ? "ring-2 ring-emerald-400 shadow-lg shadow-emerald-500/20"
          : "ring-1 ring-white/10"
      }`}
    >
      {stream && (videoEnabled || screenSharing) ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted={muted || isSelf}
          className={`h-full w-full ${
            screenSharing ? "object-contain bg-black" : "object-cover"
          } ${isSelf && !screenSharing ? "-scale-x-100" : ""}`}
        />
      ) : (
        <>
          {stream && (
            <audio
              ref={videoRef}
              autoPlay
              playsInline
              muted={muted || isSelf}
              className="hidden"
            />
          )}
          <div className="flex flex-col items-center gap-2 text-center">
            <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-indigo-600 text-lg font-semibold text-white ring-2 ring-white/20">
              {avatar ? (
                <img src={avatar} alt={name} className="h-full w-full object-cover" />
              ) : (
                initials
              )}
            </div>
            <p className="text-xs font-medium text-slate-300">
              {videoEnabled ? "Audio connected" : "Camera off"}
            </p>
          </div>
        </>
      )}

      {/* Bottom overlay info */}
      <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-gradient-to-t from-black/75 via-black/35 to-transparent px-3 py-2 text-xs text-white">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="truncate font-medium">
            {name} {isSelf ? "(You)" : ""}
          </span>
          {screenSharing && (
            <span className="rounded bg-indigo-500/80 px-1.5 py-0.5 text-[10px] font-semibold">
              Screen
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {!isSelf && connectionState !== "connected" && (
            <span className="rounded bg-amber-500/80 px-1.5 py-0.5 text-[10px] capitalize">
              {connectionState}
            </span>
          )}
          <span
            className={`flex h-6 w-6 items-center justify-center rounded-full ${
              audioEnabled ? "bg-white/15" : "bg-rose-600"
            }`}
          >
            {audioEnabled ? <Mic size={12} /> : <MicOff size={12} />}
          </span>
        </div>
      </div>
    </div>
  );
}

function formatDuration(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export default function ActiveCallOverlay({
  activeCall,
  currentUser,
  localStream,
  remotePeers,
  mediaState,
  peerStates,
  activeSpeakerId,
  networkStatus,
  durationSeconds,
  onToggleAudio,
  onToggleVideo,
  onToggleScreenShare,
  onEndCall,
}) {
  const containerRef = useRef(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showParticipants, setShowParticipants] = useState(false);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  if (!activeCall) return null;

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && containerRef.current) {
        await containerRef.current.requestFullscreen();
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      /* ignore fullscreen restrictions */
    }
  };

  const remoteList = Object.values(remotePeers || {});
  const totalTiles = 1 + remoteList.length;

  const gridClass =
    totalTiles <= 1
      ? "grid-cols-1 max-w-2xl mx-auto"
      : totalTiles === 2
        ? "grid-cols-1 md:grid-cols-2"
        : totalTiles <= 4
          ? "grid-cols-1 sm:grid-cols-2"
          : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3";

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-50 flex flex-col bg-slate-950 text-white"
    >
      {/* Top Bar */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-slate-900/80 px-4 py-3 sm:px-6">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-400" />
            <h2 className="truncate text-sm font-semibold sm:text-base">
              {activeCall.conversationName || "Internal Call"}
            </h2>
            <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium">
              {activeCall.isGroupCall ? "Group" : "1-on-1"} · {activeCall.callType}
            </span>
          </div>
          <p className="mt-0.5 text-xs tabular-nums text-slate-400">
            Duration {formatDuration(durationSeconds)} · {totalTiles}{" "}
            {totalTiles === 1 ? "participant" : "participants"}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
              networkStatus === "connected"
                ? "bg-emerald-500/15 text-emerald-300"
                : networkStatus === "reconnecting" || networkStatus === "failed"
                  ? "bg-amber-500/20 text-amber-300"
                  : "bg-white/10 text-slate-300"
            }`}
          >
            {networkStatus === "failed" ? <WifiOff size={13} /> : <Wifi size={13} />}
            <span className="capitalize">{networkStatus || "connecting"}</span>
          </span>

          {activeCall.isGroupCall && (
            <button
              type="button"
              onClick={() => setShowParticipants((p) => !p)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-white/15"
            >
              <Users size={14} />
              <span>{totalTiles}</span>
            </button>
          )}

          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-white transition hover:bg-white/15"
          >
            {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
          </button>
        </div>
      </header>

      {/* Main video stage + optional participants drawer */}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className={`grid gap-4 ${gridClass}`}>
            {remoteList.map((peer) => (
              <VideoTile
                key={peer.userId}
                stream={peer.stream}
                name={peer.Name || "Agent"}
                avatar={peer.Avatar}
                audioEnabled={peerStates[peer.userId]?.audioEnabled ?? true}
                videoEnabled={
                  peerStates[peer.userId]?.videoEnabled ??
                  activeCall.callType === "VIDEO"
                }
                screenSharing={Boolean(peerStates[peer.userId]?.screenSharing)}
                connectionState={peerStates[peer.userId]?.connectionState || "connecting"}
                isActiveSpeaker={activeSpeakerId === peer.userId}
              />
            ))}

            <VideoTile
              stream={localStream}
              name={currentUser?.Name || "You"}
              avatar={currentUser?.Avatar}
              muted
              isSelf
              audioEnabled={mediaState.audioEnabled}
              videoEnabled={mediaState.videoEnabled}
              screenSharing={mediaState.screenSharing}
              connectionState="connected"
              isActiveSpeaker={activeSpeakerId === String(currentUser?._id)}
            />
          </div>

          {remoteList.length === 0 && (
            <p className="mt-6 text-center text-sm text-slate-400">
              Waiting for other participants to join...
            </p>
          )}
        </div>

        {showParticipants && (
          <aside className="w-64 shrink-0 border-l border-white/10 bg-slate-900 p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Participants</h3>
              <button
                type="button"
                onClick={() => setShowParticipants(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X size={15} />
              </button>
            </div>
            <ul className="mt-3 space-y-2 text-xs">
              <li className="flex items-center justify-between rounded-xl bg-white/5 px-3 py-2">
                <span className="truncate font-medium">
                  {currentUser?.Name} (You)
                </span>
                <span className="text-emerald-400">Joined</span>
              </li>
              {remoteList.map((peer) => (
                <li
                  key={peer.userId}
                  className="flex items-center justify-between rounded-xl bg-white/5 px-3 py-2"
                >
                  <span className="truncate font-medium">{peer.Name}</span>
                  <span className="text-emerald-400">Joined</span>
                </li>
              ))}
            </ul>
          </aside>
        )}
      </div>

      {/* Controls */}
      <footer className="flex flex-wrap items-center justify-center gap-3 border-t border-white/10 bg-slate-900/90 px-4 py-4">
        <button
          type="button"
          onClick={onToggleAudio}
          className={`inline-flex items-center gap-2 rounded-2xl px-4 py-3 text-xs font-semibold transition sm:text-sm ${
            mediaState.audioEnabled
              ? "bg-white/10 text-white hover:bg-white/20"
              : "bg-rose-600 text-white hover:bg-rose-700"
          }`}
        >
          {mediaState.audioEnabled ? <Mic size={18} /> : <MicOff size={18} />}
          <span>{mediaState.audioEnabled ? "Mute" : "Unmute"}</span>
        </button>

        <button
          type="button"
          onClick={onToggleVideo}
          className={`inline-flex items-center gap-2 rounded-2xl px-4 py-3 text-xs font-semibold transition sm:text-sm ${
            mediaState.videoEnabled
              ? "bg-white/10 text-white hover:bg-white/20"
              : "bg-rose-600 text-white hover:bg-rose-700"
          }`}
        >
          {mediaState.videoEnabled ? <Video size={18} /> : <VideoOff size={18} />}
          <span>{mediaState.videoEnabled ? "Camera Off" : "Camera On"}</span>
        </button>

        <button
          type="button"
          onClick={onToggleScreenShare}
          className={`inline-flex items-center gap-2 rounded-2xl px-4 py-3 text-xs font-semibold transition sm:text-sm ${
            mediaState.screenSharing
              ? "bg-indigo-600 text-white hover:bg-indigo-700"
              : "bg-white/10 text-white hover:bg-white/20"
          }`}
        >
          {mediaState.screenSharing ? <MonitorOff size={18} /> : <MonitorUp size={18} />}
          <span>{mediaState.screenSharing ? "Stop Share" : "Share Screen"}</span>
        </button>

        <button
          type="button"
          onClick={onEndCall}
          className="inline-flex items-center gap-2 rounded-2xl bg-rose-600 px-5 py-3 text-xs font-semibold text-white shadow-lg transition hover:bg-rose-700 sm:text-sm"
        >
          <PhoneOff size={18} />
          <span>{activeCall.isGroupCall ? "Leave Call" : "End Call"}</span>
        </button>
      </footer>
    </div>
  );
}
