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

interface GameViewProps {
  launchArgs: string[];
  resolution: string;
  targetFps: string;
  initialStretch: boolean;
  initialShowFps: boolean;
  uiLang: UiLang;
  onChangeStretch: (on: boolean) => void;
  onChangeShowFps: (on: boolean) => void;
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
  uiLang,
  onChangeStretch,
  onChangeShowFps,
  onExit,
}: GameViewProps) {
  const t = getStrings(uiLang);
  const padRef = useRef<TouchControlsHandle | null>(null);
  const [editing, setEditing] = useState(false);
  const [selectedLabel, setSelectedLabel] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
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
      return next;
    });
  };

  const pressedNames = BUTTON_LABELS.filter(([mask]) => (padState.buttons & mask) !== 0).map(([, name]) => name);
  if (padState.lt > 0) pressedNames.push('LT');
  if (padState.rt > 0) pressedNames.push('RT');

  return (
    <div className="fixed inset-0 z-40 bg-black overflow-hidden select-none">
      {/* Render surface (16:9 fit or stretch) */}
      <div className="absolute inset-0 flex items-center justify-center bg-black">
        <div
          className={`relative flex flex-col items-center justify-center overflow-hidden bg-[#0b0d13] ${
            stretch ? 'h-full w-full' : 'aspect-video max-h-full max-w-full w-full border border-white/10'
          }`}
        >
          <img
            src="/assets/background.jpg"
            alt=""
            className="absolute inset-0 h-full w-full object-cover opacity-20"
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

      {/* Editor toolbar matching GameActivity.buildToolbar */}
      {editing && (
        <div className="absolute left-1/2 top-1/2 z-30 -translate-x-1/2 -translate-y-1/2 rounded-[14px] border border-white/35 bg-[#121A22]/90 px-3 py-2 shadow-2xl text-center max-w-[95vw]">
          <p className="text-[12px] text-white/80">
            {t.editorHint}{selectedLabel ? ` · ${t.editorSelected}: ${selectedLabel}` : ''}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center justify-center gap-1.5">
            <button
              type="button"
              onClick={() => padRef.current?.resizeSelected(1 / 1.12)}
              className="rounded-[10px] bg-[#2A3440] px-3 py-1.5 text-[13px] text-white hover:bg-[#364352]"
            >
              {t.sizeMinus}
            </button>
            <button
              type="button"
              onClick={() => padRef.current?.resizeSelected(1.12)}
              className="rounded-[10px] bg-[#2A3440] px-3 py-1.5 text-[13px] text-white hover:bg-[#364352]"
            >
              {t.sizePlus}
            </button>
            <button
              type="button"
              onClick={() => padRef.current?.toggleSelectedVisible()}
              className="rounded-[10px] bg-[#2A3440] px-3 py-1.5 text-[13px] text-white hover:bg-[#364352]"
            >
              {t.toggleVisible}
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="rounded-[10px] bg-[#2A3440] px-3 py-1.5 text-[13px] text-white hover:bg-[#364352]"
            >
              {t.settings}
            </button>
            <button
              type="button"
              onClick={() => setResetConfirmOpen(true)}
              className="rounded-[10px] bg-[#2A3440] px-3 py-1.5 text-[13px] text-white hover:bg-[#364352]"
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
              className="rounded-[10px] bg-[#D32F2F] px-3.5 py-1.5 text-[13px] font-bold text-white hover:brightness-110"
            >
              {t.done}
            </button>
          </div>
        </div>
      )}

      {/* Subtle top-right exit button when not editing */}
      {!editing && (
        <button
          type="button"
          onClick={onExit}
          className="absolute right-3 top-2 z-30 rounded-lg border border-white/25 bg-black/55 px-3 py-1 text-[12px] font-medium text-white/90 hover:bg-black/75"
        >
          {t.backToLauncher}
        </button>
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
              <span>{t.floatingStick}</span>
              <input
                type="checkbox"
                checked={touchSettings.floating}
                onChange={(e) => updateTouchSetting('floating', e.target.checked)}
                className="h-4 w-4 accent-[#FF3B30]"
              />
            </label>
            <label className="flex items-center justify-between gap-4 py-1 cursor-pointer">
              <span>{t.haptics}</span>
              <input
                type="checkbox"
                checked={touchSettings.haptics}
                onChange={(e) => updateTouchSetting('haptics', e.target.checked)}
                className="h-4 w-4 accent-[#FF3B30]"
              />
            </label>
            <label className="flex items-center justify-between gap-4 py-1 cursor-pointer">
              <span>{t.hideWithGamepad}</span>
              <input
                type="checkbox"
                checked={touchSettings.hideWithGamepad}
                onChange={(e) => updateTouchSetting('hideWithGamepad', e.target.checked)}
                className="h-4 w-4 accent-[#FF3B30]"
              />
            </label>
            <div className="pt-1">
              <div className="mb-1 flex items-center justify-between text-sm">
                <span>{t.buttonOpacity}</span>
                <span className="text-[#FF8A80] font-bold">{Math.round(touchSettings.opacity * 100)} %</span>
              </div>
              <input
                type="range"
                min={15}
                max={100}
                value={Math.round(touchSettings.opacity * 100)}
                onChange={(e) => updateTouchSetting('opacity', Number(e.target.value) / 100)}
                className="w-full accent-[#FF3B30]"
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
