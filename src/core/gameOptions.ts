export const OPTION_KEYS = {
  LANGUAGE: 'language',
  RESOLUTION: 'resolution',
  FPS: 'fps',
  REPLAY_FPS: 'replay_fps',
  MENU_AHEAD: 'menu_ahead',
  PIPELINE_WAIT: 'pipeline_wait',
  ASPECT: 'aspect',
  MSAA: 'msaa',
  FXAA: 'fxaa',
  UPSCALE: 'upscale',
  RCAS: 'rcas',
  ANISO: 'aniso',
  AA_SHADER: 'aa_shader',
  SHOW_FPS: 'show_fps',
  CORES: 'cores',
  LOG: 'log',
} as const;

export type OptionKey = (typeof OPTION_KEYS)[keyof typeof OPTION_KEYS];

export interface GameOptionDef {
  key: OptionKey;
  title: string;
  def: string;
  values: string[];
  labels: string[];
}

export const ALL_OPTIONS: GameOptionDef[] = [
  {
    key: OPTION_KEYS.LANGUAGE,
    title: 'Idioma',
    def: 'auto',
    values: ['auto', 'mex', 'eng', 'ger', 'fra', 'ita'],
    labels: [
      'Automático',
      'Español latino · con el mod',
      'Inglés',
      'Alemán',
      'Francés',
      'Italiano',
    ],
  },
  {
    key: OPTION_KEYS.RESOLUTION,
    title: 'Resolución',
    def: 'auto',
    values: ['auto', '360p', '480p', '540p', '720p', '1080p'],
    labels: [
      'Automática',
      '360p · la más rápida',
      '480p · rápida y estable',
      '540p · beta (sin probar)',
      '720p · la original',
      '1080p · beta (pesada)',
    ],
  },
  {
    key: OPTION_KEYS.FPS,
    title: 'Imágenes por segundo',
    def: '60',
    values: ['60', '30'],
    labels: ['Hasta 60', '30 · menos calor y batería'],
  },
  {
    key: OPTION_KEYS.REPLAY_FPS,
    title: 'FPS en repetición de gol',
    def: 'auto',
    values: ['60', 'auto', '30'],
    labels: ['60 · sin bajón en replay', 'Automático 60/30', '30 · GPU lenta'],
  },
  {
    key: OPTION_KEYS.MENU_AHEAD,
    title: 'Fluidez del menú (club)',
    def: 'true',
    values: ['true', 'false'],
    labels: ['Fluido · sin pausa de menú', 'Estricto · original (0 frames)'],
  },
  {
    key: OPTION_KEYS.PIPELINE_WAIT,
    title: 'Espera de shaders (ms)',
    def: '50',
    values: ['0', '33', '50', '100'],
    labels: [
      '0 ms · más fluido (pop-in)',
      '33 ms · rápido',
      '50 ms · equilibrado',
      '100 ms · evita campo vacío',
    ],
  },
  {
    key: OPTION_KEYS.ASPECT,
    title: 'Imagen',
    def: 'fit',
    values: ['fit', 'stretch'],
    labels: ['16:9 original', 'Toda la pantalla'],
  },
  {
    key: OPTION_KEYS.MSAA,
    title: 'Suavizado extra',
    def: '1',
    values: ['1', '2', '4'],
    labels: ['Desactivado', 'MSAA 2x', 'MSAA 4x'],
  },
  {
    key: OPTION_KEYS.FXAA,
    title: 'Suavizado del juego',
    def: 'false',
    values: ['true', 'false'],
    labels: ['FXAA, como en la consola', 'Desactivado · más rápido'],
  },
  {
    key: OPTION_KEYS.UPSCALE,
    title: 'Shader de escalado',
    def: '0',
    values: ['0', '1', '5', '2', '6'],
    labels: [
      'Bilinear · más rápido',
      'Bicúbico · nítido',
      'FSR 1 Lite · ligero',
      'FSR 1 Full · EASU + RCAS',
      'MAKO Scaler · nítido',
    ],
  },
  {
    key: OPTION_KEYS.RCAS,
    title: 'Nitidez extra (RCAS)',
    def: 'off',
    values: ['off', 'soft', 'medium', 'strong'],
    labels: ['Desactivado', 'Suave (1.0)', 'Medio (0.5)', 'Fuerte (0.0)'],
  },
  {
    key: OPTION_KEYS.ANISO,
    title: 'Filtro de césped (anisotrópico)',
    def: 'Game',
    values: ['Game', '2x', '4x', '8x', '16x'],
    labels: [
      'Del juego (original)',
      '2x · ligero',
      '4x · equilibrado',
      '8x · césped HD',
      '16x · máximo (pesado)',
    ],
  },
  {
    key: OPTION_KEYS.AA_SHADER,
    title: 'Anti-aliasing de shader',
    def: 'Off',
    values: ['Off', 'FXAA', 'SMAA'],
    labels: ['Desactivado · más rápido', 'FXAA · ligero', 'SMAA · alta calidad (pesado)'],
  },
  {
    key: OPTION_KEYS.CORES,
    title: 'Núcleos rápidos',
    def: 'true',
    values: ['true', 'false'],
    labels: ['Solo los rápidos', 'Los que decida Android'],
  },
  {
    key: OPTION_KEYS.SHOW_FPS,
    title: 'Contador de FPS',
    def: 'false',
    values: ['false', 'true'],
    labels: ['Oculto', 'Visible'],
  },
  {
    key: OPTION_KEYS.LOG,
    title: 'Registro',
    def: 'info',
    values: ['info', 'debug', 'off'],
    labels: ['Normal', 'Detallado', 'Desactivado'],
  },
];

const PREFS_KEY = 'pes18_prefs';

export interface ColorGrade {
  brightness: number; // -50..+50, default 0
  contrast: number;   // 50..200, default 100
  saturation: number; // 0..200, default 100
}

export const DEFAULT_COLOR_GRADE: ColorGrade = {
  brightness: 0,
  contrast: 100,
  saturation: 100,
};

const COLOR_BRIGHTNESS_KEY = 'color_brightness';
const COLOR_CONTRAST_KEY = 'color_contrast';
const COLOR_SATURATION_KEY = 'color_saturation';

function clampInt(raw: string | undefined, def: number, min: number, max: number): number {
  const n = raw !== undefined ? Number.parseInt(raw, 10) : def;
  if (!Number.isFinite(n)) return def;
  return Math.max(min, Math.min(max, n));
}

export function getColorGrade(prefs: PrefsMap): ColorGrade {
  return {
    brightness: clampInt(prefs[COLOR_BRIGHTNESS_KEY], DEFAULT_COLOR_GRADE.brightness, -50, 50),
    contrast: clampInt(prefs[COLOR_CONTRAST_KEY], DEFAULT_COLOR_GRADE.contrast, 50, 200),
    saturation: clampInt(prefs[COLOR_SATURATION_KEY], DEFAULT_COLOR_GRADE.saturation, 0, 200),
  };
}

export function loadColorGrade(): ColorGrade {
  return getColorGrade(loadPrefs());
}

export function saveColorGrade(grade: ColorGrade): void {
  const prefs = loadPrefs();
  prefs[COLOR_BRIGHTNESS_KEY] = String(Math.max(-50, Math.min(50, Math.round(grade.brightness))));
  prefs[COLOR_CONTRAST_KEY] = String(Math.max(50, Math.min(200, Math.round(grade.contrast))));
  prefs[COLOR_SATURATION_KEY] = String(Math.max(0, Math.min(200, Math.round(grade.saturation))));
  savePrefs(prefs);
}

export type PrefsMap = Record<string, string>;

export function loadPrefs(): PrefsMap {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    return raw ? (JSON.parse(raw) as PrefsMap) : {};
  } catch {
    return {};
  }
}

export function savePrefs(prefs: PrefsMap): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

export function getOptionValue(prefs: PrefsMap, key: OptionKey): string {
  const def = ALL_OPTIONS.find((o) => o.key === key);
  if (!def) return '';
  const stored = prefs[key] ?? def.def;
  return def.values.includes(stored) ? stored : def.def;
}

export function getOptionLabel(def: GameOptionDef, value: string): string {
  const idx = def.values.indexOf(value);
  return idx >= 0 ? def.labels[idx] : def.labels[0];
}

export function resolveLanguage(prefs: PrefsMap, hasMexArchive: boolean): string {
  const l = getOptionValue(prefs, OPTION_KEYS.LANGUAGE);
  if (l === 'auto' || l === 'mex') {
    return hasMexArchive ? 'mex' : 'eng';
  }
  return l;
}

export function resolveResolution(prefs: PrefsMap, recommendedRes: string): string {
  const r = getOptionValue(prefs, OPTION_KEYS.RESOLUTION);
  return r === 'auto' ? recommendedRes : r;
}

export function buildLaunchArguments(params: {
  prefs: PrefsMap;
  gameFolder: string;
  modsFolder: string;
  modsOff: string[];
  hasMexArchive: boolean;
  recommendedRes: string;
  activeDriverName: string | null;
}): string[] {
  const { prefs, gameFolder, modsFolder, modsOff, hasMexArchive, recommendedRes, activeDriverName } = params;
  const lang = resolveLanguage(prefs, hasMexArchive);
  const langArg =
    lang === 'mex'
      ? 'Spanish'
      : lang === 'ger'
        ? 'German'
        : lang === 'fra'
          ? 'French'
          : lang === 'ita'
            ? 'Italian'
            : 'English';

  const args = [
    `--game_data_root=${gameFolder || 'pes18'}`,
    `--user_data_root=<files>/user`,
    `--cache_root=<files>/cache`,
    `--game_mods_folder=${modsFolder || 'pes18/mods'}`,
  ];
  if (modsOff.length > 0) {
    args.push(`--game_mods_off=${modsOff.join('|')}`);
  }
  args.push(`--android_gpu_driver_name=${activeDriverName ?? ''}`);
  args.push(`--language=${langArg}`);
  if (lang === 'mex') args.push('--user_country=71');
  args.push(`--renut_resolution=${resolveResolution(prefs, recommendedRes)}`);
  const drawFps = getOptionValue(prefs, OPTION_KEYS.FPS);
  args.push(`--pes18_draw_fps=${drawFps}`);
  const replayFps = getOptionValue(prefs, OPTION_KEYS.REPLAY_FPS);
  args.push(`--pes18_frame_target_auto=${replayFps !== '60'}`);
  args.push(`--pes18_cinematic_fps=${replayFps === '60' ? '60' : '30'}`);
  args.push(`--pes18_cinematic_hold_ms=${replayFps === '60' ? '250' : replayFps === 'auto' ? '500' : '1000'}`);
  args.push(`--renut_limiter_spin_hint=false`);
  const menuSmooth = getOptionValue(prefs, OPTION_KEYS.MENU_AHEAD) === 'true';
  args.push(`--rr6_frames_ahead=${menuSmooth ? '1' : '0'}`);
  args.push(`--pes18_menu_frames_ahead0=${!menuSmooth}`);
  args.push(`--pes18_writeback_wait_ms=${menuSmooth ? '0' : '250'}`);
  args.push(`--pes18_pipeline_wait_ms=${getOptionValue(prefs, OPTION_KEYS.PIPELINE_WAIT)}`);
  args.push(`--pes18_fxaa=${getOptionValue(prefs, OPTION_KEYS.FXAA)}`);
  args.push(`--msaa_level=${getOptionValue(prefs, OPTION_KEYS.MSAA)}`);
  args.push(`--banjo_renut_upscale_filter=${getOptionValue(prefs, OPTION_KEYS.UPSCALE)}`);
  const rcas = getOptionValue(prefs, OPTION_KEYS.RCAS);
  args.push(`--renut_rcas=${rcas !== 'off'}`);
  if (rcas !== 'off') {
    args.push(`--renut_rcas_stops=${rcas === 'strong' ? '0.0' : rcas === 'medium' ? '0.5' : '1.0'}`);
  }
  args.push(`--renut_anisotropic_filtering=${getOptionValue(prefs, OPTION_KEYS.ANISO)}`);
  const aaShader = getOptionValue(prefs, OPTION_KEYS.AA_SHADER);
  args.push(`--renut_aa_handheld=${aaShader}`);
  args.push(`--renut_aa_docked=${aaShader}`);
  const grade = getColorGrade(prefs);
  args.push(`--pes18_brightness=${grade.brightness}`);
  args.push(`--pes18_contrast=${grade.contrast}`);
  args.push(`--pes18_saturation=${grade.saturation}`);
  args.push(`--pes18_present_stretch=${getOptionValue(prefs, OPTION_KEYS.ASPECT) === 'stretch'}`);
  args.push(`--pes18_android_big_cores=${getOptionValue(prefs, OPTION_KEYS.CORES)}`);
  args.push(`--log_level=${getOptionValue(prefs, OPTION_KEYS.LOG)}`);
  return args.filter((a) => !a.endsWith('='));
}
