import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useDispatch, useSelector } from "react-redux";
import toast from "react-hot-toast";
import { connectSocket, disconnectSocket } from "../socket/socket";
import { selectCurrentUser, selectIsAuthenticated } from "../services/authSlice";
import {
  internalChatApi,
  useInitiateCallMutation,
  useEndCallSessionMutation,
} from "../services/RTK/internalChatApi";
import { impersonationApi } from "../services/RTK/impersonationApi";
import { attendanceApi } from "../services/RTK/attendanceApi";
import { adminApi } from "../services/RTK/adminApi";
import {
  acquireLocalMedia,
  stopMediaStream,
  WebRTCCallManager,
} from "../services/webrtc/callManager";
import IncomingCallModal from "../components/internalChat/IncomingCallModal";
import ActiveCallOverlay from "../components/internalChat/ActiveCallOverlay";

const InternalCommsContext = createContext(null);

export function useInternalComms() {
  return useContext(InternalCommsContext);
}

export function InternalCommsProvider({ children }) {
  const dispatch = useDispatch();
  const currentUser = useSelector(selectCurrentUser);
  const isAuthenticated = useSelector(selectIsAuthenticated);

  const [socketConnected, setSocketConnected] = useState(false);
  const [onlineUserIds, setOnlineUserIds] = useState([]);
  const [typingByConv, setTypingByConv] = useState({});
  const [incomingCall, setIncomingCall] = useState(null);
  const [activeCall, setActiveCall] = useState(null);
  const [localStream, setLocalStream] = useState(null);
  const [remotePeers, setRemotePeers] = useState({});
  const [peerStates, setPeerStates] = useState({});
  const [mediaState, setMediaState] = useState({
    audioEnabled: true,
    videoEnabled: true,
    screenSharing: false,
  });
  const [activeSpeakerId, setActiveSpeakerId] = useState(null);
  const [networkStatus, setNetworkStatus] = useState("connected");
  const [durationSeconds, setDurationSeconds] = useState(0);
  const [callBusy, setCallBusy] = useState(false);

  const [initiateCallApi] = useInitiateCallMutation();
  const [endCallApi] = useEndCallSessionMutation();

  const callManagerRef = useRef(null);
  const activeCallRef = useRef(null);
  const socketRef = useRef(null);
  const speakerTimersRef = useRef(new Map());

  useEffect(() => {
    activeCallRef.current = activeCall;
  }, [activeCall]);

  // Call duration timer
  useEffect(() => {
    if (!activeCall) {
      return undefined;
    }
    const timer = window.setInterval(() => {
      setDurationSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeCall]);

  // Active speaker monitor for local & remote audio streams
  useEffect(() => {
    if (!activeCall || typeof window.AudioContext === "undefined") return undefined;

    let closed = false;
    const contexts = [];

    const watchStream = (userId, stream) => {
      if (!stream || stream.getAudioTracks().length === 0) return;
      try {
        const ctx = new window.AudioContext();
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        contexts.push({ userId, ctx, analyser, data: new Uint8Array(analyser.frequencyBinCount) });
      } catch {
        /* ignore browser autoplay restrictions */
      }
    };

    if (localStream && currentUser?._id) {
      watchStream(String(currentUser._id), localStream);
    }
    for (const peer of Object.values(remotePeers)) {
      if (peer.stream) watchStream(peer.userId, peer.stream);
    }

    const interval = window.setInterval(() => {
      if (closed || contexts.length === 0) return;
      let loudestId = null;
      let loudestLevel = 22;
      for (const item of contexts) {
        item.analyser.getByteFrequencyData(item.data);
        let sum = 0;
        for (let i = 0; i < item.data.length; i++) sum += item.data[i];
        const avg = sum / item.data.length;
        if (avg > loudestLevel) {
          loudestLevel = avg;
          loudestId = item.userId;
        }
      }
      if (loudestId) {
        setActiveSpeakerId(loudestId);
      }
    }, 500);

    return () => {
      closed = true;
      window.clearInterval(interval);
      for (const item of contexts) {
        item.ctx.close().catch(() => {});
      }
    };
  }, [activeCall, localStream, remotePeers, currentUser?._id]);

  const cleanupCallLocally = useCallback(() => {
    if (callManagerRef.current) {
      callManagerRef.current.destroy();
      callManagerRef.current = null;
    }
    setLocalStream((prev) => {
      stopMediaStream(prev);
      return null;
    });
    setRemotePeers({});
    setPeerStates({});
    setActiveCall(null);
    setActiveSpeakerId(null);
    setDurationSeconds(0);
    setMediaState({ audioEnabled: true, videoEnabled: true, screenSharing: false });
    setNetworkStatus("connected");
  }, []);

  // Cleanup when unmounting
  useEffect(() => () => cleanupCallLocally(), [cleanupCallLocally]);

  // Socket.IO connection & event bindings
  useEffect(() => {
    if (!isAuthenticated || !currentUser?._id) {
      disconnectSocket();
      return undefined;
    }

    const socket = connectSocket();
    socketRef.current = socket;

    const invalidate = (tags) => dispatch(internalChatApi.util.invalidateTags(tags));

    const onConnect = () => {
      setSocketConnected(true);
      invalidate(["ChatConversations", "ChatInvitations", "OnlineAgents"]);
    };

    const onDisconnect = () => {
      setSocketConnected(false);
    };

    const onPresenceUpdate = (payload = {}) => {
      if (Array.isArray(payload.onlineUserIds)) {
        setOnlineUserIds(payload.onlineUserIds.map(String));
      } else if (payload.userId) {
        const uid = String(payload.userId);
        setOnlineUserIds((prev) =>
          payload.isOnline
            ? Array.from(new Set([...prev, uid]))
            : prev.filter((id) => id !== uid)
        );
      }
    };

    const onNewMessage = ({ conversationId, message } = {}) => {
      if (!conversationId) return;
      if (message) {
        socket.emit("chat:message-delivered", {
          conversationId,
          messageId: message._id,
        });
      }
      invalidate([
        { type: "ChatMessages", id: conversationId },
        "ChatConversations",
        "AdminGroups",
      ]);
    };

    const onConversationUpdated = () => {
      invalidate(["ChatConversations"]);
    };

    const onMessageReadOrEdited = ({ conversationId } = {}) => {
      if (conversationId) {
        invalidate([
          { type: "ChatMessages", id: conversationId },
          "ChatConversations",
        ]);
      } else {
        invalidate(["ChatMessages", "ChatConversations"]);
      }
    };

    const onTyping = ({ conversationId, userId, userName } = {}) => {
      if (!conversationId || !userId || String(userId) === String(currentUser._id)) {
        return;
      }
      setTypingByConv((prev) => ({
        ...prev,
        [conversationId]: {
          ...(prev[conversationId] || {}),
          [userId]: userName || "Agent",
        },
      }));
      const key = `${conversationId}:${userId}`;
      window.clearTimeout(speakerTimersRef.current.get(key));
      speakerTimersRef.current.set(
        key,
        window.setTimeout(() => {
          setTypingByConv((prev) => {
            const copy = { ...(prev[conversationId] || {}) };
            delete copy[userId];
            return { ...prev, [conversationId]: copy };
          });
        }, 3500)
      );
    };

    const onStopTyping = ({ conversationId, userId } = {}) => {
      if (!conversationId || !userId) return;
      setTypingByConv((prev) => {
        const copy = { ...(prev[conversationId] || {}) };
        delete copy[userId];
        return { ...prev, [conversationId]: copy };
      });
    };

    const onInvitation = ({ invitation } = {}) => {
      invalidate(["ChatInvitations", "TicketCollaboration"]);
      if (invitation?.senderId?.Name) {
        toast.success(`New chat invitation from ${invitation.senderId.Name}`);
      }
    };

    const onInvitationAccepted = () => {
      invalidate([
        "ChatInvitations",
        "ChatConversations",
        "TicketCollaboration",
      ]);
    };

    const onInvitationRejected = ({ rejectedBy } = {}) => {
      invalidate(["ChatInvitations", "TicketCollaboration"]);
      if (rejectedBy?.Name) {
        toast(`${rejectedBy.Name} declined your chat invitation.`);
      }
    };

    const onGroupChanged = ({ conversationId } = {}) => {
      invalidate([
        "ChatConversations",
        "ChatInvitations",
        ...(conversationId
          ? [
              { type: "ChatConversationDetails", id: conversationId },
              { type: "ChatMessages", id: conversationId },
            ]
          : []),
      ]);
    };

    const onNotificationNew = () => {
      dispatch(impersonationApi.util.invalidateTags(["Notifications"]));
    };

    const onAvailabilityChanged = () => {
      invalidate(["OnlineAgents", "ChatConversations"]);
      dispatch(
        attendanceApi.util.invalidateTags([
          "MyAttendance",
          "AdminAttendanceOverview",
          "AdminAttendanceHistory",
        ])
      );
      dispatch(adminApi.util.invalidateTags(["AgentList"]));
    };

    // Call signaling events
    const onCallIncoming = (payload) => {
      if (!payload?.callSession?._id) return;
      if (activeCallRef.current) {
        // Busy in another call
        return;
      }
      setIncomingCall(payload);
    };

    const onCallParticipantJoined = async ({ callId, user } = {}) => {
      if (!activeCallRef.current || String(activeCallRef.current.callId) !== String(callId)) {
        return;
      }
      if (!user?.userId || String(user.userId) === String(currentUser._id)) return;
      setRemotePeers((prev) => ({
        ...prev,
        [user.userId]: {
          userId: String(user.userId),
          Name: user.Name,
          Avatar: user.Avatar || null,
          stream: prev[user.userId]?.stream || null,
        },
      }));
    };

    const onCallOffer = async ({ callId, fromUserId, fromUser, offer } = {}) => {
      if (!activeCallRef.current || String(activeCallRef.current.callId) !== String(callId)) {
        return;
      }
      setRemotePeers((prev) => ({
        ...prev,
        [fromUserId]: {
          userId: String(fromUserId),
          Name: fromUser?.Name || prev[fromUserId]?.Name || "Agent",
          Avatar: fromUser?.Avatar || prev[fromUserId]?.Avatar || null,
          stream: prev[fromUserId]?.stream || null,
        },
      }));
      try {
        await callManagerRef.current?.handleOffer(fromUserId, offer);
      } catch (err) {
        console.error("Failed handling WebRTC offer:", err);
      }
    };

    const onCallAnswer = async ({ callId, fromUserId, answer } = {}) => {
      if (!activeCallRef.current || String(activeCallRef.current.callId) !== String(callId)) {
        return;
      }
      try {
        await callManagerRef.current?.handleAnswer(fromUserId, answer);
      } catch (err) {
        console.error("Failed handling WebRTC answer:", err);
      }
    };

    const onCallIceCandidate = async ({ callId, fromUserId, candidate } = {}) => {
      if (!activeCallRef.current || String(activeCallRef.current.callId) !== String(callId)) {
        return;
      }
      try {
        await callManagerRef.current?.handleIceCandidate(fromUserId, candidate);
      } catch {
        /* ignore stale candidate */
      }
    };

    const onCallMediaState = ({
      callId,
      userId,
      audioEnabled,
      videoEnabled,
      screenSharing,
    } = {}) => {
      if (!activeCallRef.current || String(activeCallRef.current.callId) !== String(callId)) {
        return;
      }
      setPeerStates((prev) => ({
        ...prev,
        [userId]: {
          ...(prev[userId] || {}),
          audioEnabled,
          videoEnabled,
          screenSharing,
        },
      }));
    };

    const onCallParticipantLeft = ({ callId, userId } = {}) => {
      if (!activeCallRef.current || String(activeCallRef.current.callId) !== String(callId)) {
        return;
      }
      callManagerRef.current?.removePeer(userId);
      setRemotePeers((prev) => {
        const copy = { ...prev };
        delete copy[userId];
        return copy;
      });
    };

    const onCallEnded = ({ callId, status } = {}) => {
      if (incomingCall?.callSession?._id && String(incomingCall.callSession._id) === String(callId)) {
        setIncomingCall(null);
      }
      if (activeCallRef.current && String(activeCallRef.current.callId) === String(callId)) {
        toast(status === "REJECTED" ? "Call declined." : "Call ended.");
        cleanupCallLocally();
      }
      invalidate(["CallHistory"]);
    };

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("user:online", onPresenceUpdate);
    socket.on("user:offline", onPresenceUpdate);
    socket.on("user:presence-update", onPresenceUpdate);
    socket.on("chat:new-message", onNewMessage);
    socket.on("chat:conversation-updated", onConversationUpdated);
    socket.on("chat:message-delivered", onMessageReadOrEdited);
    socket.on("chat:message-read", onMessageReadOrEdited);
    socket.on("chat:message-edited", onMessageReadOrEdited);
    socket.on("chat:message-deleted", onMessageReadOrEdited);
    socket.on("chat:typing", onTyping);
    socket.on("chat:stop-typing", onStopTyping);
    socket.on("chat:invitation", onInvitation);
    socket.on("chat:invitation:accepted", onInvitationAccepted);
    socket.on("chat:invitation:rejected", onInvitationRejected);
    socket.on("chat:invitation:cancelled", onInvitationAccepted);
    socket.on("group:created", onGroupChanged);
    socket.on("group:updated", onGroupChanged);
    socket.on("group:member-added", onGroupChanged);
    socket.on("group:member-removed", onGroupChanged);
    socket.on("group:member-joined", onGroupChanged);
    socket.on("group:member-left", onGroupChanged);
    socket.on("notification:new", onNotificationNew);
    socket.on("agent:availability-changed", onAvailabilityChanged);
    socket.on("attendance:updated", onAvailabilityChanged);

    socket.on("call:incoming", onCallIncoming);
    socket.on("call:participant-joined", onCallParticipantJoined);
    socket.on("call:offer", onCallOffer);
    socket.on("call:answer", onCallAnswer);
    socket.on("call:ice-candidate", onCallIceCandidate);
    socket.on("call:media-state", onCallMediaState);
    socket.on("call:participant-left", onCallParticipantLeft);
    socket.on("call:rejected", onCallEnded);
    socket.on("call:ended", onCallEnded);

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("user:online", onPresenceUpdate);
      socket.off("user:offline", onPresenceUpdate);
      socket.off("user:presence-update", onPresenceUpdate);
      socket.off("chat:new-message", onNewMessage);
      socket.off("chat:conversation-updated", onConversationUpdated);
      socket.off("chat:message-delivered", onMessageReadOrEdited);
      socket.off("chat:message-read", onMessageReadOrEdited);
      socket.off("chat:message-edited", onMessageReadOrEdited);
      socket.off("chat:message-deleted", onMessageReadOrEdited);
      socket.off("chat:typing", onTyping);
      socket.off("chat:stop-typing", onStopTyping);
      socket.off("chat:invitation", onInvitation);
      socket.off("chat:invitation:accepted", onInvitationAccepted);
      socket.off("chat:invitation:rejected", onInvitationRejected);
      socket.off("chat:invitation:cancelled", onInvitationAccepted);
      socket.off("group:created", onGroupChanged);
      socket.off("group:updated", onGroupChanged);
      socket.off("group:member-added", onGroupChanged);
      socket.off("group:member-removed", onGroupChanged);
      socket.off("group:member-joined", onGroupChanged);
      socket.off("group:member-left", onGroupChanged);
      socket.off("notification:new", onNotificationNew);
      socket.off("agent:availability-changed", onAvailabilityChanged);
      socket.off("attendance:updated", onAvailabilityChanged);

      socket.off("call:incoming", onCallIncoming);
      socket.off("call:participant-joined", onCallParticipantJoined);
      socket.off("call:offer", onCallOffer);
      socket.off("call:answer", onCallAnswer);
      socket.off("call:ice-candidate", onCallIceCandidate);
      socket.off("call:media-state", onCallMediaState);
      socket.off("call:participant-left", onCallParticipantLeft);
      socket.off("call:rejected", onCallEnded);
      socket.off("call:ended", onCallEnded);
    };
  }, [isAuthenticated, currentUser?._id, dispatch, cleanupCallLocally, incomingCall]);

  // Helper to mount WebRTC PeerManager and join Socket.IO call room
  const joinWebRTCSession = useCallback(
    async ({ callId, conversationId, conversationName, callType, isGroupCall }) => {
      const socket = socketRef.current;
      if (!socket || !socket.connected) {
        throw new Error("Real-time connection unavailable. Please wait for reconnection.");
      }

      const wantVideo = callType === "VIDEO";
      const stream = await acquireLocalMedia({ audio: true, video: wantVideo });
      setLocalStream(stream);
      setMediaState({ audioEnabled: true, videoEnabled: wantVideo, screenSharing: false });

      const manager = new WebRTCCallManager({
        callId,
        callType,
        socket,
        localStream: stream,
        onRemoteStream: (peerId, remoteStream) => {
          setRemotePeers((prev) => ({
            ...prev,
            [peerId]: {
              ...(prev[peerId] || { userId: peerId, Name: "Agent" }),
              stream: remoteStream,
            },
          }));
        },
        onPeerRemoved: (peerId) => {
          setRemotePeers((prev) => {
            const copy = { ...prev };
            delete copy[peerId];
            return copy;
          });
        },
        onConnectionStateChange: (peerId, state) => {
          setPeerStates((prev) => ({
            ...prev,
            [peerId]: { ...(prev[peerId] || {}), connectionState: state },
          }));
          if (state === "connected") setNetworkStatus("connected");
          else if (state === "disconnected") setNetworkStatus("reconnecting");
          else if (state === "failed") setNetworkStatus("failed");
        },
      });

      callManagerRef.current = manager;
      setActiveCall({
        callId: String(callId),
        conversationId: String(conversationId),
        conversationName,
        callType,
        isGroupCall,
      });

      socket.emit("call:join", { callId }, async (res) => {
        if (!res?.ok) {
          toast.error(res?.error || "Unable to join call.");
          cleanupCallLocally();
          return;
        }
        const peers = res.peers || [];
        for (const p of peers) {
          setRemotePeers((prev) => ({
            ...prev,
            [p.userId]: {
              userId: p.userId,
              Name: p.Name,
              Avatar: p.Avatar || null,
              stream: null,
            },
          }));
          await manager.createOfferForPeer(p.userId);
        }
        socket.emit("call:media-state", {
          callId,
          audioEnabled: true,
          videoEnabled: wantVideo,
          screenSharing: false,
        });
      });
    },
    [cleanupCallLocally]
  );

  const startCall = useCallback(
    async ({ conversationId, conversationName, callType = "VIDEO", isGroupCall = false }) => {
      if (activeCallRef.current) {
        toast.error("You are already in an active call.");
        return;
      }
      setCallBusy(true);
      try {
        const res = await initiateCallApi({ conversationId, callType }).unwrap();
        const session = res?.callSession;
        if (!session?._id) throw new Error("Failed to create call session.");
        await joinWebRTCSession({
          callId: session._id,
          conversationId,
          conversationName,
          callType: session.callType,
          isGroupCall: Boolean(session.isGroupCall ?? isGroupCall),
        });
      } catch (err) {
        cleanupCallLocally();
        toast.error(err?.data?.message || err?.message || "Unable to start call.");
      } finally {
        setCallBusy(false);
      }
    },
    [initiateCallApi, joinWebRTCSession, cleanupCallLocally]
  );

  const acceptIncomingCall = useCallback(async () => {
    if (!incomingCall?.callSession?._id) return;
    setCallBusy(true);
    const callInfo = incomingCall;
    setIncomingCall(null);
    try {
      await joinWebRTCSession({
        callId: callInfo.callSession._id,
        conversationId: callInfo.conversationId,
        conversationName: callInfo.conversationName,
        callType: callInfo.callType,
        isGroupCall: callInfo.isGroupCall,
      });
    } catch (err) {
      cleanupCallLocally();
      toast.error(err?.message || "Camera/microphone permission is required to accept.");
    } finally {
      setCallBusy(false);
    }
  }, [incomingCall, joinWebRTCSession, cleanupCallLocally]);

  const rejectIncomingCall = useCallback(async () => {
    if (!incomingCall?.callSession?._id) return;
    const callId = incomingCall.callSession._id;
    setIncomingCall(null);
    socketRef.current?.emit("call:reject", { callId });
    try {
      await endCallApi({ callId, reason: "declined" }).unwrap();
    } catch {
      /* ignore */
    }
  }, [incomingCall, endCallApi]);

  const endActiveCall = useCallback(async () => {
    const current = activeCallRef.current;
    if (!current) return;
    socketRef.current?.emit("call:leave", { callId: current.callId });
    cleanupCallLocally();
    try {
      await endCallApi({
        callId: current.callId,
        reason: current.isGroupCall ? "left" : "ended",
      }).unwrap();
    } catch {
      /* ignore */
    }
  }, [cleanupCallLocally, endCallApi]);

  const toggleAudio = useCallback(() => {
    if (!localStream || !activeCallRef.current) return;
    const nextAudio = !mediaState.audioEnabled;
    for (const track of localStream.getAudioTracks()) {
      track.enabled = nextAudio;
    }
    const updated = { ...mediaState, audioEnabled: nextAudio };
    setMediaState(updated);
    socketRef.current?.emit("call:media-state", {
      callId: activeCallRef.current.callId,
      ...updated,
    });
  }, [localStream, mediaState]);

  const toggleVideo = useCallback(async () => {
    if (!localStream || !activeCallRef.current) return;
    const nextVideo = !mediaState.videoEnabled;
    const videoTracks = localStream.getVideoTracks();
    if (videoTracks.length > 0) {
      for (const track of videoTracks) track.enabled = nextVideo;
    } else if (nextVideo) {
      try {
        const camStream = await acquireLocalMedia({ audio: false, video: true });
        const camTrack = camStream.getVideoTracks()[0];
        if (camTrack) {
          localStream.addTrack(camTrack);
          await callManagerRef.current?.replaceVideoTrack(camTrack);
        }
      } catch {
        toast.error("Unable to enable camera.");
        return;
      }
    }
    const updated = { ...mediaState, videoEnabled: nextVideo };
    setMediaState(updated);
    socketRef.current?.emit("call:media-state", {
      callId: activeCallRef.current.callId,
      ...updated,
    });
  }, [localStream, mediaState]);

  const toggleScreenShare = useCallback(async () => {
    const manager = callManagerRef.current;
    if (!manager || !activeCallRef.current) return;
    try {
      if (mediaState.screenSharing) {
        await manager.stopScreenShare();
        const updated = { ...mediaState, screenSharing: false };
        setMediaState(updated);
        socketRef.current?.emit("call:media-state", {
          callId: activeCallRef.current.callId,
          ...updated,
        });
      } else {
        await manager.startScreenShare(() => {
          setMediaState((prev) => {
            const updated = { ...prev, screenSharing: false };
            if (activeCallRef.current) {
              socketRef.current?.emit("call:media-state", {
                callId: activeCallRef.current.callId,
                ...updated,
              });
            }
            return updated;
          });
        });
        const updated = { ...mediaState, screenSharing: true };
        setMediaState(updated);
        socketRef.current?.emit("call:media-state", {
          callId: activeCallRef.current.callId,
          ...updated,
        });
      }
    } catch (err) {
      toast.error(err?.message || "Screen sharing cancelled or unavailable.");
    }
  }, [mediaState]);

  const getSocket = useCallback(() => socketRef.current, []);

  const value = useMemo(
    () => ({
      getSocket,
      socketConnected: isAuthenticated ? socketConnected : false,
      onlineUserIds,
      typingByConv,
      activeCall,
      callBusy,
      startCall,
    }),
    [
      getSocket,
      isAuthenticated,
      socketConnected,
      onlineUserIds,
      typingByConv,
      activeCall,
      callBusy,
      startCall,
    ]
  );

  return (
    <InternalCommsContext.Provider value={value}>
      {children}

      <IncomingCallModal
        incomingCall={incomingCall}
        onAccept={acceptIncomingCall}
        onReject={rejectIncomingCall}
        busy={callBusy}
      />

      <ActiveCallOverlay
        activeCall={activeCall}
        currentUser={currentUser}
        localStream={localStream}
        remotePeers={remotePeers}
        mediaState={mediaState}
        peerStates={peerStates}
        activeSpeakerId={activeSpeakerId}
        networkStatus={networkStatus}
        durationSeconds={durationSeconds}
        onToggleAudio={toggleAudio}
        onToggleVideo={toggleVideo}
        onToggleScreenShare={toggleScreenShare}
        onEndCall={endActiveCall}
      />
    </InternalCommsContext.Provider>
  );
}
