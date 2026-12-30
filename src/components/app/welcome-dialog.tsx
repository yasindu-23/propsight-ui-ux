"use client";

import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { Bot, CalendarHeart, Check, Copy, Gift, Pause, Play, Volume2, VolumeX } from "lucide-react";
import { Spinner } from "@/components/forms/field";
import { firstName, inviteLink, update, type AppState } from "@/lib/app-store";
import { btnGhost, btnGold, cn, focusRing, input } from "@/lib/ui";
import { Confetti } from "./confetti";
import { tidy } from "./steps/report-personal";

/** A 31 second cut of the home film (20.4s to 51.6s): connect your email, switch on AI, reminders, area news, filing. */
export const INTRO_VIDEO = "/intro/propsights-intro.mp4?v=1";

const OPEN_AFTER_MS = 500;
const EXIT_MS = 180;
const COPIED_MS = 2600;

const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * The first visit to the dashboard after the AI report (owner, 28 Dec 2026):
 * 1. a 30 second "how it works" film that can be paused and muted but not skipped,
 * 2. a small celebration with an invite link (200 free AI credits),
 * 3. "Copied", a second celebration, then the dashboard.
 * `s.intro` remembers the stage, so a refresh carries on from there and it never shows twice.
 */
export function WelcomeDialog({ s }: { s: AppState }) {
  // The dashboard is seen for a moment first, so the popup clearly sits on top of it.
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setShown(true), OPEN_AFTER_MS);
    return () => clearTimeout(t);
  }, []);
  return shown ? <Popup s={s} /> : null;
}

function Popup({ s }: { s: AppState }) {
  const ref = useRef<HTMLDialogElement>(null);
  /** True while we close the dialog ourselves (the page is being left). */
  const ours = useRef(false);
  const [leaving, setLeaving] = useState(false);
  const video = s.intro === "video";

  useLayoutEffect(() => {
    const d = ref.current;
    if (!d) return;
    ours.current = false;
    if (!d.open) d.showModal();
    return () => {
      ours.current = true;
      d.close();
    };
  }, []);

  // Each new stage takes the focus, so a screen reader reads its heading.
  useEffect(() => {
    ref.current?.focus();
  }, [video]);

  useEffect(() => {
    if (!leaving) return;
    const t = setTimeout(() => update({ intro: "done" }), EXIT_MS);
    return () => clearTimeout(t);
  }, [leaving]);

  return (
    <dialog
      ref={ref}
      tabIndex={-1}
      aria-labelledby="welcome-title"
      closedby={video ? "none" : "closerequest"}
      data-leaving={leaving ? "" : undefined}
      onCancel={(e) => {
        e.preventDefault();
        if (!video) setLeaving(true);
      }}
      // Browsers may still close a dialog on a second Escape: the film is not skippable, so open it again.
      onClose={(e) => {
        if (!ours.current && !e.currentTarget.open) e.currentTarget.showModal();
      }}
      className="ps-modal fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-y-auto bg-transparent p-0 text-ink outline-none"
    >
      <div className="ps-modal-scrim flex min-h-full items-center justify-center overflow-clip bg-ink/40 p-4 backdrop-blur-md">
        {video ? (
          <Film key="film" name={tidy(firstName(s))} onDone={() => update({ intro: "invite" })} />
        ) : (
          <Invite key="invite" link={inviteLink(s)} onDone={() => setLeaving(true)} />
        )}
      </div>
    </dialog>
  );
}

/* ---------- 1. The film ---------- */

function Film({ name, onDone }: { name: string; onDone: () => void }) {
  const ref = useRef<HTMLVideoElement>(null);
  /** The furthest point really played: jumping past it (media keys, browser media panel) goes back here. */
  const watched = useRef(0);
  const [time, setTime] = useState({ now: 0, total: 31 });
  const [playing, setPlaying] = useState(false);
  const [waiting, setWaiting] = useState(true);
  const [muted, setMuted] = useState(false);
  // Someone who asked for less motion is never made to watch: no autoplay, and they can go on.
  const [calm] = useState(reduceMotion);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (!calm) {
      v.muted = false;
      v.play().catch((e: DOMException) => {
        // Sound is only allowed after a click on this visit (a refresh has none): play it muted instead.
        if (e.name !== "NotAllowedError") return;
        v.muted = true;
        v.play().catch(() => {});
      });
    }
    return () => v.pause();
  }, [calm]);

  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) void v.play().catch(() => {});
    else v.pause();
  };

  const left = Math.max(0, Math.ceil(time.total - time.now));

  return (
    <div className="ps-modal-card w-full max-w-[min(860px,calc((100dvh-190px)*16/9))] min-w-[min(100%,300px)] overflow-hidden rounded-[var(--radius)] bg-white">
      <div className="px-5 pb-4 pt-5 sm:px-6">
        <h2 id="welcome-title" className="text-2xl leading-tight">
          Welcome to Propsights, {name}
        </h2>
        <p className="mt-1 text-[15px] text-muted">See how it works in 30 seconds.</p>
      </div>

      <div className="relative aspect-video bg-card">
        <video
          ref={ref}
          src={INTRO_VIDEO}
          poster="/intro/propsights-intro-poster.jpg?v=1"
          preload="auto"
          playsInline
          disablePictureInPicture
          disableRemotePlayback
          onContextMenu={(e) => e.preventDefault()}
          onClick={toggle}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onPlaying={() => setWaiting(false)}
          onWaiting={() => setWaiting(true)}
          onVolumeChange={(e) => setMuted(e.currentTarget.muted)}
          onSeeking={(e) => {
            if (e.currentTarget.currentTime > watched.current + 1) e.currentTarget.currentTime = watched.current;
          }}
          onTimeUpdate={(e) => {
            const v = e.currentTarget;
            if (!v.seeking) watched.current = Math.max(watched.current, v.currentTime);
            setTime({ now: v.currentTime, total: v.duration || 31 });
          }}
          onEnded={onDone}
          // A film that can't load must never lock someone out of their dashboard.
          onError={onDone}
          aria-label="How Propsights works: connect Gmail or Outlook, switch on AI, and it finds and files your property mail, reminds you what is due and shares news from your area."
          width={1280}
          height={720}
          className="size-full cursor-pointer object-cover"
        />
        {playing && waiting ? (
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-gold [&>span]:size-8">
            <Spinner />
          </span>
        ) : null}
        {!playing && left > 0 ? (
          <span aria-hidden="true" className="ps-ai-pop pointer-events-none absolute inset-0 m-auto flex size-16 items-center justify-center rounded-full bg-gold text-white">
            <Play className="ml-1 size-7 fill-current" />
          </span>
        ) : null}
      </div>

      <div aria-hidden="true" className="h-1 bg-line">
        <div
          className="h-full origin-left bg-gold transition-transform duration-300 ease-linear"
          style={{ transform: `scaleX(${Math.min(1, time.now / time.total)})` }}
        />
      </div>
      <div className="flex items-center gap-1 px-3 py-2 sm:px-4">
        <IconButton label={playing ? "Pause" : "Play"} onClick={toggle}>
          {playing ? <Pause aria-hidden="true" className="size-5" /> : <Play aria-hidden="true" className="size-5" />}
        </IconButton>
        <IconButton
          label={muted ? "Turn sound on" : "Mute"}
          onClick={() => {
            if (ref.current) ref.current.muted = !muted;
          }}
        >
          {muted ? <VolumeX aria-hidden="true" className="size-5" /> : <Volume2 aria-hidden="true" className="size-5" />}
          {muted ? <span className="text-sm font-medium">Turn sound on</span> : null}
        </IconButton>
        {calm ? (
          <button type="button" className={cn(btnGhost("sm"), "ml-auto")} onClick={onDone}>
            Continue
          </button>
        ) : (
          <span className="ml-auto pr-2 text-sm tabular-nums text-muted">
            0:{String(left).padStart(2, "0")}
          </span>
        )}
      </div>
    </div>
  );
}

function IconButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={cn("ps-press flex h-10 min-w-10 items-center justify-center gap-2 rounded-[var(--radius)] px-2.5 text-ink hover:bg-card", focusRing)}
    >
      {children}
    </button>
  );
}

/* ---------- 2 and 3. The invite, then "Copied" ---------- */

async function copyText(text: string, field: HTMLInputElement | null) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    field?.select();
    return document.execCommand("copy");
  }
}

function Invite({ link, onDone }: { link: string; onDone: () => void }) {
  const field = useRef<HTMLInputElement>(null);
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);

  const finish = useEffectEvent(onDone);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => finish(), COPIED_MS);
    return () => clearTimeout(t);
  }, [copied]);

  async function copy() {
    if (copied) return;
    const ok = await copyText(link, field.current);
    setFailed(!ok);
    setCopied(ok);
  }

  return (
    <div className="ps-modal-card w-full max-w-[460px] rounded-[var(--radius)] bg-white px-5 pb-4 pt-8 text-center sm:px-8 sm:pt-9">
      {/* Keyed, so the pop, the ring and the confetti play again for "Copied". */}
      <div key={copied ? "copied" : "gift"} className="relative mx-auto size-20">
        <span aria-hidden="true" className="ps-ready-ring absolute inset-0 rounded-full border-2 border-gold opacity-0" />
        <span className="ps-ready-pop relative flex size-20 items-center justify-center rounded-full bg-gold text-white">
          {copied ? <Check aria-hidden="true" className="ps-tick-in size-10" strokeWidth={3} /> : <Gift aria-hidden="true" className="size-9" />}
        </span>
        <Confetti rise={0.45} />
      </div>

      <div key={copied ? "copied-text" : "gift-text"} role="status">
        <h2 id="welcome-title" className="ps-ready-text mt-5 text-[1.65rem] leading-tight">
          {copied ? "Link copied!" : "Get 200 free AI credits"}
        </h2>
        <p className="ps-ready-text mt-1.5 text-[15px] text-muted [--d:0.45s]">
          {copied ? "Now send it to a friend." : "Invite a friend who owns a property. You both win."}
        </p>
      </div>

      <ul className="mt-5 grid grid-cols-2 gap-3">
        {[
          { icon: <Bot aria-hidden="true" className="size-5" />, who: "You get", what: "200 AI credits" },
          { icon: <CalendarHeart aria-hidden="true" className="size-5" />, who: "Your friend gets", what: "1 month free" },
        ].map((x) => (
          <li key={x.who} className="rounded-[var(--radius)] bg-peach/60 px-3 py-3.5">
            <span className="mx-auto flex size-9 items-center justify-center rounded-full bg-white text-gold-text">{x.icon}</span>
            <span className="mt-2 block text-sm text-muted">{x.who}</span>
            <span className="block text-base font-semibold leading-snug text-ink">{x.what}</span>
          </li>
        ))}
      </ul>

      <input ref={field} readOnly value={link} aria-label="Your invite link" onFocus={(e) => e.currentTarget.select()} className={cn(input, "mt-4 bg-card text-center")} />
      <button type="button" onClick={copy} className={cn(btnGold("md"), "mt-3 w-full")}>
        {copied ? <Check aria-hidden="true" className="size-4" strokeWidth={3} /> : <Copy aria-hidden="true" className="size-4" />}
        {copied ? "Copied" : "Copy my link"}
      </button>
      {failed ? (
        <p role="alert" className="mt-2 text-sm font-medium text-danger">
          Copy the link above by hand.
        </p>
      ) : null}
      <button type="button" onClick={onDone} className={cn(btnGhost("md"), "mt-1 w-full text-muted", copied && "invisible")}>
        Maybe later
      </button>
      <p className="mt-1 text-xs text-muted">Credits arrive when your friend adds their first property.</p>
    </div>
  );
}
