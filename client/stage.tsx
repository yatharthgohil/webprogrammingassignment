import { useEffect, useRef, useState } from "react";
import { Maximize2, Pencil, X } from "lucide-react";
import type { CameraView, WatchConfig } from "../shared/watch.js";
import { WatchViewport } from "./viewport";

const cameraViews: { value: CameraView; label: string }[] = [
  { value: "three-quarter", label: "3/4" },
  { value: "front", label: "Front" },
  { value: "side", label: "Side" },
  { value: "back", label: "Back" },
];

export function Stage({
  config,
  title,
  name,
  onNameChange,
  saveStatus,
  dirty,
  subtitle,
  fullscreen,
  onToggleFullscreen,
}: {
  config: WatchConfig;
  title: string;
  name: string;
  onNameChange: (name: string) => void;
  saveStatus: string;
  dirty: boolean;
  subtitle: string;
  fullscreen: boolean;
  onToggleFullscreen: (next: boolean) => void;
}) {
  const [view, setView] = useState<CameraView>("three-quarter");
  const [viewRevision, setViewRevision] = useState(0);
  const [framing, setFraming] = useState<"detail" | "full">("detail");
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const nameBeforeEdit = useRef(name);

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
        <h1 className="watch-name" aria-label={title}>
          <label className="watch-name__field">
            <input
              aria-label="Design name"
              title="Rename your watch"
              type="text"
              maxLength={80}
              spellCheck={false}
              placeholder="Untitled design"
              value={name}
              onFocus={() => { nameBeforeEdit.current = name; }}
              onChange={(event) => { onNameChange(event.target.value); }}
              onKeyDown={(event) => {
                if (event.key === "Enter") event.currentTarget.blur();
                if (event.key === "Escape") {
                  event.stopPropagation();
                  onNameChange(nameBeforeEdit.current);
                  event.currentTarget.blur();
                }
              }}
            />
            <Pencil size={15} aria-hidden="true" />
          </label>
        </h1>
        <p>{subtitle}</p>
        <span className={dirty ? "status status--dirty" : "status"} role="status">{saveStatus}</span>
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
        viewRevision={viewRevision}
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
              setViewRevision((revision) => revision + 1);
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
