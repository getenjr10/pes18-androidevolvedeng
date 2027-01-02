import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import {
  XINPUT,
  clamp,
  loadTouchControls,
  saveTouchControls,
  type GamepadState,
  type TouchControl,
  type TouchSettings,
} from '../core/touchControls';
import { getStrings, type UiLang } from '../core/i18n';

const LIGHT = '#EAF2FA';
const ACCENT = '#FF4B3E';
const DARK = '#2A3440';

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgba(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${clamp(alpha, 0, 1)})`;
}

function mixHex(from: string, to: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(from);
  const [r2, g2, b2] = hexToRgb(to);
  const r = Math.round(r1 + (r2 - r1) * t);
  const g = Math.round(g1 + (g2 - g1) * t);
  const b = Math.round(b1 + (b2 - b1) * t);
  return `rgb(${r},${g},${b})`;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

export interface TouchControlsHandle {
  resizeSelected: (factor: number) => void;
  toggleSelectedVisible: () => void;
  resetLayout: () => void;
  save: () => void;
}

interface Props {
  editing: boolean;
  onEditModeChanged: (editing: boolean) => void;
  settings: TouchSettings;
  hiddenByGamepad: boolean;
  onWakeFromGamepad: () => void;
  onStateChange: (state: GamepadState) => void;
  onSelectedChange?: (label: string | null) => void;
  uiLang: UiLang;
}

export const TouchControlsCanvas = forwardRef<TouchControlsHandle, Props>(function TouchControlsCanvas(
  { editing, onEditModeChanged, settings, hiddenByGamepad, onWakeFromGamepad, onStateChange, onSelectedChange, uiLang },
  ref,
) {
  const t = getStrings(uiLang);
  const tRef = useRef(t);
  tRef.current = t;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const controlsRef = useRef<TouchControl[]>(loadTouchControls());
  const selectedRef = useRef<TouchControl | null>(null);
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const dragOffsetRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const dragPointerRef = useRef<number>(-1);
  const editingRef = useRef(editing);
  const settingsRef = useRef(settings);
  const hiddenRef = useRef(hiddenByGamepad);
  const edgeSprintActiveRef = useRef(false);
  const lastStateKeyRef = useRef('');

  editingRef.current = editing;
  settingsRef.current = settings;
  hiddenRef.current = hiddenByGamepad;

  const emitState = () => {
    const active = !editingRef.current && !hiddenRef.current;
    let buttons = 0;
    let lx = 0;
    let ly = 0;
    let rx = 0;
    let ry = 0;
    let lt = 0;
    let rt = 0;
    if (active && settingsRef.current.showControls) {
      for (const c of controlsRef.current) {
        if (c.type === 'button' && c.pressed) buttons |= c.mask;
        else if (c.type === 'dpad') buttons |= c.dpad;
        else if (c.type === 'stick' && c.id === 'ls') {
          lx = Math.round(clamp(c.knobX, -1, 1) * 32767);
          ly = Math.round(clamp(-c.knobY, -1, 1) * 32767);
        } else if (c.type === 'stick') {
          rx = Math.round(clamp(c.knobX, -1, 1) * 32767);
          ry = Math.round(clamp(-c.knobY, -1, 1) * 32767);
        } else if (c.type === 'trigger' && c.pressed) {
          if (c.trigger === 'left') lt = 255;
          else rt = 255;
        }
      }
      if (edgeSprintActiveRef.current) {
        buttons |= XINPUT.RB;
      }
    }
    const key = `${buttons}:${lx}:${ly}:${rx}:${ry}:${lt}:${rt}`;
    if (key !== lastStateKeyRef.current) {
      lastStateKeyRef.current = key;
      onStateChange({ buttons, lx, ly, rx, ry, lt, rt });
    }
  };

  const getSize = () => {
    const canvas = canvasRef.current;
    if (!canvas) return { w: 1, h: 1 };
    const rect = canvas.getBoundingClientRect();
    return { w: Math.max(1, rect.width), h: Math.max(1, rect.height) };
  };

  const radiusOf = (c: TouchControl, h: number) => c.size * h * 0.5;

  const draw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    const { w, h } = getSize();
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    if ((!settingsRef.current.showControls || hiddenRef.current) && !editingRef.current) return;
    if (editingRef.current) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.fillRect(0, 0, w, h);
    }

    const drawShape = (cx: number, cy: number, r: number, tall: number, fillStyle: CanvasGradient | string, a: number) => {
      ctx.save();
      ctx.globalAlpha = clamp(a, 0, 1);
      ctx.translate(cx, cy);
      ctx.scale(r, r);
      drawRoundedRect(ctx, -1, -tall, 2, tall * 2, tall);
      ctx.fillStyle = fillStyle;
      ctx.fill();
      ctx.restore();
    };

    const drawRing = (cx: number, cy: number, r: number, tall: number, lw: number, color: string, a: number) => {
      ctx.save();
      ctx.strokeStyle = rgba(color, a);
      ctx.lineWidth = lw;
      const half = lw * 0.5;
      drawRoundedRect(ctx, cx - r + half, cy - r * tall + half, (r - half) * 2, (r * tall - half) * 2, r * tall - half);
      ctx.stroke();
      ctx.restore();
    };

    const makeGlass = () => {
      const g = ctx.createRadialGradient(0, -0.55, 0.05, 0, -0.55, 1.7);
      g.addColorStop(0, 'rgba(70,84,100,0.82)');
      g.addColorStop(0.5, 'rgba(27,37,48,0.75)');
      g.addColorStop(1, 'rgba(10,15,21,0.82)');
      return g;
    };

    const makeWell = () => {
      const g = ctx.createRadialGradient(0, 0, 0.05, 0, 0, 1);
      g.addColorStop(0, 'rgba(16,24,32,0.19)');
      g.addColorStop(0.7, 'rgba(16,24,32,0.38)');
      g.addColorStop(1, 'rgba(8,12,17,0.56)');
      return g;
    };

    const makeShine = () => {
      const g = ctx.createLinearGradient(0, -1, 0, 0.1);
      g.addColorStop(0, 'rgba(255,255,255,0.32)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      return g;
    };

    const makeGlow = (color: string) => {
      const g = ctx.createRadialGradient(0, 0, 0.1, 0, 0, 1);
      g.addColorStop(0.55, rgba(color, 0.75));
      g.addColorStop(0.74, rgba(color, 0.43));
      g.addColorStop(1, rgba(color, 0));
      return g;
    };

    const makeSolid = (color: string) => {
      const g = ctx.createRadialGradient(0, -0.5, 0.05, 0, -0.5, 1.6);
      g.addColorStop(0, mixHex(color, '#FFFFFF', 0.35));
      g.addColorStop(0.5, color);
      g.addColorStop(1, mixHex(color, '#000000', 0.45));
      return g;
    };

    const drawArrow = (x: number, y: number, size: number, rotDeg: number, on: boolean, a: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((rotDeg * Math.PI) / 180);
      ctx.fillStyle = rgba(on ? '#FFFFFF' : LIGHT, a);
      ctx.beginPath();
      ctx.moveTo(0, -size * 0.45);
      ctx.lineTo(size * 0.5, size * 0.35);
      ctx.lineTo(-size * 0.5, size * 0.35);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    const drawLabel = (text: string, x: number, baseline: number, size: number, color: string, a: number) => {
      if (!text) return;
      ctx.save();
      ctx.font = `700 ${Math.max(8, size)}px Roboto, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = color;
      ctx.globalAlpha = clamp(a, 0, 1);
      ctx.shadowColor = `rgba(0,0,0,${clamp(a, 0, 1)})`;
      ctx.shadowBlur = size * 0.18;
      ctx.shadowOffsetY = size * 0.05;
      ctx.fillText(text, x, baseline);
      ctx.restore();
    };

    const drawGear = (cx: number, cy: number, s: number, a: number) => {
      ctx.save();
      ctx.strokeStyle = rgba('#FFFFFF', a);
      ctx.lineWidth = Math.max(1.5, s * 0.3);
      ctx.beginPath();
      ctx.arc(cx, cy, s * 0.58, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const ang = (Math.PI / 4) * i;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * s * 0.68, cy + Math.sin(ang) * s * 0.68);
        ctx.lineTo(cx + Math.cos(ang) * s, cy + Math.sin(ang) * s);
        ctx.stroke();
      }
      ctx.restore();
    };

    const drawMenuIcon = (cx: number, cy: number, s: number, isStart: boolean, a: number) => {
      ctx.save();
      ctx.strokeStyle = rgba('#FFFFFF', a);
      ctx.lineWidth = Math.max(1.5, s * 0.22);
      ctx.lineCap = 'round';
      if (isStart) {
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath();
          ctx.moveTo(cx - s, cy + i * s * 0.62);
          ctx.lineTo(cx + s, cy + i * s * 0.62);
          ctx.stroke();
        }
      } else {
        drawRoundedRect(ctx, cx - s * 0.35, cy - s * 0.2, s * 1.35, s, s * 0.15);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx - s, cy + s * 0.3);
        ctx.lineTo(cx - s, cy - s * 0.8);
        ctx.lineTo(cx + s * 0.35, cy - s * 0.8);
        ctx.stroke();
      }
      ctx.restore();
    };

    const glass = makeGlass();
    const well = makeWell();
    const shine = makeShine();

    for (const c of controlsRef.current) {
      if (!c.visible && !editingRef.current) continue;
      const baseOpacity = settingsRef.current.opacity;
      const alpha = c.visible ? (editingRef.current ? Math.max(0.25, baseOpacity) : baseOpacity) : 0.35;
      const cx = c.x * w;
      const cy = c.y * h;
      const full = radiusOf(c, h);

      if (c.type === 'stick') {
        const held = c.pointer >= 0;
        const scx = held ? c.originX : cx;
        const scy = held ? c.originY : cy;
        const knobR = full * 0.43;
        const sprintGlow = c.id === 'ls' && edgeSprintActiveRef.current && !editingRef.current;
        drawShape(scx, scy, full, 1, well, alpha);
        if (sprintGlow) {
          drawRing(scx, scy, full * 1.04, 1, Math.max(2.5, full * 0.032), '#A3E635', 0.95);
        } else {
          drawRing(scx, scy, full, 1, Math.max(1.5, full * 0.018), LIGHT, alpha * 0.47);
        }
        for (let i = 0; i < 4; i++) {
          const dx = i === 1 ? 1 : i === 3 ? -1 : 0;
          const dy = i === 0 ? -1 : i === 2 ? 1 : 0;
          const on = held && c.knobX * dx + c.knobY * dy > 0.4;
          drawArrow(scx + dx * full * 0.83, scy + dy * full * 0.83, full * 0.15, i * 90, on, alpha * (on ? 1 : 0.59));
        }
        const kx = scx + c.knobX * (full - knobR);
        const ky = scy + c.knobY * (full - knobR);
        if (held) drawShape(kx, ky, knobR * 1.35, 1, makeGlow(sprintGlow ? '#A3E635' : ACCENT), alpha);
        drawShape(kx, ky, knobR, 1, held ? makeSolid(sprintGlow ? '#65A30D' : ACCENT) : glass, alpha);
        drawShape(kx, ky, knobR * 0.92, 0.92, shine, alpha * 0.43);
        drawRing(kx, ky, knobR, 1, Math.max(1.5, knobR * 0.045), sprintGlow ? '#ECFCCB' : LIGHT, alpha * 0.8);
        drawRing(kx, ky, knobR * 0.62, 1, Math.max(1, knobR * 0.03), LIGHT, alpha * 0.27);
        if (sprintGlow) {
          const badgeW = Math.max(46, full * 0.52);
          const badgeH = Math.max(18, full * 0.2);
          ctx.save();
          ctx.fillStyle = '#A3E635';
          drawRoundedRect(ctx, scx - badgeW / 2, scy - full - badgeH - 4, badgeW, badgeH, badgeH / 2);
          ctx.fill();
          ctx.restore();
          drawLabel(tRef.current.sprintEdgeBadge, scx, scy - full - badgeH * 0.3, Math.max(10, badgeH * 0.58), '#111827', 1);
        }
        const hint = tRef.current.controlHints[c.id] ?? c.hint;
        if (hint && editingRef.current) {
          drawLabel(hint, scx, scy + full * 0.08, full * 0.16, '#D5DEE8', alpha * 0.8);
        }
      } else if (c.type === 'dpad') {
        const l = full * 0.98;
        const arm = full * 0.34;
        const k = full * 0.14;
        ctx.save();
        ctx.fillStyle = rgba('#18222D', alpha * 0.8);
        ctx.strokeStyle = rgba(LIGHT, alpha * 0.51);
        ctx.lineWidth = Math.max(1.5, full * 0.035);
        drawRoundedRect(ctx, cx - l, cy - arm, l * 2, arm * 2, k);
        ctx.fill();
        ctx.stroke();
        drawRoundedRect(ctx, cx - arm, cy - l, arm * 2, l * 2, k);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        for (let i = 0; i < 4; i++) {
          const dx = i === 1 ? 1 : i === 3 ? -1 : 0;
          const dy = i === 0 ? -1 : i === 2 ? 1 : 0;
          const bit = i === 0 ? XINPUT.DPAD_UP : i === 1 ? XINPUT.DPAD_RIGHT : i === 2 ? XINPUT.DPAD_DOWN : XINPUT.DPAD_LEFT;
          const on = (c.dpad & bit) !== 0;
          if (on) {
            drawShape(cx + dx * (l - arm), cy + dy * (l - arm), arm * 1.7, 1, makeGlow(ACCENT), alpha);
          }
          drawArrow(cx + dx * full * 0.68, cy + dy * full * 0.68, full * 0.3, i * 90, on, alpha * (on ? 1 : 0.82));
        }
        drawRing(cx, cy, full * 0.17, 1, Math.max(1, full * 0.025), LIGHT, alpha * 0.31);
      } else {
        const face = c.color !== DARK;
        const small = c.type === 'menu' || c.mask === XINPUT.BACK || c.mask === XINPUT.START;
        const shoulder = c.type === 'trigger' || c.mask === XINPUT.LB;
        const tall = shoulder ? 0.62 : small && c.type !== 'menu' ? 0.66 : 1;
        const color = face ? c.color : ACCENT;
        const r = c.pressed ? full * 0.95 : full;
        if (c.pressed) drawShape(cx, cy, full * 1.35, 1, makeGlow(color), alpha);
        drawShape(cx, cy, r, tall, c.pressed ? makeSolid(color) : glass, alpha);
        drawShape(cx, cy, r * 0.93, tall * 0.93, shine, alpha * (c.pressed ? 0.59 : 0.35));
        drawRing(
          cx,
          cy,
          r,
          tall,
          Math.max(1.5, r * (face ? 0.06 : 0.035)),
          c.pressed ? '#FFFFFF' : face ? c.color : LIGHT,
          alpha * (c.pressed ? 0.78 : face ? 1 : 0.51),
        );

        const ink = c.pressed || !face ? '#FFFFFF' : mixHex(c.color, '#FFFFFF', 0.35);
        if (c.type === 'menu') {
          drawGear(cx, cy, r * 0.5, alpha);
        } else if (small) {
          drawMenuIcon(cx, cy, r * 0.34, c.mask === XINPUT.START, alpha);
        } else if (c.id === 'onetwo') {
          drawLabel(c.label, cx, cy + r * 0.14, r * 0.44, ink, alpha);
          drawLabel(tRef.current.controlHints.onetwo ?? c.hint, cx, cy + r + Math.max(12, r * 0.44), Math.max(10, r * 0.34), c.color, Math.max(0.85, alpha));
        } else {
          const main = c.label.length === 1 ? r * 0.8 : r * 0.54;
          const hint = tRef.current.controlHints[c.id] ?? c.hint;
          const fitHint = (textStr: string, maxSize: number, maxWidth: number) => {
            ctx.font = `700 ${maxSize}px "Inter", system-ui, sans-serif`;
            const w = ctx.measureText(textStr).width;
            return w > maxWidth && w > 0 ? Math.max(6, maxSize * (maxWidth / w)) : maxSize;
          };
          if (!hint) {
            drawLabel(c.label, cx, cy + main * 0.36, main, ink, alpha);
          } else if (shoulder) {
            drawLabel(c.label, cx, cy + main * 0.04, main * 0.84, ink, alpha);
            drawLabel(hint, cx, cy + r * 0.43, fitHint(hint, r * 0.22, r * 1.56), c.pressed ? '#FFFFFF' : '#E2E8F0', alpha);
          } else {
            drawLabel(c.label, cx, cy + main * 0.12, main, ink, alpha);
            drawLabel(hint, cx, cy + r * 0.56, fitHint(hint, r * 0.22, r * 1.44), c.pressed ? '#FFFFFF' : '#E2E8F0', alpha);
          }
        }
      }

      if (editingRef.current) {
        ctx.save();
        ctx.setLineDash([7, 5]);
        ctx.lineWidth = c === selectedRef.current ? 3 : 2;
        ctx.strokeStyle = c === selectedRef.current ? '#FFC107' : 'rgba(255,255,255,0.58)';
        ctx.beginPath();
        ctx.arc(cx, cy, full + 6, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        if (!c.visible) {
          const badgeText = tRef.current.hiddenBadge;
          const badgeFont = Math.max(10, Math.min(13, full * 0.28));
          const badgeW = Math.max(40, badgeText.length * badgeFont * 0.82);
          const badgeH = badgeFont + 8;
          ctx.save();
          ctx.fillStyle = '#EF4444';
          drawRoundedRect(ctx, cx - badgeW / 2, cy + full + 2, badgeW, badgeH, badgeH / 2);
          ctx.fill();
          ctx.restore();
          drawLabel(badgeText, cx, cy + full + 2 + badgeH * 0.72, badgeFont, '#FFFFFF', 1);
        }
      }
    }
  };

  useImperativeHandle(ref, () => ({
    resizeSelected: (factor: number) => {
      if (selectedRef.current) {
        selectedRef.current.size = clamp(selectedRef.current.size * factor, 0.06, 0.8);
        draw();
      }
    },
    toggleSelectedVisible: () => {
      if (selectedRef.current && selectedRef.current.type !== 'menu') {
        selectedRef.current.visible = !selectedRef.current.visible;
        draw();
      }
    },
    resetLayout: () => {
      for (const c of controlsRef.current) {
        c.x = c.defX;
        c.y = c.defY;
        c.size = c.defSize;
        c.visible = c.defVisible;
      }
      selectedRef.current = null;
      onSelectedChange?.(null);
      draw();
    },
    save: () => {
      saveTouchControls(controlsRef.current);
    },
  }));

  useEffect(() => {
    const onResize = () => draw();
    window.addEventListener('resize', onResize);
    draw();
    return () => window.removeEventListener('resize', onResize);
  });

  const hitAny = (px: number, py: number, includeHidden: boolean): TouchControl | null => {
    const { w, h } = getSize();
    let best: TouchControl | null = null;
    let bestDist = Infinity;
    for (const c of controlsRef.current) {
      if (!c.visible && !includeHidden) continue;
      const r = radiusOf(c, h);
      const slack = c.type === 'stick' ? 1.15 : 1.08;
      const d = Math.hypot(px - c.x * w, py - c.y * h);
      if (d <= r * slack) {
        const norm = d / r;
        if (norm < bestDist) {
          bestDist = norm;
          best = c;
        }
      }
    }
    return best;
  };

  const dpadBits = (c: TouchControl, px: number, py: number): number => {
    const { w, h } = getSize();
    const dx = px - c.x * w;
    const dy = py - c.y * h;
    if (Math.hypot(dx, dy) < radiusOf(c, h) * 0.2) return 0;
    let angle = (Math.atan2(-dy, dx) * 180) / Math.PI;
    if (angle < 0) angle += 360;
    let bits = 0;
    if (angle < 67.5 || angle > 292.5) bits |= XINPUT.DPAD_RIGHT;
    if (angle > 22.5 && angle < 157.5) bits |= XINPUT.DPAD_UP;
    if (angle > 112.5 && angle < 247.5) bits |= XINPUT.DPAD_LEFT;
    if (angle > 202.5 && angle < 337.5) bits |= XINPUT.DPAD_DOWN;
    return bits;
  };

  const releaseAll = () => {
    for (const c of controlsRef.current) {
      c.pressed = false;
      c.dpad = 0;
      c.pointer = -1;
      c.knobX = 0;
      c.knobY = 0;
    }
    edgeSprintActiveRef.current = false;
    activePointersRef.current.clear();
    dragPointerRef.current = -1;
    emitState();
    draw();
  };

  const syncPlayButtons = () => {
    const { h } = getSize();
    const prevMask = controlsRef.current.reduce(
      (acc, c) => acc | (c.type === 'button' && c.pressed ? c.mask : c.type === 'dpad' ? c.dpad : 0),
      0,
    );

    for (const c of controlsRef.current) {
      c.pressed = false;
      c.dpad = 0;
    }
    let nextEdgeSprint = false;

    for (const [id, pt] of activePointersRef.current.entries()) {
      const stickHeld = controlsRef.current.find((c) => c.type === 'stick' && c.pointer === id);
      if (stickHeld) {
        const r = radiusOf(stickHeld, h);
        const rawDx = (pt.x - stickHeld.originX) / r;
        const rawDy = (pt.y - stickHeld.originY) / r;
        const rawLen = Math.hypot(rawDx, rawDy);
        let kx = rawDx;
        let ky = rawDy;
        if (rawLen > 1) {
          kx /= rawLen;
          ky /= rawLen;
        }
        stickHeld.knobX = kx;
        stickHeld.knobY = ky;
        if (stickHeld.id === 'ls' && settingsRef.current.sprintOnEdge && rawLen >= 1.05) {
          nextEdgeSprint = true;
        }
        continue;
      }
      const hit = hitAny(pt.x, pt.y, false);
      if (!hit || hit.type === 'stick') continue;
      if (hit.type === 'dpad') hit.dpad |= dpadBits(hit, pt.x, pt.y);
      else hit.pressed = true;
    }
    edgeSprintActiveRef.current = nextEdgeSprint;

    const nextMask = controlsRef.current.reduce(
      (acc, c) => acc | (c.type === 'button' && c.pressed ? c.mask : c.type === 'dpad' ? c.dpad : 0),
      0,
    );

    if (settingsRef.current.haptics && (nextMask & ~prevMask) !== 0 && 'vibrate' in navigator) {
      try {
        navigator.vibrate(12);
      } catch {
        // ignore
      }
    }

    emitState();
    draw();
  };

  const toLocal = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = toLocal(e);
    const { w, h } = getSize();

    if (editingRef.current) {
      const hit = hitAny(pt.x, pt.y, true);
      selectedRef.current = hit;
      onSelectedChange?.(hit ? (tRef.current.controlHints[hit.id] || hit.label || hit.id.toUpperCase()) : null);
      if (hit) {
        dragPointerRef.current = e.pointerId;
        dragOffsetRef.current = { dx: hit.x * w - pt.x, dy: hit.y * h - pt.y };
      }
      draw();
      return;
    }

    if (!settingsRef.current.showControls) return;
    if (hiddenRef.current) {
      onWakeFromGamepad();
      return;
    }

    activePointersRef.current.set(e.pointerId, pt);
    let stick = hitAny(pt.x, pt.y, false);
    if (!stick && settingsRef.current.floating && pt.x < w * 0.38 && pt.y > h * 0.35) {
      const ls = controlsRef.current[0];
      if (ls && ls.visible) stick = ls;
    }
    if (stick && stick.type === 'stick' && stick.pointer < 0) {
      stick.pointer = e.pointerId;
      stick.originX = pt.x;
      stick.originY = pt.y;
      stick.knobX = 0;
      stick.knobY = 0;
    }
    syncPlayButtons();
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = toLocal(e);
    const { w, h } = getSize();

    if (editingRef.current) {
      if (dragPointerRef.current === e.pointerId && selectedRef.current) {
        selectedRef.current.x = clamp((pt.x + dragOffsetRef.current.dx) / w, 0, 1);
        selectedRef.current.y = clamp((pt.y + dragOffsetRef.current.dy) / h, 0, 1);
        draw();
      }
      return;
    }

    if (!settingsRef.current.showControls || !activePointersRef.current.has(e.pointerId)) return;
    activePointersRef.current.set(e.pointerId, pt);
    syncPlayButtons();
  };

  const onPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = toLocal(e);

    if (editingRef.current) {
      if (dragPointerRef.current === e.pointerId) {
        dragPointerRef.current = -1;
      }
      return;
    }

    if (!settingsRef.current.showControls) return;
    const liftedHit = hitAny(pt.x, pt.y, false);
    activePointersRef.current.delete(e.pointerId);
    for (const c of controlsRef.current) {
      if (c.type === 'stick' && c.pointer === e.pointerId) {
        c.pointer = -1;
        c.knobX = 0;
        c.knobY = 0;
        if (c.id === 'ls') edgeSprintActiveRef.current = false;
      }
    }

    if (liftedHit?.type === 'menu') {
      releaseAll();
      onEditModeChanged(true);
      return;
    }

    syncPlayButtons();
  };

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 h-full w-full touch-none"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    />
  );
});
