import { useCallback, useEffect, useRef, useState } from "react";
import { ZegoUIKitPrebuilt } from "@zegocloud/zego-uikit-prebuilt";

const fmtDuration = (secs) => {
  const m = Math.floor(secs / 60).toString().padStart(2, "0");
  const s = (secs % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
};

/**
 * In-call experience. The ZEGO token is signed by the backend — the server
 * secret never reaches the browser. `authToken` is the patient `token` or
 * doctor `dtoken` and is required to write the call log.
 */
const VideoCallRoom = ({ tokenData, role, backendUrl, authToken, onEnd }) => {
  const containerRef = useRef(null);
  const startTimeRef = useRef(null);
  const timerRef = useRef(null);
  const endedRef = useRef(false);
  const [elapsed, setElapsed] = useState(0);
  const [status, setStatus] = useState("Connecting…");
  const [callActive, setCallActive] = useState(false);
  const [error, setError] = useState("");

  const finaliseCall = useCallback(
    async ({ notify = true } = {}) => {
      if (endedRef.current) return;
      endedRef.current = true;
      clearInterval(timerRef.current);

      const endedAt = new Date().toISOString();
      const startedAt = startTimeRef.current
        ? new Date(startTimeRef.current).toISOString()
        : endedAt;
      const duration = startTimeRef.current
        ? Math.floor((Date.now() - startTimeRef.current) / 1000)
        : 0;

      try {
        const headers = { "Content-Type": "application/json" };
        if (authToken) headers[role === "patient" ? "token" : "dtoken"] = authToken;
        await fetch(`${backendUrl}/api/video/log`, {
          method: "POST",
          headers,
          body: JSON.stringify({
            appointmentId: tokenData.appointmentId,
            duration,
            startedAt,
            endedAt,
            initiatedBy: role,
          }),
        });
      } catch {
        // Logging is best-effort; the user has already left the call.
      }

      setCallActive(false);
      setStatus("Call ended");
      if (notify && onEnd) onEnd({ duration, startedAt, endedAt });
    },
    [authToken, backendUrl, onEnd, role, tokenData]
  );

  useEffect(() => {
    if (!containerRef.current || !tokenData) return undefined;

    const { appId, token, roomId, userId, userName } = tokenData;
    if (!appId || !token || !roomId || !userId) {
      setError("This consultation link is incomplete. Please close and try again.");
      return undefined;
    }

    endedRef.current = false;
    let zp;
    try {
      // The backend signs `token` with Token04; the UIKit adds the room info.
      const kitToken = ZegoUIKitPrebuilt.generateKitTokenForProduction(
        appId,
        token,
        roomId,
        userId,
        userName
      );
      zp = ZegoUIKitPrebuilt.create(kitToken);

      zp.joinRoom({
        container: containerRef.current,
        scenario: { mode: ZegoUIKitPrebuilt.OneONoneCall },
        showPreJoinView: true,
        showScreenSharingButton: false,
        showRoomDetailsButton: false,
        maxUsers: 2,
        onJoinRoom: () => {
          startTimeRef.current = Date.now();
          setCallActive(true);
          setStatus("Connected");
          clearInterval(timerRef.current);
          timerRef.current = setInterval(() => {
            setElapsed(Math.floor((Date.now() - startTimeRef.current) / 1000));
          }, 1000);
        },
        onLeaveRoom: () => {
          finaliseCall();
        },
      });
    } catch {
      setError("Could not start the video call. Please refresh and try again.");
    }

    return () => {
      clearInterval(timerRef.current);
      if (zp && typeof zp.destroy === "function") {
        try {
          zp.destroy();
        } catch {
          // The SDK may already have torn the room down.
        }
      }
    };
  }, [tokenData, finaliseCall]);

  if (error) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-ink px-6 text-center">
        <h1 className="text-xl font-semibold text-white">Video call unavailable</h1>
        <p className="max-w-sm text-sm text-slate-300">{error}</p>
        <button
          type="button"
          onClick={() => onEnd?.({ duration: 0 })}
          className="rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-ink"
        >
          Back to appointments
        </button>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#0a0a0f]">
      <div className="flex shrink-0 items-center justify-between border-b border-white/10 bg-[#111118] px-5 py-3">
        <div className="flex items-center gap-3">
          <span className="text-base font-bold text-white">CareOS</span>
          <span className="h-5 w-px bg-white/20" />
          <span className="text-xs text-white/60">Video consultation</span>
        </div>
        <div className="flex items-center gap-3">
          {callActive && (
            <div className="flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-3 py-1">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
              <span className="text-xs font-bold text-emerald-300">{fmtDuration(elapsed)}</span>
            </div>
          )}
          <div
            className={`rounded-full border px-3 py-1 text-xs font-semibold ${
              callActive
                ? "border-sky-500/30 bg-sky-500/15 text-sky-300"
                : "border-white/10 bg-white/5 text-white/60"
            }`}
          >
            {status}
          </div>
        </div>
      </div>

      <div ref={containerRef} className="flex-1 overflow-hidden" />

      <div className="flex shrink-0 items-center justify-between border-t border-white/10 bg-[#111118] px-5 py-2">
        <span className="text-xs text-white/50">
          {role === "patient"
            ? `Consulting with Dr. ${tokenData?.docName || "—"}`
            : `Patient: ${tokenData?.patientName || "—"}`}
        </span>
        <span className="flex items-center gap-1.5 text-xs text-white/40">
          <svg className="h-3 w-3 text-emerald-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" strokeLinejoin="round" />
          </svg>
          Encrypted in transit
        </span>
      </div>
    </div>
  );
};

export default VideoCallRoom;
