import {
  ACESFilmicToneMapping,
  Box3,
  DirectionalLight,
  MathUtils,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { CameraView, WatchConfig } from "../../shared/watch.js";
import { presentationHandRotations, secondsHandRotation } from "./clock.js";
import { buildWatchModel } from "./geometry.js";
import type { WatchModel, WatchPresentation } from "./types.js";

const VIEW_DIRECTIONS: Record<CameraView, Vector3> = {
  "three-quarter": new Vector3(0.38, 0.46, 1).normalize(),
  front: new Vector3(0, 0, 1),
  side: new Vector3(1, 0.02, 0).normalize(),
  back: new Vector3(0, 0.04, -1).normalize(),
};

const TWEEN_MS = 620;
const FIT_MARGIN = 1.08;
const SHOWCASE_DIRECTION = new Vector3(0.95, 0.28, 1).normalize();
const SHOWCASE_ROTATION_SECONDS = 54;

export interface WatchScene {
  update(config: WatchConfig): void;
  setView(view: CameraView): void;
  setFraming(framing: "detail" | "full"): void;
  dispose(): void;
}

interface CameraTween {
  start: number;
  fromPosition: Vector3;
  toPosition: Vector3;
  fromTarget: Vector3;
  toTarget: Vector3;
}

interface Framing {
  center: Vector3;
  position: Vector3;
  distance: number;
}

function createRenderer(canvas: HTMLCanvasElement): WebGLRenderer {
  try {
    const renderer = new WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1;
    renderer.setClearColor(0x000000, 0);
    return renderer;
  } catch (cause) {
    throw new Error(
      "The 3D preview could not start because WebGL is unavailable. Enable hardware acceleration or open the studio in a current Chrome, Edge, or Firefox.",
      { cause },
    );
  }
}

export function createWatchScene(
  canvas: HTMLCanvasElement,
  initial: WatchConfig,
  presentation: WatchPresentation = "editor",
): WatchScene {
  const renderer = createRenderer(canvas);
  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 0.1, 4000);

  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environment = pmrem.fromScene(room, 0.04);
  scene.environment = environment.texture;
  scene.environmentIntensity = 0.7;
  room.dispose();
  pmrem.dispose();

  const keyLight = new DirectionalLight(0xffffff, 2.2);
  keyLight.position.set(-55, 95, 120);
  scene.add(keyLight);
  const fillLight = new DirectionalLight(0xdfe8f2, 0.7);
  fillLight.position.set(110, -15, 80);
  scene.add(fillLight);
  const rimLight = new DirectionalLight(0xffffff, 1.15);
  rimLight.position.set(15, 55, -130);
  scene.add(rimLight);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.rotateSpeed = 0.7;
  controls.zoomSpeed = 0.8;
  controls.enableZoom = presentation !== "showcase";
  controls.minPolarAngle = Math.PI * 0.08;
  controls.maxPolarAngle = Math.PI * 0.92;

  const motionPreference = matchMedia("(prefers-reduced-motion: reduce)");
  let reduceMotion = motionPreference.matches;
  controls.autoRotate = presentation === "showcase" && !reduceMotion;
  controls.autoRotateSpeed = 60 / SHOWCASE_ROTATION_SECONDS;

  let model: WatchModel | null = null;
  let modelBox = new Box3();
  let configKey = "";
  let secondsMode = initial.movement.seconds;
  let currentView: CameraView = "three-quarter";
  let framing: "detail" | "full" = presentation === "showcase" ? "full" : "detail";
  let autoFrame = true;
  let tween: CameraTween | null = null;
  let width = 0;
  let height = 0;
  let raf = 0;
  let disposed = false;
  let lastRenderTime: number | null = null;

  if (!canvas.hasAttribute("aria-label")) {
    canvas.setAttribute(
      "aria-label",
      "Interactive 3D watch preview. Drag to rotate and scroll to zoom.",
    );
  }

  function measure(): boolean {
    const nextWidth = Math.floor(canvas.clientWidth);
    const nextHeight = Math.floor(canvas.clientHeight);
    if (nextWidth <= 0 || nextHeight <= 0) return false;
    if (nextWidth === width && nextHeight === height) return false;
    width = nextWidth;
    height = nextHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    return true;
  }

  function computeDistance(direction: Vector3): number {
    const center = modelBox.getCenter(new Vector3());
    const right = new Vector3().crossVectors(camera.up, direction).normalize();
    const up = new Vector3().crossVectors(direction, right).normalize();
    const framedBox = modelBox.clone();
    if (framing === "detail") {
      const half = framedBox.getSize(new Vector3()).multiplyScalar(0.5);
      half.y *= 0.63;
      framedBox.set(center.clone().sub(half), center.clone().add(half));
    }
    const min = framedBox.min;
    const max = framedBox.max;
    const corner = new Vector3();
    let halfWidth = 0;
    let halfHeight = 0;
    let halfDepth = 0;
    for (let x = 0; x < 2; x++) {
      for (let y = 0; y < 2; y++) {
        for (let z = 0; z < 2; z++) {
          corner
            .set(x === 0 ? min.x : max.x, y === 0 ? min.y : max.y, z === 0 ? min.z : max.z)
            .sub(center);
          halfWidth = Math.max(halfWidth, Math.abs(corner.dot(right)));
          halfHeight = Math.max(halfHeight, Math.abs(corner.dot(up)));
          halfDepth = Math.max(halfDepth, Math.abs(corner.dot(direction)));
        }
      }
    }
    const verticalFov = MathUtils.degToRad(camera.fov);
    const horizontalFov =
      2 * Math.atan(Math.tan(verticalFov / 2) * Math.max(camera.aspect, 0.0001));
    const needed = Math.max(
      halfHeight / Math.tan(verticalFov / 2),
      halfWidth / Math.tan(horizontalFov / 2),
    );
    return (needed + halfDepth) * FIT_MARGIN;
  }

  function framingFor(view: CameraView): Framing {
    const direction = presentation === "showcase" && view === "three-quarter"
      ? SHOWCASE_DIRECTION
      : VIEW_DIRECTIONS[view];
    const center = modelBox.getCenter(new Vector3());
    const distance = computeDistance(direction);
    const position = center.clone().addScaledVector(direction, distance);
    return { center, position, distance };
  }

  function applyBounds(distance: number): void {
    controls.minDistance = distance * 0.35;
    controls.maxDistance = distance * 2.4;
  }

  function frameView(view: CameraView, immediate: boolean): void {
    controls.enableDamping = false;
    controls.update();
    controls.enableDamping = true;
    currentView = view;
    const framing = framingFor(view);
    applyBounds(framing.distance);
    if (immediate || reduceMotion || presentation === "showcase") {
      tween = null;
      controls.enabled = true;
      controls.target.copy(framing.center);
      camera.position.copy(framing.position);
      controls.update();
      return;
    }
    tween = {
      start: performance.now(),
      fromPosition: camera.position.clone(),
      toPosition: framing.position,
      fromTarget: controls.target.clone(),
      toTarget: framing.center,
    };
    controls.enabled = false;
  }

  function applyTween(now: number): void {
    if (!tween) return;
    const progress = Math.min(1, (now - tween.start) / TWEEN_MS);
    const eased = progress < 0.5
      ? 4 * progress * progress * progress
      : 1 - Math.pow(-2 * progress + 2, 3) / 2;
    camera.position.lerpVectors(tween.fromPosition, tween.toPosition, eased);
    controls.target.lerpVectors(tween.fromTarget, tween.toTarget, eased);
    camera.lookAt(controls.target);
    if (progress >= 1) {
      camera.position.copy(tween.toPosition);
      controls.target.copy(tween.toTarget);
      tween = null;
      controls.enabled = true;
      controls.update();
    }
  }

  function render(now: number): void {
    if (width === 0 || height === 0) return;
    const elapsed = lastRenderTime === null ? 0 : Math.min((now - lastRenderTime) / 1000, 0.1);
    lastRenderTime = now;
    if (tween) applyTween(now);
    else controls.update(elapsed);
    if (model) {
      const date = new Date();
      model.secondHand.rotation.z = secondsHandRotation(date, secondsMode);
      model.updateCalendar(date);
    }
    renderer.render(scene, camera);
  }

  function tick(now: number): void {
    raf = 0;
    if (document.hidden || disposed) return;
    if ((width === 0 || height === 0) && !measure()) {
      raf = requestAnimationFrame(tick);
      return;
    }
    render(now);
    raf = requestAnimationFrame(tick);
  }

  function startLoop(): void {
    if (disposed || raf !== 0 || document.hidden) return;
    raf = requestAnimationFrame(tick);
  }

  function stopLoop(): void {
    lastRenderTime = null;
    if (raf !== 0) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  }

  function onVisibility(): void {
    if (document.hidden) {
      stopLoop();
      return;
    }
    render(performance.now());
    startLoop();
  }

  function onMotionPreference(): void {
    reduceMotion = motionPreference.matches;
    controls.autoRotate = presentation === "showcase" && !reduceMotion;
    if (reduceMotion) {
      controls.enableDamping = false;
      controls.update(0);
      controls.enableDamping = true;
    }
  }

  function onInteractionStart(): void {
    autoFrame = false;
    if (tween) {
      tween = null;
      controls.enabled = true;
    }
  }

  const observer = new ResizeObserver(() => {
    if (!measure()) return;
    if (autoFrame) {
      frameView(currentView, true);
    } else {
      const offset = camera.position.clone().sub(controls.target);
      const distance = computeDistance(offset.clone().normalize());
      applyBounds(distance);
      camera.position.copy(controls.target).add(
        offset.setLength(Math.max(offset.length(), distance)),
      );
      controls.update();
    }
  });
  observer.observe(canvas);
  controls.addEventListener("start", onInteractionStart);
  document.addEventListener("visibilitychange", onVisibility);
  motionPreference.addEventListener("change", onMotionPreference);

  function rebuild(config: WatchConfig): void {
    const next = buildWatchModel(config, presentation);
    if (model) {
      scene.remove(model.root);
      model.dispose();
    }
    scene.add(next.root);
    next.hourHand.rotation.z = presentationHandRotations.hour;
    next.minuteHand.rotation.z = presentationHandRotations.minute;
    next.secondHand.rotation.z = presentationHandRotations.second;
    next.root.updateMatrixWorld(true);
    model = next;
    modelBox = new Box3().setFromObject(next.root);
    if (presentation === "showcase") {
      const center = modelBox.getCenter(new Vector3());
      const half = modelBox.getSize(new Vector3()).multiplyScalar(0.5);
      const radius = Math.hypot(half.x, half.z);
      modelBox.min.x = center.x - radius;
      modelBox.max.x = center.x + radius;
      modelBox.min.z = center.z - radius;
      modelBox.max.z = center.z + radius;
    }
    configKey = JSON.stringify(config);
    secondsMode = config.movement.seconds;
  }

  function update(config: WatchConfig): void {
    if (disposed) return;
    const key = JSON.stringify(config);
    if (key === configKey) return;
    try {
      rebuild(config);
    } catch (cause) {
      throw new Error(
        "The watch could not be rebuilt from those settings. The previous design is still shown.",
        { cause },
      );
    }
  }

  function setView(view: CameraView): void {
    if (disposed) return;
    autoFrame = true;
    frameView(view, reduceMotion);
  }

  function setFraming(next: "detail" | "full"): void {
    if (disposed || framing === next) return;
    framing = next;
    autoFrame = true;
    frameView(currentView, reduceMotion);
  }

  function dispose(): void {
    if (disposed) return;
    disposed = true;
    stopLoop();
    observer.disconnect();
    document.removeEventListener("visibilitychange", onVisibility);
    motionPreference.removeEventListener("change", onMotionPreference);
    controls.removeEventListener("start", onInteractionStart);
    controls.dispose();
    if (model) {
      scene.remove(model.root);
      model.dispose();
      model = null;
    }
    scene.environment = null;
    environment.dispose();
    renderer.dispose();
  }

  try {
    rebuild(initial);
    measure();
    frameView("three-quarter", true);
    render(performance.now());
    startLoop();
  } catch (cause) {
    dispose();
    throw cause;
  }

  return { update, setView, setFraming, dispose };
}
