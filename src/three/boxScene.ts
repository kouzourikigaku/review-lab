// 通しの案件(ボックスカルバート)の 3D の模型。土・道路・地下水位・上載荷重・配筋・管を、層ごとに出し入れする。
// 座標: x = 断面の幅の向き(骨組の左下の節点が 0)、y = 上、z = ボックスの軸の向き(手前の切り口が 0、奥が −長さ)。単位は m。
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import {
  CSS2DObject,
  CSS2DRenderer,
} from "three/addons/renderers/CSS2DRenderer.js";
import {
  BOX,
  HGT,
  RECEIVED,
  SEC,
  SITE,
  SPAN,
  barLines,
  boxFrame,
  sidePressure,
} from "../units/boxcase.ts";
import type { BarFace } from "../units/boxcase.ts";
import type { Focus, Layers, Part, ViewName } from "../units/structTypes.ts";

const L = SITE.length;
const X0 = SEC.cx - 7;
const X1 = SEC.cx + 7;
const YB = -2.6; // 模型の土の下端
const GWL = SEC.gl - SITE.gwlDepth;
const ZF = 0.06; // 手前の切り口の、少し手前(荷重・曲げの図を描く面)

const COL = {
  conc: 0xc5cbd3,
  concSelf: 0xf2c46d,
  soil: 0xd3bd91,
  asphalt: 0x44474d,
  walk: 0xc9c3b6,
  bar: 0xb4530f,
  dist: 0x7a4a22,
  water: 0x3b82f6,
  amber: 0xd97706,
  red: 0xe11d48,
  teal: 0x0f766e,
  brown: 0x8a6d3b,
  blue: 0x2563eb,
  gray: 0x94a3b8,
};

function soilTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#d6c296";
  g.fillRect(0, 0, 256, 256);
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 900; i++) {
    const v = rnd();
    g.fillStyle = v < 0.5 ? "rgba(120,95,60,0.28)" : "rgba(255,250,235,0.35)";
    const r = 0.6 + rnd() * 1.6;
    g.beginPath();
    g.arc(rnd() * 256, rnd() * 256, r, 0, Math.PI * 2);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function box(
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  z0: number,
  z1: number,
  mat: THREE.Material | THREE.Material[],
) {
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
  const m = new THREE.Mesh(g, mat);
  m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  return m;
}

const UP = new THREE.Vector3(0, 1, 0);
function rodMatrix(a: THREE.Vector3, b: THREE.Vector3, r: number) {
  const d = b.clone().sub(a);
  const len = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(
    UP,
    d.clone().normalize(),
  );
  return new THREE.Matrix4().compose(
    a.clone().add(b).multiplyScalar(0.5),
    q,
    new THREE.Vector3(r, len, r),
  );
}

function arrow(
  a: THREE.Vector3,
  b: THREE.Vector3,
  color: number,
  opacity = 1,
  r = 0.035,
) {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({
    color,
    transparent: opacity < 1,
    opacity,
    depthWrite: opacity >= 1,
  });
  const d = b.clone().sub(a);
  const len = d.length();
  const head = Math.min(0.26, len * 0.45);
  const dir = d.clone().normalize();
  const shaftEnd = b.clone().sub(dir.clone().multiplyScalar(head));
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 8), mat);
  shaft.applyMatrix4(rodMatrix(a, shaftEnd, r));
  const cone = new THREE.Mesh(new THREE.ConeGeometry(r * 3, head, 12), mat);
  cone.applyMatrix4(
    rodMatrix(shaftEnd, b, 1).multiply(
      new THREE.Matrix4().makeScale(1, 1 / head, 1),
    ),
  );
  g.add(shaft, cone);
  return g;
}

function label(
  text: string,
  pos: [number, number, number],
  cls = "",
  center: [number, number] = [0.5, 0.5],
) {
  const el = document.createElement("div");
  el.className = `lbl3d ${cls}`;
  el.textContent = text;
  const o = new CSS2DObject(el);
  o.position.set(...pos);
  o.center.set(center[0], center[1]);
  return o;
}

function disposeTree(o: THREE.Object3D) {
  o.traverse((c) => {
    const m = c as THREE.Mesh;
    if (m.geometry) m.geometry.dispose();
    const mat = m.material as THREE.Material | THREE.Material[] | undefined;
    if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
    else mat?.dispose();
    if (c instanceof CSS2DObject) c.element.remove();
  });
}

/** 視点: 注視点・見る向き(注視点からカメラへ)・画面に収める幅と高さ(m) */
type ViewDef = {
  target: [number, number, number];
  dir: [number, number, number];
  w: number;
  h: number;
  fixed?: [number, number, number];
};
const VIEWS: Record<ViewName, ViewDef> = {
  oblique: {
    target: [SEC.cx + 0.3, 1.3, -3.6],
    dir: [10, 8, 15],
    w: 13,
    h: 10,
  },
  front: { target: [SEC.cx, 1.75, 0], dir: [0, 0, 1], w: 8.4, h: 7.6 },
  top: { target: [SEC.cx, 0, -6], dir: [0, 1, 0.001], w: 14.5, h: 12.5 },
  inside: {
    target: [SEC.cx, 1.35, -9],
    dir: [0, 0, 1],
    w: 0,
    h: 0,
    fixed: [SEC.cx, 1.45, -0.6],
  },
  side: { target: [SEC.cx + 2, 1.6, -6], dir: [1, 0.18, 0.3], w: 13, h: 9.5 },
};

export class BoxScene {
  renderer: THREE.WebGLRenderer;
  labels: CSS2DRenderer;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(35, 1, 0.1, 300);
  controls: OrbitControls;
  private dirty = true;
  private raf = 0;
  private active = true;
  private anim: {
    p0: THREE.Vector3;
    t0: THREE.Vector3;
    p1: THREE.Vector3;
    t1: THREE.Vector3;
    start: number;
  } | null = null;
  private host: HTMLElement;
  private concMat: THREE.MeshStandardMaterial;
  private soilMats: THREE.MeshStandardMaterial[] = [];
  private soilGroup = new THREE.Group();
  private concGroup = new THREE.Group();
  private rebarGroup = new THREE.Group();
  private waterGroup = new THREE.Group();
  private surGroup = new THREE.Group();
  private surMat = new THREE.MeshBasicMaterial({ color: COL.amber });
  private pipeGroup = new THREE.Group();
  private dynGroup = new THREE.Group(); // 焦点ごとに作り直す物(荷重・強調・注記)
  private layerLabels: { o: CSS2DObject; layer: keyof Layers | "always" }[] =
    [];
  /** ホイールで拡大・縮小(Ctrl は不要)。目標の距離へ少しずつ近づけ、カーソルの所へ寄る */
  private zoomGoal: number | null = null;
  private zoomAt = new THREE.Vector2();
  private wheelZoom = (e: WheelEvent) => {
    e.preventDefault();
    e.stopPropagation(); // OrbitControls の段のある拡大を使わない
    const r = this.renderer.domElement.getBoundingClientRect();
    this.zoomAt.set(
      ((e.clientX - r.left) / r.width) * 2 - 1,
      -((e.clientY - r.top) / r.height) * 2 + 1,
    );
    const dy =
      e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1);
    const cur =
      this.zoomGoal ?? this.camera.position.distanceTo(this.controls.target);
    this.zoomGoal = THREE.MathUtils.clamp(
      cur * Math.exp(dy * 0.0016),
      this.controls.minDistance,
      this.controls.maxDistance,
    );
    this.anim = null;
  };
  private stepZoom() {
    if (this.zoomGoal === null) return;
    const d = this.camera.position.distanceTo(this.controls.target);
    const nd = d + (this.zoomGoal - d) * 0.22;
    if (Math.abs(this.zoomGoal - d) < 0.002 * d) {
      this.zoomGoal = null;
      return;
    }
    // カーソルの下の点(注視点を通り、視線に垂直な面の上)へ向けて寄る
    const ray = new THREE.Raycaster();
    ray.setFromCamera(this.zoomAt, this.camera);
    const n = this.camera.getWorldDirection(new THREE.Vector3());
    const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(
      n,
      this.controls.target,
    );
    const P = ray.ray.intersectPlane(plane, new THREE.Vector3());
    const k = nd / d;
    if (P) {
      this.camera.position.sub(P).multiplyScalar(k).add(P);
      this.controls.target.sub(P).multiplyScalar(k).add(P);
    } else {
      const rel = this.camera.position.clone().sub(this.controls.target);
      this.camera.position
        .copy(this.controls.target)
        .add(rel.multiplyScalar(k));
    }
    this.dirty = true;
  }

  constructor(host: HTMLElement) {
    this.host = host;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.domElement.className = "block h-full w-full";
    host.appendChild(this.renderer.domElement);
    this.labels = new CSS2DRenderer();
    Object.assign(this.labels.domElement.style, {
      position: "absolute",
      inset: "0",
      pointerEvents: "none",
    });
    host.appendChild(this.labels.domElement);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.12;
    this.controls.minDistance = 1.5;
    this.controls.maxDistance = 48;
    this.controls.screenSpacePanning = true;
    this.controls.addEventListener("change", () => (this.dirty = true));
    this.controls.addEventListener("start", () => {
      this.anim = null;
      this.zoomGoal = null;
    });
    host.addEventListener("wheel", this.wheelZoom, {
      capture: true,
      passive: false,
    });
    this.setFree(false);

    this.scene.add(new THREE.HemisphereLight(0xf3f7ff, 0xb8a27c, 1.9));
    const sun = new THREE.DirectionalLight(0xffffff, 1.7);
    sun.position.set(9, 16, 12);
    this.scene.add(sun);
    const fill = new THREE.DirectionalLight(0xffffff, 0.45);
    fill.position.set(-10, 6, -8);
    this.scene.add(fill);

    this.concMat = new THREE.MeshStandardMaterial({
      color: COL.conc,
      roughness: 0.88,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });
    this.buildConcrete();
    this.buildSoil();
    this.buildRoad();
    this.buildRebar();
    this.buildWater();
    this.buildSurcharge();
    this.buildPipe();
    this.buildLabels();
    this.scene.add(
      this.concGroup,
      this.soilGroup,
      this.rebarGroup,
      this.waterGroup,
      this.surGroup,
      this.pipeGroup,
      this.dynGroup,
    );
    this.resize();
    this.setView("oblique", false);
    this.loop();
  }

  private buildConcrete() {
    const { xL, xR, yB, yT, xiL, xiR, yiB, yiT } = SEC;
    const h = SITE.haunch;
    const s = new THREE.Shape();
    s.moveTo(xL, yB);
    s.lineTo(xR, yB);
    s.lineTo(xR, yT);
    s.lineTo(xL, yT);
    s.closePath();
    const hole = new THREE.Path();
    hole.moveTo(xiL + h, yiB);
    hole.lineTo(xiL, yiB + h);
    hole.lineTo(xiL, yiT - h);
    hole.lineTo(xiL + h, yiT);
    hole.lineTo(xiR - h, yiT);
    hole.lineTo(xiR, yiT - h);
    hole.lineTo(xiR, yiB + h);
    hole.lineTo(xiR - h, yiB);
    hole.closePath();
    s.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(s, { depth: L, bevelEnabled: false });
    g.translate(0, 0, -L);
    const m = new THREE.Mesh(g, this.concMat);
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(g, 25),
      new THREE.LineBasicMaterial({
        color: 0x475569,
        transparent: true,
        opacity: 0.55,
      }),
    );
    this.concGroup.add(m, edges);
  }

  private buildSoil() {
    const tex = soilTexture();
    const mk = (w: number, hgt: number) => {
      const t = tex.clone();
      t.repeat.set(w / 2.2, hgt / 2.2);
      t.needsUpdate = true;
      const front = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: t,
        roughness: 1,
      });
      const side = new THREE.MeshStandardMaterial({
        color: COL.soil,
        roughness: 1,
      });
      this.soilMats.push(front, side);
      return [side, side, side, side, front, side];
    };
    const { xL, xR, yB, yT, gl } = SEC;
    const parts = [
      box(X0, xL, YB, gl, -L, 0, mk(xL - X0, gl - YB)),
      box(xR, X1, YB, gl, -L, 0, mk(X1 - xR, gl - YB)),
      box(xL, xR, yT, gl, -L, 0, mk(xR - xL, gl - yT)),
      box(xL, xR, YB, yB, -L, 0, mk(xR - xL, yB - YB)),
    ];
    parts.forEach((p) => this.soilGroup.add(p));
  }

  private buildRoad() {
    const { gl } = SEC;
    const { z0, z1 } = SITE.road;
    const g = new THREE.Group();
    g.add(
      box(
        X0,
        X1,
        gl,
        gl + 0.06,
        z0,
        z1,
        new THREE.MeshStandardMaterial({ color: COL.asphalt, roughness: 0.95 }),
      ),
    );
    const walk = new THREE.MeshStandardMaterial({
      color: COL.walk,
      roughness: 0.9,
    });
    g.add(
      box(X0, X1, gl, gl + 0.18, -L, z0, walk),
      box(X0, X1, gl, gl + 0.18, z1, 0, walk),
    );
    const white = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    const yellow = new THREE.MeshBasicMaterial({ color: 0xf2b705 });
    g.add(
      box(X0, X1, gl + 0.061, gl + 0.065, z0 + 0.25, z0 + 0.4, white),
      box(X0, X1, gl + 0.061, gl + 0.065, z1 - 0.4, z1 - 0.25, white),
    );
    g.add(
      box(
        X0,
        X1,
        gl + 0.061,
        gl + 0.065,
        (z0 + z1) / 2 - 0.08,
        (z0 + z1) / 2 + 0.08,
        yellow,
      ),
    );
    this.scene.add(g);
  }

  private buildRebar() {
    const lines = barLines();
    const geo = new THREE.CylinderGeometry(1, 1, 1, 6);
    const main: THREE.Matrix4[] = [];
    const dist: THREE.Matrix4[] = [];
    const inward: Record<BarFace, [number, number]> = {
      topOut: [0, -1],
      botOut: [0, 1],
      leftOut: [1, 0],
      rightOut: [-1, 0],
      topIn: [0, 1],
      botIn: [0, -1],
      leftIn: [-1, 0],
      rightIn: [1, 0],
    };
    const rD = (SITE.dist.d / 2000) * 1.7;
    (Object.keys(lines) as BarFace[]).forEach((f) => {
      const [x0, y0, x1, y1] = lines[f];
      const { d, s } = SITE.bars[f];
      const r = (d / 2000) * 1.7;
      for (let z = -L + 0.08; z <= -0.03; z += s / 1000)
        main.push(
          rodMatrix(
            new THREE.Vector3(x0, y0, z),
            new THREE.Vector3(x1, y1, z),
            r,
          ),
        );
      const len = Math.hypot(x1 - x0, y1 - y0);
      const [nx, ny] = inward[f];
      const off = (d + SITE.dist.d) / 2000;
      for (let t = 0.1; t <= len - 0.05; t += SITE.dist.s / 1000) {
        const x = x0 + ((x1 - x0) * t) / len + nx * off;
        const y = y0 + ((y1 - y0) * t) / len + ny * off;
        dist.push(
          rodMatrix(
            new THREE.Vector3(x, y, -L + 0.04),
            new THREE.Vector3(x, y, 0.004),
            rD,
          ),
        );
      }
    });
    const mk = (ms: THREE.Matrix4[], color: number) => {
      const im = new THREE.InstancedMesh(
        geo,
        new THREE.MeshStandardMaterial({
          color,
          roughness: 0.55,
          metalness: 0.35,
        }),
        ms.length,
      );
      ms.forEach((m, i) => im.setMatrixAt(i, m));
      return im;
    };
    this.rebarGroup.add(mk(main, COL.bar), mk(dist, COL.dist));
  }

  private buildWater() {
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(X1 - X0, L),
      new THREE.MeshBasicMaterial({
        color: COL.water,
        transparent: true,
        opacity: 0.3,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    plane.rotation.x = -Math.PI / 2;
    plane.position.set((X0 + X1) / 2, GWL, -L / 2);
    const s = new THREE.Shape();
    s.moveTo(X0, YB);
    s.lineTo(X1, YB);
    s.lineTo(X1, GWL);
    s.lineTo(X0, GWL);
    s.closePath();
    const hole = new THREE.Path();
    hole.moveTo(SEC.xL, SEC.yB);
    hole.lineTo(SEC.xL, SEC.yT);
    hole.lineTo(SEC.xR, SEC.yT);
    hole.lineTo(SEC.xR, SEC.yB);
    hole.closePath();
    s.holes.push(hole);
    const face = new THREE.Mesh(
      new THREE.ShapeGeometry(s),
      new THREE.MeshBasicMaterial({
        color: 0x60a5fa,
        transparent: true,
        opacity: 0.25,
        depthWrite: false,
      }),
    );
    face.position.z = 0.005;
    face.name = "waterFace";
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(X0, GWL, 0.01),
        new THREE.Vector3(X1, GWL, 0.01),
      ]),
      new THREE.LineBasicMaterial({ color: 0x1d4ed8 }),
    );
    this.waterGroup.add(plane, face, line);
  }

  private buildSurcharge() {
    const { gl } = SEC;
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 6; j++) {
        const x = SEC.xL + 0.35 + (i * (SEC.xR - SEC.xL - 0.7)) / 3;
        const z = -L + 1 + (j * (L - 2)) / 5;
        const a = arrow(
          new THREE.Vector3(x, gl + 1.5, z),
          new THREE.Vector3(x, gl + 0.1, z),
          COL.amber,
        );
        a.traverse((c) =>
          (c as THREE.Mesh).isMesh
            ? ((c as THREE.Mesh).material = this.surMat)
            : null,
        );
        this.surGroup.add(a);
      }
    // トラック(遠い側の車線)
    const t = new THREE.Group();
    const zc = -7.9;
    const yb = gl + 0.06;
    const body = new THREE.MeshStandardMaterial({
      color: 0x5b7083,
      roughness: 0.6,
    });
    const cab = new THREE.MeshStandardMaterial({
      color: 0xf4f4f5,
      roughness: 0.5,
    });
    const glass = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.2,
      metalness: 0.4,
    });
    const tire = new THREE.MeshStandardMaterial({
      color: 0x111827,
      roughness: 0.9,
    });
    t.add(
      box(
        SEC.cx - 4.4,
        SEC.cx + 1.9,
        yb + 0.9,
        yb + 3.3,
        zc - 1.2,
        zc + 1.2,
        body,
      ),
    );
    t.add(
      box(
        SEC.cx + 2.0,
        SEC.cx + 3.7,
        yb + 0.7,
        yb + 3.0,
        zc - 1.2,
        zc + 1.2,
        cab,
      ),
    );
    t.add(
      box(
        SEC.cx + 3.0,
        SEC.cx + 3.72,
        yb + 1.9,
        yb + 2.8,
        zc - 1.05,
        zc + 1.05,
        glass,
      ),
    );
    t.add(
      box(
        SEC.cx - 4.4,
        SEC.cx + 3.7,
        yb + 0.55,
        yb + 0.9,
        zc - 1.1,
        zc + 1.1,
        new THREE.MeshStandardMaterial({ color: 0x334155 }),
      ),
    );
    [SEC.cx - 3.4, SEC.cx - 2.3, SEC.cx + 2.9].forEach((x) =>
      [-1, 1].forEach((sgn) => {
        const w = new THREE.Mesh(
          new THREE.CylinderGeometry(0.5, 0.5, 0.4, 20),
          tire,
        );
        w.rotation.x = Math.PI / 2;
        w.position.set(x, yb + 0.5, zc + sgn * 0.95);
        t.add(w);
      }),
    );
    this.surGroup.add(t);
  }

  private buildPipe() {
    const { dia, y, z } = SITE.pipe;
    const len = X1 - SEC.xiR;
    const p = new THREE.Mesh(
      new THREE.CylinderGeometry(dia / 2, dia / 2, len, 28, 1, true),
      new THREE.MeshStandardMaterial({
        color: 0x64748b,
        roughness: 0.4,
        metalness: 0.5,
        side: THREE.DoubleSide,
      }),
    );
    p.rotation.z = Math.PI / 2;
    p.position.set(SEC.xiR + len / 2, y, z);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(dia / 2 + 0.05, 0.05, 10, 32),
      new THREE.MeshStandardMaterial({ color: 0x475569 }),
    );
    ring.rotation.y = Math.PI / 2;
    ring.position.set(SEC.xiR - 0.01, y, z);
    this.pipeGroup.add(p, ring);
  }

  private buildLabels() {
    const { xR, yT, gl, cx } = SEC;
    const add = (o: CSS2DObject, layer: keyof Layers | "always") => {
      this.layerLabels.push({ o, layer });
      this.scene.add(o);
    };
    add(
      label(`内空 ${BOX.bIn.toFixed(1)} × ${BOX.hIn.toFixed(1)} m`, [
        cx,
        HGT / 2,
        ZF,
      ]),
      "always",
    );
    add(
      label(
        `土被り ${BOX.cover.toFixed(1)} m`,
        [xR + 0.25, (yT + gl) / 2, ZF],
        "",
        [0, 0.5],
      ),
      "always",
    );
    add(
      label("道路(車道)", [X0 + 0.6, gl + 0.1, -6], "lbl-dim", [0, 1]),
      "always",
    );
    add(
      label(
        `地下水位 GL−${SITE.gwlDepth.toFixed(1)} m`,
        [SEC.xL - 0.3, GWL, ZF],
        "lbl-blue",
        [1, 1.15],
      ),
      "water",
    );
    add(
      label(
        `活荷重 ${BOX.live} kN/m²`,
        [SEC.xR + 0.2, gl + 1.2, -1],
        "lbl-amber",
        [0, 0.5],
      ),
      "surcharge",
    );
    add(
      label("主鉄筋 D19@125(頂版の内側)", [cx, SEC.yiT - 0.3, ZF], "lbl-bar"),
      "rebar",
    );
    add(
      label(
        `管の貫通 φ${SITE.pipe.dia * 1000}`,
        [X1 - 0.3, SITE.pipe.y + 0.35, SITE.pipe.z],
        "",
        [1, 1],
      ),
      "pipe",
    );
  }

  setLayers(l: Layers) {
    const ghost = l.concrete === "ghost";
    this.concMat.transparent = ghost;
    this.concMat.opacity = ghost ? 0.28 : 1;
    this.concMat.depthWrite = !ghost;
    this.concMat.needsUpdate = true;
    this.soilGroup.visible = l.soil !== "off";
    this.soilMats.forEach((m) => {
      const g = l.soil === "ghost";
      m.transparent = g;
      m.opacity = g ? 0.16 : 1;
      m.depthWrite = !g;
      m.needsUpdate = true;
    });
    this.rebarGroup.visible = l.rebar;
    this.waterGroup.visible = l.water;
    this.waterGroup.getObjectByName("waterFace")!.visible = l.soil !== "off";
    this.surGroup.visible = l.surcharge;
    this.pipeGroup.visible = l.pipe;
    this.layerLabels.forEach(
      ({ o, layer }) =>
        (o.visible = l.labels && (layer === "always" || Boolean(l[layer]))),
    );
    this.dirty = true;
  }

  setFocus(f: Focus | null) {
    disposeTree(this.dynGroup);
    this.dynGroup.clear();
    this.concMat.color.setHex(f?.loads?.self ? COL.concSelf : COL.conc);
    const live = f?.loads?.live;
    this.surMat.color.setHex(live === "missing" ? COL.red : COL.amber);
    this.surMat.transparent = live === "missing";
    this.surMat.opacity = live === "missing" ? 0.45 : 1;
    if (f) {
      this.buildLoads(f);
      this.buildHi(f);
      f.tags?.forEach((t) =>
        this.dynGroup.add(
          label(t.text, t.at, `lbl-tag lbl-${t.tone ?? "navy"}`),
        ),
      );
      f.dims?.forEach((d) => this.buildDim(d.a, d.b, d.text, d.tone ?? "navy"));
      f.points?.forEach((p) => {
        const mat = new THREE.MeshBasicMaterial({
          color: 0x6d28d9,
          depthTest: false,
          transparent: true,
        });
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), mat);
        dot.position.set(p.at[0], p.at[1], ZF + 0.05);
        dot.renderOrder = 10;
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(0.17, 0.23, 32),
          mat.clone(),
        );
        ring.position.copy(dot.position);
        ring.renderOrder = 10;
        this.dynGroup.add(dot, ring);
        if (p.text)
          this.dynGroup.add(
            label(
              p.text,
              [p.at[0], p.at[1] + 0.32, ZF + 0.05],
              "lbl-tag lbl-violet",
              [0.5, 1],
            ),
          );
      });
    }
    this.dirty = true;
  }

  /** 寸法の線(手前の切り口の面に、両端の短い線と、中ほどの数値) */
  private buildDim(
    a: [number, number],
    b: [number, number],
    text: string,
    tone: string,
  ) {
    const hex =
      {
        red: COL.red,
        amber: COL.amber,
        navy: 0x1f2a44,
        teal: COL.teal,
        blue: COL.blue,
      }[tone] ?? 0x1f2a44;
    const z = ZF + 0.03;
    const A = new THREE.Vector3(a[0], a[1], z);
    const B = new THREE.Vector3(b[0], b[1], z);
    const d = B.clone().sub(A).normalize();
    const n = new THREE.Vector3(-d.y, d.x, 0).multiplyScalar(0.12);
    const pts = [
      A,
      B,
      A.clone().add(n),
      A.clone().sub(n),
      B.clone().add(n),
      B.clone().sub(n),
    ];
    const g = new THREE.BufferGeometry().setFromPoints(pts);
    g.setIndex([0, 1, 2, 3, 4, 5]);
    this.dynGroup.add(
      new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: hex })),
    );
    this.dynGroup.add(
      label(text, [b[0] + 0.15, b[1], z], `lbl-tag lbl-${tone}`, [0, 0.5]),
    );
  }

  private buildLoads(f: Focus) {
    const ld = f.loads;
    if (!ld) return;
    const g = this.dynGroup;
    const { xL, xR, yB, yT, gl } = SEC;
    const V = (x: number, y: number, z = ZF) => new THREE.Vector3(x, y, z);
    const xs = Array.from({ length: 6 }, (_, i) => (SPAN * (i + 0.5)) / 6);
    if (ld.frame) {
      const pts = [V(0, 0), V(SPAN, 0), V(SPAN, HGT), V(0, HGT), V(0, 0)];
      const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(pts),
        new THREE.LineDashedMaterial({
          color: COL.red,
          dashSize: 0.18,
          gapSize: 0.12,
        }),
      );
      line.computeLineDistances();
      g.add(line);
    }
    if (ld.soilTop)
      xs.forEach((x) =>
        g.add(arrow(V(x, gl - 0.05), V(x, yT + 0.04), COL.amber)),
      );
    if (ld.topLoad) {
      const top = boxFrame().ld.top;
      xs.forEach((x) =>
        g.add(arrow(V(x, yT + 0.04 + top * 0.03), V(x, yT + 0.04), COL.amber)),
      );
    }
    if (ld.react)
      xs.forEach((x) =>
        g.add(arrow(V(x, yB - 1.4), V(x, yB - 0.04), COL.teal)),
      );
    if (ld.uplift)
      xs.forEach((x) =>
        g.add(arrow(V(x, yB - 1.6), V(x, yB - 0.04), COL.blue)),
      );
    if (ld.earth) {
      // 横の圧力: 土圧(茶)と水圧(青)をつないで描く(長さの合計 = 横の圧力の合計)。dry・reversed は地下水を考えない値
      const dry = ld.earth !== "on";
      for (let i = 0; i < 6; i++) {
        const y = ((i + 0.5) / 6) * HGT;
        const sp = sidePressure(BOX.cover + BOX.tTop / 2 + (HGT - y), dry);
        const le = sp.pe * 0.03;
        const lw = sp.u * 0.03;
        g.add(arrow(V(xL - le - 0.04, y), V(xL - 0.04, y), COL.brown));
        if (lw > 0.01)
          g.add(
            arrow(
              V(xL - le - lw - 0.04, y),
              V(xL - le - 0.04, y),
              COL.blue,
              1,
              0.03,
            ),
          );
        if (ld.earth === "reversed")
          g.add(arrow(V(xR + 0.04, y), V(xR + le + 0.04, y), COL.red));
        else {
          g.add(arrow(V(xR + le + 0.04, y), V(xR + 0.04, y), COL.brown));
          if (lw > 0.01)
            g.add(
              arrow(
                V(xR + le + lw + 0.04, y),
                V(xR + le + 0.04, y),
                COL.blue,
                1,
                0.03,
              ),
            );
        }
      }
    }
    if (ld.moment) {
      const draw = (
        bad: boolean,
        color: number,
        opacity: number,
        z: number,
      ) => {
        const r = boxFrame(bad ? RECEIVED : {});
        const ends: [number, number, number, number][] = [
          [0, 0, SPAN, 0],
          [SPAN, 0, SPAN, HGT],
          [SPAN, HGT, 0, HGT],
          [0, HGT, 0, 0],
        ];
        const s = 0.011;
        const pos: number[] = [];
        const outline: THREE.Vector3[][] = [];
        r.members.forEach((m, n) => {
          const [x0, y0, x1, y1] = ends[n];
          const c = (x1 - x0) / m.len;
          const sn = (y1 - y0) / m.len;
          const N = 40;
          const base: THREE.Vector3[] = [];
          const cur: THREE.Vector3[] = [];
          for (let i = 0; i <= N; i++) {
            const x = (m.len * i) / N;
            const M = m.at(x).M;
            const bx = x0 + c * x;
            const by = y0 + sn * x;
            base.push(V(bx, by, z));
            cur.push(V(bx - sn * M * s, by + c * M * s, z));
          }
          for (let i = 0; i < N; i++) {
            const [a, b, cc, d] = [base[i], cur[i], cur[i + 1], base[i + 1]];
            pos.push(
              a.x,
              a.y,
              a.z,
              b.x,
              b.y,
              b.z,
              cc.x,
              cc.y,
              cc.z,
              a.x,
              a.y,
              a.z,
              cc.x,
              cc.y,
              cc.z,
              d.x,
              d.y,
              d.z,
            );
          }
          outline.push([base[0], ...cur, base[N]]);
        });
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
        g.add(
          new THREE.Mesh(
            geo,
            new THREE.MeshBasicMaterial({
              color,
              transparent: true,
              opacity,
              side: THREE.DoubleSide,
              depthWrite: false,
            }),
          ),
        );
        outline.forEach((pts) =>
          g.add(
            new THREE.Line(
              new THREE.BufferGeometry().setFromPoints(pts),
              new THREE.LineBasicMaterial({ color }),
            ),
          ),
        );
      };
      if (ld.moment === "good") draw(false, COL.teal, 0.35, ZF);
      if (ld.moment === "bad") draw(true, COL.red, 0.3, ZF);
      if (ld.moment === "both") {
        draw(false, COL.gray, 0.25, ZF);
        draw(true, COL.red, 0.3, ZF + 0.01);
      }
    }
  }

  private buildHi(f: Focus) {
    if (!f.hi?.length) return;
    const color = f.hiTone === "amber" ? COL.amber : COL.red;
    const { xL, xR, yB, yT, gl } = SEC;
    const e = 0.02;
    const ext: Record<Part, [number, number, number, number, number, number]> =
      {
        top: [xL - e, xR + e, HGT - BOX.tTop / 2 - e, yT + e, -L - e, e],
        bottom: [xL - e, xR + e, yB - e, BOX.tBot / 2 + e, -L - e, e],
        left: [xL - e, -xL + e, yB - e, yT + e, -L - e, e],
        right: [SPAN - BOX.tWall / 2 - e, xR + e, yB - e, yT + e, -L - e, e],
        pipe: [
          SEC.xiR - 0.08,
          xR + 0.08,
          SITE.pipe.y - 0.6,
          SITE.pipe.y + 0.6,
          SITE.pipe.z - 0.6,
          SITE.pipe.z + 0.6,
        ],
        cornerTL: [xL - e, xL + 0.75, yT - 0.75, yT + e, -0.8, e],
        cornerTR: [xR - 0.75, xR + e, yT - 0.75, yT + e, -0.8, e],
        cornerBL: [xL - e, xL + 0.75, yB - e, yB + 0.75, -0.8, e],
        cornerBR: [xR - 0.75, xR + e, yB - e, yB + 0.75, -0.8, e],
        soilTop: [xL, xR, yT + e, gl - e, -L, 0],
      };
    f.hi.forEach((p) => {
      const [x0, x1, y0, y1, z0, z1] = ext[p];
      const tone = p === "soilTop" ? COL.amber : color;
      const m = box(
        x0,
        x1,
        y0,
        y1,
        z0,
        z1,
        new THREE.MeshBasicMaterial({
          color: tone,
          transparent: true,
          opacity: p === "soilTop" ? 0.3 : 0.42,
          depthWrite: false,
        }),
      );
      const ed = new THREE.LineSegments(
        new THREE.EdgesGeometry(m.geometry),
        new THREE.LineBasicMaterial({ color: tone }),
      );
      ed.position.copy(m.position);
      this.dynGroup.add(m, ed);
    });
  }

  /** 視点を移す(animate = なめらかに) */
  setView(name: ViewName, animate = true) {
    const v = VIEWS[name];
    const t1 = new THREE.Vector3(...v.target);
    let p1: THREE.Vector3;
    if (v.fixed) p1 = new THREE.Vector3(...v.fixed);
    else {
      const tan = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
      const aspect = this.camera.aspect || 1;
      const d = Math.max(v.h / 2 / tan, v.w / 2 / (tan * aspect));
      p1 = t1
        .clone()
        .add(new THREE.Vector3(...v.dir).normalize().multiplyScalar(d));
    }
    if (!animate) {
      this.camera.position.copy(p1);
      this.controls.target.copy(t1);
      this.controls.update();
      this.anim = null;
      this.dirty = true;
      return;
    }
    this.anim = {
      p0: this.camera.position.clone(),
      t0: this.controls.target.clone(),
      p1,
      t1,
      start: performance.now(),
    };
  }

  zoom(f: number) {
    const cur =
      this.zoomGoal ?? this.camera.position.distanceTo(this.controls.target);
    this.zoomAt.set(0, 0);
    this.zoomGoal = THREE.MathUtils.clamp(
      cur * f,
      this.controls.minDistance,
      this.controls.maxDistance,
    );
    this.anim = null;
  }

  /** 全画面のときは、指 1 本で自由に回す。ページの中では、縦の動きはページのスクロールに渡す */
  setFree(free: boolean) {
    this.renderer.domElement.style.touchAction = free ? "none" : "pan-y";
  }

  setActive(a: boolean) {
    this.active = a;
    if (a) this.dirty = true;
  }

  resize() {
    const w = this.host.clientWidth || 300;
    const h = this.host.clientHeight || 200;
    this.renderer.setSize(w, h, false);
    this.labels.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.dirty = true;
  }

  private loop = () => {
    this.raf = requestAnimationFrame(this.loop);
    if (!this.active) return;
    if (this.anim) {
      const k = Math.min(1, (performance.now() - this.anim.start) / 650);
      const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      this.camera.position.lerpVectors(this.anim.p0, this.anim.p1, e);
      this.controls.target.lerpVectors(this.anim.t0, this.anim.t1, e);
      if (k >= 1) this.anim = null;
      this.dirty = true;
    }
    this.stepZoom();
    this.controls.update();
    if (this.dirty) {
      this.dirty = false;
      this.renderer.render(this.scene, this.camera);
      this.labels.render(this.scene, this.camera);
    }
  };

  dispose() {
    cancelAnimationFrame(this.raf);
    this.host.removeEventListener("wheel", this.wheelZoom, { capture: true });
    this.controls.dispose();
    disposeTree(this.scene);
    this.renderer.dispose();
    this.renderer.domElement.remove();
    this.labels.domElement.remove();
  }
}
