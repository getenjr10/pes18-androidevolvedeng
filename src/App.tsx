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
  hasPatch105,
  loadModsOff,
  loadPatchesEnabled,
  saveModsOff,
  savePatchesEnabled,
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

type NavTab = 'home' | 'settings' | 'controls' | 'patch' | 'files' | 'gpu' | 'report';

type ActiveModal =
  | { kind: 'none' }
  | { kind: 'option'; option: GameOptionDef }
  | { kind: 'deleteDriver' }
  | { kind: 'gpuResult'; text: string }
  | { kind: 'resetControls' }
  | { kind: 'controlsGuide' }
  | { kind: 'managePatches' };

interface BatteryLike {
  level: number;
  charging: boolean;
  addEventListener: (type: string, listener: () => void) => void;
  removeEventListener: (type: string, listener: () => void) => void;
}

function NavIcon({ tab }: { tab: NavTab }) {
  const cls = 'h-[18px] w-[18px] shrink-0';
  switch (tab) {
    case 'home':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={cls} aria-hidden="true">
          <path d="M3 10.5 12 3l9 7.5" />
          <path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" />
        </svg>
      );
    case 'settings':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={cls} aria-hidden="true">
          <path d="M4 6h16M4 12h16M4 18h16" />
          <circle cx="9" cy="6" r="2" fill="currentColor" />
          <circle cx="15" cy="12" r="2" fill="currentColor" />
          <circle cx="10" cy="18" r="2" fill="currentColor" />
        </svg>
      );
    case 'controls':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={cls} aria-hidden="true">
          <rect x="2" y="6" width="20" height="12" rx="5" />
          <path d="M6 12h4M8 10v4M15.5 11h.01M18 13h.01" />
        </svg>
      );
    case 'patch':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={cls} aria-hidden="true">
          <path d="m12 3 9 4.5-9 4.5-9-4.5Z" />
          <path d="m3 12 9 4.5 9-4.5" />
          <path d="m3 16.5 9 4.5 9-4.5" />
        </svg>
      );
    case 'files':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={cls} aria-hidden="true">
          <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />
        </svg>
      );
    case 'gpu':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={cls} aria-hidden="true">
          <rect x="7" y="7" width="10" height="10" rx="2" />
          <path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3" />
        </svg>
      );
    case 'report':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={cls} aria-hidden="true">
          <path d="M12 3 2 20h20L12 3Z" />
          <path d="M12 10v4M12 17h.01" />
        </svg>
      );
  }
}

function formatClock(date: Date): string {
  const h = String(date.getHours()).padStart(2, '0');
  const m = String(date.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

export function App() {
  const [uiLang, setUiLang] = useState<UiLang>(() => loadUiLang());
  const t = getStrings(uiLang);

  const [tab, setTab] = useState<NavTab>('home');
  const [prefs, setPrefs] = useState<PrefsMap>(() => loadPrefs());
  const [importedDrivers, setImportedDrivers] = useState<DriverEntry[]>(() => loadImportedDrivers());
  const [gpuReport, setGpuReport] = useState<GpuReport | null>(() => parseGpuReport(loadPrefs().gpu_report));
  const [probing, setProbing] = useState(false);

  const [gameScan, setGameScan] = useState<ScannedGameFolder | null>(null);
  const [customModsFolder, setCustomModsFolder] = useState<string | null>(null);
  const [customMods, setCustomMods] = useState<ModInfo[] | null>(null);
  const [customLooseArchives, setCustomLooseArchives] = useState<string[]>([]);
  const [modsOff, setModsOff] = useState<Set<string>>(() => loadModsOff());
  const [patchesEnabled, setPatchesEnabled] = useState<boolean>(() => loadPatchesEnabled());

  const [modal, setModal] = useState<ActiveModal>({ kind: 'none' });
  const [playing, setPlaying] = useState(false);
  const [openEditorDirectly, setOpenEditorDirectly] = useState(false);
  const [touchSettings, setTouchSettings] = useState<TouchSettings>(() => loadTouchSettings());
  const [toast, setToast] = useState<string | null>(null);
  const [clock, setClock] = useState<string>(() => formatClock(new Date()));
  const [batteryPct, setBatteryPct] = useState<number | null>(null);

  const gameDirInputRef = useRef<HTMLInputElement | null>(null);
  const modsDirInputRef = useRef<HTMLInputElement | null>(null);
  const patchFileInputRef = useRef<HTMLInputElement | null>(null);
  const driverZipInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    document.documentElement.lang = uiLang;
  }, [uiLang]);

  useEffect(() => {
    const id = window.setInterval(() => setClock(formatClock(new Date())), 15000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const nav = navigator as Navigator & { getBattery?: () => Promise<BatteryLike> };
    if (!nav.getBattery) return;
    let mounted = true;
    let bat: BatteryLike | null = null;
    const sync = () => {
      if (mounted && bat) setBatteryPct(Math.round(bat.level * 100));
    };
    nav
      .getBattery()
      .then((b) => {
        if (!mounted) return;
        bat = b;
        sync();
        b.addEventListener('levelchange', sync);
      })
      .catch(() => {
        // battery API unavailable
      });
    return () => {
      mounted = false;
      if (bat) bat.removeEventListener('levelchange', sync);
    };
  }, []);

  const updateTouchSetting = <K extends keyof TouchSettings>(key: K, value: TouchSettings[K]) => {
    setTouchSettings((prev) => {
      const next = { ...prev, [key]: value };
      saveTouchSettings(next);
      return next;
    });
  };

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
        [OPTION_KEYS.MENU_AHEAD]: 'true',
        [OPTION_KEYS.PIPELINE_WAIT]: '50',
        [OPTION_KEYS.MSAA]: '1',
        [OPTION_KEYS.FXAA]: 'false',
        [OPTION_KEYS.UPSCALE]: '0',
        [OPTION_KEYS.RCAS]: 'off',
        [OPTION_KEYS.ANISO]: 'Game',
        [OPTION_KEYS.AA_SHADER]: 'Off',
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
  const folderReady = gameScan !== null && folderProblem === null;
  const hasMex = hasArchive(effectiveScan, modsOff, 'dt20_mex_x36.cpk', patchesEnabled);
  const patch105Detected = hasPatch105(effectiveMods, [
    ...(gameScan?.looseArchives ?? []),
    ...customLooseArchives,
  ]);

  const activeModsCount = patchesEnabled
    ? effectiveMods.filter((m) => !modsOff.has(m.name)).length
    : 0;
  const singleActiveMod =
    activeModsCount === 1
      ? effectiveMods.find((m) => !modsOff.has(m.name))?.name ?? ''
      : '';

  const effectiveModsOffList = useMemo(() => {
    if (patchesEnabled) return Array.from(modsOff);
    const all = new Set(modsOff);
    for (const m of effectiveMods) all.add(m.name);
    return Array.from(all);
  }, [patchesEnabled, modsOff, effectiveMods]);

  const launchArgs = useMemo(
    () =>
      buildLaunchArguments({
        prefs,
        gameFolder: gameScan?.folderName ?? 'pes18',
        modsFolder: effectiveModsFolder,
        modsOff: effectiveModsOffList,
        hasMexArchive: hasMex,
        recommendedRes: profile.resolution,
        activeDriverName: currentDriver?.library ?? null,
      }),
    [
      prefs,
      gameScan,
      effectiveModsFolder,
      effectiveModsOffList,
      hasMex,
      profile.resolution,
      currentDriver,
    ],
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
        modsOff: new Set(effectiveModsOffList),
        lang: uiLang,
      }),
    [
      prefs,
      profile,
      gpuReport,
      driverLabel,
      folderProblem,
      effectiveMods,
      effectiveModsOffList,
      uiLang,
    ],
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

  const changePatchesEnabled = (on: boolean) => {
    setPatchesEnabled(on);
    savePatchesEnabled(on);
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

  const handlePatchFilesSelected = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const added: ModInfo[] = [];
    const loose: string[] = [];
    for (const f of Array.from(files)) {
      added.push({
        name: f.name,
        files: 1,
        bytes: f.size,
        archives: [f.name.toLowerCase()],
      });
      loose.push(f.name.toLowerCase());
    }
    setCustomMods((prev) => {
      const base = prev ?? gameScan?.mods ?? [];
      const map = new Map<string, ModInfo>();
      for (const m of base) map.set(m.name, m);
      for (const m of added) map.set(m.name, m);
      return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
    });
    setCustomLooseArchives((prev) => Array.from(new Set([...prev, ...loose])));
    showToast(
      t.patchFileAddedToast(
        added.length === 1 ? added[0].name : `${added.length} files`,
      ),
    );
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

  const navItems: Array<{ id: NavTab; label: string }> = [
    { id: 'home', label: t.navHome },
    { id: 'settings', label: t.navSettings },
    { id: 'controls', label: t.navControls },
    { id: 'patch', label: t.navPatch },
    { id: 'files', label: t.navGameFiles },
    { id: 'gpu', label: t.navGpu },
    { id: 'report', label: t.navReport },
  ];

  const activeRes = resolveResolution(prefs, profile.resolution);
  const activeFps = getOptionValue(prefs, OPTION_KEYS.FPS);

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden bg-[#070B18] text-white md:flex-row">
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
        ref={patchFileInputRef}
        type="file"
        multiple
        accept=".cpk,.bin,.zip,*/*"
        className="hidden"
        onChange={(e) => {
          handlePatchFilesSelected(e.target.files);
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

      {/* Fullscreen background with Blaugrana deep navy scrim & diagonal stripes */}
      <img
        src="/assets/background.jpg"
        alt=""
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover"
        draggable={false}
      />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(110deg, rgba(6,10,24,0.92) 0%, rgba(7,14,34,0.72) 45%, rgba(0,48,100,0.52) 76%, rgba(110,0,48,0.52) 100%)',
        }}
      />
      <div className="pes-stripes-bg pointer-events-none absolute inset-0" />

      {/* Slanted Left Sidebar (matches reference screenshot geometry in Blaugrana navy) */}
      <aside className="relative z-20 flex w-full shrink-0 flex-col md:h-full md:w-[272px] lg:w-[292px]">
        <div className="pes-sidebar flex h-full w-full flex-col border-b border-white/10 md:border-b-0">
          {/* Brand Header */}
          <div className="flex items-center gap-3 px-4 pt-3.5 pb-2.5 md:px-5 md:pt-5 md:pb-4">
            <img
              src="/assets/logo.png"
              alt="PES 2018 Evolved"
              referrerPolicy="no-referrer"
              className="h-11 w-11 shrink-0 rounded-xl object-contain md:h-12 md:w-12"
              draggable={false}
            />
            <div className="min-w-0 flex-1">
              <div className="pes-title truncate text-[21px] leading-none text-white md:text-[23px]">
                PES <span className="text-[#E0245E]">2018</span>{' '}
                <span className="text-[#3A8DDE]">GT</span>
              </div>
              <p className="mt-1 truncate text-[12px] text-white/65">
                {folderReady ? t.homeReadyStatus : t.homeMissingStatus}
              </p>
            </div>
          </div>

          {/* Navigation Items (horizontal strip on mobile portrait, vertical sidebar on landscape/desktop) */}
          <nav
            className="flex flex-row gap-1 overflow-x-auto px-2.5 pb-2.5 md:flex-1 md:flex-col md:gap-0.5 md:overflow-x-hidden md:overflow-y-auto md:px-0 md:pt-1 md:pb-4 pes-scroll"
            aria-label="Launcher navigation"
          >
            {navItems.map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex min-h-[44px] shrink-0 cursor-pointer items-center gap-3 whitespace-nowrap rounded-xl px-3.5 text-left text-[14px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-[#EDBB00] md:min-h-[46px] md:rounded-none md:pl-5 md:pr-10 ${
                    active
                      ? 'pes-nav-active text-white'
                      : 'text-white/75 hover:bg-white/8 hover:text-white'
                  }`}
                >
                  <NavIcon tab={item.id} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Crisp Blaugrana diagonal seam line (desktop/landscape only) */}
        <svg
          className="pointer-events-none absolute top-0 right-0 hidden h-full w-[38px] md:block"
          viewBox="0 0 38 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="fcbSeam" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#DC1450" />
              <stop offset="50%" stopColor="#EDBB00" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#1B6FC2" />
            </linearGradient>
          </defs>
          <line x1="37" y1="0" x2="2" y2="100" stroke="url(#fcbSeam)" strokeWidth="2.2" />
        </svg>
      </aside>

      {/* Right Main Area */}
      <div className="relative z-10 flex min-h-0 flex-1 flex-col overflow-hidden">
        {/* Compact Top Utility Bar */}
        <header className="flex shrink-0 items-center justify-between gap-4 px-4 py-2.5 md:px-7 md:pt-4 md:pb-2">
          <p className="min-w-0 truncate text-[12px] font-medium text-white/70 md:text-[13px]">
            {profile.describe()}
          </p>

          <div className="flex shrink-0 items-center gap-2.5">
            {/* Compact ES | EN | ID Language Switcher */}
            <div
              className="flex shrink-0 items-center overflow-hidden rounded-full border border-white/20 bg-[#070C1B]/85 p-0.5 text-[11px] font-bold"
              role="group"
              aria-label={t.uiLangLabel}
            >
              {(['es', 'en', 'id'] as UiLang[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => changeUiLang(code)}
                  className={`min-h-[30px] cursor-pointer whitespace-nowrap rounded-full px-2.5 transition-colors focus-visible:outline-2 focus-visible:outline-[#EDBB00] ${
                    uiLang === code
                      ? 'bg-[#A50044] text-white'
                      : 'text-white/70 hover:text-white'
                  }`}
                >
                  {code.toUpperCase()}
                </button>
              ))}
            </div>

            {/* Live Clock & Battery Readout */}
            <div className="hidden items-center gap-2 rounded-full border border-white/15 bg-[#070C1B]/80 px-3 py-1.5 text-[12px] font-semibold tabular-nums text-white/90 sm:flex">
              {batteryPct !== null && (
                <>
                  <span>{batteryPct}%</span>
                  <span className="text-white/30" aria-hidden="true">|</span>
                </>
              )}
              <span>{clock}</span>
            </div>
          </div>
        </header>

        {/* Scrollable Content View */}
        <main className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pt-2 pb-5 md:px-8 md:pb-6 pes-scroll">
          {tab === 'home' && (
            <div className="my-auto flex w-full max-w-[680px] flex-col gap-4 py-4 md:ml-auto md:mr-6">
              {/* Slanted Folder Status Card */}
              <button
                type="button"
                onClick={() => gameDirInputRef.current?.click()}
                className="pes-slant-card group w-full cursor-pointer rounded-2xl px-6 py-4 text-left focus-visible:outline-2 focus-visible:outline-[#EDBB00]"
              >
                <div className="pes-slant-inner flex items-center gap-4">
                  <span
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full border ${
                      folderReady
                        ? 'border-[#3A8DDE]/60 bg-[#004D98]/45 text-[#7DC0FF]'
                        : 'border-[#DC1450]/55 bg-[#A50044]/35 text-[#FF8DA8]'
                    }`}
                  >
                    <NavIcon tab={folderReady ? 'files' : 'controls'} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-[18px] font-bold leading-snug text-[#EDBB00]">
                      {folderReady ? t.homeReadyTitle : t.homeNoFolderTitle}
                    </div>
                    <p className="mt-0.5 truncate text-[13px] text-white/75">
                      {gameScan
                        ? folderProblem === null
                          ? t.gameOk(gameScan.folderName, gameScan.foundCount)
                          : folderProblem
                        : t.homeNoFolderSub}
                    </p>
                  </div>
                  <span className="shrink-0 text-[20px] font-bold text-white/55 transition-transform group-hover:translate-x-0.5 group-hover:text-white" aria-hidden="true">
                    ›
                  </span>
                </div>
              </button>

              {/* Slanted Active Profile / Quick Config Card */}
              <div className="pes-slant-card w-full rounded-2xl px-6 py-4">
                <div className="pes-slant-inner flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[13px] font-bold tracking-wide text-white/80">
                      {t.homeConfigTitle}
                    </span>
                    <button
                      type="button"
                      onClick={applySd845Preset}
                      className="min-h-[34px] cursor-pointer whitespace-nowrap rounded-lg bg-[#004D98]/55 px-3 text-[12px] font-bold text-white transition-colors hover:bg-[#004D98]/85 focus-visible:outline-2 focus-visible:outline-[#EDBB00]"
                    >
                      {t.preset845Row}
                    </button>
                  </div>

                  {/* Horizontal Blaugrana accent bar */}
                  <div className="h-[3px] w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: folderReady ? '100%' : '45%',
                        background: 'linear-gradient(90deg, #A50044 0%, #EDBB00 50%, #004D98 100%)',
                      }}
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] tabular-nums text-white/80">
                    <span>{activeRes}</span>
                    <span className="text-white/30" aria-hidden="true">·</span>
                    <span>{activeFps} FPS</span>
                    <span className="text-white/30" aria-hidden="true">·</span>
                    <span className="truncate">{driverLabel}</span>
                    <span className="text-white/30" aria-hidden="true">·</span>
                    <span>
                      {t.btnPatch} {activeModsCount}/{effectiveMods.length}
                    </span>
                  </div>
                </div>
              </div>

              {/* Hero Slanted Action Buttons */}
              <div className="mt-1 flex flex-col gap-3 sm:flex-row sm:items-stretch">
                <button
                  type="button"
                  onClick={() => {
                    setOpenEditorDirectly(false);
                    setPlaying(true);
                  }}
                  title={folderProblem ? t.playTitleIncomplete : t.playTitleReady}
                  className="pes-slant-btn-primary flex min-h-[58px] flex-[1.2] cursor-pointer items-center justify-center px-6 text-[20px] font-bold text-white focus-visible:outline-2 focus-visible:outline-[#EDBB00]"
                >
                  <span className="pes-slant-inner flex items-center gap-2.5 whitespace-nowrap">
                    <span aria-hidden="true">▶</span>
                    <span>{t.btnPlay}</span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => gameDirInputRef.current?.click()}
                  className="pes-slant-btn-secondary flex min-h-[58px] flex-1 cursor-pointer items-center justify-center px-6 text-[17px] font-bold text-[#7DC0FF] focus-visible:outline-2 focus-visible:outline-[#EDBB00]"
                >
                  <span className="pes-slant-inner whitespace-nowrap">{t.btnGameFolder}</span>
                </button>
              </div>
            </div>
          )}

          {tab === 'settings' && (
            <div className="mx-auto flex w-full max-w-[780px] flex-col gap-3">
              <div className="pes-card px-5 py-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="pes-title text-[24px] leading-none text-white">{t.optionsTitle}</h2>
                  <button
                    type="button"
                    onClick={applySd845Preset}
                    className="min-h-[40px] cursor-pointer whitespace-nowrap rounded-xl bg-gradient-to-r from-[#A50044] to-[#004D98] px-4 text-[13px] font-bold text-white hover:brightness-110 focus-visible:outline-2 focus-visible:outline-[#EDBB00]"
                  >
                    {t.preset845Row}
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {ALL_OPTIONS.map((o) => {
                    const v = getOptionValue(prefs, o.key);
                    let text = getLocalizedOptionLabel(o, v);
                    if (o.key === OPTION_KEYS.RESOLUTION && v === 'auto') {
                      text += ` · ${activeRes}`;
                    }
                    return (
                      <button
                        key={o.key}
                        type="button"
                        onClick={() => setModal({ kind: 'option', option: o })}
                        className="pes-row flex min-h-[54px] w-full cursor-pointer items-center justify-between gap-3 px-4 py-2.5 text-left focus-visible:outline-2 focus-visible:outline-[#EDBB00]"
                      >
                        <span className="text-[14px] font-medium text-white">{t.optionTitles[o.key]}</span>
                        <span className="text-right text-[13px] font-bold text-[#7DC0FF]">
                          {text} ›
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'controls' && (
            <div className="mx-auto flex w-full max-w-[720px] flex-col gap-3">
              <div className="pes-card px-5 py-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                  <h2 className="pes-title text-[24px] leading-none text-white">{t.controlsModalTitle}</h2>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setModal({ kind: 'resetControls' })}
                      className="min-h-[40px] cursor-pointer whitespace-nowrap rounded-xl px-3.5 text-[13px] font-semibold text-[#FF8DA8] hover:bg-white/10"
                    >
                      {t.reset}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenEditorDirectly(true);
                        setPlaying(true);
                      }}
                      className="min-h-[40px] cursor-pointer whitespace-nowrap rounded-xl bg-gradient-to-r from-[#A50044] to-[#004D98] px-4 text-[13px] font-bold text-white hover:brightness-110"
                    >
                      {t.editLayoutBtn}
                    </button>
                  </div>
                </div>

                <div className="divide-y divide-white/10">
                  <label className="flex min-h-[54px] cursor-pointer items-center justify-between gap-4 py-3">
                    <span className="text-[14px] font-medium text-white">{t.showControlsLabel}</span>
                    <span className="relative inline-flex h-6 w-11 shrink-0 items-center">
                      <input
                        type="checkbox"
                        checked={touchSettings.showControls}
                        onChange={(e) => updateTouchSetting('showControls', e.target.checked)}
                        className="peer sr-only"
                      />
                      <span className="h-6 w-11 rounded-full bg-white/20 transition-colors peer-checked:bg-[#DC1450]" />
                      <span className="absolute left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
                    </span>
                  </label>

                  <label className="flex min-h-[54px] cursor-pointer items-center justify-between gap-4 py-3">
                    <div className="min-w-0">
                      <div className="text-[14px] font-medium text-white">{t.sprintOnEdgeLabel}</div>
                      <p className="mt-0.5 text-[12px] leading-snug text-white/60">{t.sprintOnEdgeDesc}</p>
                    </div>
                    <span className="relative inline-flex h-6 w-11 shrink-0 items-center">
                      <input
                        type="checkbox"
                        checked={touchSettings.sprintOnEdge}
                        onChange={(e) => updateTouchSetting('sprintOnEdge', e.target.checked)}
                        className="peer sr-only"
                      />
                      <span className="h-6 w-11 rounded-full bg-white/20 transition-colors peer-checked:bg-[#DC1450]" />
                      <span className="absolute left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
                    </span>
                  </label>

                  <label className="flex min-h-[54px] cursor-pointer items-center justify-between gap-4 py-3">
                    <div className="min-w-0">
                      <div className="text-[14px] font-medium text-white">{t.touchWithGamepadLabel}</div>
                      <p className="mt-0.5 text-[12px] leading-snug text-white/60">{t.touchWithGamepadDesc}</p>
                    </div>
                    <span className="relative inline-flex h-6 w-11 shrink-0 items-center">
                      <input
                        type="checkbox"
                        checked={!touchSettings.hideWithGamepad}
                        onChange={(e) => updateTouchSetting('hideWithGamepad', !e.target.checked)}
                        className="peer sr-only"
                      />
                      <span className="h-6 w-11 rounded-full bg-white/20 transition-colors peer-checked:bg-[#1B6FC2]" />
                      <span className="absolute left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
                    </span>
                  </label>

                  <div className="py-3.5">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-[14px] font-medium text-white">{t.allButtonsOpacity}</span>
                      <span className="text-[14px] font-bold tabular-nums text-[#EDBB00]">
                        {Math.round(touchSettings.opacity * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={15}
                      max={100}
                      value={Math.round(touchSettings.opacity * 100)}
                      onChange={(e) => updateTouchSetting('opacity', Number(e.target.value) / 100)}
                      className="w-full cursor-pointer accent-[#DC1450]"
                    />
                  </div>

                  <label className="flex min-h-[50px] cursor-pointer items-center justify-between gap-4 py-2.5">
                    <span className="text-[14px] text-white/90">{t.floatingStick}</span>
                    <span className="relative inline-flex h-6 w-11 shrink-0 items-center">
                      <input
                        type="checkbox"
                        checked={touchSettings.floating}
                        onChange={(e) => updateTouchSetting('floating', e.target.checked)}
                        className="peer sr-only"
                      />
                      <span className="h-6 w-11 rounded-full bg-white/20 transition-colors peer-checked:bg-[#1B6FC2]" />
                      <span className="absolute left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
                    </span>
                  </label>

                  <label className="flex min-h-[50px] cursor-pointer items-center justify-between gap-4 py-2.5">
                    <span className="text-[14px] text-white/90">{t.haptics}</span>
                    <span className="relative inline-flex h-6 w-11 shrink-0 items-center">
                      <input
                        type="checkbox"
                        checked={touchSettings.haptics}
                        onChange={(e) => updateTouchSetting('haptics', e.target.checked)}
                        className="peer sr-only"
                      />
                      <span className="h-6 w-11 rounded-full bg-white/20 transition-colors peer-checked:bg-[#1B6FC2]" />
                      <span className="absolute left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
                    </span>
                  </label>

                  <div className="pt-3.5 pb-1">
                    <button
                      type="button"
                      onClick={() => setModal({ kind: 'controlsGuide' })}
                      className="flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl border border-[#0EA5E9]/70 bg-[#0A1628]/90 px-4 text-[14px] font-bold text-[#E2E8F0] transition hover:border-[#22D3EE] hover:bg-[#0D1E36]"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 text-[#22D3EE]" aria-hidden="true">
                        <rect x="2" y="6" width="20" height="12" rx="5" />
                        <path d="M6 12h4M8 10v4M15.5 11h.01M18 13h.01" />
                      </svg>
                      <span>{t.controlsGuideBtn}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'patch' && (
            <div className="mx-auto flex w-full max-w-[820px] flex-col gap-3.5">
              {/* Header + cyan-to-crimson gradient divider */}
              <div>
                <h2 className="text-[30px] font-bold leading-tight tracking-tight text-white">
                  {t.patchesTitle}
                </h2>
                <p className="mt-1 text-[14px] text-[#B8C7DC]">{t.patchesSubtitle}</p>
                <div
                  className="mt-3 h-[2px] w-full rounded-full"
                  style={{
                    background:
                      'linear-gradient(90deg, #06B6D4 0%, #38BDF8 45%, #E11D48 100%)',
                  }}
                />
              </div>

              {/* 2x2 Dark Glass Card Grid */}
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                {/* Card 1: Master Patches Switch */}
                <div className="flex flex-col rounded-2xl border border-[#0EA5E9]/40 bg-[#081020]/85 p-5 shadow-lg backdrop-blur-sm">
                  <div className="flex items-center gap-2.5">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 shrink-0 text-[#22D3EE]" aria-hidden="true">
                      <path d="m12 3 9 4.5-9 4.5-9-4.5Z" />
                      <path d="m3 12 9 4.5 9-4.5" />
                      <path d="m3 16.5 9 4.5 9-4.5" />
                    </svg>
                    <h3 className="text-[17px] font-bold text-white">{t.masterSwitchTitle}</h3>
                  </div>
                  <p className="mt-2 flex-1 text-[13px] leading-relaxed text-[#AABBD2]">
                    {t.masterSwitchDesc}
                  </p>
                  <div className="mt-4 grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => changePatchesEnabled(true)}
                      className={`min-h-[42px] cursor-pointer rounded-xl px-3 text-[14px] font-bold transition ${
                        patchesEnabled
                          ? 'border border-[#FDA4AF]/40 bg-gradient-to-b from-[#F43F5E] to-[#E11D48] text-white shadow-md hover:brightness-110'
                          : 'border border-[#334155] bg-[#0D1729] text-white/85 hover:border-[#0EA5E9]/60'
                      }`}
                    >
                      {t.patchEnabledBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() => changePatchesEnabled(false)}
                      className={`min-h-[42px] cursor-pointer rounded-xl px-3 text-[14px] font-bold transition ${
                        !patchesEnabled
                          ? 'border border-[#FDA4AF]/40 bg-gradient-to-b from-[#F43F5E] to-[#E11D48] text-white shadow-md hover:brightness-110'
                          : 'border border-[#334155] bg-[#0D1729] text-white/85 hover:border-[#0EA5E9]/60'
                      }`}
                    >
                      {t.patchDisabledBtn}
                    </button>
                  </div>
                </div>

                {/* Card 2: Game Patch 1.05.02 */}
                <div className="flex flex-col rounded-2xl border border-[#0EA5E9]/40 bg-[#081020]/85 p-5 shadow-lg backdrop-blur-sm">
                  <div className="flex items-center gap-2.5">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 shrink-0 text-[#22D3EE]" aria-hidden="true">
                      <path d="M12 3l2.4 6.6L21 12l-6.6 2.4L12 21l-2.4-6.6L3 12l6.6-2.4Z" />
                    </svg>
                    <h3 className="text-[17px] font-bold text-white">{t.patch105Title}</h3>
                  </div>
                  <p
                    className={`mt-2 flex-1 text-[13px] leading-relaxed ${
                      patch105Detected && patchesEnabled ? 'text-[#5EEAD4]' : 'text-[#AABBD2]'
                    }`}
                  >
                    {patch105Detected
                      ? patchesEnabled
                        ? t.patch105FoundOn
                        : t.patch105FoundOff
                      : t.patch105Missing}
                  </p>
                  <div className="mt-4">
                    <button
                      type="button"
                      onClick={() => patchFileInputRef.current?.click()}
                      className="min-h-[42px] cursor-pointer rounded-xl border border-[#0EA5E9]/60 bg-[#0A1628] px-5 text-[14px] font-semibold text-[#E2E8F0] transition hover:border-[#22D3EE] hover:bg-[#0D1E36]"
                    >
                      {t.patch105ManageBtn}
                    </button>
                  </div>
                </div>

                {/* Card 3: Import Extracted Patch */}
                <div className="flex flex-col rounded-2xl border border-[#0EA5E9]/40 bg-[#081020]/85 p-5 shadow-lg backdrop-blur-sm">
                  <div className="flex items-center gap-2.5">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 shrink-0 text-[#22D3EE]" aria-hidden="true">
                      <path d="m12 3 9 4.5-9 4.5-9-4.5Z" />
                      <path d="m3 12 9 4.5 9-4.5" />
                      <path d="m3 16.5 9 4.5 9-4.5" />
                    </svg>
                    <h3 className="text-[17px] font-bold text-white">{t.importPatchTitle}</h3>
                  </div>
                  <p className="mt-2 flex-1 text-[13px] leading-relaxed text-[#AABBD2]">
                    {t.importPatchDesc}
                  </p>
                  <div className="mt-4 grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => patchFileInputRef.current?.click()}
                      className="min-h-[42px] cursor-pointer rounded-xl border border-[#FDA4AF]/40 bg-gradient-to-b from-[#F43F5E] to-[#E11D48] px-3 text-[13px] font-bold text-white shadow-md transition hover:brightness-110"
                    >
                      {t.addPatchFileBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() => modsDirInputRef.current?.click()}
                      className="min-h-[42px] cursor-pointer rounded-xl border border-[#334155] bg-[#0D1729] px-3 text-[13px] font-bold text-white/90 transition hover:border-[#0EA5E9]/60"
                    >
                      {t.addPatchFolderBtn}
                    </button>
                  </div>
                </div>

                {/* Card 4: Installed Patches (N) */}
                <div className="flex flex-col rounded-2xl border border-[#0EA5E9]/40 bg-[#081020]/85 p-5 shadow-lg backdrop-blur-sm">
                  <div className="flex items-center gap-2.5">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 shrink-0 text-[#22D3EE]" aria-hidden="true">
                      <path d="m12 3 9 4.5-9 4.5-9-4.5Z" />
                      <path d="m3 12 9 4.5 9-4.5" />
                      <path d="m3 16.5 9 4.5 9-4.5" />
                    </svg>
                    <h3 className="text-[17px] font-bold text-white">
                      {t.installedPatchesTitle(effectiveMods.length)}
                    </h3>
                  </div>
                  <p className="mt-2 flex-1 text-[13px] leading-relaxed text-[#AABBD2]">
                    {effectiveMods.length === 0
                      ? t.installedPatchesEmpty
                      : t.installedPatchesSummary(
                          activeModsCount,
                          effectiveMods.length,
                          effectiveModsFolder,
                        )}
                  </p>
                  <div className="mt-4">
                    <button
                      type="button"
                      onClick={() => setModal({ kind: 'managePatches' })}
                      className="min-h-[42px] cursor-pointer rounded-xl border border-[#0EA5E9]/60 bg-[#0A1628] px-5 text-[14px] font-semibold text-[#E2E8F0] transition hover:border-[#22D3EE] hover:bg-[#0D1E36]"
                    >
                      {t.managePatchesBtn}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'files' && (
            <div className="mx-auto flex w-full max-w-[720px] flex-col gap-3">
              <div className="pes-card px-5 py-4">
                <h2 className="pes-title text-[24px] leading-none text-white">{t.foldersTitle}</h2>
                <p className="mt-2.5 text-[14px] leading-relaxed text-white/85">
                  {gameScan
                    ? folderProblem === null
                      ? t.gameOk(gameScan.folderName, gameScan.foundCount)
                      : folderProblem
                    : t.foldersDefaultHint}
                </p>
                <p className="mt-1.5 text-[13px] text-white/65">
                  {effectiveMods.length === 0
                    ? t.noModsIn(effectiveModsFolder)
                    : activeModsCount === 0
                      ? t.modsAllOff
                      : activeModsCount === 1
                        ? t.modOneOn(singleActiveMod)
                        : t.modsManyOn(activeModsCount, effectiveMods.length)}
                </p>
                <div className="mt-4 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => gameDirInputRef.current?.click()}
                    className="pes-btn-primary min-h-[46px] cursor-pointer px-5 text-[14px] font-bold text-white"
                  >
                    {t.btnGameFolder}
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('patch')}
                    className="pes-btn min-h-[46px] cursor-pointer px-5 text-[14px] font-bold text-white"
                  >
                    {t.btnPatch}
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === 'gpu' && (
            <div className="mx-auto flex w-full max-w-[720px] flex-col gap-3">
              <div className="pes-card px-5 py-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="pes-title text-[24px] leading-none text-white">{t.driverModalTitle}</h2>
                    <p className="mt-1 text-[13px] text-white/65">{profile.describe()}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => executeProbe(true)}
                      className="pes-btn min-h-[40px] cursor-pointer whitespace-nowrap px-4 text-[13px] font-bold text-white"
                    >
                      {probing ? t.probing : probeSummary(gpuReport, uiLang)}
                    </button>
                    <button
                      type="button"
                      onClick={() => driverZipInputRef.current?.click()}
                      className="min-h-[40px] cursor-pointer whitespace-nowrap rounded-xl bg-gradient-to-r from-[#A50044] to-[#004D98] px-4 text-[13px] font-bold text-white hover:brightness-110"
                    >
                      {t.importZip}
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  {driverChoices.map((choice) => {
                    const checked = currentDriverId === choice.id;
                    return (
                      <button
                        key={choice.id}
                        type="button"
                        onClick={() => updatePref('gpu_driver', choice.id)}
                        className={`pes-row flex min-h-[50px] w-full cursor-pointer items-center gap-3 px-4 py-2.5 text-left ${
                          checked ? '!border-[#EDBB00]/70 !bg-[#004D98]/35' : ''
                        }`}
                      >
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                            checked ? 'border-[#EDBB00]' : 'border-white/40'
                          }`}
                        >
                          {checked && <span className="h-2 w-2 rounded-full bg-[#EDBB00]" />}
                        </span>
                        <span className="text-[14px] font-medium text-white">{choice.name}</span>
                      </button>
                    );
                  })}
                </div>

                {importedDrivers.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setModal({ kind: 'deleteDriver' })}
                    className="mt-3 min-h-[40px] cursor-pointer rounded-xl px-3 text-[13px] font-semibold text-[#FF8DA8] hover:bg-white/10"
                  >
                    {t.deleteOne}
                  </button>
                )}
              </div>
            </div>
          )}

          {tab === 'report' && (
            <div className="mx-auto flex w-full max-w-[720px] flex-col gap-3">
              <div className="pes-card px-5 py-4">
                <h2 className="pes-title text-[24px] leading-none text-white">{t.reportModalTitle}</h2>
                <p className="mt-2 text-[14px] leading-relaxed text-white/85">{t.reportModalBody1}</p>
                <p className="mt-1.5 text-[13px] text-white/65">{t.reportModalBody2}</p>
                <pre className="mt-3 max-h-52 overflow-auto rounded-xl border border-white/10 bg-[#050812]/85 p-3 font-mono text-[11px] text-white/75 pes-scroll">
                  {issueReport.body}
                </pre>
                <div className="mt-4 flex flex-wrap gap-2">
                  <a
                    href={issueReport.url}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => {
                      void copyText(issueReport.fullText);
                    }}
                    className="pes-btn-primary inline-flex min-h-[44px] items-center justify-center px-5 text-[14px] font-bold text-white"
                  >
                    {t.openGitHub}
                  </a>
                  <button
                    type="button"
                    onClick={() => downloadReport(issueReport.fullText)}
                    className="pes-btn min-h-[44px] cursor-pointer px-4 text-[14px] font-semibold text-white"
                  >
                    {t.shareFile}
                  </button>
                  <a
                    href={DEVELOPER_CHANNEL_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="pes-btn inline-flex min-h-[44px] items-center justify-center px-4 text-[14px] font-semibold text-[#7DC0FF]"
                  >
                    {t.btnChannel}
                  </a>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Option Selector Modal */}
      {modal.kind === 'option' && (
        <Modal
          title={t.optionTitles[modal.option.key]}
          onClose={() => setModal({ kind: 'none' })}
          footer={
            <button
              type="button"
              onClick={() => setModal({ kind: 'none' })}
              className="min-h-[40px] cursor-pointer rounded-xl px-4 text-sm text-white/80 hover:bg-white/10"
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
                  className={`flex min-h-[46px] cursor-pointer items-center gap-3 rounded-xl px-3.5 py-2.5 text-left transition-colors ${
                    checked ? 'bg-[#004D98]/40 text-white' : 'text-white/85 hover:bg-white/10'
                  }`}
                >
                  <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                      checked ? 'border-[#EDBB00]' : 'border-white/40'
                    }`}
                  >
                    {checked && <span className="h-2 w-2 rounded-full bg-[#EDBB00]" />}
                  </span>
                  <span>{t.optionLabels[modal.option.key][idx]}</span>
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
              className="min-h-[40px] cursor-pointer rounded-xl px-4 text-sm text-white/80 hover:bg-white/10"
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
                className="min-h-[46px] cursor-pointer rounded-xl px-3.5 py-2.5 text-left text-white hover:bg-[#A50044]/35"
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
              className="min-h-[40px] cursor-pointer rounded-xl bg-gradient-to-r from-[#A50044] to-[#004D98] px-4 text-sm font-bold text-white hover:brightness-110"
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
                className="min-h-[40px] cursor-pointer rounded-xl px-4 text-sm text-white/80 hover:bg-white/10"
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
                className="min-h-[40px] cursor-pointer rounded-xl bg-[#A50044] px-4 text-sm font-bold text-white hover:brightness-110"
              >
                {t.reset}
              </button>
            </>
          }
        >
          {t.touchModalBody}
        </Modal>
      )}

      {/* Manage Installed Patches Modal */}
      {modal.kind === 'managePatches' && (
        <Modal
          title={t.installedPatchesTitle(effectiveMods.length)}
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
                  className="min-h-[40px] cursor-pointer rounded-xl px-3.5 text-sm font-semibold text-[#7DC0FF] hover:bg-white/10"
                >
                  {t.gameFolderDefault}
                </button>
              )}
              <button
                type="button"
                onClick={() => modsDirInputRef.current?.click()}
                className="min-h-[40px] cursor-pointer rounded-xl border border-[#0EA5E9]/60 bg-[#0A1628] px-4 text-sm font-semibold text-[#E2E8F0] hover:border-[#22D3EE]"
              >
                {t.chooseOtherFolder}
              </button>
              <button
                type="button"
                onClick={() => setModal({ kind: 'none' })}
                className="min-h-[40px] cursor-pointer rounded-xl bg-[#E11D48] px-4 text-sm font-bold text-white hover:brightness-110"
              >
                {t.done}
              </button>
            </>
          }
        >
          {effectiveMods.length === 0 ? (
            <p className="rounded-xl bg-white/5 px-4 py-4 text-[14px] leading-relaxed text-white/75">
              {t.noModsMessagePrefix}
              <code className="font-mono text-[#EDBB00]">.cpk</code>
              {t.noModsMessageSuffix}
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {effectiveMods.map((m) => {
                const enabled = !modsOff.has(m.name);
                return (
                  <label
                    key={m.name}
                    className="flex min-h-[54px] cursor-pointer items-center justify-between gap-3 rounded-xl border border-[#0EA5E9]/25 bg-[#0C1628] px-4 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-[14px] font-semibold text-white">{m.name}</div>
                      <div className="text-[12px] tabular-nums text-[#94A3B8]">
                        {m.files} {m.files === 1 ? t.fileSingular : t.filePlural} ·{' '}
                        {(m.bytes / (1024 * 1024)).toFixed(1)} MB
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={enabled}
                      onChange={(e) => toggleMod(m.name, e.target.checked)}
                      className="h-5 w-5 shrink-0 cursor-pointer accent-[#E11D48]"
                    />
                  </label>
                );
              })}
            </div>
          )}
        </Modal>
      )}

      {/* Complete Controls Guide — PES 2018 Modal */}
      {modal.kind === 'controlsGuide' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={t.controlsGuideTitle}
          onClick={() => setModal({ kind: 'none' })}
        >
          <div
            className="flex max-h-[92vh] w-full max-w-[780px] flex-col rounded-[20px] border-2 border-[#0EA5E9] bg-[#091122]/96 px-6 py-5 shadow-[0_0_40px_rgba(14,165,233,0.28)]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center gap-3">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6 shrink-0 text-[#22D3EE]" aria-hidden="true">
                <rect x="2" y="6" width="20" height="12" rx="5" />
                <path d="M6 12h4M8 10v4M15.5 11h.01M18 13h.01" />
              </svg>
              <h2 className="text-[20px] font-bold tracking-tight text-white sm:text-[22px]">
                {t.controlsGuideTitle}
              </h2>
            </div>

            {/* Thin cyan-to-crimson gradient divider */}
            <div
              className="mt-3 mb-4 h-[2px] w-full rounded-full"
              style={{
                background:
                  'linear-gradient(90deg, #06B6D4 0%, #38BDF8 45%, #E11D48 100%)',
              }}
            />

            {/* 2x5 Grid of 10 control pills */}
            <div className="grid grid-cols-1 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2 pes-scroll">
              {t.controlsGuideItems.map((item) => (
                <div
                  key={item.badge}
                  className="flex items-center gap-3.5 rounded-[14px] border border-[#233856] bg-[#0C1628]/90 px-3.5 py-2.5"
                >
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-extrabold text-[#07111F] shadow-sm ${
                      item.badge.length > 1 ? 'text-[12px]' : 'text-[15px]'
                    }`}
                    style={{ backgroundColor: item.color }}
                  >
                    {item.badge}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-[14px] font-bold text-white leading-tight">
                      {item.title}
                    </div>
                    <div className="mt-0.5 text-[11.5px] leading-snug text-[#94A3B8]">
                      {item.desc}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Full-width crimson close button */}
            <button
              type="button"
              onClick={() => setModal({ kind: 'none' })}
              className="mt-4 min-h-[46px] w-full cursor-pointer rounded-xl bg-gradient-to-b from-[#F43F5E] to-[#E11D48] text-[15px] font-bold text-white shadow-lg transition hover:brightness-110"
            >
              {t.controlsGuideClose}
            </button>
          </div>
        </div>
      )}

      {/* Play / Touch controls editor screen */}
      {playing && (
        <GameView
          launchArgs={launchArgs}
          resolution={activeRes}
          targetFps={activeFps}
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
        <div className="pointer-events-none fixed bottom-5 left-1/2 z-[60] -translate-x-1/2 rounded-full border border-[#EDBB00]/35 bg-[#090F22]/96 px-4 py-2 text-[13px] text-white shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}
export default App;
