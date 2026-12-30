import { getStrings, type UiLang } from './i18n';
import { isAdreno8, type GpuProfile } from './gpuProfile';
import type { PrefsMap } from './gameOptions';

export const DRIVER_AUTO = 'auto';
export const DRIVER_SYSTEM = 'system';
export const DRIVER_BUNDLED = 'turnip';

export interface DriverEntry {
  id: string;
  name: string;
  library: string;
}

const IMPORTED_DRIVERS_KEY = 'pes18_imported_drivers';

export function loadImportedDrivers(): DriverEntry[] {
  try {
    const raw = localStorage.getItem(IMPORTED_DRIVERS_KEY);
    const list = raw ? (JSON.parse(raw) as DriverEntry[]) : [];
    return list.sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()));
  } catch {
    return [];
  }
}

export function saveImportedDrivers(list: DriverEntry[]): void {
  try {
    localStorage.setItem(IMPORTED_DRIVERS_KEY, JSON.stringify(list));
  } catch {
    // ignore
  }
}

export function selectedDriverId(prefs: PrefsMap): string {
  return prefs.gpu_driver || DRIVER_AUTO;
}

export function bundledFits(profile: GpuProfile): boolean {
  return profile.family === 'ADRENO';
}

export function activeDriver(
  prefs: PrefsMap,
  profile: GpuProfile,
  imported: DriverEntry[],
  lang: UiLang = 'es',
): DriverEntry | null {
  const t = getStrings(lang);
  let id = selectedDriverId(prefs);
  if (id === DRIVER_SYSTEM) return null;
  if (id === DRIVER_AUTO) {
    if (!bundledFits(profile)) return null;
    id = prefs.auto_driver || (isAdreno8(profile) ? DRIVER_SYSTEM : DRIVER_BUNDLED);
  }
  if (id === DRIVER_SYSTEM) return null;
  if (id === DRIVER_BUNDLED) {
    return bundledFits(profile)
      ? { id: DRIVER_BUNDLED, name: t.driverBundled, library: 'libvulkan_freedreno.so' }
      : null;
  }
  return imported.find((d) => d.id === id) ?? null;
}

export function describeDriver(
  prefs: PrefsMap,
  profile: GpuProfile,
  imported: DriverEntry[],
  lang: UiLang = 'es',
): string {
  const t = getStrings(lang);
  const id = selectedDriverId(prefs);
  const active = activeDriver(prefs, profile, imported, lang);
  return `${id === DRIVER_AUTO ? t.driverAutoPrefix : ''}${active ? active.name : t.driverPhoneName}`;
}

export function extractDriverZipMeta(file: File, lang: UiLang = 'es'): DriverEntry {
  const t = getStrings(lang);
  if (!file.name.toLowerCase().endsWith('.zip')) {
    throw new Error(t.driverZipInvalid);
  }
  const cleanName = file.name.replace(/\.zip$/i, '').replace(/[_-]+/g, ' ').trim().slice(0, 120) || file.name;
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  return {
    id,
    name: cleanName,
    library: 'libvulkan_adrenotools.so',
  };
}
