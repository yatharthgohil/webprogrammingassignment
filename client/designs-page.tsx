import { useCallback, useEffect, useState } from "react";
import { ApiError, type SavedDesign } from "../shared/design.js";
import { ConfirmDialog, StatusBanner } from "./dialogs";
import type { Route } from "./router";
import { designs } from "./designs";
import { DesignThumbnail } from "./thumbnail";

type ListState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; items: SavedDesign[] };

export function DesignsPage({ onNavigate }: { onNavigate: (route: Route) => void }) {
  const [state, setState] = useState<ListState>({ status: "loading" });
  const [pendingDelete, setPendingDelete] = useState<SavedDesign | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(() => {
    setState({ status: "loading" });
    designs
      .list()
      .then((items) => {
        setState({ status: "ready", items });
      })
      .catch((error: unknown) => {
        setState({
          status: "error",
          message: errorMessage(error, "Could not load saved designs."),
        });
      });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const confirmDelete = async () => {
    if (pendingDelete === null || deleting) {
      return;
    }
    setDeleting(true);
    setDeleteError(null);
    try {
      await designs.remove(pendingDelete.id);
      setPendingDelete(null);
      load();
    } catch (error: unknown) {
      setDeleteError(errorMessage(error, "Delete failed. The design is still in the list."));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <main className="designs-page">
      <header className="designs-page__header">
        <div>
          <p className="eyebrow">Library</p>
          <h1>Saved designs</h1>
        </div>
        <div className="designs-page__actions">
          <button
            type="button"
            className="btn btn--quiet"
            onClick={() => {
              onNavigate({ kind: "landing" });
            }}
          >
            Home
          </button>
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => {
              onNavigate({ kind: "studio", id: null });
            }}
          >
            Create a watch
          </button>
        </div>
      </header>

      {deleteError !== null ? (
        <StatusBanner tone="error" onDismiss={() => setDeleteError(null)}>
          {deleteError}
        </StatusBanner>
      ) : null}

      {state.status === "loading" ? (
        <p className="state-block" role="status">
          Loading designs…
        </p>
      ) : null}

      {state.status === "error" ? (
        <div className="state-block" role="alert">
          <p>{state.message}</p>
          <button type="button" className="btn btn--quiet" onClick={load}>
            Try again
          </button>
        </div>
      ) : null}

      {state.status === "ready" && state.items.length === 0 ? (
        <div className="state-block">
          <p>No saved designs yet.</p>
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => {
              onNavigate({ kind: "studio", id: null });
            }}
          >
            Create a watch
          </button>
        </div>
      ) : null}

      {state.status === "ready" && state.items.length > 0 ? (
        <ul className="design-grid">
          {state.items.map((design) => (
            <li key={design.id} className="design-card">
              <div className="design-card__thumb">
                <DesignThumbnail config={design.config} size={88} />
              </div>
              <div className="design-card__body">
                <h2>{design.name}</h2>
                <p className="design-card__meta">
                  Updated {formatDate(design.updatedAt)}
                  <br />
                  Created {formatDate(design.createdAt)}
                </p>
                <div className="design-card__actions">
                  <button
                    type="button"
                    className="btn btn--primary btn--small"
                    onClick={() => {
                      onNavigate({ kind: "studio", id: design.id });
                    }}
                  >
                    Open
                  </button>
                  <button
                    type="button"
                    className="btn btn--quiet btn--small"
                    onClick={() => {
                      onNavigate({ kind: "studio", id: design.id });
                    }}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn btn--danger btn--small"
                    onClick={() => {
                      setDeleteError(null);
                      setPendingDelete(design);
                    }}
                  >
                    Delete
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : null}

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Delete this design?"
        body={
          pendingDelete === null
            ? ""
            : `"${pendingDelete.name}" will be removed from saved designs. This cannot be undone.`
        }
        confirmLabel={deleting ? "Deleting…" : "Delete"}
        onConfirm={() => {
          void confirmDelete();
        }}
        onCancel={() => {
          if (!deleting) {
            setPendingDelete(null);
          }
        }}
      />
    </main>
  );
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function errorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) {
    return error.message;
  }
  return fallback;
}
