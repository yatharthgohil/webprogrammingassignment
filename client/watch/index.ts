import type { WatchConfig } from "../../shared/watch.js";
import { createWatchScene } from "./scene.js";
import type { WatchHandle, WatchPresentation } from "./types.js";

export type { WatchHandle } from "./types.js";

export function mountWatch(
  canvas: HTMLCanvasElement,
  initial: WatchConfig,
  presentation: WatchPresentation = "editor",
): WatchHandle {
  const scene = createWatchScene(canvas, initial, presentation);
  return {
    update: (config) => scene.update(config),
    setView: (view) => scene.setView(view),
    setFraming: (framing) => scene.setFraming(framing),
    dispose: () => scene.dispose(),
  };
}
