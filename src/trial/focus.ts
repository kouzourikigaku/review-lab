// 試作「決める練習」で、場面をまたいで使う模型・図面の焦点
import type { Focus } from "../units/structTypes.ts";
import type { SpineId } from "./scenes.ts";

export type F = Omit<Focus, "key" | "caption">;
export const GHOST = { soil: "ghost", concrete: "solid", rebar: false, water: true, surcharge: false, pipe: false } as const;
/** 背骨の段ごとに、模型で見せる物 */
export const SPINE_FOCUS: Record<SpineId, F> = {
  cond: { view: "oblique", layers: { soil: "ghost", concrete: "solid", water: true, surcharge: true, rebar: false, pipe: true } },
  load: { view: "front", layers: GHOST, loads: { topLoad: true, earth: "on", react: true } },
  model: { view: "front", layers: { ...GHOST, concrete: "ghost", water: false }, loads: { frame: true } },
  force: { view: "front", layers: { ...GHOST, water: false }, loads: { moment: "good" } },
  check: { view: "front", layers: { ...GHOST, concrete: "ghost", rebar: true, water: false }, hi: ["top", "bottom", "left", "right"], hiTone: "amber" },
  detail: {
    view: "front",
    layers: { ...GHOST, concrete: "ghost", rebar: true, water: false },
    extra: { bars: [{ face: "botIn", s: 125, tone: "teal" }] },
  },
  survey: { view: "front", layers: GHOST, extra: { boring: "survey" } },
  report: { view: "oblique", layers: { ...GHOST, soil: "off", water: false, pipe: true }, extra: { fem: { mesh: "fine", contour: true } } },
  plan: { view: "front", layers: GHOST, extra: { open: true, shoring: { gap: 1.0 } } },
};

