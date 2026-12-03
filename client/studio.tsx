import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { ApiError } from "../shared/design.js";
import { bezels, cases, finishes, straps, type WatchConfig } from "../shared/watch.js";
import { createDraft, draftReducer, isDirty } from "./draft";
import { designs } from "./designs";
import { Inspector, steps, type StudioStep } from "./inspector";
import { replaceRoute, type Route } from "./router";
import { Stage } from "./stage";

type LoadState =
  | { status: "new" }
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready" };

export function Studio({
  route,
  onNavigate,
  onDirtyChange,
  onSavingChange,
  onRouteChange,
}: {
  route: Extract<Route, { kind: "studio" }>;
  onNavigate: (route: Route) => void;
  onDirtyChange: (dirty: boolean) => void;
  onSavingChange: (saving: boolean) => void;
  onRouteChange: (route: Route) => void;
}) {
  const [draft, dispatch] = useReducer(draftReducer, undefined, createDraft);
  const [step, setStep] = useState<StudioStep>("movement");
  const [fullscreen, setFullscreen] = useState(false);
  const [load, setLoad] = useState<LoadState>(
    route.id === null ? { status: "new" } : { status: "loading" },
  );
  const draftRef = useRef(draft);
  draftRef.current = draft;
  const loadedIdRef = useRef<string | null>(null);
  const activeRef = useRef(true);

  useEffect(() => {
    activeRef.current = true;
    return () => {
      activeRef.current = false;
    };
  }, []);

  const dirty = isDirty(draft);
  useEffect(() => {
    onSavingChange(draft.saveState === "saving");
    return () => onSavingChange(false);
  }, [draft.saveState, onSavingChange]);
  useEffect(() => {
    onDirtyChange(dirty);
  }, [dirty, onDirtyChange]);

  useEffect(() => {
    const id = route.id;
    if (loadedIdRef.current === id) {
      return;
    }
    if (id === null) {
      loadedIdRef.current = null;
      dispatch({ type: "reset-new" });
      setLoad({ status: "new" });
      return;
    }
    let cancelled = false;
    loadedIdRef.current = id;
    setLoad({ status: "loading" });
    designs
      .get(id)
      .then((design) => {
        if (cancelled) {
          return;
        }
        dispatch({ type: "load", design });
        setLoad({ status: "ready" });
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return;
        }
        setLoad({ status: "error", message: errorMessage(error, "Could not open this design.") });
      });
    return () => {
      cancelled = true;
    };
  }, [route.id]);

  const setConfig = useCallback((config: WatchConfig) => {
    dispatch({ type: "set-config", config });
  }, []);

  const setName = useCallback((name: string) => {
    dispatch({ type: "rename", name });
  }, []);

  const save = useCallback(async () => {
    const current = draftRef.current;
    if (current.saveState === "saving") {
      return;
    }
    const name = current.name.trim();
    if (name.length === 0) {
      dispatch({ type: "save-failed", message: "Give the design a name before saving." });
      return;
    }
    const sent = { name, config: current.config };
    dispatch({ type: "save-start" });
    try {
      const result =
        current.id === null ? await designs.create(sent) : await designs.update(current.id, sent);
      if (!activeRef.current || loadedIdRef.current !== current.id) {
        return;
      }
      dispatch({ type: "save-succeeded", id: result.id, sent });
      if (current.id === null) {
        loadedIdRef.current = result.id;
        const nextRoute: Route = { kind: "studio", id: result.id };
        replaceRoute(nextRoute);
        onRouteChange(nextRoute);
        setLoad({ status: "ready" });
      }
    } catch (error: unknown) {
      if (!activeRef.current || loadedIdRef.current !== current.id) {
        return;
      }
      dispatch({
        type: "save-failed",
        message: errorMessage(error, "Save failed. Your draft is unchanged."),
      });
    }
  }, [onRouteChange]);

  const nextStep = useCallback(() => {
    const index = steps.findIndex((entry) => entry.id === step);
    setStep(steps[Math.min(index + 1, steps.length - 1)].id);
  }, [step]);

  const stageTitle = draft.name.trim().length > 0 ? draft.name.trim() : "Untitled design";

  const stageSubtitle = useMemo(() => {
    const shape = cases.find((entry) => entry.value === draft.config.case.shape)?.label ?? "Case";
    const finish =
      finishes.find((entry) => entry.value === draft.config.case.finish)?.label ?? "Finish";
    const strap =
      straps.find((entry) => entry.value === draft.config.strap.style)?.label ?? "Strap";
    const bezel =
      bezels.find((entry) => entry.value === draft.config.bezel.style)?.label ?? "Bezel";
    return `${shape} case · ${finish} · ${bezel} bezel · ${draft.config.case.diameterMm} mm · ${strap} strap`;
  }, [draft.config]);

  if (load.status === "loading") {
    return (
      <div className="studio-status" role="status">
        Opening design…
      </div>
    );
  }

  if (load.status === "error") {
    return (
      <div className="studio-status" role="alert">
        <p>{load.message}</p>
        <div className="review-buttons">
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => {
              loadedIdRef.current = null;
              dispatch({ type: "reset-new" });
              setLoad({ status: "new" });
              const nextRoute: Route = { kind: "studio", id: null };
              replaceRoute(nextRoute);
              onRouteChange(nextRoute);
            }}
          >
            Start a new design
          </button>
          <button
            type="button"
            className="btn btn--quiet"
            onClick={() => {
              onNavigate({ kind: "designs" });
            }}
          >
            Back to saved designs
          </button>
        </div>
      </div>
    );
  }

  const saveLabel =
    draft.saveState === "saving"
      ? "Saving…"
      : draft.id === null
        ? "Save design"
        : "Save changes";

  return (
    <div className={fullscreen ? "studio studio--fullscreen-open" : "studio"}>
      <header className="topbar">
        <a
          className="brand"
          href="/"
          onClick={(event) => {
            event.preventDefault();
            onNavigate({ kind: "landing" });
          }}
        >
          <BrandMark />
          <span>Yatharth&apos;s Watch Studio</span>
        </a>

        <div className="document">
          <input
            className="name"
            aria-label="Design name"
            type="text"
            maxLength={80}
            value={draft.name}
            onChange={(event) => {
              setName(event.target.value);
            }}
          />
          <span className="status" role="status">
            {draft.saveState === "saving"
              ? "Saving…"
              : dirty
                ? "Unsaved changes"
                : draft.id === null
                  ? "Not saved yet"
                  : "Saved"}
          </span>
        </div>

        <div className="actions">
          <a
            className="library"
            href="/designs"
            onClick={(event) => {
              event.preventDefault();
              onNavigate({ kind: "designs" });
            }}
          >
            Saved designs
          </a>
          <button
            type="button"
            className="save"
            onClick={() => {
              void save();
            }}
            disabled={draft.saveState === "saving"}
          >
            {draft.saveState === "saving" ? "Saving…" : "Save"}
          </button>
        </div>
      </header>

      {draft.saveError !== null ? (
        <div className="save-toast" role="alert">
          <span>{draft.saveError}</span>
          <button
            type="button"
            className="banner__dismiss"
            onClick={() => {
              dispatch({ type: "dismiss-error" });
            }}
            aria-label="Dismiss save error"
          >
            ×
          </button>
        </div>
      ) : null}

      <nav className="steps" aria-label="Assembly steps">
        <div className="eyebrow">Your design</div>
        {steps.map((entry) => (
          <button
            key={entry.id}
            type="button"
            className={entry.id === step ? "step active" : "step"}
            aria-current={entry.id === step ? "step" : undefined}
            onClick={() => {
              setStep(entry.id);
            }}
          >
            <span>{entry.index}</span>
            {entry.label}
          </button>
        ))}
        <div className="step-note">
          Start anywhere.
          <br />
          Every step stays editable.
        </div>
      </nav>

      <Stage
        config={draft.config}
        title={stageTitle}
        subtitle={stageSubtitle}
        fullscreen={fullscreen}
        onToggleFullscreen={setFullscreen}
      />

      <Inspector
        step={step}
        config={draft.config}
        name={draft.name}
        onNameChange={setName}
        onChange={setConfig}
        onNext={nextStep}
        onOpenFullscreen={() => {
          setFullscreen(true);
        }}
        onSave={() => {
          void save();
        }}
        saveEnabled={draft.saveState !== "saving"}
        saveLabel={saveLabel}
      />

      <footer className="footer">
        <strong>
          {draft.config.case.diameterMm} mm ·{" "}
          {draft.config.movement.kind === "quartz"
            ? "Quartz"
            : draft.config.movement.kind === "automatic"
              ? "Automatic"
              : "Manual"}{" "}
          · {straps.find((entry) => entry.value === draft.config.strap.style)?.label ?? "Strap"} strap
        </strong>
        <span>
          {dirty
            ? "Draft has unsaved changes"
            : draft.id === null
              ? "Not saved yet"
              : "Draft matches the saved design"}
        </span>
        <span>{steps.find((entry) => entry.id === step)?.label}</span>
      </footer>
    </div>
  );
}

function errorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) {
    return error.message;
  }
  return fallback;
}

function BrandMark() {
  return (
    <svg viewBox="0 0 24 32" width="18" height="24" aria-hidden="true">
      <path d="M8 1h8v7H8zM8 24h8v7H8z" fill="#d6dcd0" />
      <circle cx="12" cy="16" r="9" fill="none" stroke="#365849" />
      <path d="M12 10v6l4 2" fill="none" stroke="#365849" />
    </svg>
  );
}
