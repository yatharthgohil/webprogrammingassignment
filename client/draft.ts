import type { SavedDesign } from "../shared/design.js";
import { defaultWatch, type WatchConfig } from "../shared/watch.js";

export interface DraftSnapshot {
  name: string;
  config: WatchConfig;
}

export interface DraftState {
  id: string | null;
  name: string;
  config: WatchConfig;
  acknowledged: DraftSnapshot;
  saveState: "idle" | "saving" | "error";
  saveError: string | null;
}

export type DraftAction =
  | { type: "reset-new" }
  | { type: "load"; design: SavedDesign }
  | { type: "rename"; name: string }
  | { type: "set-config"; config: WatchConfig }
  | { type: "save-start" }
  | { type: "save-succeeded"; id: string; sent: DraftSnapshot }
  | { type: "save-failed"; message: string }
  | { type: "dismiss-error" };

export function createDraft(): DraftState {
  const config = defaultWatch();
  const name = "Untitled design";
  return {
    id: null,
    name,
    config,
    acknowledged: { name, config },
    saveState: "idle",
    saveError: null,
  };
}

export function draftReducer(state: DraftState, action: DraftAction): DraftState {
  switch (action.type) {
    case "reset-new":
      return createDraft();
    case "load": {
      const { design } = action;
      return {
        id: design.id,
        name: design.name,
        config: design.config,
        acknowledged: { name: design.name, config: design.config },
        saveState: "idle",
        saveError: null,
      };
    }
    case "rename":
      return { ...state, name: action.name, saveError: null };
    case "set-config":
      return { ...state, config: action.config, saveError: null };
    case "save-start":
      return { ...state, saveState: "saving", saveError: null };
    case "save-succeeded": {
      const unchanged =
        state.name === action.sent.name &&
        JSON.stringify(state.config) === JSON.stringify(action.sent.config);
      return {
        ...state,
        id: action.id,
        saveState: "idle",
        saveError: null,
        acknowledged: unchanged ? action.sent : state.acknowledged,
      };
    }
    case "save-failed":
      return { ...state, saveState: "error", saveError: action.message };
    case "dismiss-error":
      return { ...state, saveState: "idle", saveError: null };
    default: {
      const _exhaustive: never = action;
      return _exhaustive;
    }
  }
}

export function isDirty(draft: DraftState): boolean {
  return (
    draft.name !== draft.acknowledged.name ||
    JSON.stringify(draft.config) !== JSON.stringify(draft.acknowledged.config)
  );
}
