export const XINPUT = {
  DPAD_UP: 0x0001,
  DPAD_DOWN: 0x0002,
  DPAD_LEFT: 0x0004,
  DPAD_RIGHT: 0x0008,
  START: 0x0010,
  BACK: 0x0020,
  LTHUMB: 0x0040,
  RTHUMB: 0x0080,
  LB: 0x0100,
  RB: 0x0200,
  A: 0x1000,
  B: 0x2000,
  X: 0x4000,
  Y: 0x8000,
} as const;

export type ControlType = 'button' | 'stick' | 'dpad' | 'trigger' | 'menu';
export type TriggerSide = 'none' | 'left' | 'right';

export interface TouchControl {
  id: string;
  type: ControlType;
  label: string;
  hint: string;
  mask: number;
  trigger: TriggerSide;
  color: string;
  defX: number;
  defY: number;
  defSize: number;
  defVisible: boolean;
  x: number;
  y: number;
  size: number;
  visible: boolean;
  // Runtime play state
  pressed: boolean;
  dpad: number;
  pointer: number;
  originX: number;
  originY: number;
  knobX: number;
  knobY: number;
}

export interface TouchSettings {
  showControls: boolean;
  sprintOnEdge: boolean;
  opacity: number;
  haptics: boolean;
  floating: boolean;
  hideWithGamepad: boolean;
}

export interface GamepadState {
  buttons: number;
  lx: number;
  ly: number;
  rx: number;
  ry: number;
  lt: number;
  rt: number;
}

const LAYOUT_KEY = 'pes18_controls_layout';
const SETTINGS_KEY = 'pes18_controls_settings';
const DARK = '#2A3440';

export function createDefaultControls(): TouchControl[] {
  const mk = (
    id: string,
    type: ControlType,
    label: string,
    hint: string,
    mask: number,
    trigger: TriggerSide,
    color: string,
    x: number,
    y: number,
    size: number,
    visible: boolean,
  ): TouchControl => ({
    id,
    type,
    label,
    hint,
    mask,
    trigger,
    color,
    defX: x,
    defY: y,
    defSize: size,
    defVisible: visible,
    x,
    y,
    size,
    visible,
    pressed: false,
    dpad: 0,
    pointer: -1,
    originX: 0,
    originY: 0,
    knobX: 0,
    knobY: 0,
  });

  return [
    mk('ls', 'stick', '', 'MOVER', 0, 'none', DARK, 0.15, 0.68, 0.42, true),
    mk('dpad', 'dpad', '', '', 0, 'none', DARK, 0.315, 0.85, 0.22, true),
    mk('a', 'button', 'A', 'UMPAN / TEKAN', XINPUT.A, 'none', '#10F0A0', 0.855, 0.84, 0.19, true),
    mk('b', 'button', 'B', 'SILANG / TEKEL', XINPUT.B, 'none', '#FF4D6D', 0.935, 0.67, 0.19, true),
    mk('x', 'button', 'X', 'TEMBAK / SAPU', XINPUT.X, 'none', '#38BDF8', 0.775, 0.67, 0.19, true),
    mk('y', 'button', 'Y', 'TEROBOSAN', XINPUT.Y, 'none', '#FACC15', 0.855, 0.50, 0.19, true),
    mk('onetwo', 'button', '1-2', 'LB+A', XINPUT.LB | XINPUT.A, 'none', '#10F0A0', 0.94, 0.39, 0.13, true),
    mk('rb', 'button', 'RB', 'LARI', XINPUT.RB, 'none', '#F43F5E', 0.70, 0.87, 0.18, true),
    mk('rt', 'trigger', 'RT', 'DRIBBLE', 0, 'right', '#22D3EE', 0.93, 0.23, 0.14, true),
    mk('lb', 'button', 'LB', 'GANTI', XINPUT.LB, 'none', '#3B82F6', 0.07, 0.26, 0.15, true),
    mk('lt', 'trigger', 'LT', 'MANUAL', 0, 'left', '#60A5FA', 0.17, 0.26, 0.15, true),
    mk('back', 'button', 'BACK', '', XINPUT.BACK, 'none', DARK, 0.40, 0.08, 0.10, true),
    mk('menu', 'menu', '⚙', '', 0, 'none', DARK, 0.50, 0.08, 0.09, true),
    mk('start', 'button', 'START', '', XINPUT.START, 'none', DARK, 0.60, 0.08, 0.10, true),
    mk('rs', 'stick', '', 'SKILL', 0, 'none', DARK, 0.57, 0.74, 0.28, false),
    mk('l3', 'button', 'L3', '', XINPUT.LTHUMB, 'none', DARK, 0.27, 0.26, 0.11, false),
    mk('r3', 'button', 'R3', 'SKILL', XINPUT.RTHUMB, 'none', '#A78BFA', 0.83, 0.26, 0.11, false),
  ];
}

export function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

export function loadTouchControls(): TouchControl[] {
  const list = createDefaultControls();
  try {
    const raw = localStorage.getItem(LAYOUT_KEY);
    if (!raw) return list;
    const saved = JSON.parse(raw) as Record<string, { x?: number; y?: number; s?: number; v?: boolean }>;
    for (const c of list) {
      const o = saved[c.id];
      if (!o) continue;
      c.x = clamp(typeof o.x === 'number' ? o.x : c.defX, 0, 1);
      c.y = clamp(typeof o.y === 'number' ? o.y : c.defY, 0, 1);
      c.size = clamp(typeof o.s === 'number' ? o.s : c.defSize, 0.06, 0.8);
      c.visible = typeof o.v === 'boolean' ? o.v : c.defVisible;
    }
  } catch {
    // ignore damaged layout
  }
  return list;
}

export function saveTouchControls(controls: TouchControl[]): void {
  const out: Record<string, { x: number; y: number; s: number; v: boolean }> = {};
  for (const c of controls) {
    out[c.id] = { x: c.x, y: c.y, s: c.size, v: c.visible };
  }
  try {
    localStorage.setItem(LAYOUT_KEY, JSON.stringify(out));
  } catch {
    // ignore
  }
}

export function forgetTouchLayout(): void {
  try {
    localStorage.removeItem(LAYOUT_KEY);
  } catch {
    // ignore
  }
}

export const DEFAULT_TOUCH_SETTINGS: TouchSettings = {
  showControls: true,
  sprintOnEdge: true,
  opacity: 0.52,
  haptics: true,
  floating: true,
  hideWithGamepad: true,
};

export function loadTouchSettings(): TouchSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_TOUCH_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<TouchSettings>;
    return {
      showControls: typeof parsed.showControls === 'boolean' ? parsed.showControls : true,
      sprintOnEdge: typeof parsed.sprintOnEdge === 'boolean' ? parsed.sprintOnEdge : true,
      opacity: clamp(typeof parsed.opacity === 'number' ? parsed.opacity : 0.52, 0.15, 1),
      haptics: typeof parsed.haptics === 'boolean' ? parsed.haptics : true,
      floating: typeof parsed.floating === 'boolean' ? parsed.floating : true,
      hideWithGamepad: typeof parsed.hideWithGamepad === 'boolean' ? parsed.hideWithGamepad : true,
    };
  } catch {
    return { ...DEFAULT_TOUCH_SETTINGS };
  }
}

export function saveTouchSettings(settings: TouchSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}
