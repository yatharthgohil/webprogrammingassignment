import type { WatchConfig } from "../../shared/watch.js";

const TAU = Math.PI * 2;

export const presentationHandRotations = {
  hour: -((10 + 10 / 60) / 12) * TAU,
  minute: -(10 / 60) * TAU,
  second: -(30 / 60) * TAU,
};

export function secondsHandRotation(
  date: Date,
  mode: WatchConfig["movement"]["seconds"],
): number {
  const seconds = date.getSeconds() + (mode === "sweep" ? date.getMilliseconds() / 1000 : 0);
  return -(seconds / 60) * TAU;
}
