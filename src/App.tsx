import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ALL_OPTIONS,
  OPTION_KEYS,
  buildLaunchArguments,
  getOptionValue,
  loadPrefs,
  resolveResolution,
  savePrefs,
  type GameOptionDef,
  type OptionKey,
  type PrefsMap,
} from './core/gameOptions';
import {
  buildGpuProfile,
  parseGpuReport,
  probeSummary,
  runGpuProbe,
  type GpuReport,
} from './core/gpuProfile';
import {
  DRIVER_AUTO,
  DRIVER_BUNDLED,
  DRIVER_SYSTEM,
  activeDriver,
  bundledFits,
  describeDriver,
  extractDriverZipMeta,
  loadImportedDrivers,
  saveImportedDrivers,
  selectedDriverId,
  type DriverEntry,
} from './core/gpuDrivers';
import {
  getFolderProblem,
  hasArchive,
  loadModsOff,
  saveModsOff,
  scanFileList,
  scanModsFileList,
  type ModInfo,
  type ScannedGameFolder,
} from './core/gameFiles';
import { DEVELOPER_CHANNEL_URL, buildIssueReport } from './core/diagnostics';
import {
  forgetTouchLayout,
  loadTouchSettings,
  saveTouchSettings,
  type TouchSettings,
} from './core/touchControls';
import { getStrings, loadUiLang, saveUiLang, type UiLang } from './core/i18n';
import { Modal } from './components/Modal';
import { GameView } from './components/GameView';

type ActiveModal =
  | { kind: 'none' }
  | { kind: 'option'; option: GameOptionDef }
  | { kind: 'mods' }
  | { kind: 'patch' }
  | { kind: 'controls' }
  | { kind: 'drivers' }
  | { kind: 'deleteDriver' }
  | { kind: 'gpuResult'; text: string }
  | { kind: 'resetControls' }
  | { kind: 'report' };

export function App() {
  const [uiLang, setUiLang] = useState<UiLang>(() => loadUiLang());
  const t = getStrings(uiLang);

  const [prefs, setPrefs] = useState<PrefsMap>(() => loadPrefs());
  const [importedDrivers, setImportedDrivers] = useState<DriverEntry[]>(() => loadImportedDrivers());
  const [gpuReport, setGpuReport] = useState<GpuReport | null>(() => parseGpuReport(loadPrefs().gpu_report));
  const [probing, setProbing] = useState(false);

  const [gameScan, setGameScan] = useState<ScannedGameFolder | null>(null);
  const [customModsFolder, setCustomModsFolder] = useState<string | null>(null);
  const [customMods, setCustomMods] = useState<ModInfo[] | null>(null);
  const [customLooseArchives, setCustomLooseArchives] = useState<string[]>([]);
  const [modsOff, setModsOff] = useState<Set<string>>(() => loadModsOff());

  const [modal, setModal] = useState<ActiveModal>({ kind: 'none' });
  const [playing, setPlaying] = useState(false);
  const [openEditorDirectly, setOpenEditorDirectly] = useState(false);
  const [touchSettings, setTouchSettings] = useState<TouchSettings>(() => loadTouchSettings());
  const [toast, setToast] = useState<string | null>(null);

  const updateTouchSetting = <K extends keyof TouchSettings>(key: K, value: TouchSettings[K]) => {
    setTouchSettings((prev) => {
      const next = { ...prev, [key]: value };
      saveTouchSettings(next);
      return next;
    });
  };

  const gameDirInputRef = useRef<HTMLInputElement | null>(null);
  const modsDirInputRef = useRef<HTMLInputElement | null>(null);
  const driverZipInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    document.documentElement.lang = uiLang;
  }, [uiLang]);

  const changeUiLang = (lang: UiLang) => {
    setUiLang(lang);
    saveUiLang(lang);
  };

  const showToast = (msg: string) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const updatePref = (key: string, value: string) => {
    setPrefs((prev) => {
      const next = { ...prev, [key]: value };
      savePrefs(next);
      return next;
    });
  };

  const setOption = (key: OptionKey, value: string) => {
    updatePref(key, value);
  };

  const applySd845Preset = () => {
    setPrefs((prev) => {
      const next: PrefsMap = {
        ...prev,
        [OPTION_KEYS.RESOLUTION]: '720p',
        [OPTION_KEYS.FPS]: '60',
        [OPTION_KEYS.REPLAY_FPS]: 'auto',
        [OPTION_KEYS.MSAA]: '1',
        [OPTION_KEYS.FXAA]: 'false',
        [OPTION_KEYS.CORES]: 'true',
        [OPTION_KEYS.LOG]: 'info',
        gpu_driver: DRIVER_BUNDLED,
      };
      savePrefs(next);
      return next;
    });
    showToast(t.preset845Toast);
  };

  const executeProbe = (showDialog: boolean) => {
    if (probing) return;
    setProbing(true);
    window.setTimeout(() => {
      const report = runGpuProbe(uiLang);
      setGpuReport(report);
      setPrefs((prev) => {
        const next = { ...prev, gpu_report: JSON.stringify(report) };
        savePrefs(next);
        return next;
      });
      setProbing(false);
      if (showDialog) {
        const ok = report.loaded && report.device === 0;
        const text = ok
          ? `${report.gpu}\n${report.vulkan}\n${report.driver}\n${t.gpuBcLabel} ${
              report.compressedBC ? t.yes : t.gpuBcNo
            }\n${t.gpuAstcLabel} ${report.compressedASTC ? t.yes : t.no}\n${t.gpuMaxTexLabel} ${
              report.maxTextureSize
            } px\n\n${t.gpuOkSuffix}`
          : `${t.gpuErrorPrefix} ${report.error ?? 'unknown error'}.`;
        setModal({ kind: 'gpuResult', text });
      }
    }, 80);
  };

  // Run initial GPU probe once on startup if missing (matches LauncherActivity.refresh)
  useEffect(() => {
    if (!gpuReport) {
      executeProbe(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const profile = useMemo(() => buildGpuProfile(gpuReport, uiLang), [gpuReport, uiLang]);
  const currentDriver = useMemo(
    () => activeDriver(prefs, profile, importedDrivers, uiLang),
    [prefs, profile, importedDrivers, uiLang],
  );
  const driverLabel = useMemo(
    () => describeDriver(prefs, profile, importedDrivers, uiLang),
    [prefs, profile, importedDrivers, uiLang],
  );

  const effectiveMods = customMods ?? gameScan?.mods ?? [];
  const effectiveModsFolder = customModsFolder ?? gameScan?.modsFolderName ?? 'pes18/mods';
  const effectiveScan = useMemo<ScannedGameFolder | null>(() => {
    if (!gameScan) return null;
    if (!customMods) return gameScan;
    return {
      ...gameScan,
      mods: customMods,
      looseArchives: [...gameScan.looseArchives, ...customLooseArchives],
    };
  }, [gameScan, customMods, customLooseArchives]);

  const folderProblem = getFolderProblem(effectiveScan, uiLang);
  const hasMex = hasArchive(effectiveScan, modsOff, 'dt20_mex_x36.cpk');

  const activeModsCount = effectiveMods.filter((m) => !modsOff.has(m.name)).length;
  const singleActiveMod = activeModsCount === 1 ? effectiveMods.find((m) => !modsOff.has(m.name))?.name ?? '' : '';

  const launchArgs = useMemo(
    () =>
      buildLaunchArguments({
        prefs,
        gameFolder: gameScan?.folderName ?? 'pes18',
        modsFolder: effectiveModsFolder,
        modsOff: Array.from(modsOff),
        hasMexArchive: hasMex,
        recommendedRes: profile.resolution,
        activeDriverName: currentDriver?.library ?? null,
      }),
    [prefs, gameScan, effectiveModsFolder, modsOff, hasMex, profile.resolution, currentDriver],
  );

  const issueReport = useMemo(
    () =>
      buildIssueReport({
        prefs,
        profile,
        report: gpuReport,
        driverDescription: driverLabel,
        folderProblem,
        mods: effectiveMods,
        modsOff,
        lang: uiLang,
      }),
    [prefs, profile, gpuReport, driverLabel, folderProblem, effectiveMods, modsOff, uiLang],
  );

  const toggleMod = (name: string, enabled: boolean) => {
    setModsOff((prev) => {
      const next = new Set(prev);
      if (enabled) next.delete(name);
      else next.add(name);
      saveModsOff(next);
      return next;
    });
  };

  const handleGameDirSelected = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const scan = scanFileList(files);
    setGameScan(scan);
    const problem = getFolderProblem(scan, uiLang);
    if (problem === null) {
      showToast(t.folderVerifiedToast(scan.folderName));
    } else {
      showToast(problem);
    }
  };

  const handleModsDirSelected = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const scanned = scanModsFileList(files);
    setCustomModsFolder(scanned.folderName);
    setCustomMods(scanned.mods);
    setCustomLooseArchives(scanned.looseArchives);
    showToast(t.modsLoadedToast(scanned.folderName));
  };

  const handleDriverZipSelected = (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    try {
      const entry = extractDriverZipMeta(file, uiLang);
      const nextList = [...importedDrivers, entry].sort((a, b) =>
        a.name.toLowerCase().localeCompare(b.name.toLowerCase()),
      );
      setImportedDrivers(nextList);
      saveImportedDrivers(nextList);
      updatePref('gpu_driver', entry.id);
      showToast(t.driverInstalledToast(entry.name));
      setModal({ kind: 'none' });
      executeProbe(true);
    } catch (err) {
      showToast(t.driverImportErrorToast(err instanceof Error ? err.message : String(err)));
    }
  };

  const removeDriver = (entry: DriverEntry) => {
    const nextList = importedDrivers.filter((d) => d.id !== entry.id);
    setImportedDrivers(nextList);
    saveImportedDrivers(nextList);
    if (selectedDriverId(prefs) === entry.id) {
      updatePref('gpu_driver', DRIVER_AUTO);
    }
    setModal({ kind: 'none' });
    showToast(t.driverDeletedToast(entry.name));
  };

  const copyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(t.copiedLog);
    } catch {
      showToast(t.copyFailed);
    }
  };

  const downloadReport = (text: string) => {
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = uiLang === 'en' ? 'pes18-report.txt' : 'pes18-reporte.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  const getLocalizedOptionLabel = (def: GameOptionDef, value: string): string => {
    const idx = def.values.indexOf(value);
    const list = t.optionLabels[def.key];
    return idx >= 0 && list[idx] ? list[idx] : list[0];
  };

  const currentDriverId = selectedDriverId(prefs);
  const driverChoices: Array<{ id: string; name: string }> = [
    { id: DRIVER_AUTO, name: t.driverAuto },
    { id: DRIVER_SYSTEM, name: t.driverSystem },
  ];
  if (bundledFits(profile)) {
    driverChoices.push({ id: DRIVER_BUNDLED, name: t.driverBundled });
  }
  for (const d of importedDrivers) {
    driverChoices.push({ id: d.id, name: d.name });
  }

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0b0b10] text-white">
      {/* Hidden native browser file/folder pickers */}
      <input
        ref={gameDirInputRef}
        type="file"
        multiple
        webkitdirectory=""
        className="hidden"
        onChange={(e) => {
          handleGameDirSelected(e.target.files);
          e.target.value = '';
        }}
      />
      <input
        ref={modsDirInputRef}
        type="file"
        multiple
        webkitdirectory=""
        className="hidden"
        onChange={(e) => {
          handleModsDirSelected(e.target.files);
          e.target.value = '';
        }}
      />
      <input
        ref={driverZipInputRef}
        type="file"
        accept=".zip,application/zip"
        className="hidden"
        onChange={(e) => {
          handleDriverZipSelected(e.target.files);
          e.target.value = '';
        }}
      />

      {/* Fullscreen background from android/app/src/main/res/drawable-nodpi/background.jpg */}
      <img
        src="/assets/background.jpg"
        alt=""
        className="absolute inset-0 h-full w-full object-cover"
        draggable={false}
      />
      <div className="absolute inset-0 bg-black/40" />

      {/* Two-column LauncherActivity layout */}
      <main className="relative z-10 flex h-full w-full flex-col gap-4 overflow-y-auto px-5 py-3 md:flex-row md:gap-5 md:overflow-hidden md:px-8 md:py-3.5 pes-scroll">
        {/* Left column: header, folders card, PLAY, links */}
        <section className="flex w-full shrink-0 flex-col md:h-full md:w-auto md:flex-[1.1] md:overflow-y-auto md:pr-1 pes-scroll justify-center">
          {/* Header with compact ES/EN switcher */}
          <div className="flex items-center gap-3.5">
            <img
              src="/assets/logo.png"
              alt="PES 2018 Android Evolved"
              className="h-[64px] w-[64px] shrink-0 object-contain sm:h-[78px] sm:w-[78px]"
              draggable={false}
            />
            <div className="min-w-0 flex-1">
              <h1 className="pes-title text-[19px] leading-tight text-white sm:text-[22px]">
                PES 2018 ANDROID EVOLVED
              </h1>
              <p className="mt-0.5 text-[12px] text-white/70">{t.subtitle}</p>
            </div>
            <div
              className="flex shrink-0 overflow-hidden rounded-[10px] border border-white/25 bg-black/45 text-[12px] font-bold"
              role="group"
              aria-label={t.uiLangLabel}
            >
              <button
                type="button"
                onClick={() => changeUiLang('es')}
                className={`px-2 py-1.5 cursor-pointer transition-colors ${
                  uiLang === 'es' ? 'bg-[#FF3B30] text-white' : 'text-white/70 hover:text-white'
                }`}
              >
                ES
              </button>
              <button
                type="button"
                onClick={() => changeUiLang('en')}
                className={`px-2 py-1.5 cursor-pointer transition-colors ${
                  uiLang === 'en' ? 'bg-[#FF3B30] text-white' : 'text-white/70 hover:text-white'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => changeUiLang('id')}
                className={`px-2 py-1.5 cursor-pointer transition-colors ${
                  uiLang === 'id' ? 'bg-[#FF3B30] text-white' : 'text-white/70 hover:text-white'
                }`}
              >
                ID
              </button>
            </div>
          </div>

          {/* FOLDERS Card */}
          <div className="pes-card mt-2.5 px-4 py-3">
            <div className="text-[12px] font-bold tracking-wide text-[#FF3B30]">{t.foldersTitle}</div>
            <p className="mt-1 text-[13px] text-white/90 leading-snug">
              {gameScan
                ? folderProblem === null
                  ? t.gameOk(gameScan.folderName, gameScan.foundCount)
                  : `✗  ${folderProblem}`
                : t.foldersDefaultHint}
            </p>
            <p className="mt-0.5 text-[13px] text-white/70 leading-snug">
              {effectiveMods.length === 0
                ? t.noModsIn(effectiveModsFolder)
                : activeModsCount === 0
                  ? t.modsAllOff
                  : activeModsCount === 1
                    ? t.modOneOn(singleActiveMod)
                    : t.modsManyOn(activeModsCount, effectiveMods.length)}
            </p>
            <div className="mt-2.5 flex h-[44px] gap-2">
              <button
                type="button"
                onClick={() => gameDirInputRef.current?.click()}
                className="pes-btn flex-[1.35] px-3 text-[14px] font-bold text-white cursor-pointer"
              >
                {t.btnGameFolder}
              </button>
              <button
                type="button"
                onClick={() => setModal({ kind: 'mods' })}
                className="pes-btn flex-1 px-3 text-[14px] font-bold text-white cursor-pointer"
              >
                {t.btnMods}
              </button>
            </div>
            {/* Quick PES 2018 JP–style Kontrol & Patch buttons */}
            <div className="mt-2 flex h-[42px] gap-2">
              <button
                type="button"
                onClick={() => setModal({ kind: 'controls' })}
                className="pes-btn flex-1 flex items-center justify-center gap-2 border-[#EC008C]/55 bg-[#EC008C]/15 px-3 text-[14px] font-bold text-white hover:bg-[#EC008C]/25 cursor-pointer"
              >
                <span className="h-2.5 w-2.5 rounded-full bg-[#EC008C]" />
                {t.btnControls}
              </button>
              <button
                type="button"
                onClick={() => setModal({ kind: 'patch' })}
                className="pes-btn flex-1 flex items-center justify-center gap-2 px-3 text-[14px] font-bold text-white cursor-pointer"
              >
                <span>{t.btnPatch}</span>
                {effectiveMods.length > 0 && (
                  <span className="rounded-md bg-[#EC008C]/25 px-1.5 py-0.5 text-[11px] font-bold text-[#FF8AD4]">
                    {activeModsCount}/{effectiveMods.length}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Primary PLAY button */}
          <button
            type="button"
            onClick={() => {
              setOpenEditorDirectly(false);
              setPlaying(true);
            }}
            className="pes-btn-primary mt-2.5 h-[56px] w-full text-[22px] font-bold text-white cursor-pointer"
            title={folderProblem ? t.playTitleIncomplete : t.playTitleReady}
          >
            {t.btnPlay}
          </button>

          {/* Report & Channel buttons */}
          <div className="mt-2 flex h-[42px] gap-2">
            <button
              type="button"
              onClick={() => setModal({ kind: 'report' })}
              className="pes-btn flex-1 px-3 text-[13px] font-bold text-white sm:text-[14px] cursor-pointer"
            >
              {t.btnReport}
            </button>
            <a
              href={DEVELOPER_CHANNEL_URL}
              target="_blank"
              rel="noreferrer"
              className="pes-btn flex-[1.2] flex items-center justify-center px-3 text-[13px] font-bold text-white sm:text-[14px]"
            >
              {t.btnChannel}
            </a>
          </div>
        </section>

        {/* Right column: OPTIONS card */}
        <section className="pes-card flex min-h-0 flex-1 flex-col px-4 py-3 md:h-full">
          <div className="flex items-center justify-between">
            <div className="text-[12px] font-bold tracking-wide text-[#FF3B30]">{t.optionsTitle}</div>
          </div>
          <p className="mt-0.5 text-[12px] text-white/60 truncate">{profile.describe()}</p>

          <div className="mt-1.5 flex-1 overflow-y-auto pr-1 pes-scroll">
            <div className="flex flex-col gap-[5px]">
              {ALL_OPTIONS.map((o) => {
                const v = getOptionValue(prefs, o.key);
                let text = getLocalizedOptionLabel(o, v);
                if (o.key === OPTION_KEYS.RESOLUTION && v === 'auto') {
                  text += ` · ${resolveResolution(prefs, profile.resolution)}`;
                }
                return (
                  <button
                    key={o.key}
                    type="button"
                    onClick={() => setModal({ kind: 'option', option: o })}
                    className="pes-row flex w-full items-center justify-between gap-3 px-3 py-[9px] text-left cursor-pointer"
                  >
                    <span className="text-[14px] text-white">{t.optionTitles[o.key]}</span>
                    <span className="text-right text-[13px] font-bold text-[#FF8A80]">
                      {text}  ›
                    </span>
                  </button>
                );
              })}

              <div className="pt-3 pb-0.5 text-[12px] font-bold tracking-wide text-[#FF3B30]">{t.gpuTitle}</div>
              <button
                type="button"
                onClick={() => setModal({ kind: 'drivers' })}
                className="pes-row flex w-full items-center justify-between gap-3 px-3 py-[9px] text-left cursor-pointer"
              >
                <span className="text-[14px] text-white">{t.driverRow}</span>
                <span className="text-right text-[13px] font-bold text-[#FF8A80]">
                  {driverLabel}  ›
                </span>
              </button>
              <button
                type="button"
                onClick={() => executeProbe(true)}
                className="pes-row flex w-full items-center justify-between gap-3 px-3 py-[9px] text-left cursor-pointer"
              >
                <span className="text-[14px] text-white">{t.probeRow}</span>
                <span className="text-right text-[13px] font-bold text-[#FF8A80]">
                  {probing ? t.probing : probeSummary(gpuReport, uiLang)}  ›
                </span>
              </button>
              <button
                type="button"
                onClick={applySd845Preset}
                className="pes-row flex w-full items-center justify-between gap-3 px-3 py-[9px] text-left cursor-pointer"
              >
                <span className="text-[14px] text-white">{t.preset845Row}</span>
                <span className="text-right text-[13px] font-bold text-[#FF8A80]">
                  {t.preset845Action}  ›
                </span>
              </button>

              <div className="pt-3 pb-0.5 text-[12px] font-bold tracking-wide text-[#FF3B30]">{t.controlsTitle}</div>
              <button
                type="button"
                onClick={() => setModal({ kind: 'controls' })}
                className="pes-row flex w-full items-center justify-between gap-3 px-3 py-[9px] text-left cursor-pointer"
              >
                <span className="text-[14px] text-white">{t.btnControls}</span>
                <span className="text-right text-[13px] font-bold text-[#FF8A80]">
                  {Math.round(touchSettings.opacity * 100)}%  ›
                </span>
              </button>
              <button
                type="button"
                onClick={() => setModal({ kind: 'resetControls' })}
                className="pes-row flex w-full items-center justify-between gap-3 px-3 py-[9px] text-left cursor-pointer"
              >
                <span className="text-[14px] text-white">{t.touchButtonsRow}</span>
                <span className="text-right text-[13px] font-bold text-[#FF8A80]">
                  {t.resetLabel}  ›
                </span>
              </button>
              <button
                type="button"
                onClick={() => showToast(t.physicalPadToast)}
                className="pes-row flex w-full items-center justify-between gap-3 px-3 py-[9px] text-left cursor-pointer"
              >
                <span className="text-[14px] text-white">{t.physicalPadRow}</span>
                <span className="text-right text-[13px] font-bold text-[#FF8A80]">
                  {t.autoDetected}  ›
                </span>
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Modals */}
      {modal.kind === 'option' && (
        <Modal
          title={t.optionTitles[modal.option.key]}
          onClose={() => setModal({ kind: 'none' })}
          footer={
            <button
              type="button"
              onClick={() => setModal({ kind: 'none' })}
              className="rounded-lg px-4 py-1.5 text-sm text-white/80 hover:bg-white/10"
            >
              {t.cancel}
            </button>
          }
        >
          <div className="flex flex-col gap-1">
            {modal.option.values.map((val, idx) => {
              const checked = getOptionValue(prefs, modal.option.key) === val;
              return (
                <button
                  key={val}
                  type="button"
                  onClick={() => {
                    setOption(modal.option.key, val);
                    setModal({ kind: 'none' });
                  }}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${
                    checked ? 'bg-white/15 text-white' : 'hover:bg-white/10 text-white/85'
                  }`}
                >
                  <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                      checked ? 'border-[#FF3B30]' : 'border-white/40'
                    }`}
                  >
                    {checked && <span className="h-2 w-2 rounded-full bg-[#FF3B30]" />}
                  </span>
                  <span>{t.optionLabels[modal.option.key][idx]}</span>
                </button>
              );
            })}
          </div>
        </Modal>
      )}

      {(modal.kind === 'mods' || modal.kind === 'patch') && (
        <Modal
          title={
            modal.kind === 'patch'
              ? t.patchModalTitle(effectiveModsFolder)
              : t.modsModalTitle(effectiveModsFolder)
          }
          onClose={() => setModal({ kind: 'none' })}
          footer={
            <>
              {customMods !== null && (
                <button
                  type="button"
                  onClick={() => {
                    setCustomMods(null);
                    setCustomModsFolder(null);
                    setCustomLooseArchives([]);
                  }}
                  className="mr-auto rounded-lg px-3 py-1.5 text-sm text-[#FF8A80] hover:bg-white/10"
                >
                  {t.gameFolderDefault}
                </button>
              )}
              <button
                type="button"
                onClick={() => modsDirInputRef.current?.click()}
                className="rounded-lg bg-white/10 px-3.5 py-1.5 text-sm text-white hover:bg-white/20"
              >
                {t.chooseOtherFolder}
              </button>
              <button
                type="button"
                onClick={() => setModal({ kind: 'none' })}
                className="rounded-lg bg-[#D32F2F] px-4 py-1.5 text-sm font-bold text-white hover:brightness-110"
              >
                {t.done}
              </button>
            </>
          }
        >
          {modal.kind === 'patch' && (
            <div className="mb-3 flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs text-white/75">
              <span>{t.patchHint}</span>
              <span className="shrink-0 font-bold text-[#FF8AD4]">
                {t.patchCountLabel(activeModsCount, effectiveMods.length)}
              </span>
            </div>
          )}
          {effectiveMods.length === 0 ? (
            <p className="text-white/80 leading-relaxed">
              {t.noModsMessagePrefix}
              <code className="text-white">.cpk</code>
              {t.noModsMessageSuffix}
            </p>
          ) : (
            <div className="flex flex-col gap-1.5">
              {effectiveMods.map((m) => {
                const enabled = !modsOff.has(m.name);
                return (
                  <label
                    key={m.name}
                    className="flex cursor-pointer items-center justify-between gap-3 rounded-lg bg-white/5 px-3 py-2.5 hover:bg-white/10"
                  >
                    <div>
                      <div className="font-semibold text-white">{m.name}</div>
                      <div className="text-xs text-white/60">
                        {m.files} {m.files === 1 ? t.fileSingular : t.filePlural} ·{' '}
                        {Math.round(m.bytes / (1024 * 1024))} MB
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={enabled}
                      onChange={(e) => toggleMod(m.name, e.target.checked)}
                      className="h-4 w-4 accent-[#EC008C]"
                    />
                  </label>
                );
              })}
            </div>
          )}
        </Modal>
      )}

      {modal.kind === 'controls' && (
        <Modal
          title={t.controlsModalTitle}
          onClose={() => setModal({ kind: 'none' })}
          maxWidthClass="max-w-lg"
          footer={
            <>
              <button
                type="button"
                onClick={() => setModal({ kind: 'resetControls' })}
                className="mr-auto rounded-lg px-3 py-1.5 text-sm text-[#FF8A80] hover:bg-white/10 cursor-pointer"
              >
                {t.reset}
              </button>
              <button
                type="button"
                onClick={() => {
                  setModal({ kind: 'none' });
                  setOpenEditorDirectly(true);
                  setPlaying(true);
                }}
                className="rounded-lg bg-[#2ECC71] px-4 py-1.5 text-sm font-bold text-[#0b1f12] hover:brightness-110 cursor-pointer"
              >
                {t.editLayoutBtn}
              </button>
              <button
                type="button"
                onClick={() => setModal({ kind: 'none' })}
                className="rounded-lg bg-white/15 px-4 py-1.5 text-sm font-bold text-white hover:bg-white/25 cursor-pointer"
              >
                {t.done}
              </button>
            </>
          }
        >
          <div className="divide-y divide-white/10">
            <label className="flex cursor-pointer items-center justify-between gap-4 py-3">
              <span className="text-[15px] font-medium text-white">{t.showControlsLabel}</span>
              <span className="relative inline-flex h-6 w-11 shrink-0 items-center">
                <input
                  type="checkbox"
                  checked={touchSettings.showControls}
                  onChange={(e) => updateTouchSetting('showControls', e.target.checked)}
                  className="peer sr-only"
                />
                <span className="h-6 w-11 rounded-full bg-white/20 transition-colors peer-checked:bg-[#EC008C]" />
                <span className="absolute left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
              </span>
            </label>

            <label className="flex cursor-pointer items-center justify-between gap-4 py-3">
              <div className="min-w-0">
                <div className="text-[15px] font-medium text-white">{t.sprintOnEdgeLabel}</div>
                <p className="mt-0.5 text-[12px] leading-snug text-white/60">{t.sprintOnEdgeDesc}</p>
              </div>
              <span className="relative inline-flex h-6 w-11 shrink-0 items-center">
                <input
                  type="checkbox"
                  checked={touchSettings.sprintOnEdge}
                  onChange={(e) => updateTouchSetting('sprintOnEdge', e.target.checked)}
                  className="peer sr-only"
                />
                <span className="h-6 w-11 rounded-full bg-white/20 transition-colors peer-checked:bg-[#EC008C]" />
                <span className="absolute left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
              </span>
            </label>

            <label className="flex cursor-pointer items-center justify-between gap-4 py-3">
              <div className="min-w-0">
                <div className="text-[15px] font-medium text-white">{t.touchWithGamepadLabel}</div>
                <p className="mt-0.5 text-[12px] leading-snug text-white/60">{t.touchWithGamepadDesc}</p>
              </div>
              <span className="relative inline-flex h-6 w-11 shrink-0 items-center">
                <input
                  type="checkbox"
                  checked={!touchSettings.hideWithGamepad}
                  onChange={(e) => updateTouchSetting('hideWithGamepad', !e.target.checked)}
                  className="peer sr-only"
                />
                <span className="h-6 w-11 rounded-full bg-white/20 transition-colors peer-checked:bg-[#EC008C]" />
                <span className="absolute left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
              </span>
            </label>

            <div className="py-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[15px] font-medium text-white">{t.allButtonsOpacity}</span>
                <span className="text-[14px] font-bold text-[#FF6EC7]">
                  {Math.round(touchSettings.opacity * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={15}
                max={100}
                value={Math.round(touchSettings.opacity * 100)}
                onChange={(e) => updateTouchSetting('opacity', Number(e.target.value) / 100)}
                className="w-full accent-[#EC008C] cursor-pointer"
              />
            </div>

            <label className="flex cursor-pointer items-center justify-between gap-4 py-3">
              <span className="text-[14px] text-white/90">{t.floatingStick}</span>
              <span className="relative inline-flex h-6 w-11 shrink-0 items-center">
                <input
                  type="checkbox"
                  checked={touchSettings.floating}
                  onChange={(e) => updateTouchSetting('floating', e.target.checked)}
                  className="peer sr-only"
                />
                <span className="h-6 w-11 rounded-full bg-white/20 transition-colors peer-checked:bg-[#EC008C]" />
                <span className="absolute left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
              </span>
            </label>

            <label className="flex cursor-pointer items-center justify-between gap-4 py-3">
              <span className="text-[14px] text-white/90">{t.haptics}</span>
              <span className="relative inline-flex h-6 w-11 shrink-0 items-center">
                <input
                  type="checkbox"
                  checked={touchSettings.haptics}
                  onChange={(e) => updateTouchSetting('haptics', e.target.checked)}
                  className="peer sr-only"
                />
                <span className="h-6 w-11 rounded-full bg-white/20 transition-colors peer-checked:bg-[#EC008C]" />
                <span className="absolute left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
              </span>
            </label>
          </div>
        </Modal>
      )}

      {modal.kind === 'drivers' && (
        <Modal
          title={t.driverModalTitle}
          onClose={() => setModal({ kind: 'none' })}
          footer={
            <>
              {importedDrivers.length > 0 && (
                <button
                  type="button"
                  onClick={() => setModal({ kind: 'deleteDriver' })}
                  className="mr-auto rounded-lg px-3 py-1.5 text-sm text-[#FF8A80] hover:bg-white/10"
                >
                  {t.deleteOne}
                </button>
              )}
              <button
                type="button"
                onClick={() => driverZipInputRef.current?.click()}
                className="rounded-lg bg-white/10 px-3.5 py-1.5 text-sm text-white hover:bg-white/20"
              >
                {t.importZip}
              </button>
              <button
                type="button"
                onClick={() => setModal({ kind: 'none' })}
                className="rounded-lg px-4 py-1.5 text-sm text-white/80 hover:bg-white/10"
              >
                {t.close}
              </button>
            </>
          }
        >
          <div className="flex flex-col gap-1">
            {driverChoices.map((choice) => {
              const checked = currentDriverId === choice.id;
              return (
                <button
                  key={choice.id}
                  type="button"
                  onClick={() => {
                    updatePref('gpu_driver', choice.id);
                    setModal({ kind: 'none' });
                  }}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${
                    checked ? 'bg-white/15 text-white' : 'hover:bg-white/10 text-white/85'
                  }`}
                >
                  <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                      checked ? 'border-[#FF3B30]' : 'border-white/40'
                    }`}
                  >
                    {checked && <span className="h-2 w-2 rounded-full bg-[#FF3B30]" />}
                  </span>
                  <span>{choice.name}</span>
                </button>
              );
            })}
          </div>
        </Modal>
      )}

      {modal.kind === 'deleteDriver' && (
        <Modal
          title={t.deleteDriverTitle}
          onClose={() => setModal({ kind: 'none' })}
          footer={
            <button
              type="button"
              onClick={() => setModal({ kind: 'none' })}
              className="rounded-lg px-4 py-1.5 text-sm text-white/80 hover:bg-white/10"
            >
              {t.cancel}
            </button>
          }
        >
          <div className="flex flex-col gap-1">
            {importedDrivers.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => removeDriver(d)}
                className="rounded-lg px-3 py-2.5 text-left text-white hover:bg-white/10"
              >
                {d.name}
              </button>
            ))}
          </div>
        </Modal>
      )}

      {modal.kind === 'gpuResult' && (
        <Modal
          title={t.gpuModalTitle}
          onClose={() => setModal({ kind: 'none' })}
          footer={
            <button
              type="button"
              onClick={() => setModal({ kind: 'none' })}
              className="rounded-lg bg-[#D32F2F] px-4 py-1.5 text-sm font-bold text-white hover:brightness-110"
            >
              {t.understood}
            </button>
          }
        >
          <p className="whitespace-pre-line leading-relaxed text-white/90">{modal.text}</p>
        </Modal>
      )}

      {modal.kind === 'resetControls' && (
        <Modal
          title={t.touchModalTitle}
          onClose={() => setModal({ kind: 'none' })}
          footer={
            <>
              <button
                type="button"
                onClick={() => setModal({ kind: 'none' })}
                className="rounded-lg px-4 py-1.5 text-sm text-white/80 hover:bg-white/10"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  forgetTouchLayout();
                  setModal({ kind: 'none' });
                  showToast(t.touchResetToast);
                }}
                className="rounded-lg bg-[#D32F2F] px-4 py-1.5 text-sm font-bold text-white hover:brightness-110"
              >
                {t.reset}
              </button>
            </>
          }
        >
          {t.touchModalBody}
        </Modal>
      )}

      {modal.kind === 'report' && (
        <Modal
          title={t.reportModalTitle}
          onClose={() => setModal({ kind: 'none' })}
          maxWidthClass="max-w-xl"
          footer={
            <>
              <button
                type="button"
                onClick={() => downloadReport(issueReport.fullText)}
                className="mr-auto rounded-lg bg-white/10 px-3.5 py-1.5 text-sm text-white hover:bg-white/20"
              >
                {t.shareFile}
              </button>
              <button
                type="button"
                onClick={() => setModal({ kind: 'none' })}
                className="rounded-lg px-4 py-1.5 text-sm text-white/80 hover:bg-white/10"
              >
                {t.cancel}
              </button>
              <a
                href={issueReport.url}
                target="_blank"
                rel="noreferrer"
                onClick={() => {
                  void copyText(issueReport.fullText);
                }}
                className="rounded-lg bg-[#D32F2F] px-4 py-1.5 text-sm font-bold text-white hover:brightness-110"
              >
                {t.openGitHub}
              </a>
            </>
          }
        >
          <p className="leading-relaxed text-white/85">{t.reportModalBody1}</p>
          <p className="mt-2 leading-relaxed text-white/70">{t.reportModalBody2}</p>
          <pre className="mt-3 max-h-44 overflow-auto rounded-lg border border-white/10 bg-black/40 p-2.5 font-mono text-[11px] text-white/75 pes-scroll">
            {issueReport.body}
          </pre>
        </Modal>
      )}

      {/* Play / Touch controls editor screen */}
      {playing && (
        <GameView
          launchArgs={launchArgs}
          resolution={resolveResolution(prefs, profile.resolution)}
          targetFps={getOptionValue(prefs, OPTION_KEYS.FPS)}
          initialStretch={getOptionValue(prefs, OPTION_KEYS.ASPECT) === 'stretch'}
          initialShowFps={getOptionValue(prefs, OPTION_KEYS.SHOW_FPS) === 'true'}
          initialEditing={openEditorDirectly}
          uiLang={uiLang}
          onChangeStretch={(on) => setOption(OPTION_KEYS.ASPECT, on ? 'stretch' : 'fit')}
          onChangeShowFps={(on) => setOption(OPTION_KEYS.SHOW_FPS, on ? 'true' : 'false')}
          onTouchSettingsChanged={setTouchSettings}
          onExit={() => {
            setPlaying(false);
            setOpenEditorDirectly(false);
          }}
        />
      )}

      {/* Lightweight toast notification */}
      {toast && (
        <div className="pointer-events-none fixed bottom-5 left-1/2 z-[60] -translate-x-1/2 rounded-full border border-white/20 bg-[#12161e]/95 px-4 py-2 text-[13px] text-white shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}
export default App;
