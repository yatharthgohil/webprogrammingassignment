import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { ApiError } from "../shared/design.js";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { movements, straps, type WatchConfig } from "../shared/watch.js";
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
  account,
}: {
  route: Extract<Route, { kind: "studio" }>;
  onNavigate: (route: Route) => void;
  onDirtyChange: (dirty: boolean) => void;
  onSavingChange: (saving: boolean) => void;
  onRouteChange: (route: Route) => void;
  account: ReactNode;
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

  const movement = movements.find((entry) => entry.value === draft.config.movement.kind)?.label ?? "Movement";
  const strap = straps.find((entry) => entry.value === draft.config.strap.style)?.label ?? "Strap";
  const stageSubtitle = `${draft.config.case.diameterMm} mm · ${movement} · ${strap}`;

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
          aria-label="Yatharth's Watch Studio home"
          onClick={(event) => {
            event.preventDefault();
            onNavigate({ kind: "landing" });
          }}
        >
          <BrandMark />
          <span>Yatharth&apos;s Watch Studio</span>
        </a>

        <div className="actions">
          <a
            className="btn btn--quiet btn--small library"
            href="/designs"
            aria-label="Back to gallery"
            onClick={(event) => {
              event.preventDefault();
              onNavigate({ kind: "designs" });
            }}
          >
            <ArrowLeft size={15} aria-hidden="true" />
            Gallery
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
          {account}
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

      <Stage
        config={draft.config}
        title={stageTitle}
        name={draft.name}
        onNameChange={setName}
        saveStatus={draft.saveState === "saving" ? "Saving…" : dirty ? "Unsaved changes" : draft.id === null ? "Not saved yet" : "Saved"}
        dirty={dirty}
        subtitle={stageSubtitle}
        fullscreen={fullscreen}
        onToggleFullscreen={setFullscreen}
      />

      <Inspector
        step={step}
        onStepChange={setStep}
        config={draft.config}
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
        onBackToGallery={() => onNavigate({ kind: "designs" })}
      />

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
      <path d="M8 1h8v7H8zM8 24h8v7H8z" fill="currentColor" opacity="0.25" />
      <circle cx="12" cy="16" r="9" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M12 10v6l4 2" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}
