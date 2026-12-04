import assert from "node:assert/strict";
import { test } from "node:test";
import { presentationHandRotations, secondsHandRotation } from "../client/watch/clock.js";

test("seconds tick at whole seconds or sweep while presentation hour and minute stay at 10:10", () => {
  const before = new Date("2026-12-03T10:10:12.100Z");
  const withinSecond = new Date("2026-12-03T10:10:12.900Z");
  const nextSecond = new Date("2026-12-03T10:10:13.000Z");
  const radiansPerSecond = (Math.PI * 2) / 60;

  assert.equal(secondsHandRotation(before, "tick"), secondsHandRotation(withinSecond, "tick"));
  assert.ok(Math.abs(
    secondsHandRotation(nextSecond, "tick") - secondsHandRotation(before, "tick") + radiansPerSecond,
  ) < 1e-12);
  assert.ok(Math.abs(
    secondsHandRotation(withinSecond, "sweep") - secondsHandRotation(before, "sweep")
      + 0.8 * radiansPerSecond,
  ) < 1e-12);
  assert.deepEqual(presentationHandRotations, {
    hour: -((10 + 10 / 60) / 12) * Math.PI * 2,
    minute: -(10 / 60) * Math.PI * 2,
    second: -Math.PI,
  });
});
