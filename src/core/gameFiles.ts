import { getStrings, type UiLang } from './i18n';

export const DEFAULT_GAME_FOLDER = 'pes18';
export const XEX_SIZE = 31674368;
export const EXPECTED_XEX_SHA256 = '18d1e93ee219bd590b2558b6004b05785a36e3bcb01219ef0bccb4bab3552c5d';

export const NEEDED_ARCHIVES = [
  'dt00_x36.cpk',
  'dt10_x36.cpk',
  'dt11_x36.cpk',
  'dt12_x36.cpk',
  'dt13_x36.cpk',
  'dt15_x36.cpk',
  'dt16_x36.cpk',
  'dt18_x36.cpk',
  'dt30_x36.cpk',
  'dt32_x36.cpk',
  'dt33_x36.cpk',
  'dt34_x36.cpk',
  'dt35_x36.cpk',
  'dt36_x36.cpk',
  'dt40_all.cpk',
];

export interface ModInfo {
  name: string;
  files: number;
  bytes: number;
  archives: string[];
}

export interface ScannedGameFolder {
  folderName: string;
  dataRootSubpath: string;
  hasXex: boolean;
  xexSize: number;
  missingArchives: string[];
  modsFolderName: string;
  mods: ModInfo[];
  looseArchives: string[];
  foundCount: number;
}

export function scanFileList(files: FileList | File[]): ScannedGameFolder {
  const list = Array.from(files);
  const byPath = new Map<string, File>();
  let rootName = DEFAULT_GAME_FOLDER;

  for (const f of list) {
    const rel = (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name;
    const parts = rel.split('/').filter(Boolean);
    if (parts.length > 0 && rootName === DEFAULT_GAME_FOLDER) {
      rootName = parts[0];
    }
    const inner = parts.length > 1 ? parts.slice(1).join('/') : rel;
    byPath.set(inner.toLowerCase(), f);
  }

  const candidateSubpaths = ['', 'game_root', 'juego'];
  let dataRootSubpath = '';
  let xexFile: File | undefined;

  for (const sub of candidateSubpaths) {
    const target = sub ? `${sub}/default.xex` : 'default.xex';
    const hit = byPath.get(target);
    if (hit) {
      dataRootSubpath = sub;
      xexFile = hit;
      break;
    }
  }

  const missingArchives: string[] = [];
  const looseArchives: string[] = [];
  let foundCount = 0;

  for (const name of NEEDED_ARCHIVES) {
    const key = dataRootSubpath ? `${dataRootSubpath}/${name}` : name;
    if (byPath.has(key.toLowerCase())) {
      foundCount++;
      looseArchives.push(name.toLowerCase());
    } else {
      missingArchives.push(name);
    }
  }

  const modsMap = new Map<string, { files: number; bytes: number; archives: string[] }>();
  for (const [lowerPath, f] of byPath.entries()) {
    const match = lowerPath.match(/^mods\/([^/]+)\/([^/]+\.cpk)$/);
    if (match) {
      const modFolder = f.webkitRelativePath
        ? f.webkitRelativePath.split('/').slice(-2, -1)[0] || match[1]
        : match[1];
      const existing = modsMap.get(modFolder) ?? { files: 0, bytes: 0, archives: [] };
      existing.files += 1;
      existing.bytes += f.size;
      existing.archives.push(match[2]);
      modsMap.set(modFolder, existing);
    } else if (/^mods\/([^/]+\.cpk)$/.test(lowerPath)) {
      looseArchives.push(lowerPath.split('/').pop()!);
    }
  }

  const mods: ModInfo[] = Array.from(modsMap.entries())
    .map(([name, info]) => ({ name, ...info }))
    .sort((a, b) => a.name.localeCompare(b.name));

  return {
    folderName: rootName,
    dataRootSubpath,
    hasXex: Boolean(xexFile),
    xexSize: xexFile?.size ?? 0,
    missingArchives,
    modsFolderName: `${rootName}/mods`,
    mods,
    looseArchives,
    foundCount,
  };
}

export function scanModsFileList(files: FileList | File[]): { folderName: string; mods: ModInfo[]; looseArchives: string[] } {
  const list = Array.from(files);
  let folderName = 'mods';
  const modsMap = new Map<string, { files: number; bytes: number; archives: string[] }>();
  const looseArchives: string[] = [];

  for (const f of list) {
    const rel = (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name;
    const parts = rel.split('/').filter(Boolean);
    if (parts.length > 0 && folderName === 'mods') {
      folderName = parts[0];
    }
    if (!f.name.toLowerCase().endsWith('.cpk')) continue;

    if (parts.length === 2) {
      looseArchives.push(f.name.toLowerCase());
    } else if (parts.length >= 3) {
      const modName = parts[1];
      const existing = modsMap.get(modName) ?? { files: 0, bytes: 0, archives: [] };
      existing.files += 1;
      existing.bytes += f.size;
      existing.archives.push(f.name.toLowerCase());
      modsMap.set(modName, existing);
    }
  }

  const mods: ModInfo[] = Array.from(modsMap.entries())
    .map(([name, info]) => ({ name, ...info }))
    .sort((a, b) => a.name.localeCompare(b.name));

  return { folderName, mods, looseArchives };
}

export function getFolderProblem(scan: ScannedGameFolder | null, lang: UiLang = 'es'): string | null {
  const t = getStrings(lang);
  if (!scan) {
    return t.folderMissingPrompt;
  }
  if (!scan.hasXex) {
    return t.folderNoXex(scan.folderName);
  }
  if (scan.xexSize !== XEX_SIZE) {
    return t.folderWrongXex(scan.xexSize, XEX_SIZE);
  }
  if (scan.missingArchives.length > 0) {
    const shown = scan.missingArchives.slice(0, 4).join(', ');
    const extra = Math.max(0, scan.missingArchives.length - 4);
    return t.folderMissingFiles(shown, extra);
  }
  return null;
}

export function hasArchive(
  scan: ScannedGameFolder | null,
  modsOff: Set<string>,
  archiveName: string,
  patchesEnabled = true,
): boolean {
  if (!scan) return false;
  const target = archiveName.toLowerCase();
  if (!patchesEnabled) {
    return NEEDED_ARCHIVES.includes(target) && scan.looseArchives.includes(target);
  }
  if (scan.looseArchives.includes(target)) return true;
  for (const m of scan.mods) {
    if (!modsOff.has(m.name) && m.archives.includes(target)) return true;
  }
  return false;
}

export function hasPatch105(mods: ModInfo[], looseArchives: string[]): boolean {
  for (const m of mods) {
    const low = m.name.toLowerCase();
    if (low.includes('1.05') || low.includes('105') || low.includes('dt80')) return true;
    if (m.archives.some((a) => a.toLowerCase().startsWith('dt80') || a.toLowerCase().includes('1.05'))) {
      return true;
    }
  }
  return looseArchives.some((a) => {
    const low = a.toLowerCase();
    return low.startsWith('dt80') || low.includes('1.05');
  });
}

const MODS_OFF_KEY = 'pes18_mods_off';
const PATCHES_ENABLED_KEY = 'pes18_patches_enabled';

export function loadModsOff(): Set<string> {
  try {
    const raw = localStorage.getItem(MODS_OFF_KEY);
    return new Set<string>(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    return new Set<string>();
  }
}

export function saveModsOff(set: Set<string>): void {
  try {
    localStorage.setItem(MODS_OFF_KEY, JSON.stringify(Array.from(set)));
  } catch {
    // ignore
  }
}

export function loadPatchesEnabled(): boolean {
  try {
    const raw = localStorage.getItem(PATCHES_ENABLED_KEY);
    return raw === null ? true : raw !== 'false';
  } catch {
    return true;
  }
}

export function savePatchesEnabled(on: boolean): void {
  try {
    localStorage.setItem(PATCHES_ENABLED_KEY, on ? 'true' : 'false');
  } catch {
    // ignore
  }
}
