import {
  BufferGeometry, CanvasTexture, Color, CylinderGeometry, Float32BufferAttribute,
  ExtrudeGeometry, Group, Mesh, MeshStandardMaterial, Path, PlaneGeometry,
  Shape, SphereGeometry, SRGBColorSpace, TorusGeometry, Vector3,
} from "three";
import type { WatchConfig } from "../../shared/watch.js";
import type { WatchModel, WatchPresentation } from "./types.js";

interface Profile {
  x: number;
  y: number;
  corner: number;
  round: boolean;
}

function outline(profile: Profile, inset = 0): Shape {
  const shape = new Shape();
  const x = profile.x - inset;
  const y = profile.y - inset;
  if (profile.round) {
    shape.absarc(0, 0, x, 0, Math.PI * 2, false);
    return shape;
  }
  const r = Math.min(x, y, Math.max(0.02, profile.corner - inset));
  shape.moveTo(-x + r, -y);
  shape.lineTo(x - r, -y);
  shape.quadraticCurveTo(x, -y, x, -y + r);
  shape.lineTo(x, y - r);
  shape.quadraticCurveTo(x, y, x - r, y);
  shape.lineTo(-x + r, y);
  shape.quadraticCurveTo(-x, y, -x, y - r);
  shape.lineTo(-x, -y + r);
  shape.quadraticCurveTo(-x, -y, -x + r, -y);
  return shape;
}

function ring(profile: Profile, outerInset: number, innerInset: number): Shape {
  const shape = outline(profile, outerInset);
  shape.holes.push(new Path(outline(profile, innerInset).getPoints(96).reverse()));
  return shape;
}

function edgePoint(profile: Profile, angle: number, inset: number): [number, number] {
  const dx = Math.sin(angle);
  const dy = Math.cos(angle);
  const x = profile.x - inset;
  const y = profile.y - inset;
  if (profile.round) return [dx * x, dy * y];
  const r = Math.min(x, y, Math.max(0.02, profile.corner - inset));
  let lo = 0;
  let hi = Math.hypot(x, y);
  for (let i = 0; i < 20; i++) {
    const mid = (lo + hi) / 2;
    const qx = Math.abs(dx * mid) - (x - r);
    const qy = Math.abs(dy * mid) - (y - r);
    const distance = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
    if (distance > 0) hi = mid;
    else lo = mid;
  }
  return [dx * lo, dy * lo];
}

function closeStrap(group: Group, side: number, start: number, length: number, z: number): void {
  const radiusY = start + 9;
  const radiusZ = 31;
  const startAngle = Math.asin(start / radiusY);
  const centerZ = z - radiusZ * Math.cos(startAngle);
  const maxSegmentLength = 2;
  group.updateWorldMatrix(true, true);

  for (const child of group.children) {
    if (!(child instanceof Mesh)) continue;
    const geometry = child.geometry;
    const position = geometry.getAttribute("position");
    const index = geometry.getIndex();
    const vertices: number[] = [];

    function append(point: Vector3): void {
      const distance = side * point.y - start;
      const angle = startAngle + distance / length * (Math.PI - startAngle);
      const depth = point.z - z;
      vertices.push(
        point.x,
        side * (radiusY + depth) * Math.sin(angle),
        centerZ + (radiusZ + depth) * Math.cos(angle),
      );
    }

    function clipAtY(polygon: Vector3[], boundary: number, keepAbove: boolean): Vector3[] {
      const clipped: Vector3[] = [];
      for (let i = 0; i < polygon.length; i++) {
        const point = polygon[i];
        const next = polygon[(i + 1) % polygon.length];
        const inside = keepAbove ? point.y >= boundary : point.y <= boundary;
        const nextInside = keepAbove ? next.y >= boundary : next.y <= boundary;
        if (inside) clipped.push(point);
        if (inside !== nextInside) {
          clipped.push(point.clone().lerp(next, (boundary - point.y) / (next.y - point.y)));
        }
      }
      return clipped;
    }

    function appendStrips(a: Vector3, b: Vector3, c: Vector3): void {
      const minY = Math.min(a.y, b.y, c.y);
      const maxY = Math.max(a.y, b.y, c.y);
      if (maxY - minY < 0.000001) {
        append(a);
        append(b);
        append(c);
        return;
      }
      const firstStrip = Math.floor(minY / maxSegmentLength);
      const lastStrip = Math.ceil(maxY / maxSegmentLength);
      for (let strip = firstStrip; strip < lastStrip; strip++) {
        const bottom = strip * maxSegmentLength;
        const top = (strip + 1) * maxSegmentLength;
        const polygon = clipAtY(clipAtY([a, b, c], bottom, true), top, false);
        for (let i = 1; i < polygon.length - 1; i++) {
          append(polygon[0]);
          append(polygon[i]);
          append(polygon[i + 1]);
        }
      }
    }

    const count = index?.count ?? position.count;
    for (let i = 0; i < count; i += 3) {
      const a = new Vector3().fromBufferAttribute(position, index?.getX(i) ?? i).applyMatrix4(child.matrixWorld);
      const b = new Vector3().fromBufferAttribute(position, index?.getX(i + 1) ?? i + 1).applyMatrix4(child.matrixWorld);
      const c = new Vector3().fromBufferAttribute(position, index?.getX(i + 2) ?? i + 2).applyMatrix4(child.matrixWorld);
      appendStrips(a, b, c);
    }
    geometry.setIndex(null);
    geometry.setAttribute("position", new Float32BufferAttribute(vertices, 3));
    geometry.deleteAttribute("normal");
    geometry.deleteAttribute("uv");
    geometry.clearGroups();
    geometry.computeVertexNormals();
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    child.position.set(0, 0, 0);
    child.rotation.set(0, 0, 0);
    child.scale.set(1, 1, 1);
  }
}

export function buildWatchModel(
  config: WatchConfig,
  presentation: WatchPresentation = "editor",
): WatchModel {
  const root = new Group();
  root.name = "watch-model";
  const geometries = new Set<BufferGeometry>();
  const materials = new Set<MeshStandardMaterial>();
  const textures = new Set<CanvasTexture>();
  const diameter = config.case.diameterMm;
  const thickness = config.case.thicknessMm;
  const profile: Profile = {
    round: config.case.shape === "round",
    x: diameter * (config.case.shape === "rectangular" ? 0.4 : 0.5),
    y: diameter * (config.case.shape === "rectangular" ? 0.56 : 0.5),
    corner: diameter * (config.case.shape === "cushion" ? 0.23 : 0.09),
  };
  const roughness = { polished: 0.2, brushed: 0.43, matte: 0.77 }[config.case.finish];
  function material(color: string | Color, metalness = 0.85, surfaceRoughness = roughness) {
    const result = new MeshStandardMaterial({ color, metalness, roughness: surfaceRoughness });
    materials.add(result);
    return result;
  }
  const caseMaterial = material(config.case.color);
  const bezelMaterial = material(config.bezel.color);
  const dialMaterial = material(config.dial.color, 0.22, 0.55);
  const markerMaterial = material(config.dial.markerColor, 0.6, 0.3);
  const handMaterial = material(config.hands.color, 0.65, 0.24);
  const secondMaterial = material(config.hands.secondsColor, 0.65, 0.3);
  const darkMaterial = material(new Color(config.case.color).multiplyScalar(0.35), 0.65, 0.56);
  const strapMaterial = material(config.strap.color, config.strap.style === "metal" ? 0.85 : 0.02, config.strap.style === "metal" ? roughness : 0.82);
  const strapDetailMaterial = material(new Color(config.strap.color).multiplyScalar(0.55), config.strap.style === "metal" ? 0.8 : 0, 0.67);
  const stitchMaterial = material(new Color(config.strap.color).lerp(new Color("#e4d9bf"), 0.65), 0, 0.95);

  function mesh(name: string, geometry: BufferGeometry, surface: MeshStandardMaterial, x = 0, y = 0, z = 0, parent = root) {
    geometries.add(geometry);
    const result = new Mesh(geometry, surface);
    result.name = name;
    result.position.set(x, y, z);
    result.castShadow = true;
    result.receiveShadow = true;
    parent.add(result);
    return result;
  }
  function extrude(name: string, shape: Shape, depth: number, bevel: number, surface: MeshStandardMaterial, z: number, parent = root, curveSegments = 48) {
    return mesh(name, new ExtrudeGeometry(shape, {
      depth, steps: 1, bevelEnabled: bevel > 0, bevelSegments: 3,
      bevelSize: bevel, bevelThickness: bevel, curveSegments,
    }), surface, 0, 0, z, parent);
  }
  function box(name: string, width: number, length: number, depth: number, surface: MeshStandardMaterial, x: number, y: number, z: number, parent = root) {
    const shape = outline({ x: width / 2, y: length / 2, corner: Math.min(width, length) * 0.15, round: false });
    const result = extrude(name, shape, depth, Math.min(0.18, depth / 3), surface, z - depth / 2, parent, 4);
    result.position.x = x;
    result.position.y = y;
    return result;
  }
  function cylinder(name: string, radius: number, depth: number, surface: MeshStandardMaterial, x: number, y: number, z: number, parent = root) {
    const result = mesh(name, new CylinderGeometry(radius, radius, depth, 48), surface, x, y, z, parent);
    result.rotation.x = Math.PI / 2;
    return result;
  }
  function canvasTexture(width: number, height: number) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Watch textures require a 2D canvas context.");
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    textures.add(texture);
    return { canvas, context, texture };
  }

  extrude("case-middle", outline(profile, 0.6), thickness - 1.2, 0.6, caseMaterial, 0.6);
  extrude("case-back", outline(profile, 1.4), 0.35, 0.18, darkMaterial, 0.2);
  extrude("case-back-medallion", outline(profile, 4), 0.15, 0.12, caseMaterial, 0.02);
  for (let i = 0; i < 6; i++) {
    const [x, y] = edgePoint(profile, i * Math.PI / 3 + Math.PI / 6, 3);
    cylinder(`back-screw-${i}`, 0.65, 0.18, darkMaterial, x, y, 0.02);
    box(`back-screw-slot-${i}`, 0.8, 0.13, 0.06, caseMaterial, x, y, -0.1);
  }

  const openingInset = config.bezel.style === "dive" ? 4.3 : 3;
  const dialZ = thickness + 0.1;
  extrude("bezel-open-ring", ring(profile, 0.65, openingInset), 0.85, 0.2, bezelMaterial, thickness - 0.4);
  extrude("dial-recess", outline(profile, openingInset - 0.1), 0.22, 0, dialMaterial, dialZ - 0.22);
  extrude("dial-rehaut", ring(profile, openingInset, openingInset + 0.45), 0.32, 0, markerMaterial, dialZ);
  if (config.bezel.style === "fluted") {
    for (let i = 0; i < 96; i++) {
      const angle = i * Math.PI * 2 / 96;
      const [x, y] = edgePoint(profile, angle, 1.6);
      const flute = box(`bezel-flute-${i}`, 0.38, 1.55, 0.35, bezelMaterial, x, y, thickness + 0.6);
      flute.rotation.z = -angle;
    }
  }
  if (config.bezel.style === "dive") {
    const labelSurface = material(new Color(config.bezel.color).getHSL({ h: 0, s: 0, l: 0 }).l > 0.45 ? "#202624" : "#f3eee0", 0.1, 0.7);
    for (let i = 0; i < 60; i++) {
      const angle = i * Math.PI / 30;
      const [x, y] = edgePoint(profile, angle, 2.3);
      if (i % 10 !== 0) {
        const tick = box(`bezel-minute-${i}`, 0.22, i % 5 === 0 ? 1.1 : 0.55, 0.08, labelSurface, x, y, thickness + 0.71);
        tick.rotation.z = -angle;
      }
    }
    const { context, texture } = canvasTexture(1024, 1024);
    context.fillStyle = labelSurface.color.getStyle();
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.font = "bold 30px sans-serif";
    for (let i = 0; i < 6; i++) {
      const [x, y] = edgePoint(profile, i * Math.PI / 3, 2.3);
      context.fillText(i === 0 ? "\u25b2" : String(i * 10), 512 + x / profile.x * 512, 512 - y / profile.y * 512);
    }
    const surface = material("#ffffff", 0, 0.7);
    surface.map = texture;
    surface.transparent = true;
    surface.depthWrite = false;
    mesh("bezel-timing-labels", new PlaneGeometry(profile.x * 2, profile.y * 2), surface, 0, 0, thickness + 0.78);
  }

  const markerInset = openingInset + 2;
  for (let i = 0; i < 60; i++) {
    const angle = i * Math.PI / 30;
    const [x, y] = edgePoint(profile, angle, openingInset + 0.95);
    const tick = box(`minute-track-${i}`, i % 5 === 0 ? 0.23 : 0.12, i % 5 === 0 ? 0.8 : 0.4, 0.07, markerMaterial, x, y, dialZ + 0.12);
    tick.rotation.z = -angle;
  }
  if (config.dial.markers === "arabic" || config.dial.markers === "roman") {
    const roman = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
    const { context, texture } = canvasTexture(1024, 1024);
    context.fillStyle = config.dial.markerColor;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.font = config.dial.markers === "roman" ? "54px serif" : "500 57px sans-serif";
    for (let i = 0; i < 12; i++) {
      if (i === 3 && config.dial.calendar !== "none") continue;
      const [x, y] = edgePoint(profile, i * Math.PI / 6, markerInset + 0.6);
      context.fillText(config.dial.markers === "roman" ? roman[i] ?? "" : String(i === 0 ? 12 : i), 512 + x / profile.x * 512, 512 - y / profile.y * 512);
    }
    const surface = material("#ffffff", 0.1, 0.6);
    surface.map = texture;
    surface.transparent = true;
    surface.depthWrite = false;
    mesh("dial-numerals", new PlaneGeometry(profile.x * 2, profile.y * 2), surface, 0, 0, dialZ + 0.18);
  } else {
    for (let i = 0; i < 12; i++) {
      if (config.dial.markers === "minimal" && i % 3 !== 0) continue;
      if (i === 3 && config.dial.calendar !== "none") continue;
      const angle = i * Math.PI / 6;
      const [x, y] = edgePoint(profile, angle, markerInset);
      const baton = box(`hour-index-${i}`, i === 0 ? 0.95 : 0.65, config.dial.markers === "minimal" ? 0.75 : 1.9, 0.23, markerMaterial, x, y, dialZ + 0.24);
      baton.rotation.z = -angle;
    }
  }

  let calendarUpdate = (_date: Date): void => {};
  if (config.dial.calendar !== "none") {
    const width = Math.min(
      config.dial.calendar === "day-date" ? 7.5 : 3.4,
      (profile.x - openingInset) * 0.7,
    );
    const x = (profile.x - openingInset) * 0.57;
    box("calendar-frame", width + 0.7, 3.1, 0.17, markerMaterial, x, 0, dialZ + 0.2);
    const { context, texture } = canvasTexture(512, 128);
    const surface = material("#ffffff", 0, 0.85);
    surface.map = texture;
    mesh("calendar-window", new PlaneGeometry(width, 2.5), surface, x, 0, dialZ + 0.31);
    let dateKey = "";
    calendarUpdate = (date: Date) => {
      const nextKey = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
      if (dateKey === nextKey) return;
      dateKey = nextKey;
      context.fillStyle = "#eeeade";
      context.fillRect(0, 0, 512, 128);
      context.fillStyle = "#202624";
      context.font = "500 82px sans-serif";
      context.textAlign = "center";
      context.textBaseline = "middle";
      const weekday = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"][date.getDay()];
      context.fillText(config.dial.calendar === "day-date" ? `${weekday} ${date.getDate()}` : String(date.getDate()), 256, 68);
      texture.needsUpdate = true;
    };
    calendarUpdate(new Date());
  }

  function hand(name: string, length: number, width: number, z: number): Group {
    const pivot = new Group();
    pivot.name = name;
    pivot.position.z = z;
    root.add(pivot);
    const shape = new Shape();
    if (config.hands.style === "dauphine") {
      shape.moveTo(0, -1.3);
      shape.lineTo(-width / 2, length * 0.22);
      shape.lineTo(0, length);
      shape.lineTo(width / 2, length * 0.22);
    } else if (config.hands.style === "sword") {
      shape.moveTo(-width * 0.22, -1.6);
      shape.lineTo(-width / 2, length * 0.35);
      shape.lineTo(-width * 0.36, length * 0.78);
      shape.lineTo(0, length);
      shape.lineTo(width * 0.36, length * 0.78);
      shape.lineTo(width / 2, length * 0.35);
      shape.lineTo(width * 0.22, -1.6);
    } else {
      shape.moveTo(-width / 2, -1.2);
      shape.lineTo(-width / 2, length - 0.5);
      shape.lineTo(0, length);
      shape.lineTo(width / 2, length - 0.5);
      shape.lineTo(width / 2, -1.2);
    }
    shape.closePath();
    extrude(`${name}-blade`, shape, 0.16, 0.04, handMaterial, 0, pivot);
    if (config.hands.style === "dauphine") {
      const facet = new Shape();
      facet.moveTo(0, -0.8);
      facet.lineTo(0, length - 0.15);
      facet.lineTo(width * 0.42, length * 0.22);
      facet.closePath();
      extrude(`${name}-facet`, facet, 0.015, 0, material(new Color(config.hands.color).multiplyScalar(0.65), 0.8, 0.3), 0.22, pivot);
    } else {
      box(`${name}-inlay`, width * 0.25, length * 0.62, 0.025, dialMaterial, 0, length * 0.47, 0.22, pivot);
    }
    return pivot;
  }
  const handReach = Math.min(profile.x, profile.y) - openingInset;
  const hourHand = hand("hour-hand-pivot", handReach * 0.61, 1.65, dialZ + 0.65);
  const minuteHand = hand("minute-hand-pivot", handReach * 0.86, 1.1, dialZ + 1.0);
  const secondHand = new Group();
  secondHand.name = "second-hand-pivot";
  secondHand.position.z = dialZ + 1.48;
  root.add(secondHand);
  box("seconds-needle", 0.22, handReach * 1.15, 0.1, secondMaterial, 0, handReach * 0.35, 0, secondHand);
  const counterweight = mesh("seconds-counterweight", new TorusGeometry(0.8, 0.16, 8, 24), secondMaterial, 0, -handReach * 0.2, 0, secondHand);
  counterweight.castShadow = false;
  cylinder("hand-pinion", 0.72, 0.28, secondMaterial, 0, 0, dialZ + 1.65);
  const crystalMaterial = material("#dae9e5", 0, 0.12);
  crystalMaterial.transparent = true;
  crystalMaterial.opacity = 0.035;
  crystalMaterial.depthWrite = false;
  const crystal = extrude("crystal", outline(profile, openingInset + 0.2), 0.12, 0.12, crystalMaterial, dialZ + 2.05);
  crystal.castShadow = false;
  crystal.receiveShadow = false;

  const crownX = profile.x + 1.55;
  const crownZ = thickness * 0.56;
  const stem = cylinder("crown-stem", 1.2, 2.6, caseMaterial, profile.x + 0.4, 0, crownZ);
  stem.rotation.set(0, 0, Math.PI / 2);
  if (config.crown.style === "onion") {
    const onion = mesh("onion-crown", new SphereGeometry(2.4, 32, 20), caseMaterial, crownX + 0.6, 0, crownZ);
    onion.scale.x = 0.8;
  } else {
    const crown = cylinder("coin-crown", 2.2, 2.5, caseMaterial, crownX + 0.6, 0, crownZ);
    crown.rotation.set(0, 0, Math.PI / 2);
  }
  for (let i = 0; i < 24; i++) {
    const a = i * Math.PI / 12;
    const ridge = box(`crown-knurl-${i}`, 1.9, 0.19, 0.2, caseMaterial, crownX + 0.6, Math.sin(a) * 2.15, crownZ + Math.cos(a) * 2.15);
    ridge.rotation.x = -a;
  }
  if (config.crown.style === "guarded") {
    for (const side of [-1, 1]) box(`crown-guard-${side}`, 3.8, 1.7, thickness * 0.45, caseMaterial, profile.x + 0.5, side * 3.2, crownZ);
  }

  const strapWidth = config.lugs.widthMm;
  const lugLength = config.lugs.lengthMm;
  const strapZ = thickness * 0.33;
  const attachmentY = profile.round
    ? Math.sqrt(profile.y ** 2 - (strapWidth / 2) ** 2)
    : profile.y - 1;
  const strapStart = attachmentY + lugLength - 1.3;
  for (const side of [-1, 1]) {
    for (const across of [-1, 1]) {
      box(`lug-${side}-${across}`, 2.5, lugLength + 2.4, thickness * 0.52, caseMaterial, across * (strapWidth / 2 + 1.05), side * (attachmentY + lugLength / 2 - 0.4), strapZ + 0.7);
    }
    const bar = cylinder(`spring-bar-${side}`, 0.65, strapWidth + 2.7, darkMaterial, 0, side * strapStart, strapZ);
    bar.rotation.set(0, 0, Math.PI / 2);
    const length = side === 1 ? 57 : 69;
    const strapParts = new Group();
    strapParts.name = `strap-assembly-${side}`;
    root.add(strapParts);
    if (config.strap.style === "metal") {
      for (let i = 0; i < Math.ceil(length / 4.5); i++) {
        const y = side * (strapStart + i * 4.5 + 1.7);
        const width = strapWidth - Math.min(i * 0.2, 2.8);
        for (const across of [-1, 1]) {
          box(`bracelet-outer-${side}-${i}-${across}`, width * 0.28, 4.1, 2.7, strapMaterial, across * width * 0.35, y, strapZ, strapParts);
        }
        box(`bracelet-center-${side}-${i}`, width * 0.4, 3.7, 3.2, strapMaterial, 0, y + side * 0.35, strapZ + 0.25, strapParts);
        box(`bracelet-center-grain-${side}-${i}`, width * 0.3, 0.14, 0.025, strapDetailMaterial, 0, y, strapZ + 1.88, strapParts);
      }
      if (side === 1) {
        box("bracelet-folding-clasp", strapWidth - 3, 14, 1.2, strapMaterial, 0, side * (strapStart + length - 7), strapZ + 2.2, strapParts);
        box("clasp-release", strapWidth - 6, 0.8, 0.18, strapDetailMaterial, 0, side * (strapStart + length - 12), strapZ + 2.9, strapParts);
      }
      if (presentation === "showcase") closeStrap(strapParts, side, strapStart, length, strapZ);
      continue;
    }
    const strapShape = new Shape();
    const half = strapWidth / 2;
    const tip = half - 2;
    strapShape.moveTo(-half, 0);
    strapShape.lineTo(half, 0);
    strapShape.lineTo(tip, length - 5);
    strapShape.quadraticCurveTo(tip, length, 0, length);
    strapShape.quadraticCurveTo(-tip, length, -tip, length - 5);
    strapShape.closePath();
    if (side === -1) {
      for (let i = 0; i < 7; i++) {
        const hole = new Path();
        hole.absellipse(0, length - 10 - i * 4.7, 0.85, 1.1, 0, Math.PI * 2, true, 0);
        strapShape.holes.push(hole);
      }
    }
    const strap = extrude(`strap-${config.strap.style}-${side}`, strapShape, 2.3, 0.22, strapMaterial, strapZ - 1.15, strapParts);
    strap.position.y = side * strapStart;
    strap.rotation.z = side === -1 ? Math.PI : 0;
    for (let i = 0; i < 25; i++) {
      const y = side * (strapStart + 2 + i * 2);
      const width = strapWidth - i * 0.1;
      if (config.strap.style === "leather") {
        for (const across of [-1, 1]) box(`stitch-${side}-${i}-${across}`, 0.2, 0.9, 0.12, stitchMaterial, across * (width / 2 - 1.25), y, strapZ + 1.48, strapParts);
      } else if (config.strap.style === "rubber" && i % 2 === 0) {
        box(`rubber-groove-${side}-${i}`, width - 3, 0.65, 0.08, strapDetailMaterial, 0, y, strapZ + 1.43, strapParts);
      }
    }
    if (config.strap.style === "fabric") {
      for (let i = 0; i < 65; i++) {
        box(`fabric-weft-${side}-${i}`, strapWidth - 1.6 - i * 0.04, 0.2, 0.07, strapDetailMaterial, 0, side * (strapStart + 1 + i * 0.8), strapZ + 1.43, strapParts);
      }
      for (let i = 0; i < 15; i++) {
        box(`fabric-warp-${side}-${i}`, 0.12, length - 7, 0.055, stitchMaterial, (i - 7) * (strapWidth - 4) / 15, side * (strapStart + (length - 7) / 2), strapZ + 1.49, strapParts);
      }
    }
    if (side === 1) {
      for (const offset of [8, 14]) {
        box(`strap-keeper-${offset}`, strapWidth + 0.9, 2.2, 0.9, strapDetailMaterial, 0, strapStart + offset, strapZ + 1.9, strapParts);
      }
      const buckleProfile: Profile = { x: strapWidth / 2 + 0.8, y: 4.2, corner: 1.5, round: false };
      const buckle = extrude("strap-buckle", ring(buckleProfile, 0, 1.2), 1.2, 0.2, caseMaterial, strapZ + 0.1, strapParts);
      buckle.position.y = strapStart + length - 1;
      box("buckle-tongue", 0.65, 7, 0.7, caseMaterial, 0, strapStart + length - 1.5, strapZ + 1.5, strapParts);
    }
    if (presentation === "showcase") closeStrap(strapParts, side, strapStart, length, strapZ);
  }

  return {
    root, hourHand, minuteHand, secondHand,
    updateCalendar: calendarUpdate,
    dispose() {
      for (const geometry of geometries) geometry.dispose();
      for (const surface of materials) surface.dispose();
      for (const texture of textures) texture.dispose();
      geometries.clear();
      materials.clear();
      textures.clear();
      root.clear();
    },
  };
}
