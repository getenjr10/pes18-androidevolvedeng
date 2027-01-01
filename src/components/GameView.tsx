import { useEffect, useRef, useState } from 'react';
import {
  XINPUT,
  loadTouchSettings,
  saveTouchSettings,
  type GamepadState,
  type TouchSettings,
} from '../core/touchControls';
import { TouchControlsCanvas, type TouchControlsHandle } from './TouchControlsCanvas';
import { Modal } from './Modal';
import { getStrings, type UiLang } from '../core/i18n';
import {
  DEFAULT_COLOR_GRADE,
  loadColorGrade,
  saveColorGrade,
  type ColorGrade,
} from '../core/gameOptions';

interface GameViewProps {
  launchArgs: string[];
  resolution: string;
  targetFps: string;
  initialStretch: boolean;
  initialShowFps: boolean;
  initialEditing?: boolean;
  uiLang: UiLang;
  onChangeStretch: (on: boolean) => void;
  onChangeShowFps: (on: boolean) => void;
  onTouchSettingsChanged?: (settings: TouchSettings) => void;
  onExit: () => void;
}

const BUTTON_LABELS: Array<[number, string]> = [
  [XINPUT.A, 'A'],
  [XINPUT.B, 'B'],
  [XINPUT.X, 'X'],
  [XINPUT.Y, 'Y'],
  [XINPUT.LB, 'LB'],
  [XINPUT.RB, 'RB'],
  [XINPUT.BACK, 'BACK'],
  [XINPUT.START, 'START'],
  [XINPUT.LTHUMB, 'L3'],
  [XINPUT.RTHUMB, 'R3'],
  [XINPUT.DPAD_UP, '↑'],
  [XINPUT.DPAD_DOWN, '↓'],
  [XINPUT.DPAD_LEFT, '←'],
  [XINPUT.DPAD_RIGHT, '→'],
];

export function GameView({
  launchArgs,
  resolution,
  targetFps,
  initialStretch,
  initialShowFps,
  initialEditing = false,
  uiLang,
  onChangeStretch,
  onChangeShowFps,
  onTouchSettingsChanged,
  onExit,
}: GameViewProps) {
  const t = getStrings(uiLang);
  const padRef = useRef<TouchControlsHandle | null>(null);
  const [editing, setEditing] = useState(initialEditing);
  const [selectedLabel, setSelectedLabel] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [colorPanelOpen, setColorPanelOpen] = useState(false);
  const [colorGrade, setColorGrade] = useState<ColorGrade>(() => loadColorGrade());
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [touchSettings, setTouchSettings] = useState<TouchSettings>(() => loadTouchSettings());
  const [stretch, setStretch] = useState(initialStretch);
  const [showFps, setShowFps] = useState(initialShowFps);
  const [hiddenByGamepad, setHiddenByGamepad] = useState(false);
  const [physicalPadName, setPhysicalPadName] = useState<string | null>(null);
  const [padState, setPadState] = useState<GamepadState>({
    buttons: 0,
    lx: 0,
    ly: 0,
    rx: 0,
    ry: 0,
    lt: 0,
    rt: 0,
  });

  // Web Gamepad API listener (matches GameActivity.InputDeviceListener)
  useEffect(() => {
    const syncGamepads = () => {
      const pads = navigator.getGamepads ? Array.from(navigator.getGamepads()).filter(Boolean) : [];
      if (pads.length > 0 && pads[0]) {
        setPhysicalPadName(pads[0].id);
        if (touchSettings.hideWithGamepad && !editing) {
          setHiddenByGamepad(true);
        }
      } else {
        setPhysicalPadName(null);
        setHiddenByGamepad(false);
      }
    };
    const onConnect = () => syncGamepads();
    const onDisconnect = () => syncGamepads();
    window.addEventListener('gamepadconnected', onConnect);
    window.addEventListener('gamepaddisconnected', onDisconnect);
    syncGamepads();
    return () => {
      window.removeEventListener('gamepadconnected', onConnect);
      window.removeEventListener('gamepaddisconnected', onDisconnect);
    };
  }, [touchSettings.hideWithGamepad, editing]);

  const updateTouchSetting = <K extends keyof TouchSettings>(key: K, value: TouchSettings[K]) => {
    setTouchSettings((prev) => {
      const next = { ...prev, [key]: value };
      saveTouchSettings(next);
      onTouchSettingsChanged?.(next);
      return next;
    });
  };

  const updateColorGrade = <K extends keyof ColorGrade>(key: K, value: ColorGrade[K]) => {
    setColorGrade((prev) => {
      const next = { ...prev, [key]: value };
      saveColorGrade(next);
      return next;
    });
  };

  const resetColorGrade = () => {
    setColorGrade(DEFAULT_COLOR_GRADE);
    saveColorGrade(DEFAULT_COLOR_GRADE);
  };

  const cssFilter = `brightness(${Math.max(0.2, 1 + colorGrade.brightness / 100)}) contrast(${colorGrade.contrast / 100}) saturate(${colorGrade.saturation / 100})`;
  const pressedNames = BUTTON_LABELS.filter(([mask]) => (padState.buttons & mask) !== 0).map(([, name]) => name);
  if (padState.lt > 0) pressedNames.push('LT');
  if (padState.rt > 0) pressedNames.push('RT');

  return (
    <div className="fixed inset-0 z-40 bg-black overflow-hidden select-none">
      {/* Render surface (16:9 fit or stretch) */}
      <div className="absolute inset-0 flex items-center justify-center bg-black">
        <div
          style={{ filter: cssFilter }}
          className={`relative flex flex-col items-center justify-center overflow-hidden bg-[#0b0d13] ${
            stretch ? 'h-full w-full' : 'aspect-video max-h-full max-w-full w-full border border-white/10'
          }`}
        >
          <img
            src="/assets/background.jpg"
            alt=""
            className="absolute inset-0 h-full w-full object-cover opacity-35"
            draggable={false}
          />
          <div className="relative z-10 max-w-xl px-6 text-center pointer-events-none">
            <p className="text-[12px] font-bold uppercase tracking-[0.18em] text-[#FF3B30]">
              {t.webEnvTag}
            </p>
            <h2 className="mt-1 pes-title text-xl sm:text-2xl text-white">
              PES 2018 ANDROID EVOLVED
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-white/75 leading-relaxed">
              {t.webEnvDescPrefix}
              <code className="text-white/95">libmain.so</code>
              {t.webEnvDescMiddle}
              <code className="text-white/95">default.xex</code>
              {t.webEnvDescSuffix}
            </p>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] font-mono text-white/70">
              <span>{resolution}</span>
              <span>·</span>
              <span>{targetFps} FPS</span>
              <span>·</span>
              <span>{stretch ? t.stretchLabel : t.fitLabel}</span>
              {physicalPadName && (
                <>
                  <span>·</span>
                  <span className="text-[#7CFC8A]">{t.gamepadConnected}</span>
                </>
              )}
            </div>
            {(pressedNames.length > 0 || padState.lx !== 0 || padState.ly !== 0 || padState.rx !== 0 || padState.ry !== 0) && (
              <div className="mt-3 inline-flex flex-wrap items-center justify-center gap-2 rounded-lg border border-white/15 bg-black/50 px-3 py-1.5 font-mono text-[11px] text-[#7CFC8A]">
                <span>{pressedNames.length > 0 ? pressedNames.join(' + ') : '—'}</span>
                {(padState.lx !== 0 || padState.ly !== 0) && (
                  <span className="text-white/80">
                    LS({padState.lx},{padState.ly})
                  </span>
                )}
                {(padState.rx !== 0 || padState.ry !== 0) && (
                  <span className="text-white/80">
                    RS({padState.rx},{padState.ry})
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* FPS counter overlay matching GameActivity */}
      {showFps && (
        <div
          className="pointer-events-none absolute top-1 left-9 z-20 px-1.5 py-0.5 text-[13px] font-medium text-[#7CFC8A]"
          style={{ textShadow: '0 1px 4px #000' }}
        >
          {targetFps} FPS · {resolution}
        </div>
      )}

      {/* Touch controls canvas */}
      <TouchControlsCanvas
        ref={padRef}
        editing={editing}
        uiLang={uiLang}
        onEditModeChanged={(on) => {
          setEditing(on);
          if (!on) {
            padRef.current?.save();
            setSelectedLabel(null);
          }
        }}
        settings={touchSettings}
        hiddenByGamepad={hiddenByGamepad}
        onWakeFromGamepad={() => setHiddenByGamepad(false)}
        onStateChange={setPadState}
        onSelectedChange={setSelectedLabel}
      />

      {/* PES 2018 JP–style floating control editor */}
      {editing && (
        <>
          {/* Top header bar */}
          <div className="absolute left-1/2 top-3 z-30 flex w-[min(94vw,680px)] -translate-x-1/2 flex-wrap items-center justify-between gap-2 rounded-full border border-white/25 bg-[#121822]/90 px-4 py-2 shadow-2xl backdrop-blur-md">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#22C55E]/20 text-xs text-[#4ADE80]">
                ⊞
              </span>
              <div className="min-w-0">
                <div className="truncate text-[13px] font-bold text-white leading-tight">
                  {t.editLayoutBtn}
                  {selectedLabel ? ` · ${selectedLabel}` : ''}
                </div>
                <div className="truncate text-[11px] text-white/65 leading-tight">{t.editorHint}</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setResetConfirmOpen(true)}
                className="rounded-full border border-white/30 bg-white/10 px-3.5 py-1.5 text-[12px] font-semibold text-white hover:bg-white/20 cursor-pointer"
              >
                {t.reset}
              </button>
              <button
                type="button"
                onClick={() => {
                  padRef.current?.save();
                  setEditing(false);
                  setSelectedLabel(null);
                }}
                className="rounded-full bg-[#2ECC71] px-4 py-1.5 text-[12px] font-bold text-[#0b1f12] hover:brightness-110 cursor-pointer"
              >
                {t.done}
              </button>
            </div>
          </div>

          {/* Floating live opacity slider + quick control buttons */}
          <div className="absolute left-1/2 top-[68px] z-30 w-[min(92vw,440px)] -translate-x-1/2 rounded-2xl border border-white/20 bg-[#121822]/88 px-4 py-3 shadow-2xl backdrop-blur-md">
            <div className="flex items-center justify-between text-[13px] font-semibold text-white">
              <span>{t.buttonOpacity}</span>
              <span className="text-[#4ADE80] font-bold">{Math.round(touchSettings.opacity * 100)}%</span>
            </div>
            <input
              type="range"
              min={15}
              max={100}
              value={Math.round(touchSettings.opacity * 100)}
              onChange={(e) => updateTouchSetting('opacity', Number(e.target.value) / 100)}
              className="mt-2 w-full accent-[#2ECC71] cursor-pointer"
            />
            <div className="mt-2.5 flex flex-wrap items-center justify-center gap-1.5">
              <button
                type="button"
                onClick={() => padRef.current?.resizeSelected(1 / 1.12)}
                className="rounded-lg bg-[#2A3440] px-2.5 py-1 text-[12px] text-white hover:bg-[#364352] cursor-pointer"
              >
                {t.sizeMinus}
              </button>
              <button
                type="button"
                onClick={() => padRef.current?.resizeSelected(1.12)}
                className="rounded-lg bg-[#2A3440] px-2.5 py-1 text-[12px] text-white hover:bg-[#364352] cursor-pointer"
              >
                {t.sizePlus}
              </button>
              <button
                type="button"
                onClick={() => padRef.current?.toggleSelectedVisible()}
                className="rounded-lg bg-[#2A3440] px-2.5 py-1 text-[12px] text-white hover:bg-[#364352] cursor-pointer"
              >
                {t.toggleVisible}
              </button>
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="rounded-lg bg-[#2A3440] px-2.5 py-1 text-[12px] text-white hover:bg-[#364352] cursor-pointer"
              >
                {t.settings}
              </button>
              <button
                type="button"
                onClick={() => {
                  padRef.current?.save();
                  setEditing(false);
                  setSelectedLabel(null);
                  setColorPanelOpen(true);
                }}
                className="rounded-lg bg-[#EC008C] px-2.5 py-1 text-[12px] font-semibold text-white hover:brightness-110 cursor-pointer"
              >
                {t.colorOpenBtn}
              </button>
            </div>
          </div>

          {/* Bottom floating Sprint-on-edge toggle card */}
          <label
            className={`absolute bottom-4 left-1/2 z-30 flex w-[min(90vw,280px)] -translate-x-1/2 cursor-pointer items-center justify-between gap-3 rounded-2xl border px-4 py-2.5 shadow-2xl backdrop-blur-md transition-colors ${
              touchSettings.sprintOnEdge
                ? 'border-[#A3E635] bg-[#121A22]/92'
                : 'border-white/25 bg-[#121A22]/88'
            }`}
          >
            <div className="min-w-0">
              <div className="text-[13px] font-bold text-white leading-tight">{t.sprintEdgeBadge === 'LARI' ? 'Lari di tepi' : t.sprintOnEdgeLabel}</div>
              <div className="truncate text-[11px] text-white/65 leading-tight">
                {touchSettings.sprintOnEdge ? t.sprintOnEdgeShortOn : t.sprintOnEdgeShortOff}
              </div>
            </div>
            <span className="relative inline-flex h-6 w-11 shrink-0 items-center">
              <input
                type="checkbox"
                checked={touchSettings.sprintOnEdge}
                onChange={(e) => updateTouchSetting('sprintOnEdge', e.target.checked)}
                className="peer sr-only"
              />
              <span className="h-6 w-11 rounded-full bg-white/20 transition-colors peer-checked:bg-[#A3E635]" />
              <span className="absolute left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5 peer-checked:bg-[#111827]" />
            </span>
          </label>
        </>
      )}

      {/* Subtle top-right buttons when not editing */}
      {!editing && !colorPanelOpen && (
        <div className="absolute right-3 top-2 z-30 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setColorPanelOpen(true)}
            className="rounded-lg border border-[#EC008C]/80 bg-[#18161C]/85 px-3 py-1 text-[12px] font-semibold text-white hover:bg-[#EC008C] transition-colors cursor-pointer"
          >
            {t.colorOpenBtn}
          </button>
          <button
            type="button"
            onClick={onExit}
            className="rounded-lg border border-white/25 bg-black/55 px-3 py-1 text-[12px] font-medium text-white/90 hover:bg-black/75 cursor-pointer"
          >
            {t.backToLauncher}
          </button>
        </div>
      )}

      {/* Floating "Warna gambar" color grading panel */}
      {colorPanelOpen && (
        <div className="absolute right-3 top-3 z-40 w-[min(92vw,390px)] rounded-[18px] border-2 border-[#EC008C] bg-[#18161C]/92 px-5 py-4 shadow-2xl backdrop-blur-md">
          <div className="mb-3.5 flex items-center gap-2">
            <h3 className="mr-auto text-[18px] font-bold tracking-tight text-white">
              {t.colorPanelTitle}
            </h3>
            <button
              type="button"
              onClick={resetColorGrade}
              className="rounded-full bg-[#3A3940] px-3.5 py-1.5 text-[12px] font-bold tracking-wide text-white hover:bg-[#4A4852] cursor-pointer"
            >
              {t.colorDefaultBtn}
            </button>
            <button
              type="button"
              onClick={() => setColorPanelOpen(false)}
              className="rounded-full bg-[#EC008C] px-4 py-1.5 text-[12px] font-bold tracking-wide text-white hover:brightness-110 cursor-pointer"
            >
              {t.colorDoneBtn}
            </button>
          </div>
          <div className="space-y-3">
            <ColorSliderRow
              label={t.colorBrightness}
              value={colorGrade.brightness}
              min={-50}
              max={50}
              display={colorGrade.brightness > 0 ? `+${colorGrade.brightness}` : `${colorGrade.brightness}`}
              onChange={(v) => updateColorGrade('brightness', v)}
            />
            <ColorSliderRow
              label={t.colorContrast}
              value={colorGrade.contrast}
              min={50}
              max={200}
              display={`${colorGrade.contrast}%`}
              onChange={(v) => updateColorGrade('contrast', v)}
            />
            <ColorSliderRow
              label={t.colorSaturation}
              value={colorGrade.saturation}
              min={0}
              max={200}
              display={`${colorGrade.saturation}%`}
              onChange={(v) => updateColorGrade('saturation', v)}
            />
          </div>
        </div>
      )}

      {/* Reset confirmation modal */}
      {resetConfirmOpen && (
        <Modal
          title={t.resetControlsTitle}
          onClose={() => setResetConfirmOpen(false)}
          footer={
            <>
              <button
                type="button"
                onClick={() => setResetConfirmOpen(false)}
                className="rounded-lg px-4 py-1.5 text-sm text-white/80 hover:bg-white/10"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  padRef.current?.resetLayout();
                  setResetConfirmOpen(false);
                }}
                className="rounded-lg bg-[#D32F2F] px-4 py-1.5 text-sm font-bold text-white hover:brightness-110"
              >
                {t.reset}
              </button>
            </>
          }
        >
          {t.resetControlsBody}
        </Modal>
      )}

      {/* Settings modal matching GameActivity.showSettings */}
      {settingsOpen && (
        <Modal
          title={t.settings}
          onClose={() => {
            padRef.current?.save();
            setSettingsOpen(false);
          }}
          footer={
            <>
              <button
                type="button"
                onClick={() => {
                  padRef.current?.save();
                  setSettingsOpen(false);
                  onExit();
                }}
                className="mr-auto rounded-lg px-3.5 py-1.5 text-sm text-[#FF8A80] hover:bg-white/10"
              >
                {t.exitGame}
              </button>
              <button
                type="button"
                onClick={() => {
                  padRef.current?.save();
                  setSettingsOpen(false);
                }}
                className="rounded-lg bg-white/15 px-4 py-1.5 text-sm font-bold text-white hover:bg-white/25"
              >
                {t.close}
              </button>
            </>
          }
        >
          <div className="space-y-3">
            <label className="flex items-center justify-between gap-4 py-1 cursor-pointer">
              <span>{t.stretchLabel}</span>
              <input
                type="checkbox"
                checked={stretch}
                onChange={(e) => {
                  setStretch(e.target.checked);
                  onChangeStretch(e.target.checked);
                }}
                className="h-4 w-4 accent-[#FF3B30]"
              />
            </label>
            <label className="flex items-center justify-between gap-4 py-1 cursor-pointer">
              <span>{t.fpsCounter}</span>
              <input
                type="checkbox"
                checked={showFps}
                onChange={(e) => {
                  setShowFps(e.target.checked);
                  onChangeShowFps(e.target.checked);
                }}
                className="h-4 w-4 accent-[#FF3B30]"
              />
            </label>
            <label className="flex items-center justify-between gap-4 py-1 cursor-pointer">
              <span>{t.showControlsLabel}</span>
              <input
                type="checkbox"
                checked={touchSettings.showControls}
                onChange={(e) => updateTouchSetting('showControls', e.target.checked)}
                className="h-4 w-4 accent-[#EC008C]"
              />
            </label>
            <label className="flex items-center justify-between gap-4 py-1 cursor-pointer">
              <span>{t.sprintOnEdgeLabel}</span>
              <input
                type="checkbox"
                checked={touchSettings.sprintOnEdge}
                onChange={(e) => updateTouchSetting('sprintOnEdge', e.target.checked)}
                className="h-4 w-4 accent-[#EC008C]"
              />
            </label>
            <label className="flex items-center justify-between gap-4 py-1 cursor-pointer">
              <span>{t.floatingStick}</span>
              <input
                type="checkbox"
                checked={touchSettings.floating}
                onChange={(e) => updateTouchSetting('floating', e.target.checked)}
                className="h-4 w-4 accent-[#EC008C]"
              />
            </label>
            <label className="flex items-center justify-between gap-4 py-1 cursor-pointer">
              <span>{t.haptics}</span>
              <input
                type="checkbox"
                checked={touchSettings.haptics}
                onChange={(e) => updateTouchSetting('haptics', e.target.checked)}
                className="h-4 w-4 accent-[#EC008C]"
              />
            </label>
            <label className="flex items-center justify-between gap-4 py-1 cursor-pointer">
              <span>{t.touchWithGamepadLabel}</span>
              <input
                type="checkbox"
                checked={!touchSettings.hideWithGamepad}
                onChange={(e) => updateTouchSetting('hideWithGamepad', !e.target.checked)}
                className="h-4 w-4 accent-[#EC008C]"
              />
            </label>
            <button
              type="button"
              onClick={() => {
                padRef.current?.save();
                setSettingsOpen(false);
                setColorPanelOpen(true);
              }}
              className="w-full rounded-xl bg-[#EC008C] px-4 py-2 text-sm font-bold text-white hover:brightness-110 cursor-pointer"
            >
              {t.colorPanelTitle} ({t.colorBrightness} / {t.colorContrast} / {t.colorSaturation})
            </button>
            <div className="pt-1">
              <div className="mb-1 flex items-center justify-between text-sm">
                <span>{t.allButtonsOpacity}</span>
                <span className="text-[#FF6EC7] font-bold">{Math.round(touchSettings.opacity * 100)}%</span>
              </div>
              <input
                type="range"
                min={15}
                max={100}
                value={Math.round(touchSettings.opacity * 100)}
                onChange={(e) => updateTouchSetting('opacity', Number(e.target.value) / 100)}
                className="w-full accent-[#EC008C]"
              />
            </div>
            <details className="mt-3 rounded-lg border border-white/10 bg-black/30 p-2.5 text-xs">
              <summary className="cursor-pointer font-semibold text-white/80">
                {t.launchArgsTitle}
              </summary>
              <pre className="mt-2 whitespace-pre-wrap break-all font-mono text-[11px] text-white/65">
                {launchArgs.join('\n')}
              </pre>
            </details>
          </div>
        </Modal>
      )}
    </div>
  );
}

interface ColorSliderRowProps {
  label: string;
  value: number;
  min: number;
  max: number;
  display: string;
  onChange: (value: number) => void;
}

function ColorSliderRow({ label, value, min, max, display, onChange }: ColorSliderRowProps) {
  const pct = Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100));
  return (
    <div className="flex items-center gap-3">
      <span className="w-[82px] shrink-0 text-[15px] font-medium text-white">{label}</span>
      <div className="relative flex h-7 flex-1 items-center">
        <div className="h-3.5 w-full overflow-hidden rounded-[6px] bg-[#3A3540]">
          <div className="h-full bg-[#EC008C]" style={{ width: `${pct}%` }} />
        </div>
        <div
          className="pointer-events-none absolute top-1/2 h-[26px] w-[12px] -translate-x-1/2 -translate-y-1/2 rounded-[5px] bg-white shadow-md ring-1 ring-black/20"
          style={{ left: `${pct}%` }}
        />
        <input
          type="range"
          min={min}
          max={max}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          aria-label={label}
        />
      </div>
      <span className="w-[48px] shrink-0 text-right text-[15px] font-bold text-[#EC008C] tabular-nums">
        {display}
      </span>
    </div>
  );
}
