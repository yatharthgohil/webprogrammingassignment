import type { WatchConfig } from "../shared/watch.js";

type CaseShape = WatchConfig["case"]["shape"];
type StrapStyle = WatchConfig["strap"]["style"];
type HandStyle = WatchConfig["hands"]["style"];
type CrownStyle = WatchConfig["crown"]["style"];
type BezelStyle = WatchConfig["bezel"]["style"];

export function CaseSilhouette({ shape }: { shape: CaseShape }) {
  if (shape === "round") {
    return (
      <svg viewBox="0 0 36 38" aria-hidden="true">
        <circle cx="18" cy="19" r="13" />
        <circle cx="18" cy="19" r="9" />
      </svg>
    );
  }
  if (shape === "cushion") {
    return (
      <svg viewBox="0 0 36 38" aria-hidden="true">
        <rect x="5" y="6" width="26" height="26" rx="8" />
        <rect x="9" y="10" width="18" height="18" rx="5" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 36 38" aria-hidden="true">
      <rect x="8" y="4" width="20" height="30" rx="3" />
      <rect x="11" y="8" width="14" height="22" rx="2" />
    </svg>
  );
}

export function StrapSilhouette({ style }: { style: StrapStyle }) {
  if (style === "leather") {
    return (
      <svg viewBox="0 0 36 38" aria-hidden="true">
        <path d="M11 3h14l2 32H9z" />
        <path d="M13 7h10M13 31h10" strokeDasharray="2 2" />
      </svg>
    );
  }
  if (style === "rubber") {
    return (
      <svg viewBox="0 0 36 38" aria-hidden="true">
        <path d="M12 3h12v32H12z" />
        <path d="M18 3v32" />
      </svg>
    );
  }
  if (style === "fabric") {
    return (
      <svg viewBox="0 0 36 38" aria-hidden="true">
        <path d="M12 3h12v32H12z" />
        <path d="M12 11h12M12 19h12M12 27h12" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 36 38" aria-hidden="true">
      <path d="M12 3h12v32H12z" />
      <path d="M12 11h12M12 19h12M12 27h12" />
      <path d="M15 3v32M21 3v32" />
    </svg>
  );
}

export function HandSilhouette({ style }: { style: HandStyle }) {
  if (style === "baton") {
    return (
      <svg viewBox="0 0 36 38" aria-hidden="true">
        <rect x="16" y="4" width="4" height="24" rx="1" />
        <rect x="16" y="14" width="14" height="3" rx="1" />
        <circle cx="18" cy="19" r="3" />
      </svg>
    );
  }
  if (style === "dauphine") {
    return (
      <svg viewBox="0 0 36 38" aria-hidden="true">
        <path d="M18 3l3 24-3 4-3-4z" />
        <path d="M18 18l14 2-14 3z" />
        <circle cx="18" cy="19" r="2.5" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 36 38" aria-hidden="true">
      <path d="M15 4h6l1 22-4 5-4-5z" />
      <path d="M18 16l13 3-13 4z" />
      <path d="M18 6v18" />
      <circle cx="18" cy="19" r="2.5" />
    </svg>
  );
}

export function CrownSilhouette({ style }: { style: CrownStyle }) {
  if (style === "coin") {
    return (
      <svg viewBox="0 0 36 38" aria-hidden="true">
        <circle cx="18" cy="19" r="10" />
        <path d="M18 9v20M8 19h20" />
      </svg>
    );
  }
  if (style === "onion") {
    return (
      <svg viewBox="0 0 36 38" aria-hidden="true">
        <path d="M18 7c7 0 11 6 11 12s-4 12-11 12S7 25 7 19 11 7 18 7z" />
        <path d="M18 12v14" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 36 38" aria-hidden="true">
      <rect x="6" y="12" width="6" height="14" rx="2" />
      <rect x="24" y="12" width="6" height="14" rx="2" />
      <circle cx="18" cy="19" r="7" />
    </svg>
  );
}

export function BezelSilhouette({ style }: { style: BezelStyle }) {
  if (style === "smooth") {
    return (
      <svg viewBox="0 0 36 38" aria-hidden="true">
        <circle cx="18" cy="19" r="13" />
      </svg>
    );
  }
  if (style === "fluted") {
    return (
      <svg viewBox="0 0 36 38" aria-hidden="true">
        <circle cx="18" cy="19" r="13" />
        <path d="M18 6v4M18 28v4M5 19h4M27 19h4M9 10l3 3M24 25l3 3M9 28l3-3M24 13l3-3" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 36 38" aria-hidden="true">
      <circle cx="18" cy="19" r="13" />
      <path d="M18 6v3M24.5 7.7l-1.5 2.6M29 12.5l-2.6 1.5M31 19h-3M29 25.5l-2.6-1.5M24.5 30.3l-1.5-2.6M18 32v-3M11.5 30.3l1.5-2.6M7 25.5l2.6-1.5M5 19h3M7 12.5l2.6 1.5M11.5 7.7l1.5 2.6" />
    </svg>
  );
}
