"use client";

import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { Check, X } from "lucide-react";
import { Confetti } from "@/components/app/confetti";
import { TextField } from "@/components/app/controls";
import { Illustration } from "@/components/illustration";
import { btnGhost, btnGold, cn, focusRing } from "@/lib/ui";

const EXIT_MS = 180;
const CELEBRATE_MS = 2300;

/**
 * Step 6, "A friend or family member": asks for the friend's referral link, celebrates once it is added,
 * then moves on to the next step by itself. A native modal dialog, so focus stays inside and Escape closes it.
 */
export function ReferralDialog({
  saved,
  onAdd,
  onNext,
  onSkip,
  onClose,
}: {
  /** The link added earlier, if any. */
  saved: string;
  /** Saves the link straight away, before the celebration plays. */
  onAdd: (link: string) => void;
  /** Goes to the next step. */
  onNext: () => void;
  onSkip: () => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [value, setValue] = useState(saved);
  const [error, setError] = useState("");
  const [added, setAdded] = useState(false);
  /** Fading out after Close. (Moving on has no fade: the dialog stays until the next step is ready.) */
  const [closing, setClosing] = useState(false);
  /** Moving on happens once, even if Escape and the timer both ask for it. */
  const moved = useRef(false);
  const moveOn = (go: () => void) => {
    if (moved.current) return;
    moved.current = true;
    go();
  };
  const celebrated = useEffectEvent(() => moveOn(onNext));
  const closed = useEffectEvent(onClose);

  useLayoutEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (!d.open) d.showModal();
    d.querySelector("input")?.focus();
    // Closing (not just unmounting) hands focus back to the card that opened it.
    return () => d.close();
  }, []);

  useEffect(() => {
    if (!added) return;
    ref.current?.focus();
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = setTimeout(() => celebrated(), calm ? 1400 : CELEBRATE_MS);
    return () => clearTimeout(t);
  }, [added]);

  useEffect(() => {
    if (!closing) return;
    const t = setTimeout(() => closed(), EXIT_MS);
    return () => clearTimeout(t);
  }, [closing]);

  function submit() {
    if (added || closing) return;
    // Demo (owner): any link or text is accepted, only an empty box is not.
    const link = value.trim();
    if (!link) {
      setError("Paste your friend's link first.");
      ref.current?.querySelector("input")?.focus();
      return;
    }
    // The same link again (they came back to this step): no second celebration.
    if (link === saved) return moveOn(onNext);
    onAdd(link);
    setAdded(true);
  }

  return (
    <dialog
      ref={ref}
      tabIndex={-1}
      aria-labelledby="referral-title"
      data-leaving={closing ? "" : undefined}
      onCancel={(e) => {
        e.preventDefault();
        if (added) moveOn(onNext);
        else setClosing(true);
      }}
      className={cn(
        "ps-modal fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none bg-transparent p-0 text-ink outline-none",
        added ? "overflow-hidden" : "overflow-y-auto",
      )}
    >
      <div
        className="ps-modal-scrim flex min-h-full items-center justify-center bg-ink/45 p-4"
        onClick={(e) => {
          if (e.target === e.currentTarget && !added) setClosing(true);
        }}
      >
        <div className="ps-modal-card relative w-full max-w-[440px] rounded-[var(--radius)] bg-white">
          {added ? (
            <div role="status" className="flex min-h-[380px] flex-col items-center justify-center px-6 py-10 text-center">
              <div className="relative">
                <span aria-hidden="true" className="ps-ready-ring absolute inset-0 rounded-full border-2 border-gold opacity-0" />
                <span className="ps-ready-pop relative flex size-20 items-center justify-center rounded-full bg-gold text-white">
                  <Check aria-hidden="true" className="ps-tick-in size-10" strokeWidth={3} />
                </span>
                <Confetti />
              </div>
              <h2 id="referral-title" className="ps-ready-text mt-6 text-2xl">
                Link added!
              </h2>
              <p className="ps-ready-text mt-1.5 text-[15px] text-muted [--d:0.45s]">You and your friend both get rewarded.</p>
            </div>
          ) : (
            <>
              <div className="rounded-t-[var(--radius)] bg-card px-6 pb-5 pt-7">
                <Illustration name="feature-collaboration" className="mx-auto max-w-[230px]" sizes="230px" />
              </div>
              <form
                noValidate
                className="p-5 sm:p-6"
                onSubmit={(e) => {
                  e.preventDefault();
                  submit();
                }}
              >
                <h2 id="referral-title" className="text-2xl leading-tight">
                  Got a link from your friend?
                </h2>
                <p className="mb-4 mt-1 text-[15px] text-muted">Add it and you both get rewarded.</p>
                <TextField
                  label="Referral link"
                  placeholder="propsights.com.au/?ref=SAM26"
                  value={value}
                  onChange={(e) => {
                    setValue(e.target.value);
                    setError("");
                  }}
                  error={error || undefined}
                  inputMode="url"
                  autoCapitalize="none"
                  autoComplete="off"
                  spellCheck={false}
                />
                <button type="submit" className={cn(btnGold("md"), "mt-4 w-full")}>
                  Add link
                </button>
                <button type="button" className={cn(btnGhost("md"), "mt-1 w-full text-muted")} onClick={() => moveOn(onSkip)}>
                  Continue without a link
                </button>
              </form>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setClosing(true)}
                className={cn("ps-press absolute right-2 top-2 flex size-10 items-center justify-center rounded-[var(--radius)] text-muted hover:text-ink", focusRing)}
              >
                <X aria-hidden="true" className="size-5" />
              </button>
            </>
          )}
        </div>
      </div>
    </dialog>
  );
}
