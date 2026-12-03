import { useEffect, useRef, useState } from "react";
import { Maximize2, X } from "lucide-react";
import type { CameraView, WatchConfig } from "../shared/watch.js";
import { WatchViewport } from "./viewport";

const cameraViews: { value: CameraView; label: string }[] = [
  { value: "three-quarter", label: "3/4" },
  { value: "front", label: "Front" },
  { value: "side", label: "Side" },
  { value: "back", label: "Back" },
];

const viewTags: Record<CameraView, string> = {
  "three-quarter": "Three-quarter view",
  front: "Front view",
  side: "Side view",
  back: "Back view",
};

export function Stage({
  config,
  title,
  subtitle,
  fullscreen,
  onToggleFullscreen,
}: {
  config: WatchConfig;
  title: string;
  subtitle: string;
  fullscreen: boolean;
  onToggleFullscreen: (next: boolean) => void;
}) {
  const [view, setView] = useState<CameraView>("three-quarter");
  const [framing, setFraming] = useState<"detail" | "full">("detail");
  const closeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!fullscreen) {
      return;
    }
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onToggleFullscreen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [fullscreen, onToggleFullscreen]);

  return (
    <section
      className={fullscreen ? "stage stage--fullscreen" : "stage"}
      aria-label="Watch stage"
    >
      <div className="canvas-head">
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>

      <div className="view-tag" aria-live="polite">
        {viewTags[view]}
      </div>

      <div className="framing" role="group" aria-label="Watch framing">
        <button type="button" aria-pressed={framing === "detail"} onClick={() => setFraming("detail")}>
          Detail
        </button>
        <button type="button" aria-pressed={framing === "full"} onClick={() => setFraming("full")}>
          Full watch
        </button>
      </div>

      <WatchViewport
        config={config}
        view={view}
        framing={framing}
        className="stage__canvas"
        ariaLabel={`${title}. ${subtitle}`}
      />

      <div className="camera" role="group" aria-label="Camera views">
        {cameraViews.map((entry) => (
          <button
            key={entry.value}
            type="button"
            aria-pressed={view === entry.value}
            onClick={() => {
              setView(entry.value);
            }}
          >
            {entry.label}
          </button>
        ))}
        <span className="separator" aria-hidden="true" />
        <button
          type="button"
          className="camera__fullscreen"
          onClick={() => {
            onToggleFullscreen(!fullscreen);
          }}
          aria-label={fullscreen ? "Exit fullscreen view" : "View fullscreen"}
        >
          {fullscreen ? <X size={14} aria-hidden="true" /> : <Maximize2 size={14} aria-hidden="true" />}
        </button>
      </div>
      <p className="stage__hint">Drag to rotate · Scroll to zoom</p>

      {fullscreen ? (
        <button
          ref={closeRef}
          type="button"
          className="stage__close"
          onClick={() => {
            onToggleFullscreen(false);
          }}
        >
          <X size={16} aria-hidden="true" />
          Close
        </button>
      ) : null}
    </section>
  );
}
