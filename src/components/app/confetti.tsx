import { Heart, House, KeyRound, Star } from "lucide-react";
import { cn } from "@/lib/ui";

const confettiColors = ["text-gold", "text-[#f6c27a]", "text-gold-text", "text-peach", "text-gold-hover"];
const confettiIcons = [House, KeyRound, Heart, Star];

/** Fixed, even scatter (no randomness, so every render is the same). Every third piece is a small home, key, heart or star. */
const pieces = Array.from({ length: 42 }, (_, i) => {
  // R2 sequence: two independent steps, so pieces fill the space instead of lining up.
  const spread = ((i * 0.7548777) % 1) * 2 - 1; // -1 to 1
  const power = (i * 0.5698403) % 1; // 0 to 1
  return {
    Icon: i % 3 === 0 ? confettiIcons[(i / 3) % confettiIcons.length] : null,
    color: confettiColors[i % confettiColors.length],
    shape: i % 3 === 1 ? "h-3.5 w-2 rounded-[2px]" : "size-2.5 rounded-full",
    style: {
      "--x": `${Math.round(spread * 340)}px`,
      "--up": `${Math.round(-110 - power * 190)}px`,
      "--down": `${Math.round(170 + power * 190)}px`,
      "--turn": `${Math.round(spread * 300 + (i % 2 ? 160 : -160))}deg`,
      "--wait": `${220 + (i % 6) * 25}ms`,
    } as React.CSSProperties,
  };
});

/** One burst from the middle of its (relative) parent: thrown up and out, then falls and fades. Hidden for reduced motion. */
export function Confetti({ rise = 1 }: {
  /** How high it is thrown: less than 1 when it starts near the top of the screen, so it stays in view. */
  rise?: number;
}) {
  return (
    <span aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2" style={{ "--rise": rise } as React.CSSProperties}>
      {pieces.map(({ Icon, color, shape, style }, i) => (
        <span key={i} className="ps-confetti-x absolute" style={style}>
          <span className={cn("ps-confetti-y block", color)}>
            {Icon ? <Icon className="size-5 fill-current stroke-white" strokeWidth={1.25} /> : <span className={cn("block bg-current", shape)} />}
          </span>
        </span>
      ))}
    </span>
  );
}
