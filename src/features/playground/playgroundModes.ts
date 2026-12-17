import type { PlaygroundMode, PlaygroundProject } from '../../lib/storage';
import { validateCssSyntax, validateHtmlSyntax } from '../../lib/validator/htmlSyntax';
import { validateSvelteSyntax } from '../../lib/validator/svelteRuntime';
import { validateSqlSyntax, type SqlCell, type SqlDatabaseSeed } from '../../lib/validator/sqlEngine';
import { PLAYGROUND_SQL_PARAMS, PLAYGROUND_SQL_SEED } from './playgroundSeed';
import { buildProjectFiles } from './projectExport';

export type PlaygroundTabKey = 'html' | 'css' | 'js';

export type PlaygroundEditorLanguage = 'html' | 'css' | 'js' | 'svelte' | 'sql';

export interface PlaygroundTabSpec {
  key: PlaygroundTabKey;
  label: string;
  language: PlaygroundEditorLanguage;
  activeClass: string;
  isSqlBadge?: boolean;
}

export interface PlaygroundPreviewConfig {
  html: string;
  css: string;
  js: string;
  isSvelte: boolean;
  sqlSeed?: SqlDatabaseSeed;
  sqlParams?: SqlCell[];
  defaultTitle: string;
  autoOpenConsole: boolean;
}

export interface PlaygroundModeSpec {
  mode: PlaygroundMode;
  label: string;
  groupHeading: string;
  badgeClass: string;
  defaultTab: PlaygroundTabKey;
  canFormat: boolean;
  showSqlHeaderBar: boolean;
  exportTooltip: string;
  tabs: readonly PlaygroundTabSpec[];
  validate: (project: PlaygroundProject) => string | null;
  buildPreviewProps: (project: PlaygroundProject) => PlaygroundPreviewConfig;
  buildExportFiles: (project: Pick<PlaygroundProject, 'title' | 'html' | 'css' | 'js'>) => Record<string, string>;
}

export const PLAYGROUND_MODE_ORDER: readonly PlaygroundMode[] = ['web', 'svelte', 'sql'];

export const PLAYGROUND_MODES: Record<PlaygroundMode, PlaygroundModeSpec> = {
  web: {
    mode: 'web',
    label: 'Web',
    groupHeading: 'Web (HTML / CSS / JS)',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
    defaultTab: 'html',
    canFormat: true,
    showSqlHeaderBar: false,
    exportTooltip: 'Download project as ZIP (index.html, styles.css, script.js)',
    tabs: [
      {
        key: 'html',
        label: 'HTML',
        language: 'html',
        activeClass: 'bg-[#E34F26] border-[#B83510] border-b-4 text-white'
      },
      {
        key: 'css',
        label: 'CSS',
        language: 'css',
        activeClass: 'bg-[#1572B6] border-[#0E5080] border-b-4 text-white'
      },
      {
        key: 'js',
        label: 'JS',
        language: 'js',
        activeClass: 'bg-[#F7DF1E] border-[#C9B50C] border-b-4 text-ink'
      }
    ],
    validate: (project) => validateHtmlSyntax(project.html || '') || validateCssSyntax(project.css || ''),
    buildPreviewProps: (project) => ({
      html: project.html,
      css: project.css,
      js: project.js,
      isSvelte: false,
      defaultTitle: project.title || 'playground.html',
      autoOpenConsole: true
    }),
    buildExportFiles: (project) => ({ ...buildProjectFiles(project) })
  },
  svelte: {
    mode: 'svelte',
    label: 'Svelte 5',
    groupHeading: 'Svelte 5 Runes',
    badgeClass: 'bg-orange-50 text-orange-800 border-orange-200',
    defaultTab: 'html',
    canFormat: true,
    showSqlHeaderBar: false,
    exportTooltip: 'Download App.svelte as ZIP',
    tabs: [
      {
        key: 'html',
        label: 'App.svelte',
        language: 'svelte',
        activeClass: 'bg-[#FF3E00] border-[#CC3200] border-b-4 text-white'
      },
      {
        key: 'css',
        label: 'CSS',
        language: 'css',
        activeClass: 'bg-[#1572B6] border-[#0E5080] border-b-4 text-white'
      }
    ],
    validate: (project) => validateSvelteSyntax(project.html || '') || validateCssSyntax(project.css || ''),
    buildPreviewProps: (project) => ({
      html: project.html,
      css: project.css,
      js: '',
      isSvelte: true,
      defaultTitle: project.title || 'App.svelte',
      autoOpenConsole: false
    }),
    buildExportFiles: (project) => {
      const entries: Array<[string, string]> = [['App.svelte', project.html || '']];

      if (project.css.trim()) {
        entries.push(['styles.css', project.css]);
      }

      return Object.fromEntries(entries);
    }
  },
  sql: {
    mode: 'sql',
    label: 'SQL',
    groupHeading: 'Offline SQL Sandbox',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    defaultTab: 'js',
    canFormat: false,
    showSqlHeaderBar: true,
    exportTooltip: 'Download query.sql and schema.json as ZIP',
    tabs: [
      {
        key: 'js',
        label: 'query.sql',
        language: 'sql',
        activeClass: 'bg-[#0284C7] border-[#0369A1] border-b-4 text-white',
        isSqlBadge: true
      }
    ],
    validate: (project) => validateSqlSyntax(project.js || ''),
    buildPreviewProps: (project) => ({
      html: '',
      css: '',
      js: project.js,
      isSvelte: false,
      sqlSeed: PLAYGROUND_SQL_SEED,
      sqlParams: PLAYGROUND_SQL_PARAMS,
      defaultTitle: project.title || 'query.sql',
      autoOpenConsole: false
    }),
    buildExportFiles: (project) => ({
      'query.sql': project.js || '',
      'schema.json': JSON.stringify(PLAYGROUND_SQL_SEED, null, 2) + '\n'
    })
  }
};

export function resolveActiveTabSpec(mode: PlaygroundMode, requestedTab: PlaygroundTabKey): PlaygroundTabSpec {
  const spec = PLAYGROUND_MODES[mode];

  return spec.tabs.find((tab) => tab.key === requestedTab) ?? spec.tabs[0];
}

export function buildPlaygroundExportFiles(
  project: Pick<PlaygroundProject, 'title' | 'mode' | 'html' | 'css' | 'js'>
): Record<string, string> {
  return PLAYGROUND_MODES[project.mode].buildExportFiles(project);
}
