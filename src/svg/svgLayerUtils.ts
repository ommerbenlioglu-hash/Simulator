import DOMPurify from "dompurify";
import type { CharacterPalette, SvgLayerInfo, SvgTextInfo } from "../types";

export function sanitizeSvg(rawSvg: string): string {
  return DOMPurify.sanitize(rawSvg, {
    USE_PROFILES: { svg: true },
    ADD_ATTR: ["data-label", "transform-origin"],
  });
}

function parseSvgDoc(sanitizedSvg: string): { parser: DOMParser; doc: Document; svgEl: SVGSVGElement | null } {
  const parser = new DOMParser();
  const doc = parser.parseFromString(sanitizedSvg, "image/svg+xml");
  const svgEl = doc.querySelector("svg");
  return { parser, doc, svgEl };
}

function serializeSvgDoc(svgEl: SVGSVGElement): string {
  const serializer = new XMLSerializer();
  return sanitizeSvg(serializer.serializeToString(svgEl));
}

function getTopLevelGroups(svgEl: SVGSVGElement): SVGGElement[] {
  return Array.from(svgEl.children).filter(
    (child): child is SVGGElement => child.tagName.toLowerCase() === "g",
  );
}

function normalizeHexColor(value: string | null | undefined, fallback: string): string {
  if (!value) return fallback;
  const trimmed = value.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toLowerCase();
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    const r = trimmed[1];
    const g = trimmed[2];
    const b = trimmed[3];
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  return fallback;
}

function findDominantAttr(group: SVGGElement, attr: "fill" | "stroke", fallback: string): string {
  const direct = group.getAttribute(attr);
  if (direct && direct !== "none" && direct.startsWith("#")) {
    return normalizeHexColor(direct, fallback);
  }
  const shapes = group.querySelectorAll("path, circle, ellipse, rect, polygon, polyline, line, text");
  for (const shape of shapes) {
    const val = shape.getAttribute(attr);
    if (val && val !== "none" && val.startsWith("#")) {
      return normalizeHexColor(val, fallback);
    }
  }
  return fallback;
}

function humanizeLayerId(rawId: string, fallbackIndex: number): string {
  if (!rawId) return `Katman ${fallbackIndex + 1}`;
  return rawId
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

export function extractSvgLayers(rawSvg: string): SvgLayerInfo[] {
  const sanitized = sanitizeSvg(rawSvg);
  const { svgEl } = parseSvgDoc(sanitized);
  if (!svgEl) return [];

  return getTopLevelGroups(svgEl).map((group, index) => {
    const id = group.getAttribute("id") || `katman_${index + 1}`;
    const dataLabel = group.getAttribute("data-label");
    const styleDisplay = group.style?.display;
    const attrVisibility = group.getAttribute("visibility");
    const visible = styleDisplay !== "none" && attrVisibility !== "hidden";

    return {
      id,
      index,
      label: dataLabel || humanizeLayerId(id, index),
      visible,
      fill: findDominantAttr(group, "fill", "#0f6e6e"),
      stroke: findDominantAttr(group, "stroke", "#1e2421"),
    };
  });
}

export function extractSvgTexts(rawSvg: string): SvgTextInfo[] {
  const sanitized = sanitizeSvg(rawSvg);
  const { svgEl } = parseSvgDoc(sanitized);
  if (!svgEl) return [];

  return Array.from(svgEl.querySelectorAll("text")).map((node, index) => ({
    index,
    text: node.textContent ?? "",
    fill: normalizeHexColor(node.getAttribute("fill"), "#1e2421"),
  }));
}

export function toggleSvgLayerVisibility(rawSvg: string, layerIndex: number): string {
  const sanitized = sanitizeSvg(rawSvg);
  const { svgEl } = parseSvgDoc(sanitized);
  if (!svgEl) return sanitized;

  const groups = getTopLevelGroups(svgEl);
  const target = groups[layerIndex];
  if (!target) return sanitized;

  const currentlyHidden = target.style?.display === "none" || target.getAttribute("visibility") === "hidden";
  if (currentlyHidden) {
    target.style.removeProperty("display");
    target.removeAttribute("visibility");
  } else {
    target.style.setProperty("display", "none");
  }
  return serializeSvgDoc(svgEl);
}

export function moveSvgLayer(rawSvg: string, layerIndex: number, direction: "up" | "down"): string {
  const sanitized = sanitizeSvg(rawSvg);
  const { svgEl } = parseSvgDoc(sanitized);
  if (!svgEl) return sanitized;

  const groups = getTopLevelGroups(svgEl);
  const targetIdx = direction === "up" ? layerIndex + 1 : layerIndex - 1;
  if (layerIndex < 0 || layerIndex >= groups.length || targetIdx < 0 || targetIdx >= groups.length) {
    return sanitized;
  }

  const current = groups[layerIndex];
  const neighbor = groups[targetIdx];
  if (direction === "up") {
    // Move later in DOM order so it renders higher (on top)
    svgEl.insertBefore(neighbor, current);
  } else {
    // Move earlier in DOM order so it renders lower (behind)
    svgEl.insertBefore(current, neighbor);
  }
  return serializeSvgDoc(svgEl);
}

export function recolorSvgLayer(
  rawSvg: string,
  layerIndex: number,
  attr: "fill" | "stroke",
  color: string,
): string {
  const sanitized = sanitizeSvg(rawSvg);
  const { svgEl } = parseSvgDoc(sanitized);
  if (!svgEl) return sanitized;

  const groups = getTopLevelGroups(svgEl);
  const target = groups[layerIndex];
  if (!target) return sanitized;

  const shapes = target.querySelectorAll("path, circle, ellipse, rect, polygon, polyline, line, text");
  let applied = false;
  shapes.forEach((shape, idx) => {
    const existing = shape.getAttribute(attr);
    if (existing && existing !== "none") {
      if (attr === "fill" && idx === 0) {
        shape.setAttribute("fill", color);
        applied = true;
      } else if (attr === "stroke") {
        shape.setAttribute("stroke", color);
        applied = true;
      }
    }
  });
  if (!applied && shapes.length > 0) {
    const first = shapes[0];
    first.setAttribute(attr, color);
  }

  return serializeSvgDoc(svgEl);
}

export function updateSvgText(rawSvg: string, textIndex: number, nextValue: string): string {
  const sanitized = sanitizeSvg(rawSvg);
  const { svgEl } = parseSvgDoc(sanitized);
  if (!svgEl) return sanitized;

  const textNodes = Array.from(svgEl.querySelectorAll("text"));
  const target = textNodes[textIndex];
  if (!target) return sanitized;

  target.textContent = nextValue;
  return serializeSvgDoc(svgEl);
}

export function derivePaletteFromSvg(rawSvg: string, base: CharacterPalette): CharacterPalette {
  const layers = extractSvgLayers(rawSvg);
  if (layers.length === 0) return base;

  const next: CharacterPalette = { ...base };
  const byId = (keyword: string) =>
    layers.find(
      (layer) =>
        layer.id.toLowerCase().includes(keyword) || layer.label.toLowerCase().includes(keyword),
    );

  const tunicLayer = byId("govde") || byId("tunik") || byId("body") || layers[2];
  const scarfLayer = byId("pelerin") || byId("atki") || byId("cloak") || byId("scarf") || layers[1];
  const satchelLayer = byId("canta") || byId("bag") || byId("satchel");

  if (tunicLayer?.fill) next.tunic = tunicLayer.fill;
  if (scarfLayer?.fill) next.scarf = scarfLayer.fill;
  if (satchelLayer?.fill) next.satchel = satchelLayer.fill;

  return next;
}

export function downloadSvgFile(rawSvg: string, filename = "avlu-yolcusu-katmanli.svg"): void {
  const sanitized = sanitizeSvg(rawSvg);
  const blob = new Blob([sanitized], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
