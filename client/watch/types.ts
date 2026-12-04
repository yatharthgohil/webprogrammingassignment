import type { Group, Object3D } from "three";
import type { CameraView, WatchConfig } from "../../shared/watch.js";

export type WatchPresentation = "editor" | "showcase";

export interface WatchModel {
  root: Group;
  hourHand: Object3D;
  minuteHand: Object3D;
  secondHand: Object3D;
  updateCalendar(date: Date): void;
  dispose(): void;
}

export interface WatchHandle {
  update(config: WatchConfig): void;
  setView(view: CameraView): void;
  setFraming(framing: "detail" | "full"): void;
  dispose(): void;
}
