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
  boxLoads,
  memberPeaks,
  sidePressure,
  soilOnTop,
} from "../units/boxcase.ts";
import type { BarFace, BoxOpt, MemberResult } from "../units/boxcase.ts";
import { f1, f2 } from "../units/caseDerive.ts";
import { OPEN, STRATA, STRATA_RECV, TEMP, boxSupport, groundMotion } from "../units/boxmore.ts";
import type { Focus, Layers, Part, ViewName } from "../units/structTypes.ts";

const L = SITE.length;
const X0 = SEC.cx - 7;
const X1 = SEC.cx + 7;
const YB = -2.6; // 模型の土の下端
const GWL = SEC.gl - SITE.gwlDepth;
const ZF = 0.06; // 手前の切り口の、少し手前(荷重・曲げの図を描く面)
const Z_END = -(SITE.length - 0.3); // 荷重・断面力の図を押し出す奥の端
const Z_ROWS = [ZF, -3, -6, -9]; // 矢印を並べる列(手前から奥へ)

/** 曲げの代表の値(隅と、版の中の最大) */
function mPointsOf(members: MemberResult[]) {
  const [bot, , top] = members;
  const pb = memberPeaks(bot);
  const pt = memberPeaks(top);
  return {
    bl: bot.at(0).M,
    br: bot.at(bot.len).M,
    tr: top.at(0).M,
    tl: top.at(top.len).M,
    botMax: pb.max,
    botX: pb.xMax,
    topMax: pt.max,
    topX: SPAN - pt.xMax,
  };
}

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

/**
 * 開口の周りの、側壁の外面の応力の色(FEM の結果の模式。引張 = 橙、引張強度を超える所 = 赤、圧縮 = 青)。
 * mode = 底版の下の支え方(受け取った報告書は "fixed")
 */
function contourTexture(mode: "spring" | "fixed" = "spring") {
  const W = 360;
  const H = 200;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  const wall = boxSupport(mode).members[1];
  const t = BOX.tWall;
  const ft = 0.23 * BOX.fck ** (2 / 3);
  const z0 = OPEN.z + OPEN.seg / 2;
  const oy0 = OPEN.y - OPEN.h / 2;
  const oy1 = OPEN.y + OPEN.h / 2;
  const oz0 = OPEN.z - OPEN.w / 2;
  const oz1 = OPEN.z + OPEN.w / 2;
  const img = g.createImageData(W, H);
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const z = z0 - ((i + 0.5) / W) * OPEN.seg;
      const y = SEC.yT - ((j + 0.5) / H) * (SEC.yT - SEC.yB);
      const k = (j * W + i) * 4;
      if (y > oy0 && y < oy1 && z > oz0 && z < oz1) {
        img.data[k + 3] = 0;
        continue;
      }
      const yy = Math.min(HGT, Math.max(0, y));
      const s0 = (-6 * wall.at(yy).M) / (t * t) / 1000;
      const dz = Math.max(oz0 - z, 0, z - oz1);
      const dy = Math.max(oy0 - y, 0, y - oy1);
      const d = Math.hypot(dz, dy);
      let s = s0 * (1 + 0.45 * Math.exp(-d / 0.35));
      for (const [cy, cz] of [
        [oy0, oz0],
        [oy0, oz1],
        [oy1, oz0],
        [oy1, oz1],
      ]) {
        // 入隅の特異点: 隅から r の所の値を、femOpen の隅の要素の値(寸法 h = r)と同じ式で出し、0.4 m までで地の値へつなぐ
        const r = Math.max(0.02, Math.hypot(y - cy, z - cz));
        const sc = (-6 * wall.at(Math.min(HGT, Math.max(0, cy))).M) / (t * t) / 1000;
        if (r < 0.4) {
          const w = 1 - r / 0.4;
          s = Math.max(s, (1 - w) * s + w * sc * 1.65 * (r / 0.2) ** (0.5445 - 1));
        }
      }
      let rgb: [number, number, number];
      if (s >= ft) rgb = [225, 29, 72];
      else if (s >= 0) {
        const a = Math.min(1, s / ft);
        rgb = [255 - 21 * a, 247 - 159 * a, 237 - 225 * a];
      } else {
        const a = Math.min(1, -s / ft);
        rgb = [240 - 238 * a, 249 - 117 * a, 255 - 56 * a];
      }
      img.data[k] = rgb[0];
      img.data[k + 1] = rgb[1];
      img.data[k + 2] = rgb[2];
      img.data[k + 3] = 235;
    }
  g.putImageData(img, 0, 0);
  const tx = new THREE.CanvasTexture(c);
  tx.colorSpace = THREE.SRGBColorSpace;
  return tx;
}

function disposeTree(o: THREE.Object3D) {
  o.traverse((c) => {
    const m = c as THREE.Mesh;
    if (m.geometry) m.geometry.dispose();
    const mat = m.material as THREE.Material | THREE.Material[] | undefined;
    if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
    else {
      (mat as THREE.MeshBasicMaterial | undefined)?.map?.dispose();
      mat?.dispose();
    }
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
  /** 頂版の上の土(埋め戻しの前は無いので隠す) */
  private soilTop: THREE.Object3D | null = null;
  /** 道路(舗装・歩道)。土留めの中を掘っている間は無いので隠す */
  private roadGroup = new THREE.Group();
  private coverGroup = new THREE.Group();
  private concGroup = new THREE.Group();
  private rebarGroup = new THREE.Group();
  private waterGroup = new THREE.Group();
  /** いま描いている地下水位(地表からの深さ m)と、その札 */
  private gwlNow: number = SITE.gwlDepth;
  private waterLabel: CSS2DObject | null = null;
  private surGroup = new THREE.Group();
  private surMat = new THREE.MeshBasicMaterial({ color: COL.amber });
  private pipeGroup = new THREE.Group();
  private dynGroup = new THREE.Group(); // 焦点ごとに作り直す物(荷重・強調・注記)
  private loadBox = new THREE.Box3(); // 荷重・断面力の図の範囲(視点をこれが収まるよう広げる)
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
    this.soilTop = parts[2];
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
    this.roadGroup = g;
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

  private buildWater(depth: number = SITE.gwlDepth) {
    const GWL = SEC.gl - depth;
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
      return o;
    };
    add(
      label(`内空 ${BOX.bIn.toFixed(1)} × ${BOX.hIn.toFixed(1)} m`, [
        cx,
        HGT / 2,
        ZF,
      ]),
      "always",
    );
    // 土被り・道路の札は、埋め戻しの前(open)には隠す(親の組を隠す。名前の表示の切り替えは札そのもの)
    const cover = label(`土被り ${BOX.cover.toFixed(1)} m`, [xR + 0.25, (yT + gl) / 2, ZF], "", [0, 0.5]);
    this.layerLabels.push({ o: cover, layer: "always" });
    this.coverGroup.add(cover);
    this.scene.add(this.coverGroup);
    const road = label("道路(車道)", [X0 + 0.6, gl + 0.1, -6], "lbl-dim", [0, 1]);
    this.layerLabels.push({ o: road, layer: "always" });
    this.roadGroup.add(road);
    this.waterLabel = add(
      label(
        `地下水位 GL−${SITE.gwlDepth.toFixed(1)} m`,
        [SEC.xL - 0.3, GWL, ZF],
        "lbl-blue",
        [1, -0.15],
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

  private soilShown = true;
  setLayers(l: Layers) {
    this.soilShown = l.soil !== "off";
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
    this.loadBox.makeEmpty();
    if (f) {
      this.buildLoads(f);
      this.buildExtra(f);
      this.loadBox.setFromObject(this.dynGroup);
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

  /**
   * 2 本の折れ線(base = 部材・面の上、cur = 値の側、どちらも xy)の間の分布を、箱の長さ方向に押し出した立体。
   * 手前と奥の面・値の側の面を半透明で塗り、手前と奥の輪郭と、ribs の位置の長さ方向の線を引く。
   */
  private ribbon(
    base: [number, number][],
    cur: [number, number][],
    color: number,
    opacity: number,
    ribs: number[] = [],
    z0 = ZF,
    z1 = Z_END,
  ) {
    const g = this.dynGroup;
    const pos: number[] = [];
    const tri = (...p: [number, number, number][]) =>
      p.forEach((q) => pos.push(...q));
    const n = base.length;
    for (let i = 0; i < n - 1; i++) {
      for (const z of [z0, z1]) {
        const [a, b, c, d] = [base[i], cur[i], cur[i + 1], base[i + 1]];
        tri([a[0], a[1], z], [b[0], b[1], z], [c[0], c[1], z]);
        tri([a[0], a[1], z], [c[0], c[1], z], [d[0], d[1], z]);
      }
      const [b, c] = [cur[i], cur[i + 1]];
      tri([b[0], b[1], z0], [c[0], c[1], z0], [c[0], c[1], z1]);
      tri([b[0], b[1], z0], [c[0], c[1], z1], [b[0], b[1], z1]);
    }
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
    const lineMat = new THREE.LineBasicMaterial({ color });
    for (const z of [z0, z1]) {
      const pts = [base[0], ...cur, base[n - 1]].map(
        (p) => new THREE.Vector3(p[0], p[1], z),
      );
      g.add(
        new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat),
      );
    }
    ribs.forEach((i) => {
      const p = cur[Math.max(0, Math.min(n - 1, i))];
      g.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(p[0], p[1], z0),
            new THREE.Vector3(p[0], p[1], z1),
          ]),
          lineMat,
        ),
      );
    });
  }

  /** 値のラベル(手前の切り口) */
  private val(
    text: string,
    x: number,
    y: number,
    tone: string,
    c: [number, number] = [0.5, 0.5],
  ) {
    this.dynGroup.add(label(text, [x, y, ZF + 0.02], `lbl-val lbl-${tone}`, c));
  }

  /** 矢印の列(手前の切り口から奥へ、同じ矢印を何列か) */
  private arrows(
    from: (x: number, y: number) => [number, number],
    to: (x: number, y: number) => [number, number],
    at: [number, number][],
    color: number,
  ) {
    for (const z of Z_ROWS)
      at.forEach(([x, y]) => {
        const a = from(x, y);
        const b = to(x, y);
        if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.05) return;
        this.dynGroup.add(
          arrow(
            new THREE.Vector3(a[0], a[1], z),
            new THREE.Vector3(b[0], b[1], z),
            color,
          ),
        );
      });
  }

  /** 断面力の図(曲げ・せん断)を、箱の長さ方向に押し出す。flat = 手前の面だけ(比べる灰色の図) */
  private forceRibbon(
    kind: "M" | "V",
    bad: boolean,
    color: number,
    flat: boolean,
  ) {
    const r = boxFrame(bad ? (this.optRecv ?? RECEIVED) : (this.optGood ?? {}));
    const ends: [number, number, number, number][] = [
      [0, 0, SPAN, 0],
      [SPAN, 0, SPAN, HGT],
      [SPAN, HGT, 0, HGT],
      [0, HGT, 0, 0],
    ];
    const s = kind === "M" ? 0.011 : 0.0075;
    const N = 40;
    r.members.forEach((m, k) => {
      const [x0, y0, x1, y1] = ends[k];
      const c = (x1 - x0) / m.len;
      const sn = (y1 - y0) / m.len;
      const base: [number, number][] = [];
      const cur: [number, number][] = [];
      let iMax = 0;
      let vMax = -Infinity;
      for (let i = 0; i <= N; i++) {
        const x = (m.len * i) / N;
        const v = m.at(x)[kind];
        const bx = x0 + c * x;
        const by = y0 + sn * x;
        base.push([bx, by]);
        cur.push([bx - sn * v * s, by + c * v * s]);
        if (v > vMax) {
          vMax = v;
          iMax = i;
        }
      }
      const ribs = kind === "M" && (k === 0 || k === 2) ? [0, iMax, N] : [0, N];
      if (flat) this.ribbon(base, cur, color, 0.22, [], ZF, ZF - 0.01);
      else this.ribbon(base, cur, color, 0.26, ribs);
    });
    if (flat) return;
    const tone = bad ? "red" : "teal";
    const sg = (v: number) => (v > 0 ? "+" : "") + f1(v);
    if (kind === "M") {
      const mp = mPointsOf(r.members);
      this.val(sg(mp.tl), -0.25, HGT + 0.3, tone, [1, 0.5]);
      this.val(sg(mp.tr), SPAN + 0.25, HGT + 0.3, tone, [0, 0.5]);
      this.val(sg(mp.bl), -0.25, -0.3, tone, [1, 0.5]);
      this.val(sg(mp.br), SPAN + 0.25, -0.3, tone, [0, 0.5]);
      this.val(sg(mp.topMax), mp.topX, HGT - mp.topMax * s - 0.2, tone);
      this.val(sg(mp.botMax), mp.botX, mp.botMax * s + 0.2, tone);
    } else {
      const [bot, , top] = r.members;
      const v = (m: MemberResult, x: number) => Math.abs(m.at(x).V);
      this.val(f1(v(top, top.len)), 0.35, HGT + 0.35, tone);
      this.val(f1(v(top, 0)), SPAN - 0.35, HGT + 0.35, tone);
      this.val(f1(v(bot, 0)), 0.35, -0.35, tone);
      this.val(f1(v(bot, bot.len)), SPAN - 0.35, -0.35, tone);
    }
  }

  private optRecv: BoxOpt | undefined;
  private optGood: BoxOpt | undefined;
  private buildLoads(f: Focus) {
    this.optRecv = f.extra?.recv;
    this.optGood = f.extra?.good;
    const ld = f.loads;
    if (!ld) return;
    const g = this.dynGroup;
    const { xL, xR, yB, yT, gl } = SEC;
    const V = (x: number, y: number, z = ZF) => new THREE.Vector3(x, y, z);
    const K = 0.03; // 1 kN/m² あたりの長さ(m)
    const xs = Array.from({ length: 6 }, (_, i) => (SPAN * (i + 0.5)) / 6);
    const line = (x0: number, x1: number, y: number) =>
      Array.from(
        { length: 2 },
        (_, i) => [x0 + (x1 - x0) * i, y] as [number, number],
      );
    const up = (pts: [number, number][], h: number) =>
      pts.map(([x, y]) => [x, y + h] as [number, number]);
    if (ld.frame) {
      const pts = [V(0, 0), V(SPAN, 0), V(SPAN, HGT), V(0, HGT), V(0, 0)];
      const fl = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(pts),
        new THREE.LineDashedMaterial({
          color: COL.red,
          dashSize: 0.18,
          gapSize: 0.12,
        }),
      );
      fl.computeLineDistances();
      g.add(fl);
    }
    if (ld.soilTop)
      this.arrows(
        (x) => [x, gl - 0.05],
        (x) => [x, yT + 0.04],
        xs.map((x) => [x, 0] as [number, number]),
        COL.amber,
      );
    if (ld.topLoad) {
      // 頂版の荷重を内訳ごとに積み上げる(下から 自重・土・水圧・活荷重)
      // recv = 受け取った計算書の前提(焦点の extra.recv、省くと B シリーズの受け取った計算書)
      const recv = ld.topLoad !== true;
      const o: BoxOpt = recv ? (this.optRecv ?? RECEIVED) : { gwl: f.extra?.gwl };
      const so = soilOnTop(o.dry, o.gwl ?? BOX.gwl);
      const parts: [string, number, number][] = [
        ["自重", BOX.gConc * BOX.tTop, COL.concSelf],
        ...((o.dry
          ? [["土", BOX.gSoil * BOX.cover, COL.brown]]
          : [
              ["土", BOX.gSoil * so.h1 + (BOX.gSat - BOX.gW) * so.h2, COL.brown],
              ["水圧", BOX.gW * so.h2, COL.blue],
            ]) as [string, number, number][]),
        ...((o.live ? [] : [["活荷重", BOX.live, COL.amber]]) as [string, number, number][]),
      ];
      let h = yT + 0.04;
      const x0 = 0;
      const x1 = SPAN;
      parts.forEach(([, v, col]) => {
        const b = line(x0, x1, h);
        this.ribbon(b, up(b, v * K), col, 0.3, [0, 1]);
        h += v * K;
      });
      const total = parts.reduce((a, p) => a + p[1], 0);
      this.arrows(
        (x) => [x, h],
        (x) => [x, yT + 0.04],
        xs.map((x) => [x, 0] as [number, number]),
        COL.amber,
      );
      if (ld.topLoad === "recvMissing") {
        const b = line(x0, x1, h);
        this.ribbon(b, up(b, BOX.live * K), COL.red, 0.12, [0, 1]);
        this.val(
          "活荷重 10 が無い",
          x1 + 0.15,
          h + BOX.live * K * 0.5,
          "red",
          [0, 0.5],
        );
      }
      this.val(
        `頂版 ${f2(total)} kN/m² = ${parts.map(([n, v]) => `${n} ${f2(v)}`).join(" + ")}`,
        SPAN / 2,
        h + (ld.topLoad === "recvMissing" ? BOX.live * K : 0) + 0.28,
        "amber",
      );
    }
    if (ld.react || ld.uplift) {
      const L0 = boxLoads({ gwl: f.extra?.gwl });
      const parts: [string, number, number][] = ld.react
        ? [
            ["水圧", L0.uBot, COL.blue],
            ["地盤", L0.react - L0.uBot, COL.teal],
          ]
        : [["浮力(水圧)", L0.uBot, COL.blue]];
      let h = yB - 0.04;
      parts.forEach(([, v, col]) => {
        const b = line(0, SPAN, h);
        this.ribbon(b, up(b, -v * K), col, 0.28, [0, 1]);
        h -= v * K;
      });
      this.arrows(
        (x) => [x, h],
        (x) => [x, yB - 0.04],
        xs.map((x) => [x, 0] as [number, number]),
        ld.react ? COL.teal : COL.blue,
      );
      this.val(
        ld.react
          ? `地盤反力 ${f2(L0.react)} kN/m²(うち水圧 ${f2(L0.uBot)})`
          : `浮力 ${f2(L0.uBot)} kN/m²`,
        SPAN / 2,
        h - 0.25,
        ld.react ? "teal" : "blue",
      );
    }
    if (ld.earth) {
      // 横の圧力: 土圧(茶)の外に水圧(青)を積む。dry・reversed は地下水を考えない値
      // reversed でも、受け取った計算書の前提(extra.recv)が地下水ありなら、水圧を入れた値で描く
      const wetRecv = ld.earth === "reversed" && f.extra?.recv != null && !f.extra.recv.dry;
      const dry = ld.earth !== "on" && !wetRecv;
      const n = 20;
      const ys = Array.from({ length: n + 1 }, (_, i) => (HGT * i) / n);
      const sp = (y: number) =>
        sidePressure(BOX.cover + BOX.tTop / 2 + (HGT - y), dry, f.extra?.gwl);
      const side = (sgn: -1 | 1, reversed: boolean) => {
        const xw = sgn < 0 ? xL - 0.04 : xR + 0.04;
        const at = (y: number, v: number) =>
          [xw + sgn * v * K, y] as [number, number];
        const wall = ys.map((y) => at(y, 0));
        const pe = ys.map((y) => at(y, sp(y).pe));
        const pt = ys.map((y) => at(y, sp(y).p));
        if (reversed) {
          this.ribbon(wall, pe, COL.red, 0.22, [0, n]);
          this.arrows(
            (_, y) => [xw, y],
            (_, y) => at(y, sp(y).p),
            [1, 3, 5, 7, 9, 11].map(
              (i) => [0, (i / 12) * HGT] as [number, number],
            ),
            COL.red,
          );
          return;
        }
        this.ribbon(wall, pe, COL.brown, 0.28, [0, n]);
        if (!dry) this.ribbon(pe, pt, COL.blue, 0.24, [0, n]);
        this.arrows(
          (_, y) => at(y, sp(y).p),
          (_, y) => [xw, y],
          [1, 3, 5, 7, 9, 11].map(
            (i) => [0, (i / 12) * HGT] as [number, number],
          ),
          dry ? COL.brown : COL.blue,
        );
      };
      side(-1, false);
      side(1, ld.earth === "reversed");
      const t = sp(HGT);
      const b = sp(0);
      this.val(
        f2(t.p),
        xL - 0.1 - t.p * K,
        HGT + 0.12,
        dry ? "brown" : "blue",
        [1, 0],
      );
      this.val(
        f2(b.p),
        xL - 0.1 - b.p * K,
        -0.12,
        dry ? "brown" : "blue",
        [1, 1],
      );
      if (ld.earth === "reversed")
        this.val(
          "右の側壁の土圧の向きが逆",
          xR + 0.3 + b.p * K,
          HGT / 2,
          "red",
          [0, 0.5],
        );
    }
    if (ld.moment) {
      if (ld.moment === "good") this.forceRibbon("M", false, COL.teal, false);
      if (ld.moment === "bad") this.forceRibbon("M", true, COL.red, false);
      if (ld.moment === "both") {
        this.forceRibbon("M", false, COL.gray, true);
        this.forceRibbon("M", true, COL.red, false);
      }
    }
    if (ld.shear) {
      if (ld.shear === "good") this.forceRibbon("V", false, COL.teal, false);
      if (ld.shear === "bad") this.forceRibbon("V", true, COL.red, false);
      if (ld.shear === "both") {
        this.forceRibbon("V", false, COL.gray, true);
        this.forceRibbon("V", true, COL.red, false);
      }
    }
  }

  /** 模型に足す物(土留め・切梁・柱状図の孔・地盤のばね・FEM の範囲とメッシュ・鉄筋の間隔・地盤の変位・内空の水) */
  private buildExtra(f: Focus) {
    const ex = f.extra;
    this.roadGroup.visible = !ex?.open;
    if (this.soilTop) this.soilTop.visible = !ex?.open;
    this.coverGroup.visible = !ex?.open;
    // 地下水位(焦点が別の水位を持つときは、水の面と札を描き直す)
    const gwl = ex?.gwl ?? SITE.gwlDepth;
    if (gwl !== this.gwlNow) {
      this.gwlNow = gwl;
      const vis = this.waterGroup.visible;
      this.waterGroup.clear();
      this.buildWater(gwl);
      this.waterGroup.visible = vis;
      this.waterGroup.getObjectByName("waterFace")!.visible = this.soilShown;
      if (this.waterLabel) {
        this.waterLabel.position.y = SEC.gl - gwl;
        this.waterLabel.element.textContent = gwl <= 0 ? "地下水位 GL(地表)" : `地下水位 GL−${gwl.toFixed(1)} m`;
      }
    }
    const GWL = SEC.gl - gwl;
    if (!ex) return;
    const g = this.dynGroup;
    const { xL, xR, yB, yT, gl, xiL, xiR, yiB, yiT } = SEC;
    const basic = (color: number, opacity = 1) =>
      new THREE.MeshBasicMaterial({
        color,
        transparent: opacity < 1,
        opacity,
        depthWrite: opacity >= 1,
      });
    const toneOf = (t?: string) =>
      t === "red" ? COL.red : t === "teal" ? COL.teal : 0x64748b;
    if (ex.innerWater) {
      g.add(box(xiL + 0.01, xiR - 0.01, yiB + 0.01, yiT - 0.01, -L + 0.01, -0.01, basic(COL.water, 0.32)));
      this.val("内空に水(満水)", SEC.cx, yiT - 0.3, "blue");
    }
    if (ex.open === "flooded" && ex.shoring) {
      // 排水を止めた後: 土留めの中(箱の外)に、地下水位まで水が戻る
      const xa = xL - ex.shoring.gap;
      const xb = xR + ex.shoring.gap;
      const yb = gl - TEMP.depth;
      const wm = basic(COL.water, 0.35);
      g.add(box(xa, xL, yb, GWL, -L, 0, wm), box(xR, xb, yb, GWL, -L, 0, wm.clone()));
      if (GWL > yT) g.add(box(xL, xR, yT, GWL, -L, 0, wm.clone()));
    }
    if (ex.shoring) {
      const s = ex.shoring;
      const gap = s.gap;
      const tw = 0.16; // 鋼矢板の壁(見かけの厚さ)
      const wall = new THREE.MeshStandardMaterial({ color: 0x6b7a8f, roughness: 0.5, metalness: 0.6 });
      const tip = YB + 0.05;
      const xa = xL - gap; // 左の壁の内面
      const xb = xR + gap; // 右の壁の内面
      g.add(box(xa - tw, xa, tip, gl + 0.35, -L, 0, wall));
      g.add(box(xb, xb + tw, tip, gl + 0.35, -L, 0, wall));
      // 波形の印(手前の切り口に)
      const pts: THREE.Vector3[] = [];
      for (const x0 of [xa - tw, xb]) {
        for (let y = tip; y < gl + 0.3; y += 0.36) {
          pts.push(new THREE.Vector3(x0, y, 0.02), new THREE.Vector3(x0 + tw, y + 0.18, 0.02));
        }
      }
      g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x334155 })));
      const steel = new THREE.MeshStandardMaterial({ color: toneOf(s.strutTone ?? "gray"), roughness: 0.45, metalness: 0.5 });
      const wale = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5, metalness: 0.5 });
      // 1 段目の切梁(GL−1.0 m、全幅)と腹起し
      const y1 = gl - 1.0;
      g.add(box(xa, xa + 0.22, y1 - 0.11, y1 + 0.11, -L, 0, wale), box(xb - 0.22, xb, y1 - 0.11, y1 + 0.11, -L, 0, wale));
      for (let z = -1.5; z > -L; z -= 3) {
        if (!s.bow) {
          g.add(box(xa + 0.22, xb - 0.22, y1 - 0.1, y1 + 0.1, z - 0.1, z + 0.1, steel));
          continue;
        }
        // 1 次の座屈モード(弱軸 = 水平の向きに、正弦の半波でふくらむ。形は誇張)
        const pts: THREE.Vector3[] = [];
        for (let k = 0; k <= 24; k++) {
          const t = k / 24;
          pts.push(new THREE.Vector3(xa + 0.22 + (xb - xa - 0.44) * t, y1, z + s.bow * Math.sin(Math.PI * t)));
        }
        g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.1, 8, false), steel));
        const ghost = new THREE.LineDashedMaterial({ color: 0x334155, dashSize: 0.15, gapSize: 0.1 });
        const ln = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(xa + 0.22, y1, z), new THREE.Vector3(xb - 0.22, y1, z)]), ghost);
        ln.computeLineDistances();
        g.add(ln);
      }
      // 2 段目(GL−3.2 m)は、本体を打った後に、本体の外面との間の盛替え材にした
      const y2 = gl - 3.2;
      g.add(box(xa, xa + 0.14, y2 - 0.09, y2 + 0.09, -L, 0, wale), box(xb - 0.14, xb, y2 - 0.09, y2 + 0.09, -L, 0, wale));
      for (let z = -1.5; z > -L; z -= 3)
        g.add(
          box(xa + 0.14, xL, y2 - 0.07, y2 + 0.07, z - 0.07, z + 0.07, wale),
          box(xR, xb - 0.14, y2 - 0.07, y2 + 0.07, z - 0.07, z + 0.07, wale),
        );
      if (s.bow) {
        // 座屈のモードを見る時は、離れの札・帯は出さない(B1-4 の話)。札は奥の切梁の上に置く
        const zl = -4.5 + s.bow;
        g.add(label(s.bowText ?? "切梁の 1 次の座屈モード(形は誇張)", [SEC.cx, y1 + 0.3, zl], `lbl-val lbl-${s.strutTone ?? "navy"}`, [0.5, 1]));
      } else if (!s.quiet) {
        this.val(`切梁 1 段目 GL−1.0`, SEC.cx, y1 + 0.32, s.strutTone ?? "navy");
        this.val(`離れ ${gap.toFixed(2)} m`, xR + gap / 2, yT - 0.5, s.tone ?? "navy");
        this.val(`離れ ${gap.toFixed(2)} m`, xL - gap / 2, yT - 0.5, s.tone ?? "navy");
        // 離れの帯(色付き)
        const band = basic(toneOf(s.tone), 0.35);
        g.add(box(xL - gap, xL, yB, yT, -0.6, 0, band), box(xR, xR + gap, yB, yT, -0.6, 0, band.clone()));
      }
    }
    if (ex.boring) {
      const x = X0 + 0.9;
      const z = -1.2;
      const depth = (y: number) => gl - y;
      const layers = ex.boring === "recv" ? STRATA_RECV : STRATA;
      layers.forEach((s) => {
        const yt = gl - s.top;
        const yb = Math.max(YB, gl - s.bot);
        if (yt <= YB) return;
        const m = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, yt - yb, 16), new THREE.MeshStandardMaterial({ color: new THREE.Color(s.color), roughness: 0.9 }));
        m.position.set(x, (yt + yb) / 2, z);
        g.add(m);
      });
      g.add(label(ex.boring === "recv" ? "報告書の地層(No.2)" : "柱状図 No.1 の位置", [x + 0.25, gl - 3.2, z], `lbl-tag lbl-${ex.boring === "recv" ? "red" : "navy"}`, [0, 0.5]));
      void depth;
    }
    if (ex.springs) {
      const rows = [ZF, -3, -6, -9];
      const xs = Array.from({ length: 9 }, (_, i) => xL + 0.1 + ((xR - xL - 0.2) * i) / 8);
      if (ex.springs === "spring") {
        const pts: THREE.Vector3[] = [];
        for (const z of rows)
          for (const x of xs) {
            const top = yB - 0.02;
            const bot = yB - 0.62;
            const n = 6;
            let prev = new THREE.Vector3(x, top, z);
            for (let k = 1; k <= n; k++) {
              const y = top - ((top - bot) * k) / n;
              const dx = k === n ? 0 : (k % 2 ? 0.08 : -0.08);
              const p = new THREE.Vector3(x + dx, y, z);
              pts.push(prev, p);
              prev = p;
            }
            pts.push(new THREE.Vector3(x - 0.08, bot, z), new THREE.Vector3(x + 0.08, bot, z));
          }
        g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: COL.teal })));
        this.val("地盤のばね", SEC.cx, yB - 0.85, "teal");
      } else {
        g.add(box(xL - 0.2, xR + 0.2, yB - 0.3, yB - 0.02, -L, 0, basic(COL.red, 0.35)));
        const pts: THREE.Vector3[] = [];
        for (let x = xL - 0.2; x < xR + 0.2; x += 0.18) pts.push(new THREE.Vector3(x, yB - 0.02, ZF), new THREE.Vector3(x - 0.16, yB - 0.3, ZF));
        g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: COL.red })));
        this.val("底版の下を固定", SEC.cx, yB - 0.55, "red");
      }
    }
    if (ex.fem) {
      const z0 = OPEN.z + OPEN.seg / 2;
      const z1 = OPEN.z - OPEN.seg / 2;
      const tone = toneOf(ex.fem.tone ?? "teal");
      // FEM で解いた区間(箱の 6 m)
      const seg = new THREE.Mesh(new THREE.BoxGeometry(xR - xL + 0.06, yT - yB + 0.06, z0 - z1));
      seg.position.set((xL + xR) / 2, (yB + yT) / 2, (z0 + z1) / 2);
      const e = new THREE.LineSegments(new THREE.EdgesGeometry(seg.geometry), new THREE.LineBasicMaterial({ color: 0x6d28d9 }));
      e.position.copy(seg.position);
      seg.geometry.dispose();
      g.add(e);
      g.add(box(xL - 0.03, xR + 0.03, yB - 0.03, yT + 0.03, z1, z0, basic(0x8b5cf6, 0.1)));
      // 開口(箱抜き)の外面・内面
      const oy0 = OPEN.y - OPEN.h / 2;
      const oy1 = OPEN.y + OPEN.h / 2;
      const oz0 = OPEN.z - OPEN.w / 2;
      const oz1 = OPEN.z + OPEN.w / 2;
      const dark = basic(0x1e293b, 0.85);
      g.add(box(xR + 0.005, xR + 0.02, oy0, oy1, oz0, oz1, dark), box(xiR - 0.02, xiR - 0.005, oy0, oy1, oz0, oz1, dark.clone()));
      if (ex.fem.contour) {
        const tex = contourTexture(ex.fem.contour === "fixed" ? "fixed" : "spring");
        const pl = new THREE.Mesh(new THREE.PlaneGeometry(z0 - z1, yT - yB), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false }));
        pl.rotation.y = Math.PI / 2;
        pl.position.set(xR + 0.025, (yB + yT) / 2, (z0 + z1) / 2);
        g.add(pl);
        const ft = 0.23 * BOX.fck ** (2 / 3);
        g.add(label(`外面の曲げ応力: 橙 = 引張、赤 = ft ${ft.toFixed(2)} N/mm² 超、青 = 圧縮`, [xR + 0.2, yB - 0.35, (z0 + z1) / 2], "lbl-tag lbl-navy", [0, 0]));
      }
      if (ex.fem.mesh) {
        const pts: THREE.Vector3[] = [];
        const lines = (lo: number, hi: number, near: [number, number]) => {
          const v: number[] = [];
          let a = lo;
          while (a < hi - 1e-6) {
            v.push(a);
            const fine = ex.fem!.mesh === "fine" && a >= near[0] - 0.4 - 1e-6 && a < near[1] + 0.4 - 1e-6;
            a += fine ? 0.05 : 0.2;
          }
          v.push(hi);
          return v;
        };
        const ys = lines(yB, yT, [oy0, oy1]);
        const zs = lines(z1, z0, [oz0, oz1]);
        const xg = xR + 0.03;
        const inOpen = (y: number, z: number) => y > oy0 + 1e-6 && y < oy1 - 1e-6 && z > oz0 + 1e-6 && z < oz1 - 1e-6;
        ys.forEach((y) => {
          for (let k = 0; k < zs.length - 1; k++) {
            const zm = (zs[k] + zs[k + 1]) / 2;
            if (!inOpen(y, zm) || y === oy0 || y === oy1) pts.push(new THREE.Vector3(xg, y, zs[k]), new THREE.Vector3(xg, y, zs[k + 1]));
          }
        });
        zs.forEach((z) => {
          for (let k = 0; k < ys.length - 1; k++) {
            const ym = (ys[k] + ys[k + 1]) / 2;
            if (!inOpen(ym, z) || z === oz0 || z === oz1) pts.push(new THREE.Vector3(xg, ys[k], z), new THREE.Vector3(xg, ys[k + 1], z));
          }
        });
        g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: tone, transparent: true, opacity: 0.8 })));
      }
      g.add(label("FEM の範囲(箱の 6 m)", [xR + 0.2, yT + 0.45, (z0 + z1) / 2], "lbl-tag lbl-violet", [0, 1]));
      g.add(label(`開口 ${OPEN.w.toFixed(1)} × ${OPEN.h.toFixed(1)} m`, [xR + 0.3, oy0 - 0.25, OPEN.z], "lbl-tag lbl-navy", [0, 0]));
    }
    if (ex.bars) {
      const lines = barLines();
      const geo = new THREE.CylinderGeometry(1, 1, 1, 8);
      ex.bars.forEach((b) => {
        const [x0, y0, x1, y1] = lines[b.face];
        const r = ((b.d ?? SITE.bars[b.face].d) / 2000) * 2.4;
        const ms: THREE.Matrix4[] = [];
        for (let z = -L + 0.05; z <= -0.03; z += b.s / 1000) ms.push(rodMatrix(new THREE.Vector3(x0, y0, z), new THREE.Vector3(x1, y1, z), r));
        const im = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: toneOf(b.tone) }), ms.length);
        ms.forEach((m, i) => im.setMatrixAt(i, m));
        g.add(im);
      });
    }
    if (ex.quake) {
      const draw = (st: typeof STRATA, x0: number, dir: 1 | -1, tone: "red" | "teal") => {
        const gm = groundMotion(st);
        const S = 22; // 1 m の変位を 22 m に誇張(56 mm → 1.2 m)
        const col = tone === "red" ? COL.red : COL.teal;
        const base: [number, number][] = [];
        const cur: [number, number][] = [];
        for (let k = 0; k <= 16; k++) {
          const y = gl - ((gl - YB) * k) / 16;
          const u = gm.u(gl - y);
          base.push([x0, y]);
          cur.push([x0 + dir * u * S, y]);
        }
        this.ribbon(base, cur, col, 0.25, [0, 16], ZF, ZF - 0.01);
        for (let k = 0; k <= 16; k += 2) {
          const [bx, by] = base[k];
          const [cx] = cur[k];
          if (Math.abs(cx - bx) > 0.08) g.add(arrow(new THREE.Vector3(bx, by, ZF), new THREE.Vector3(cx, by, ZF), col));
        }
        this.val(`${f1(gm.uT * 1000)} mm`, x0 + dir * gm.uT * S + dir * 0.1, yT, tone, [dir > 0 ? 0 : 1, 0.5]);
        this.val(`${f1(gm.uB * 1000)} mm`, x0 + dir * gm.uB * S + dir * 0.1, yB, tone, [dir > 0 ? 0 : 1, 0.5]);
      };
      if (ex.quake !== "recv") draw(STRATA, X0 + 0.4, 1, "teal");
      if (ex.quake !== "survey") draw(STRATA_RECV, ex.quake === "both" ? xL - 2.9 : X0 + 0.4, 1, "red");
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
      const dir = new THREE.Vector3(...v.dir).normalize();
      let d = Math.max(v.h / 2 / tan, v.w / 2 / (tan * aspect));
      // 荷重・断面力の図がはみ出すなら、収まるまで引く(角を画面に写して確かめる)
      const lb = this.loadBox;
      if (!lb.isEmpty()) {
        // 注視点の高さを、荷重の図の中ほどへ半分寄せる
        t1.y = (t1.y + (lb.min.y + lb.max.y) / 2) / 2;
        const cam = this.camera.clone();
        const corners = [0, 1, 2, 3, 4, 5, 6, 7].map(
          (k) =>
            new THREE.Vector3(
              k & 1 ? lb.max.x : lb.min.x,
              k & 2 ? lb.max.y : lb.min.y,
              k & 4 ? lb.max.z : lb.min.z,
            ),
        );
        for (let it = 0; it < 6; it++) {
          cam.position.copy(t1).addScaledVector(dir, d);
          cam.lookAt(t1);
          cam.updateMatrixWorld();
          const over = Math.max(
            ...corners.map((c) => {
              const q = c.clone().project(cam);
              return Math.max(Math.abs(q.x), Math.abs(q.y));
            }),
          );
          if (over <= 0.9) break;
          d *= Math.min(over / 0.9, 1.6);
        }
      }
      p1 = t1.clone().addScaledVector(dir, d);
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
