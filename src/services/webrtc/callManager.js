import { getRtcConfiguration } from "./iceConfig";

/**
 * Modular WebRTC call engine.
 * Supports 1-on-1 calls and small-group mesh topology out of the box,
 * and exposes an SFU adapter hook for LiveKit / mediasoup integration.
 */
let externalSfuAdapter = null;

export function registerSfuAdapter(adapter) {
  externalSfuAdapter = adapter;
}

export function stopMediaStream(stream) {
  if (!stream) return;
  for (const track of stream.getTracks()) {
    try {
      track.stop();
    } catch {
      /* ignore track stop failures */
    }
  }
}

export async function acquireLocalMedia({ video = true, audio = true } = {}) {
  if (!navigator?.mediaDevices?.getUserMedia) {
    throw new Error("Camera/microphone access is not supported in this browser.");
  }

  return navigator.mediaDevices.getUserMedia({
    audio: audio
      ? {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        }
      : false,
    video: video
      ? {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: "user",
        }
      : false,
  });
}

export class WebRTCCallManager {
  constructor({
    callId,
    callType = "VIDEO",
    socket,
    localStream,
    onRemoteStream,
    onPeerRemoved,
    onConnectionStateChange,
  }) {
    this.callId = String(callId);
    this.callType = callType;
    this.socket = socket;
    this.localStream = localStream;
    this.screenStream = null;
    this.peers = new Map(); // peerId -> { pc, pendingCandidates: [] }
    this.onRemoteStream = onRemoteStream;
    this.onPeerRemoved = onPeerRemoved;
    this.onConnectionStateChange = onConnectionStateChange;
    this.sfuSession = externalSfuAdapter || null;
  }

  createPeerConnection(peerId) {
    const id = String(peerId);
    const existing = this.peers.get(id);
    if (existing) return existing;

    const pc = new RTCPeerConnection(getRtcConfiguration());
    const entry = { pc, pendingCandidates: [], remoteStream: new MediaStream() };
    this.peers.set(id, entry);

    if (this.localStream) {
      for (const track of this.localStream.getTracks()) {
        pc.addTrack(track, this.localStream);
      }
    }

    pc.onicecandidate = (event) => {
      if (event.candidate && this.socket) {
        this.socket.emit("call:ice-candidate", {
          callId: this.callId,
          toUserId: id,
          candidate: event.candidate,
        });
      }
    };

    pc.ontrack = (event) => {
      const targetStream = event.streams?.[0] || entry.remoteStream;
      if (!event.streams?.[0] && event.track) {
        entry.remoteStream.addTrack(event.track);
      } else {
        entry.remoteStream = targetStream;
      }
      this.onRemoteStream?.(id, entry.remoteStream);
    };

    pc.onconnectionstatechange = () => {
      this.onConnectionStateChange?.(id, pc.connectionState);
      if (["failed", "closed"].includes(pc.connectionState)) {
        // Keep peer entry only if still reconnecting; clean closed peers
        if (pc.connectionState === "closed") {
          this.removePeer(id);
        }
      }
    };

    return entry;
  }

  async createOfferForPeer(peerId) {
    const entry = this.createPeerConnection(peerId);
    const offer = await entry.pc.createOffer();
    await entry.pc.setLocalDescription(offer);
    this.socket?.emit("call:offer", {
      callId: this.callId,
      toUserId: String(peerId),
      offer,
      callType: this.callType,
    });
  }

  async handleOffer(fromUserId, offer) {
    const entry = this.createPeerConnection(fromUserId);
    await entry.pc.setRemoteDescription(new RTCSessionDescription(offer));
    await this.flushCandidates(entry);

    const answer = await entry.pc.createAnswer();
    await entry.pc.setLocalDescription(answer);
    this.socket?.emit("call:answer", {
      callId: this.callId,
      toUserId: String(fromUserId),
      answer,
    });
  }

  async handleAnswer(fromUserId, answer) {
    const entry = this.peers.get(String(fromUserId));
    if (!entry) return;
    await entry.pc.setRemoteDescription(new RTCSessionDescription(answer));
    await this.flushCandidates(entry);
  }

  async handleIceCandidate(fromUserId, candidate) {
    const entry = this.createPeerConnection(fromUserId);
    const ice = new RTCIceCandidate(candidate);
    if (entry.pc.remoteDescription && entry.pc.remoteDescription.type) {
      await entry.pc.addIceCandidate(ice);
    } else {
      entry.pendingCandidates.push(ice);
    }
  }

  async flushCandidates(entry) {
    while (entry.pendingCandidates.length) {
      const c = entry.pendingCandidates.shift();
      try {
        await entry.pc.addIceCandidate(c);
      } catch {
        /* ignore stale ICE candidate */
      }
    }
  }

  async replaceVideoTrack(newTrack) {
    for (const { pc } of this.peers.values()) {
      const sender = pc.getSenders().find((s) => s.track?.kind === "video");
      if (sender) {
        await sender.replaceTrack(newTrack);
      } else if (newTrack && this.localStream) {
        pc.addTrack(newTrack, this.localStream);
      }
    }
  }

  async startScreenShare(onEndedCallback) {
    if (!navigator?.mediaDevices?.getDisplayMedia) {
      throw new Error("Screen sharing is not supported in this browser.");
    }
    const screenStream = await navigator.mediaDevices.getDisplayMedia({
      video: true,
      audio: false,
    });
    this.screenStream = screenStream;
    const screenTrack = screenStream.getVideoTracks()[0];
    if (screenTrack) {
      await this.replaceVideoTrack(screenTrack);
      screenTrack.onended = () => {
        this.stopScreenShare().finally(() => onEndedCallback?.());
      };
    }
    return screenStream;
  }

  async stopScreenShare() {
    if (this.screenStream) {
      stopMediaStream(this.screenStream);
      this.screenStream = null;
    }
    const camTrack = this.localStream?.getVideoTracks?.()[0] || null;
    await this.replaceVideoTrack(camTrack);
  }

  removePeer(peerId) {
    const id = String(peerId);
    const entry = this.peers.get(id);
    if (entry) {
      try {
        entry.pc.close();
      } catch {
        /* ignore */
      }
      this.peers.delete(id);
      this.onPeerRemoved?.(id);
    }
  }

  destroy() {
    for (const id of Array.from(this.peers.keys())) {
      this.removePeer(id);
    }
    if (this.screenStream) {
      stopMediaStream(this.screenStream);
      this.screenStream = null;
    }
    stopMediaStream(this.localStream);
    this.localStream = null;
  }
}
