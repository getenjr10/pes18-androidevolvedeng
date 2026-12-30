import { getStrings, type UiLang } from './i18n';
import { ALL_OPTIONS, getOptionValue, type PrefsMap } from './gameOptions';
import type { ModInfo } from './gameFiles';
import type { GpuProfile, GpuReport } from './gpuProfile';

export const GITHUB_ISSUES_URL = 'https://github.com/codepdbh/pes18-androidevolved/issues/new';
export const DEVELOPER_CHANNEL_URL = 'https://www.youtube.com/@daniel54bhp';
export const APP_VERSION = '0.1.1';

export interface IssueReport {
  url: string;
  body: string;
  fullText: string;
}

export function buildIssueReport(params: {
  prefs: PrefsMap;
  profile: GpuProfile;
  report: GpuReport | null;
  driverDescription: string;
  folderProblem: string | null;
  mods: ModInfo[];
  modsOff: Set<string>;
  what?: string;
  lang?: UiLang;
}): IssueReport {
  const { prefs, profile, report, driverDescription, folderProblem, mods, modsOff, what, lang = 'es' } = params;
  const t = getStrings(lang);

  const modsText = mods.length
    ? mods.map((m) => `${m.name}${modsOff.has(m.name) ? t.reportOffSuffix : ''};`).join(' ')
    : t.reportNone;

  const optionsText = ALL_OPTIONS.map((o) => `${o.key}=${getOptionValue(prefs, o.key)}`).join(' ');

  const summary = [
    `PES 2018 Android Evolved ${APP_VERSION} · Web (React/Vite)`,
    `Platform: ${navigator.platform || 'Web'}`,
    `Browser: ${navigator.userAgent}`,
    `GPU: ${profile.describe()}`,
    `Driver: ${driverDescription}`,
    `RAM: ${profile.ramMb} MB`,
    `Screen: ${window.innerWidth}x${window.innerHeight}`,
    `Game: ${folderProblem ?? t.reportComplete}`,
    `Mods: ${modsText}`,
    `Probe: ${report ? JSON.stringify(report) : t.gpuUnchecked}`,
    `Options: ${optionsText}`,
  ].join('\n');

  const title = `[Web] ${profile.name || t.browserLabel}${what ? `: ${what}` : ''}`;
  const body = `### ${t.reportWhatHappened}\n${what ?? ''}\n\n### ${t.reportWhatDoing}\n\n\n### ${t.reportDevice}\n${summary}\n\n### ${t.reportErrorLines}\n\`\`\`\n${t.reportNoErrors}\n\`\`\`\n`;

  const url = `${GITHUB_ISSUES_URL}?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;
  const fullText = `<details><summary>${t.reportFullLogSummary}</summary>\n\n\`\`\`\n${summary}\n\`\`\`\n</details>\n`;

  return { url, body, fullText };
}
