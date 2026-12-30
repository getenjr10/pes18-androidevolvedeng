import { getStrings, type UiLang } from './i18n';

export type GpuFamily = 'ADRENO' | 'MALI' | 'XCLIPSE' | 'POWERVR' | 'OTHER';

export interface GpuReport {
  loaded: boolean;
  device: number;
  gpu: string;
  vendor: string;
  vulkan: string;
  driver: string;
  descriptorIndexing: boolean;
  compressedBC: boolean;
  compressedASTC: boolean;
  maxTextureSize: number;
  error?: string;
}

export interface GpuProfile {
  family: GpuFamily;
  model: number;
  name: string;
  resolution: string;
  ramMb: number;
  soc: string;
  describe: () => string;
}

function pickResolution(family: GpuFamily, model: number, ramMb: number): string {
  let slow = false;
  let fast = false;
  switch (family) {
    case 'ADRENO':
      slow = model > 0 && (model < 640 || (model === 642 && ramMb < 5000) || model === 702 || model === 710);
      fast = model >= 730 && model !== 810;
      break;
    case 'MALI':
      slow = (model >= 31 && model <= 57) || model === 68 || (model === 71 && ramMb < 5000) || (model === 72 && ramMb < 6000);
      fast = model >= 715 && model < 1000;
      break;
    case 'POWERVR':
      slow = true;
      break;
    case 'XCLIPSE':
      slow = false;
      fast = model >= 940;
      break;
    default:
      slow = ramMb < 5000;
      fast = ramMb >= 8000;
  }
  return slow ? '480p' : fast ? '1080p' : '720p';
}

export function runGpuProbe(lang: UiLang = 'es'): GpuReport {
  const t = getStrings(lang);
  try {
    const canvas = document.createElement('canvas');
    const gl = (canvas.getContext('webgl2') || canvas.getContext('webgl')) as WebGL2RenderingContext | WebGLRenderingContext | null;
    if (!gl) {
      return {
        loaded: false,
        device: -1,
        gpu: '',
        vendor: '',
        vulkan: 'N/A',
        driver: t.noWebGl,
        descriptorIndexing: false,
        compressedBC: false,
        compressedASTC: false,
        maxTextureSize: 0,
        error: t.noWebGlError,
      };
    }

    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = debugInfo ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL)) : String(gl.getParameter(gl.RENDERER));
    const vendor = debugInfo ? String(gl.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL)) : String(gl.getParameter(gl.VENDOR));
    const version = String(gl.getParameter(gl.VERSION));
    const maxTextureSize = Number(gl.getParameter(gl.MAX_TEXTURE_SIZE)) || 0;

    const isWebGL2 = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
    const compressedBC = Boolean(gl.getExtension('WEBGL_compressed_texture_s3tc') || gl.getExtension('EXT_texture_compression_bptc'));
    const compressedASTC = Boolean(gl.getExtension('WEBGL_compressed_texture_astc'));

    // Cleanup temporary context
    const lose = gl.getExtension('WEBGL_lose_context');
    if (lose) lose.loseContext();

    return {
      loaded: true,
      device: 0,
      gpu: renderer,
      vendor,
      vulkan: isWebGL2 ? `WebGL 2.0 (${t.noNativeVulkan})` : `WebGL 1.0 (${t.noNativeVulkan})`,
      driver: `${vendor} · ${version}`,
      descriptorIndexing: isWebGL2,
      compressedBC,
      compressedASTC,
      maxTextureSize,
    };
  } catch (err) {
    return {
      loaded: false,
      device: -1,
      gpu: '',
      vendor: '',
      vulkan: 'N/A',
      driver: '',
      descriptorIndexing: false,
      compressedBC: false,
      compressedASTC: false,
      maxTextureSize: 0,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

export function buildGpuProfile(report: GpuReport | null, lang: UiLang = 'es'): GpuProfile {
  const t = getStrings(lang);
  const rawGpu = report?.gpu || '';
  const name = rawGpu
    .replace('Turnip ', '')
    .replace(/\(TM\)\s*/g, '')
    .replace(/ANGLE\s*\([^,]+,\s*([^,)]+).*\)/i, '$1')
    .replace(/(Adreno \d+)v\d+/g, '$1')
    .trim();

  const lower = rawGpu.toLowerCase();
  const family: GpuFamily = lower.includes('adreno')
    ? 'ADRENO'
    : lower.includes('mali') || lower.includes('immortalis')
      ? 'MALI'
      : lower.includes('xclipse')
        ? 'XCLIPSE'
        : lower.includes('powervr') || lower.includes('img')
          ? 'POWERVR'
          : 'OTHER';

  const match = lower.match(/(\d{2,4})/);
  const model = match ? parseInt(match[1], 10) : 0;

  const nav = navigator as Navigator & { deviceMemory?: number };
  const ramGb = typeof nav.deviceMemory === 'number' && nav.deviceMemory > 0 ? nav.deviceMemory : 8;
  const ramMb = Math.round(ramGb * 1024);

  const cores = navigator.hardwareConcurrency || 0;
  const soc = cores > 0 ? t.browserThreads(cores) : t.browserLabel;
  const resolution = pickResolution(family, model, ramMb);

  return {
    family,
    model,
    name,
    resolution,
    ramMb,
    soc,
    describe: () => `${name || t.gpuNotCheckedDesc} · ${soc} · ${Math.round(ramMb / 1024)} ${t.ramUnit}`,
  };
}

export function isAdreno8(profile: GpuProfile): boolean {
  return profile.family === 'ADRENO' && profile.model >= 800;
}

export function parseGpuReport(raw: string | undefined): GpuReport | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as GpuReport;
  } catch {
    return null;
  }
}

export function probeSummary(report: GpuReport | null, lang: UiLang = 'es'): string {
  const t = getStrings(lang);
  if (!report) return t.gpuUnchecked;
  if (report.loaded && report.device === 0) {
    const clean = report.vulkan.replace(/\s*\([^)]*\)\s*/g, '');
    return `✓  ${clean}`;
  }
  return report.error ? t.gpuNotWorking : t.gpuUnchecked;
}
