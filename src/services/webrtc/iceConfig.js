export function getIceServers() {
  const iceServers = [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
    { urls: "stun:stun2.l.google.com:19302" },
  ];

  const turnUrl = import.meta.env.VITE_TURN_URL;
  const turnUser = import.meta.env.VITE_TURN_USERNAME;
  const turnCred = import.meta.env.VITE_TURN_CREDENTIAL;

  if (turnUrl) {
    const turnEntry = { urls: turnUrl };
    if (turnUser) turnEntry.username = turnUser;
    if (turnCred) turnEntry.credential = turnCred;
    iceServers.push(turnEntry);
  }

  return iceServers;
}

export function getRtcConfiguration() {
  return {
    iceServers: getIceServers(),
    iceCandidatePoolSize: 4,
  };
}
