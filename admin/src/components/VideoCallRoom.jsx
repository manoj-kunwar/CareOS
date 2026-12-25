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
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#060a0a] px-6 text-center">
        <div className="w-full max-w-sm rounded-[1.75rem] border border-white/10 bg-white/[0.04] px-7 py-9 shadow-2xl">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-400/25 bg-rose-400/10 text-rose-300" aria-hidden="true">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="m22 8-6 4 6 4V8Z" />
              <rect width="14" height="12" x="2" y="6" rx="2" />
              <path d="m2 2 20 20" />
            </svg>
          </span>
          <h1 className="mt-5 font-display text-2xl font-medium tracking-tight text-white">Video call unavailable</h1>
          <p className="mt-2 text-sm leading-6 text-white/60">{error}</p>
          <button
            type="button"
            onClick={() => onEnd?.({ duration: 0 })}
            className="mt-6 inline-flex items-center justify-center rounded-full bg-white px-6 py-2.5 text-sm font-semibold text-[#0b1a18] transition-transform hover:-translate-y-0.5 active:scale-[0.98]"
          >
            Back to appointments
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#060a0a]">
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/10 bg-[#0b1211] px-4 py-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#5fd8c4] text-[#04120f]" aria-hidden="true">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M2.5 12.5h3.8l2.1-6.2 3.4 11.6 2.5-8.1 1.4 2.7h5.8" />
            </svg>
          </span>
          <span className="truncate text-sm font-semibold tracking-tight text-white">CareOS <span className="hidden font-normal text-white/50 sm:inline">· Video consultation</span></span>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {callActive && (
            <div className="flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1.5">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" aria-hidden="true" />
              <span className="font-mono text-xs font-semibold tabular-nums text-emerald-300">{fmtDuration(elapsed)}</span>
            </div>
          )}
          <div
            className={`rounded-full border px-3 py-1.5 text-[11px] font-semibold ${
              callActive
                ? "border-sky-400/25 bg-sky-400/10 text-sky-300"
                : "border-white/10 bg-white/5 text-white/60"
            }`}
          >
            {status}
          </div>
        </div>
      </div>

      <div ref={containerRef} className="video-stage flex-1 overflow-hidden" />

      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#0b1211] px-4 py-2.5 sm:px-5">
        <span className="truncate text-xs text-white/60">
          {role === "patient"
            ? `Consulting with Dr. ${tokenData?.docName || "—"}`
            : `Patient: ${tokenData?.patientName || "—"}`}
        </span>
        <span className="flex items-center gap-1.5 text-[11px] text-white/45">
          <svg className="h-3.5 w-3.5 text-emerald-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" strokeLinejoin="round" />
          </svg>
          Encrypted in transit
        </span>
      </div>
    </div>
  );
};

export default VideoCallRoom;
