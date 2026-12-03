import type { WatchConfig } from "../../shared/watch.js";

const TAU = Math.PI * 2;

export interface HandRotations {
  hour: number;
  minute: number;
  second: number;
}

export function handRotations(
  date: Date,
  secondsMode: WatchConfig["movement"]["seconds"],
): HandRotations {
  const wholeSeconds = date.getSeconds();
  const seconds =
    secondsMode === "sweep" ? wholeSeconds + date.getMilliseconds() / 1000 : wholeSeconds;
  const minutes = date.getMinutes() + seconds / 60;
  const hours = (date.getHours() % 12) + minutes / 60;
  return {
    hour: -(hours / 12) * TAU,
    minute: -(minutes / 60) * TAU,
    second: -(seconds / 60) * TAU,
  };
}
