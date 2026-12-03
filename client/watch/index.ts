import type { WatchConfig } from "../../shared/watch.js";
import { createWatchScene } from "./scene.js";
import type { WatchHandle } from "./types.js";

export type { WatchHandle } from "./types.js";

export function mountWatch(canvas: HTMLCanvasElement, initial: WatchConfig): WatchHandle {
  const scene = createWatchScene(canvas, initial);
  return {
    update: (config) => scene.update(config),
    setView: (view) => scene.setView(view),
    setFraming: (framing) => scene.setFraming(framing),
    dispose: () => scene.dispose(),
  };
}
