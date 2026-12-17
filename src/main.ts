import './index.css';
import {
  ALL_DOCS,
  CAPSTONE_MODULE,
  HERO_IMAGE,
  MODULES,
  TRACKS,
  buildFullHandbookMarkdown,
  getDocById,
  type ModuleEntry,
  type TrackId,
} from './curriculum';
import {renderMarkdown, type TocItem} from './markdown';

interface EmailRecord {
  primaryEmail: string;
  optionalEmail: string;
  savedAt: string;
}

interface AppState {
  route: string; // 'curriculum' | 'reference' | module id ('module-01'..'module-10' | 'capstone')
  activeTrack: 'all' | TrackId;
  readerMode: 'rendered' | 'markdown';
  completedIds: Set<string>;
  checkedItems: Set<string>;
  lastVisitedDoc: string;
  fontSizePx: number;
  dark: boolean;
  searchOpen: boolean;
  searchQuery: string;
  mobileNavOpen: boolean;
  emailRecord: EmailRecord | null;
  editingEmail: boolean;
  emailError: string | null;
}

const STORAGE_KEYS = {
  completed: 'fde_completed_modules_v1',
  checklists: 'fde_checklists_v1',
  lastDoc: 'fde_last_doc_v1',
  fontSize: 'fde_font_size_v1',
  theme: 'fde_theme',
  emails: 'fde_completion_emails_v1',
};

function loadEmailRecord(): EmailRecord | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.emails);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<EmailRecord>;
    if (typeof parsed.primaryEmail === 'string' && parsed.primaryEmail.trim()) {
      return {
        primaryEmail: parsed.primaryEmail.trim(),
        optionalEmail: typeof parsed.optionalEmail === 'string' ? parsed.optionalEmail.trim() : '',
        savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : new Date().toISOString(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

function saveEmailRecord(record: EmailRecord | null): void {
  try {
    if (!record) {
      localStorage.removeItem(STORAGE_KEYS.emails);
    } else {
      localStorage.setItem(STORAGE_KEYS.emails, JSON.stringify(record));
    }
  } catch {
    // ignore storage quota errors
  }
}

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function loadSet(key: string): Set<string> {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? new Set(arr.filter((v): v is string => typeof v === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

function saveSet(key: string, set: Set<string>): void {
  try {
    localStorage.setItem(key, JSON.stringify([...set]));
  } catch {
    // ignore storage quota errors
  }
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function parseRouteFromHash(): {route: string; anchor: string | null} {
  const hash = window.location.hash.replace(/^#/, '');
  if (!hash || hash === 'curriculum' || hash === 'modules') {
    return {route: 'curriculum', anchor: hash === 'modules' ? 'modules-section' : null};
  }
  const [page, anchor] = hash.split('/');
  if (page === 'reference') return {route: 'reference', anchor: anchor || null};
  if (getDocById(page)) return {route: page, anchor: anchor || null};
  return {route: 'curriculum', anchor: null};
}

const initialRoute = parseRouteFromHash();

const savedEmails = loadEmailRecord();

const state: AppState = {
  route: initialRoute.route,
  activeTrack: 'all',
  readerMode: 'rendered',
  completedIds: loadSet(STORAGE_KEYS.completed),
  checkedItems: loadSet(STORAGE_KEYS.checklists),
  lastVisitedDoc: localStorage.getItem(STORAGE_KEYS.lastDoc) || 'module-01',
  fontSizePx: Number(localStorage.getItem(STORAGE_KEYS.fontSize)) || 16,
  dark: document.documentElement.classList.contains('dark'),
  searchOpen: false,
  searchQuery: '',
  mobileNavOpen: false,
  emailRecord: savedEmails,
  editingEmail: !savedEmails,
  emailError: null,
};

let currentToc: TocItem[] = [];
let scrollCleanup: (() => void) | null = null;

function applyTheme(): void {
  document.documentElement.classList.toggle('dark', state.dark);
  try {
    localStorage.setItem(STORAGE_KEYS.theme, state.dark ? 'dark' : 'light');
  } catch {
    // ignore
  }
}

function applyFontSize(): void {
  document.documentElement.style.setProperty('--reader-font-size', `${state.fontSizePx}px`);
  try {
    localStorage.setItem(STORAGE_KEYS.fontSize, String(state.fontSizePx));
  } catch {
    // ignore
  }
}

function downloadFile(filename: string, content: string): void {
  const blob = new Blob([content], {type: 'text/markdown;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return ok;
  }
}

function navigateTo(route: string, anchor?: string | null): void {
  state.mobileNavOpen = false;
  state.searchOpen = false;
  if (getDocById(route)) {
    state.lastVisitedDoc = route;
    try {
      localStorage.setItem(STORAGE_KEYS.lastDoc, route);
    } catch {
      // ignore
    }
  }
  const targetHash = anchor ? `#${route}/${anchor}` : `#${route}`;
  if (window.location.hash !== targetHash) {
    window.location.hash = targetHash;
  } else {
    state.route = route;
    renderApp(anchor);
  }
}

function renderHeader(): string {
  const activeNav =
    state.route === 'curriculum'
      ? 'curriculum'
      : state.route === 'capstone'
        ? 'capstone'
        : state.route === 'reference'
          ? 'reference'
          : 'modules';

  const continueDoc = getDocById(state.lastVisitedDoc) || MODULES[0];
  const ctaLabel =
    state.completedIds.size > 0 || state.lastVisitedDoc !== 'module-01'
      ? `Continue ${continueDoc.numberLabel === 'CAP' ? 'Capstone' : `Module ${continueDoc.numberLabel}`}`
      : 'Start Module 01';

  const navLinkClass = (key: string) =>
    `text-sm font-medium whitespace-nowrap shrink-0 transition-colors pb-0.5 ${
      activeNav === key
        ? 'text-slate-950 dark:text-white border-b border-blue-700 dark:border-blue-400'
        : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
    }`;

  return `
    <header class="sticky top-0 z-40 bg-white/95 dark:bg-[#0B1120]/95 backdrop-blur border-b border-slate-200 dark:border-slate-800">
      <div class="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        <a href="#curriculum" class="font-editorial text-lg font-semibold tracking-tight text-slate-950 dark:text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700">
          FDE Field Guide
        </a>

        <nav aria-label="Primary" class="hidden md:flex items-center gap-7">
          <a href="#curriculum" class="${navLinkClass('curriculum')}">Curriculum</a>
          <a href="#module-01" class="${navLinkClass('modules')}">Modules</a>
          <a href="#capstone" class="${navLinkClass('capstone')}">Capstone</a>
          <a href="#reference" class="${navLinkClass('reference')}">Reference</a>
        </nav>

        <div class="flex items-center gap-3 shrink-0">
          <a href="#${continueDoc.id}" class="inline-flex items-center justify-center px-4 py-2 text-xs sm:text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700">
            ${escapeHtml(ctaLabel)}
          </a>
        </div>
      </div>
      ${
        getDocById(state.route)
          ? '<div class="h-0.5 w-full bg-slate-100 dark:bg-slate-800 overflow-hidden"><div id="reading-progress-bar" class="h-full w-full bg-blue-700 dark:bg-blue-400"></div></div>'
          : ''
      }
    </header>
  `;
}

function renderResilientImage(src: string, alt: string, caption: string, extraClass = ''): string {
  return `
    <div class="relative overflow-hidden bg-slate-100 dark:bg-slate-900 ${extraClass}">
      <img
        src="${src}"
        alt="${escapeHtml(alt)}"
        referrerpolicy="no-referrer"
        loading="lazy"
        class="w-full h-full object-cover transition-opacity duration-300"
        onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';"
      />
      <div style="display:none" class="absolute inset-0 flex-col items-center justify-center p-6 text-center bg-slate-100 dark:bg-slate-900 text-slate-500 dark:text-slate-400">
        <svg class="w-8 h-8 mb-2 opacity-60" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <path d="M3 15l5-5 4 4 3-3 6 6" />
        </svg>
        <span class="text-xs font-medium">${escapeHtml(caption)}</span>
      </div>
    </div>
  `;
}

function renderOverview(): string {
  const completedCount = MODULES.filter((m) => state.completedIds.has(m.id)).length;
  const completedHours = MODULES.reduce((sum, m) => sum + (state.completedIds.has(m.id) ? m.hours || 0 : 0), 0);
  const filteredModules =
    state.activeTrack === 'all' ? MODULES : MODULES.filter((m) => m.track === state.activeTrack);

  return `
    <main class="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
      <!-- Editorial Hero (2-column balanced stretch) -->
      <section class="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch pb-10 border-b border-slate-200 dark:border-slate-800">
        <div class="lg:col-span-7 flex flex-col justify-between py-1">
          <div>
            <p class="text-xs font-medium text-slate-500 dark:text-slate-400 mb-4">
              Forward Deployed Engineer · Common Add-on Curriculum · Complete Reading Edition
            </p>
            <h1 class="font-editorial text-4xl sm:text-5xl lg:text-[3.35rem] font-semibold tracking-tight text-slate-950 dark:text-white leading-[1.08] max-w-2xl">
              The complete technical handbook for Forward Deployed Engineers.
            </h1>
            <p class="mt-5 text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
              Ten structured, field-ready chapters covering customer discovery, resilient Python integrations, enterprise data pipelines, SSO security, private cloud VPCs, permission-aware RAG, AI agents with MCP, evaluation CI, compliance, and PoC-to-production delivery.
            </p>
          </div>

          <div class="mt-8 flex flex-wrap items-center gap-3">
            <a href="#module-01" class="inline-flex items-center justify-center px-5 py-2.5 text-sm font-medium text-white bg-slate-950 hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0">
              Begin Reading — Module 01
            </a>
            <button type="button" data-action="open-search" class="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0">
              <svg class="w-4 h-4 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
              <span>Search All Modules</span>
              <span class="font-mono text-xs text-slate-400 ml-1">/</span>
            </button>
            <button type="button" data-action="download-all-md" class="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0">
              Download Full .md
            </button>
            <button type="button" data-action="toggle-theme" class="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0">
              ${state.dark ? 'Light Theme' : 'Dark Theme'}
            </button>
          </div>
        </div>

        <div class="lg:col-span-5">
          <figure class="h-full flex flex-col border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-white dark:bg-slate-900">
            ${renderResilientImage(
              HERO_IMAGE,
              'Editorial systems architecture blueprint unfolding across a studio drafting desk',
              'FDE Systems Architecture Blueprint',
              'aspect-[16/10] lg:aspect-auto lg:flex-1',
            )}
            <figcaption class="px-4 py-3 text-xs text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800">
              Edition 2026 · Markdown-native reader with 10 architecture diagrams and production code patterns.
            </figcaption>
          </figure>
        </div>
      </section>

      <!-- Full-Width 4-Column Curriculum Metrics Strip -->
      <section class="grid grid-cols-2 lg:grid-cols-4 gap-6 py-8 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div class="text-2xl sm:text-3xl font-semibold font-mono tabular-nums text-slate-950 dark:text-white">70 hrs</div>
          <div class="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">Live curriculum duration (Capstone separate)</div>
        </div>
        <div>
          <div class="text-2xl sm:text-3xl font-semibold font-mono tabular-nums text-slate-950 dark:text-white">10 Modules</div>
          <div class="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">97 core syllabus topics authored in depth</div>
        </div>
        <div>
          <div class="text-2xl sm:text-3xl font-semibold font-mono tabular-nums text-slate-950 dark:text-white">${completedCount} / 10</div>
          <div class="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">Chapters marked complete (${completedHours} hrs covered)</div>
        </div>
        <div>
          <div class="text-2xl sm:text-3xl font-semibold font-mono tabular-nums text-slate-950 dark:text-white">100% .md</div>
          <div class="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">Inspect raw Markdown or export any chapter</div>
        </div>
      </section>

      <!-- Modules Catalog -->
      <section id="modules-section" class="pt-12">
        <div class="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div>
            <h2 class="font-editorial text-2xl sm:text-3xl font-semibold text-slate-950 dark:text-white">
              Curriculum Modules
            </h2>
            <p class="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              Select any chapter to open the distraction-free Markdown reader, inspect architecture diagrams, and track readiness checklists.
            </p>
          </div>

          <!-- Interactive Track Filter Segmented Control -->
          <div class="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg self-start lg:self-auto" role="tablist" aria-label="Filter modules by track">
            ${TRACKS.map(
              (track) => `
              <button
                type="button"
                role="tab"
                aria-selected="${state.activeTrack === track.id}"
                data-filter-track="${track.id}"
                class="px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  state.activeTrack === track.id
                    ? 'bg-white dark:bg-slate-800 text-slate-950 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
                }"
              >
                ${escapeHtml(track.label)}
              </button>
            `,
            ).join('')}
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          ${filteredModules.map((mod) => renderModuleCard(mod)).join('')}
        </div>
      </section>

      <!-- Capstone Spotlight Row -->
      <section class="mt-14 pt-10 border-t border-slate-200 dark:border-slate-800">
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8">
          <div class="lg:col-span-8">
            <div class="text-xs font-medium text-blue-700 dark:text-blue-400 mb-2">
              Capstone Track · Separate from 70-Hour Live Core · End-to-End Synthesis
            </div>
            <h2 class="font-editorial text-2xl sm:text-3xl font-semibold text-slate-950 dark:text-white">
              ${escapeHtml(CAPSTONE_MODULE.title)}
            </h2>
            <p class="mt-3 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
              ${escapeHtml(CAPSTONE_MODULE.summary)}
            </p>
            <div class="mt-4 text-xs text-slate-500 dark:text-slate-400">
              ${CAPSTONE_MODULE.keyTopics.join(' · ')}
            </div>
          </div>
          <div class="lg:col-span-4 flex lg:justify-end">
            <a href="#capstone" class="inline-flex items-center justify-center px-5 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 rounded-lg transition-colors whitespace-nowrap shrink-0">
              Open Capstone Brief
            </a>
          </div>
        </div>
      </section>

      <!-- Master Hours & Syllabus Table -->
      <section class="mt-14 pt-10 border-t border-slate-200 dark:border-slate-800">
        <div class="mb-6">
          <h2 class="font-editorial text-2xl font-semibold text-slate-950 dark:text-white">
            70-Hour Program Schedule
          </h2>
          <p class="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Complete hour allocation across all ten modules plus the separate capstone deployment.
          </p>
        </div>

        <div class="overflow-x-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <table class="w-full text-left border-collapse text-sm">
            <thead>
              <tr class="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60">
                <th class="py-3.5 px-4 font-semibold text-slate-900 dark:text-slate-100 w-14">#</th>
                <th class="py-3.5 px-4 font-semibold text-slate-900 dark:text-slate-100">Module</th>
                <th class="py-3.5 px-4 font-semibold text-slate-900 dark:text-slate-100 hidden md:table-cell">Focus Track</th>
                <th class="py-3.5 px-4 font-semibold text-slate-900 dark:text-slate-100 text-right">Hours</th>
                <th class="py-3.5 px-4 font-semibold text-slate-900 dark:text-slate-100 text-right">Status</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              ${MODULES.map((m) => {
                const done = state.completedIds.has(m.id);
                return `
                  <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                    <td class="py-3.5 px-4 font-mono tabular-nums text-slate-500 dark:text-slate-400">${m.numberLabel}</td>
                    <td class="py-3.5 px-4">
                      <a href="#${m.id}" class="font-medium text-slate-950 dark:text-white hover:text-blue-700 dark:hover:text-blue-400 transition-colors">
                        ${escapeHtml(m.title)}
                      </a>
                    </td>
                    <td class="py-3.5 px-4 text-slate-500 dark:text-slate-400 hidden md:table-cell">${escapeHtml(m.trackLabel)}</td>
                    <td class="py-3.5 px-4 font-mono tabular-nums text-right text-slate-700 dark:text-slate-300">${m.hours}</td>
                    <td class="py-3.5 px-4 text-right text-xs font-medium ${done ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-400 dark:text-slate-500'}">
                      ${done ? 'Completed' : 'Unread'}
                    </td>
                  </tr>
                `;
              }).join('')}
              <tr class="bg-slate-50/70 dark:bg-slate-800/40 font-semibold">
                <td class="py-3.5 px-4"></td>
                <td class="py-3.5 px-4 text-slate-950 dark:text-white">Total Live Curriculum</td>
                <td class="py-3.5 px-4 hidden md:table-cell"></td>
                <td class="py-3.5 px-4 font-mono tabular-nums text-right text-slate-950 dark:text-white">70</td>
                <td class="py-3.5 px-4 text-right text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">${completedCount}/10</td>
              </tr>
              <tr>
                <td class="py-3.5 px-4 font-mono text-xs text-slate-500 dark:text-slate-400">CAP</td>
                <td class="py-3.5 px-4">
                  <a href="#capstone" class="font-medium text-blue-700 dark:text-blue-400 hover:underline">
                    ${escapeHtml(CAPSTONE_MODULE.title)}
                  </a>
                </td>
                <td class="py-3.5 px-4 text-slate-500 dark:text-slate-400 hidden md:table-cell">End-to-End Synthesis</td>
                <td class="py-3.5 px-4 font-mono text-right text-slate-600 dark:text-slate-400">Separate</td>
                <td class="py-3.5 px-4 text-right text-xs font-medium ${state.completedIds.has('capstone') ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-400 dark:text-slate-500'}">
                  ${state.completedIds.has('capstone') ? 'Completed' : 'Optional'}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- Completion Tracking & Email Collection -->
      <section id="completion-record" class="mt-14 pt-10 border-t border-slate-200 dark:border-slate-800">
        ${renderCompletionEmailCard('overview')}
      </section>
    </main>
  `;
}

function renderCompletionEmailCard(context: 'overview' | 'reader'): string {
  const completedCount = MODULES.filter((m) => state.completedIds.has(m.id)).length;
  const capstoneDone = state.completedIds.has('capstone');
  const record = state.emailRecord;
  const showForm = state.editingEmail || !record;

  const heading =
    context === 'overview'
      ? 'Completion Record & Email'
      : completedCount === MODULES.length
        ? 'All 10 Modules Completed — Save Your Email'
        : 'Save Your Completion Email';

  return `
    <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-slate-100 dark:border-slate-800">
        <div>
          <div class="text-xs font-medium text-slate-500 dark:text-slate-400">
            Progress Tracker · <span class="font-mono tabular-nums">${completedCount}/10</span> Modules${capstoneDone ? ' · Capstone Completed' : ''}
          </div>
          <h2 class="mt-1 font-editorial text-xl sm:text-2xl font-semibold text-slate-950 dark:text-white">
            ${escapeHtml(heading)}
          </h2>
        </div>
        ${
          record && !showForm
            ? `<span class="text-xs font-medium text-emerald-700 dark:text-emerald-400 whitespace-nowrap shrink-0">Saved locally</span>`
            : ''
        }
      </div>

      ${
        showForm
          ? `
            <form data-completion-email-form class="mt-5 space-y-4">
              <p class="text-sm text-slate-600 dark:text-slate-400">
                Enter your email address (and an optional secondary email) to keep alongside your module completion progress.
              </p>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label for="fde-primary-email-${context}" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Email address
                  </label>
                  <input
                    id="fde-primary-email-${context}"
                    name="primaryEmail"
                    type="email"
                    required
                    autocomplete="email"
                    value="${escapeHtml(record?.primaryEmail || '')}"
                    placeholder="you@company.com"
                    class="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-950 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-blue-700 dark:focus:border-blue-400"
                  />
                </div>
                <div>
                  <label for="fde-optional-email-${context}" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Optional email
                  </label>
                  <input
                    id="fde-optional-email-${context}"
                    name="optionalEmail"
                    type="email"
                    autocomplete="email"
                    value="${escapeHtml(record?.optionalEmail || '')}"
                    placeholder="alternate@domain.com (optional)"
                    class="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-950 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-blue-700 dark:focus:border-blue-400"
                  />
                </div>
              </div>

              ${
                state.emailError
                  ? `<p class="text-xs font-medium text-red-600 dark:text-red-400" role="alert">${escapeHtml(state.emailError)}</p>`
                  : ''
              }

              <div class="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="submit"
                  class="px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Save Email
                </button>
                ${
                  record
                    ? `<button type="button" data-action="cancel-edit-email" class="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0">Cancel</button>`
                    : ''
                }
              </div>
            </form>
          `
          : `
            <div class="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div class="space-y-1 text-sm">
                <div class="text-slate-700 dark:text-slate-200">
                  <span class="text-slate-500 dark:text-slate-400">Primary email:</span>
                  <span class="font-medium ml-1">${escapeHtml(record.primaryEmail)}</span>
                </div>
                ${
                  record.optionalEmail
                    ? `
                      <div class="text-slate-700 dark:text-slate-200">
                        <span class="text-slate-500 dark:text-slate-400">Optional email:</span>
                        <span class="font-medium ml-1">${escapeHtml(record.optionalEmail)}</span>
                      </div>
                    `
                    : ''
                }
              </div>
              <div class="flex items-center gap-2 shrink-0">
                <button type="button" data-action="edit-email" class="px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0">
                  Edit
                </button>
                <button type="button" data-action="clear-email" class="px-3.5 py-2 text-xs font-medium text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700 hover:text-red-600 dark:hover:text-red-400 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0">
                  Clear
                </button>
              </div>
            </div>
          `
      }
    </div>
  `;
}

function renderModuleCard(mod: ModuleEntry): string {
  const done = state.completedIds.has(mod.id);
  return `
    <article class="group flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 rounded-xl overflow-hidden transition-colors">
      <a href="#${mod.id}" class="block focus-visible:outline-2 focus-visible:outline-blue-700">
        ${renderResilientImage(mod.image, mod.imageAlt, mod.title, 'aspect-[16/9] border-b border-slate-100 dark:border-slate-800')}
      </a>
      <div class="p-6 flex flex-col flex-1">
        <div class="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span class="font-mono tabular-nums">Module ${mod.numberLabel} · ${mod.hoursLabel} · ${mod.readMinutes} min read</span>
          ${done ? '<span class="font-medium text-emerald-700 dark:text-emerald-400">Completed</span>' : ''}
        </div>
        <h3 class="mt-2.5 font-editorial text-xl font-semibold text-slate-950 dark:text-white leading-snug">
          <a href="#${mod.id}" class="group-hover:text-blue-700 dark:group-hover:text-blue-400 transition-colors">
            ${escapeHtml(mod.title)}
          </a>
        </h3>
        <p class="mt-2.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed flex-1">
          ${escapeHtml(mod.summary)}
        </p>
        <div class="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <span class="text-xs text-slate-500 dark:text-slate-400 truncate">${escapeHtml(mod.keyTopics.slice(0, 3).join(' · '))}</span>
          <a href="#${mod.id}" class="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:text-blue-900 dark:hover:text-blue-300 whitespace-nowrap shrink-0">
            Read Chapter →
          </a>
        </div>
      </div>
    </article>
  `;
}

function renderSidebarNav(currentId: string): string {
  const completedCount = MODULES.filter((m) => state.completedIds.has(m.id)).length;
  const pct = Math.round((completedCount / MODULES.length) * 100);

  return `
    <div class="space-y-5">
      <button type="button" data-action="open-search" class="w-full flex items-center justify-between gap-2 px-3 py-2 text-xs text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 rounded-lg transition-colors cursor-pointer">
        <span class="flex items-center gap-2">
          <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
          Search handbook…
        </span>
        <span class="font-mono text-[11px] text-slate-400">/</span>
      </button>

      <div>
        <div class="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1.5">
          <span>Reading Progress</span>
          <span class="font-mono tabular-nums">${completedCount}/10 (${pct}%)</span>
        </div>
        <div class="h-1.5 w-full bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
          <div class="h-full bg-blue-700 dark:bg-blue-400 transition-transform duration-200" style="width:${pct}%"></div>
        </div>
      </div>

      <nav aria-label="Chapters" class="space-y-1">
        ${ALL_DOCS.map((doc) => {
          const active = doc.id === currentId;
          const done = state.completedIds.has(doc.id);
          return `
            <a
              href="#${doc.id}"
              class="flex items-start justify-between gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                active
                  ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-800 dark:text-blue-200 font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-950 dark:hover:text-white'
              }"
            >
              <span class="flex items-baseline gap-2.5 min-w-0">
                <span class="font-mono text-xs tabular-nums shrink-0 ${active ? 'text-blue-700 dark:text-blue-400' : 'text-slate-400 dark:text-slate-500'}">${doc.numberLabel}</span>
                <span class="truncate">${escapeHtml(doc.shortTitle)}</span>
              </span>
              <span class="text-xs font-mono shrink-0 ${done ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-400 dark:text-slate-500'}" title="${done ? 'Completed' : doc.hoursLabel}">
                ${done ? '✓' : doc.hours !== null ? `${doc.hours}h` : '—'}
              </span>
            </a>
          `;
        }).join('')}
      </nav>
    </div>
  `;
}

function renderReader(doc: ModuleEntry): string {
  const rendered = renderMarkdown(doc.markdown, doc.id, state.checkedItems);
  currentToc = rendered.toc;

  const docIndex = ALL_DOCS.findIndex((d) => d.id === doc.id);
  const prevDoc = docIndex > 0 ? ALL_DOCS[docIndex - 1] : null;
  const nextDoc = docIndex < ALL_DOCS.length - 1 ? ALL_DOCS[docIndex + 1] : null;
  const isCompleted = state.completedIds.has(doc.id);

  const fullRawMarkdown = `# ${doc.id === 'capstone' ? doc.title : `Module ${Number(doc.numberLabel)}: ${doc.title} (${doc.hoursLabel})`}\n\n${doc.markdown}`;

  return `
    <div class="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10">
      <!-- Mobile Chapter Drawer Trigger -->
      <div class="lg:hidden flex items-center justify-between gap-3 mb-6 pb-4 border-b border-slate-200 dark:border-slate-800">
        <button type="button" data-action="toggle-mobile-nav" class="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg cursor-pointer whitespace-nowrap shrink-0">
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
          <span>All Chapters (${doc.numberLabel}/10)</span>
        </button>
        <button type="button" data-action="open-search" class="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg cursor-pointer whitespace-nowrap shrink-0">
          Search
        </button>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 xl:gap-12 items-start">
        <!-- Left Sticky Chapter Sidebar -->
        <aside class="hidden lg:block lg:col-span-3 xl:col-span-2 sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pr-2">
          ${renderSidebarNav(doc.id)}
        </aside>

        <!-- Center Editorial Reading Column -->
        <main class="lg:col-span-9 xl:col-span-7 min-w-0">
          <article class="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl px-5 sm:px-9 lg:px-11 py-8 sm:py-10">
            <!-- Chapter Kicker & Title -->
            <header class="pb-6 border-b border-slate-200 dark:border-slate-800">
              <div class="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                <a href="#curriculum" class="hover:text-slate-900 dark:hover:text-white transition-colors">Curriculum</a>
                <span aria-hidden="true">/</span>
                <span class="font-mono tabular-nums">${doc.id === 'capstone' ? 'Capstone' : `Module ${doc.numberLabel}`}</span>
                <span aria-hidden="true">·</span>
                <span class="tabular-nums">${escapeHtml(doc.hoursLabel)}</span>
                <span aria-hidden="true">·</span>
                <span>${escapeHtml(doc.trackLabel)}</span>
                <span aria-hidden="true">·</span>
                <span class="tabular-nums">${doc.readMinutes} min read</span>
              </div>

              <h1 class="mt-3 font-editorial text-3xl sm:text-4xl font-semibold tracking-tight text-slate-950 dark:text-white leading-tight">
                ${escapeHtml(doc.title)}
              </h1>
              <p class="mt-3 text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                ${escapeHtml(doc.summary)}
              </p>

              <!-- Reader Utility Toolbar -->
              <div id="reader-toolbar" class="mt-6 flex flex-wrap items-center justify-between gap-3 pt-5 border-t border-slate-100 dark:border-slate-800">
                <div class="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg">
                  <button
                    type="button"
                    data-reader-mode="rendered"
                    class="px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      state.readerMode === 'rendered'
                        ? 'bg-white dark:bg-slate-900 text-slate-950 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
                    }"
                  >
                    Reading View
                  </button>
                  <button
                    type="button"
                    data-reader-mode="markdown"
                    class="px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      state.readerMode === 'markdown'
                        ? 'bg-white dark:bg-slate-900 text-slate-950 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
                    }"
                  >
                    Markdown Source
                  </button>
                </div>

                <div class="flex flex-wrap items-center gap-2">
                  <button type="button" data-action="font-dec" aria-label="Decrease font size" class="px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0">A-</button>
                  <button type="button" data-action="font-inc" aria-label="Increase font size" class="px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0">A+</button>
                  <button type="button" data-action="toggle-theme" class="px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0">
                    ${state.dark ? 'Light' : 'Dark'}
                  </button>
                  <button type="button" data-action="copy-md" class="px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0">
                    Copy MD
                  </button>
                  <button type="button" data-action="download-md" class="px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0">
                    Export .md
                  </button>
                  <button type="button" data-action="print-doc" class="hidden sm:inline-flex px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0">
                    Print
                  </button>
                </div>
              </div>
            </header>

            <!-- Chapter Plate Illustration -->
            <figure class="my-7 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden bg-slate-50 dark:bg-slate-900">
              ${renderResilientImage(doc.image, doc.imageAlt, doc.imageCaption, 'aspect-[16/8.2]')}
              <figcaption class="px-4 py-2.5 text-xs text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800">
                ${escapeHtml(doc.imageCaption)}
              </figcaption>
            </figure>

            <!-- Rendered Markdown OR Raw Markdown View -->
            ${
              state.readerMode === 'rendered'
                ? `<div class="fde-prose max-w-[72ch]">${rendered.html}</div>`
                : `
                  <div class="mt-4">
                    <div class="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2">
                      <span class="font-mono">${doc.id}.md</span>
                      <span class="tabular-nums">${fullRawMarkdown.length.toLocaleString()} characters</span>
                    </div>
                    <pre class="p-5 rounded-lg bg-slate-950 text-slate-200 font-mono text-xs sm:text-sm leading-relaxed overflow-x-auto border border-slate-800 whitespace-pre-wrap">${escapeHtml(fullRawMarkdown)}</pre>
                  </div>
                `
            }

            <!-- Chapter Completion & Prev/Next Editorial Footer -->
            <footer id="module-footer-nav" class="mt-12 pt-8 border-t border-slate-200 dark:border-slate-800">
              <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-8 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <div class="text-sm font-semibold text-slate-950 dark:text-white">
                    ${isCompleted ? 'Chapter marked complete' : 'Finished reading this module?'}
                  </div>
                  <div class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Progress is saved locally in your browser across all 10 modules.
                  </div>
                </div>
                <button
                  type="button"
                  data-action="toggle-complete"
                  data-doc-id="${doc.id}"
                  class="px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isCompleted
                      ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
                      : 'bg-slate-950 hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200 text-white'
                  }"
                >
                  ${isCompleted ? 'Completed ✓ (Undo)' : 'Mark Module Complete'}
                </button>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-6">
                ${
                  prevDoc
                    ? `
                      <a href="#${prevDoc.id}" class="p-4 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-colors block">
                        <div class="text-xs text-slate-500 dark:text-slate-400">← Previous Chapter</div>
                        <div class="mt-1 text-sm font-semibold text-slate-950 dark:text-white">${prevDoc.numberLabel}. ${escapeHtml(prevDoc.shortTitle)}</div>
                      </a>
                    `
                    : '<div></div>'
                }
                ${
                  nextDoc
                    ? `
                      <a href="#${nextDoc.id}" class="p-4 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-colors block sm:text-right">
                        <div class="text-xs text-slate-500 dark:text-slate-400">Next Chapter →</div>
                        <div class="mt-1 text-sm font-semibold text-slate-950 dark:text-white">${nextDoc.numberLabel}. ${escapeHtml(nextDoc.shortTitle)}</div>
                      </a>
                    `
                    : `
                      <a href="#reference" class="p-4 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-colors block sm:text-right">
                        <div class="text-xs text-slate-500 dark:text-slate-400">Field Cheatsheets →</div>
                        <div class="mt-1 text-sm font-semibold text-slate-950 dark:text-white">Open Quick Reference Guide</div>
                      </a>
                    `
                }
              </div>

              ${
                doc.id === 'module-10' || doc.id === 'capstone' || MODULES.every((m) => state.completedIds.has(m.id))
                  ? `<div id="completion-record" class="mt-8 pt-8 border-t border-slate-100 dark:border-slate-800">${renderCompletionEmailCard('reader')}</div>`
                  : ''
              }
            </footer>
          </article>
        </main>

        <!-- Right Sticky On-This-Page TOC -->
        <aside class="hidden xl:block xl:col-span-3 sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pl-2">
          <div class="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-3">On This Page</div>
          <nav id="toc-nav" aria-label="On this page" class="space-y-1.5 border-l border-slate-200 dark:border-slate-800 pl-3.5">
            ${currentToc
              .map(
                (item) => `
                <a
                  href="#${doc.id}/${item.id}"
                  data-toc-id="${item.id}"
                  class="block text-xs leading-snug transition-colors ${
                    item.level === 3 ? 'pl-3 text-slate-500 dark:text-slate-500' : 'text-slate-600 dark:text-slate-400 font-medium'
                  } hover:text-blue-700 dark:hover:text-blue-400"
                >
                  ${escapeHtml(item.text)}
                </a>
              `,
              )
              .join('')}
          </nav>

          <div class="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800">
            <div class="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-2">Syllabus Coverage</div>
            <ul class="space-y-1.5 text-xs text-slate-500 dark:text-slate-400">
              ${doc.keyTopics.map((t) => `<li>· ${escapeHtml(t)}</li>`).join('')}
            </ul>
          </div>
        </aside>
      </div>
    </div>

    ${
      state.mobileNavOpen
        ? `
          <div id="mobile-drawer" class="fixed inset-0 z-50 lg:hidden flex">
            <div data-action="close-mobile-nav" class="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"></div>
            <div class="relative z-10 w-80 max-w-[85vw] bg-white dark:bg-[#0B1120] h-full p-5 overflow-y-auto border-r border-slate-200 dark:border-slate-800">
              <div class="flex items-center justify-between mb-5 pb-3 border-b border-slate-200 dark:border-slate-800">
                <span class="font-editorial font-semibold text-slate-950 dark:text-white">Chapters</span>
                <button type="button" data-action="close-mobile-nav" class="px-2.5 py-1 text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer">Close</button>
              </div>
              ${renderSidebarNav(doc.id)}
            </div>
          </div>
        `
        : ''
    }
  `;
}

function renderReference(): string {
  return `
    <main class="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
      <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-slate-200 dark:border-slate-800">
        <div>
          <p class="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">FDE Field Guide · Quick Reference Sheets</p>
          <h1 class="font-editorial text-3xl sm:text-4xl font-semibold text-slate-950 dark:text-white">
            Enterprise Architecture Reference
          </h1>
          <p class="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-2xl">
            Side-by-side field decision tables distilled from all 10 modules for live discovery workshops, InfoSec reviews, and FDE system design interviews.
          </p>
        </div>
        <button type="button" data-action="download-all-md" class="px-4 py-2.5 text-sm font-medium text-white bg-slate-950 hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto">
          Export Complete Handbook (.md)
        </button>
      </div>

      <div class="space-y-12 mt-10">
        <!-- Cloud Equivalent Services -->
        <section>
          <h2 class="font-editorial text-2xl font-semibold text-slate-950 dark:text-white mb-4">1. Cloud-Agnostic Service Equivalents</h2>
          <div class="overflow-x-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
            <table class="w-full text-left text-sm border-collapse">
              <thead class="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th class="py-3 px-4 font-semibold">Layer</th>
                  <th class="py-3 px-4 font-semibold">AWS</th>
                  <th class="py-3 px-4 font-semibold">Microsoft Azure</th>
                  <th class="py-3 px-4 font-semibold">Google Cloud (GCP)</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 dark:divide-slate-800 text-slate-600 dark:text-slate-300">
                <tr><td class="py-3 px-4 font-medium text-slate-900 dark:text-white">Private Connectivity</td><td class="py-3 px-4">VPC + PrivateLink</td><td class="py-3 px-4">VNet + Private Link</td><td class="py-3 px-4">VPC + Private Service Connect</td></tr>
                <tr><td class="py-3 px-4 font-medium text-slate-900 dark:text-white">Managed Containers</td><td class="py-3 px-4">ECS Fargate</td><td class="py-3 px-4">Azure Container Apps</td><td class="py-3 px-4">Cloud Run</td></tr>
                <tr><td class="py-3 px-4 font-medium text-slate-900 dark:text-white">Postgres + Vectors</td><td class="py-3 px-4">RDS / Aurora + pgvector</td><td class="py-3 px-4">Azure Postgres Flexible</td><td class="py-3 px-4">Cloud SQL / AlloyDB</td></tr>
                <tr><td class="py-3 px-4 font-medium text-slate-900 dark:text-white">Managed LLM</td><td class="py-3 px-4">Amazon Bedrock</td><td class="py-3 px-4">Azure OpenAI / AI Foundry</td><td class="py-3 px-4">Vertex AI</td></tr>
                <tr><td class="py-3 px-4 font-medium text-slate-900 dark:text-white">Secrets Management</td><td class="py-3 px-4">AWS Secrets Manager</td><td class="py-3 px-4">Azure Key Vault</td><td class="py-3 px-4">Secret Manager</td></tr>
              </tbody>
            </table>
          </div>
        </section>

        <!-- Auth & Access Selector -->
        <section>
          <h2 class="font-editorial text-2xl font-semibold text-slate-950 dark:text-white mb-4">2. Enterprise Auth & Protocol Selector</h2>
          <div class="overflow-x-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
            <table class="w-full text-left text-sm border-collapse">
              <thead class="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th class="py-3 px-4 font-semibold">Scenario</th>
                  <th class="py-3 px-4 font-semibold">Recommended Standard</th>
                  <th class="py-3 px-4 font-semibold">Critical FDE Detail</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 dark:divide-slate-800 text-slate-600 dark:text-slate-300">
                <tr><td class="py-3 px-4 font-medium text-slate-900 dark:text-white">Human Web / SPA Login</td><td class="py-3 px-4 font-mono text-xs">OAuth 2.0 Auth Code + PKCE + OIDC</td><td class="py-3 px-4">Verify JWT signature via IdP JWKS; never use Implicit flow</td></tr>
                <tr><td class="py-3 px-4 font-medium text-slate-900 dark:text-white">Legacy Enterprise SSO</td><td class="py-3 px-4 font-mono text-xs">SAML 2.0</td><td class="py-3 px-4">Track X.509 certificate expiration dates in runbook</td></tr>
                <tr><td class="py-3 px-4 font-medium text-slate-900 dark:text-white">Automated Offboarding</td><td class="py-3 px-4 font-mono text-xs">SCIM 2.0</td><td class="py-3 px-4">Syncs HR termination & group removals immediately</td></tr>
                <tr><td class="py-3 px-4 font-medium text-slate-900 dark:text-white">Scheduled Pipeline / MCP</td><td class="py-3 px-4 font-mono text-xs">OAuth Client Credentials / mTLS</td><td class="py-3 px-4">Short-lived tokens scoped to least-privilege actions</td></tr>
              </tbody>
            </table>
          </div>
        </section>

        <!-- AI Architecture Decision Matrix -->
        <section>
          <h2 class="font-editorial text-2xl font-semibold text-slate-950 dark:text-white mb-4">3. AI Pattern Decision Matrix</h2>
          <div class="overflow-x-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
            <table class="w-full text-left text-sm border-collapse">
              <thead class="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th class="py-3 px-4 font-semibold">Pattern</th>
                  <th class="py-3 px-4 font-semibold">Use When</th>
                  <th class="py-3 px-4 font-semibold">Avoid When</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 dark:divide-slate-800 text-slate-600 dark:text-slate-300">
                <tr><td class="py-3 px-4 font-medium text-slate-900 dark:text-white">Deterministic SQL / Rules</td><td class="py-3 px-4">Exact financial math, SLA timers, known schemas</td><td class="py-3 px-4">Unstructured PDF reasoning or free-text synthesis</td></tr>
                <tr><td class="py-3 px-4 font-medium text-slate-900 dark:text-white">Enterprise RAG (Hybrid + ACL)</td><td class="py-3 px-4">Frequently changing SOPs, contracts, tickets needing citations</td><td class="py-3 px-4">Aggregating 50,000 tabular database rows (use Text-to-SQL)</td></tr>
                <tr><td class="py-3 px-4 font-medium text-slate-900 dark:text-white">LangGraph + MCP + HITL</td><td class="py-3 px-4">Multi-system diagnosis & guarded enterprise write actions</td><td class="py-3 px-4">Steps are completely fixed ahead of time (use workflow)</td></tr>
                <tr><td class="py-3 px-4 font-medium text-slate-900 dark:text-white">Fine-Tuning</td><td class="py-3 px-4">Strict domain format/latency at scale with thousands of labels</td><td class="py-3 px-4">Injecting fresh company knowledge (belongs in RAG)</td></tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  `;
}

function searchHandbook(query: string): Array<{doc: ModuleEntry; snippet: string; headingId: string | null; headingText: string | null}> {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const results: Array<{doc: ModuleEntry; snippet: string; headingId: string | null; headingText: string | null}> = [];

  for (const doc of ALL_DOCS) {
    const lines = doc.markdown.split('\n');
    let currentHeadingText: string | null = null;
    let currentHeadingId: string | null = null;
    let docMatches = 0;

    if (doc.title.toLowerCase().includes(q) || doc.summary.toLowerCase().includes(q)) {
      results.push({doc, snippet: doc.summary, headingId: null, headingText: null});
      docMatches++;
    }

    for (const rawLine of lines) {
      const trimmed = rawLine.trim();
      const h = trimmed.match(/^#{2,3}\s+(.+)$/);
      if (h) {
        currentHeadingText = h[1].replace(/[`*]/g, '');
        currentHeadingId = currentHeadingText
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '');
      }
      if (trimmed.toLowerCase().includes(q) && !trimmed.startsWith(':::diagram') && docMatches < 3) {
        const clean = trimmed.replace(/[#*`>|]/g, '').trim();
        if (clean.length > 10) {
          results.push({
            doc,
            snippet: clean.length > 155 ? `${clean.slice(0, 155)}…` : clean,
            headingId: currentHeadingId,
            headingText: currentHeadingText,
          });
          docMatches++;
        }
      }
    }
  }
  return results.slice(0, 18);
}

function renderSearchModal(): string {
  if (!state.searchOpen) return '';
  const results = searchHandbook(state.searchQuery);

  return `
    <div id="search-modal" class="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4" role="dialog" aria-modal="true" aria-label="Search handbook">
      <div data-action="close-search" class="fixed inset-0 bg-slate-950/55 backdrop-blur-xs"></div>
      <div class="relative z-10 w-full max-w-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl overflow-hidden">
        <div class="flex items-center gap-3 px-4 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <svg class="w-4 h-4 text-slate-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
          <input
            id="search-input"
            type="search"
            value="${escapeHtml(state.searchQuery)}"
            placeholder="Search across all 10 modules (e.g., PrivateLink, pgvector, MCP, SCIM, DPDP, dbt)…"
            class="w-full bg-transparent text-sm text-slate-950 dark:text-white placeholder:text-slate-400 focus:outline-none"
          />
          <button type="button" data-action="close-search" class="px-2 py-1 text-xs font-mono text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer">ESC</button>
        </div>

        <div id="search-results" class="max-h-[60vh] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
          ${renderSearchResultsList(results, state.searchQuery)}
        </div>
      </div>
    </div>
  `;
}

function renderSearchResultsList(
  results: Array<{doc: ModuleEntry; snippet: string; headingId: string | null; headingText: string | null}>,
  query: string,
): string {
  if (!query.trim()) {
    return `
      <div class="p-5 text-xs text-slate-500 dark:text-slate-400">
        <div class="font-medium text-slate-700 dark:text-slate-300 mb-2">Suggested topics</div>
        <div class="flex flex-wrap gap-2">
          ${['PrivateLink', 'pgvector', 'MCP', 'OAuth 2.0', 'LangGraph', 'promptfoo', 'DPDP', 'dbt'].map(
            (term) =>
              `<button type="button" data-quick-search="${term}" class="px-2.5 py-1.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer">${term}</button>`,
          ).join('')}
        </div>
      </div>
    `;
  }

  if (results.length === 0) {
    return `<div class="p-8 text-center text-sm text-slate-500 dark:text-slate-400">No matches found for "${escapeHtml(query)}".</div>`;
  }

  return results
    .map((r) => {
      const href = r.headingId ? `#${r.doc.id}/${r.headingId}` : `#${r.doc.id}`;
      return `
        <a href="${href}" data-search-jump class="block px-5 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors">
          <div class="text-xs text-blue-700 dark:text-blue-400 font-medium">
            ${r.doc.id === 'capstone' ? 'Capstone' : `Module ${r.doc.numberLabel}`} · ${escapeHtml(r.doc.shortTitle)}${r.headingText ? ` / ${escapeHtml(r.headingText)}` : ''}
          </div>
          <div class="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300 line-clamp-2">
            ${escapeHtml(r.snippet)}
          </div>
        </a>
      `;
    })
    .join('');
}

function renderFooter(): string {
  return `
    <footer class="mt-16 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120]">
      <div class="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
        <div>Forward Deployed Engineer (FDE): Common Add-on · 70-Hour Technical Handbook</div>
        <div class="flex flex-wrap items-center gap-5">
          <a href="#curriculum" class="hover:text-slate-900 dark:hover:text-white transition-colors">Curriculum</a>
          <a href="#module-01" class="hover:text-slate-900 dark:hover:text-white transition-colors">Modules</a>
          <a href="#capstone" class="hover:text-slate-900 dark:hover:text-white transition-colors">Capstone</a>
          <a href="#reference" class="hover:text-slate-900 dark:hover:text-white transition-colors">Quick Reference</a>
        </div>
      </div>
    </footer>
  `;
}

function setupScrollBehaviors(): void {
  if (scrollCleanup) {
    scrollCleanup();
    scrollCleanup = null;
  }

  const progressBar = document.getElementById('reading-progress-bar');
  const tocLinks = Array.from(document.querySelectorAll<HTMLAnchorElement>('#toc-nav a[data-toc-id]'));

  if (!progressBar && tocLinks.length === 0) return;

  const onScroll = () => {
    if (progressBar) {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
      progressBar.style.transform = `scaleX(${ratio})`;
    }

    if (tocLinks.length > 0) {
      let activeId: string | null = null;
      for (const item of currentToc) {
        const el = document.getElementById(item.id);
        if (el && el.getBoundingClientRect().top <= 130) {
          activeId = item.id;
        }
      }
      if (!activeId && currentToc.length > 0) activeId = currentToc[0].id;

      for (const link of tocLinks) {
        const isCurrent = link.dataset.tocId === activeId;
        link.classList.toggle('text-blue-700', isCurrent);
        link.classList.toggle('dark:text-blue-400', isCurrent);
        link.classList.toggle('font-semibold', isCurrent);
      }
    }
  };

  window.addEventListener('scroll', onScroll, {passive: true});
  onScroll();
  scrollCleanup = () => window.removeEventListener('scroll', onScroll);
}

function renderApp(scrollAnchor?: string | null): void {
  const root = document.getElementById('app');
  if (!root) return;

  const doc = getDocById(state.route);
  const bodyHtml =
    state.route === 'reference'
      ? renderReference()
      : doc
        ? renderReader(doc)
        : renderOverview();

  root.innerHTML = `${renderHeader()}${bodyHtml}${renderFooter()}${renderSearchModal()}`;

  setupScrollBehaviors();

  if (state.searchOpen) {
    const input = document.getElementById('search-input') as HTMLInputElement | null;
    if (input) {
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
    }
  } else if (scrollAnchor === '__preserve__') {
    // Keep current scroll position during inline form updates
  } else if (scrollAnchor) {
    requestAnimationFrame(() => {
      const target = document.getElementById(scrollAnchor);
      if (target) target.scrollIntoView({behavior: 'smooth', block: 'start'});
    });
  } else {
    window.scrollTo({top: 0, behavior: 'auto'});
  }
}

// Event Delegation — Single Lightweight Listener
document.addEventListener('click', async (event) => {
  const target = event.target as HTMLElement | null;
  if (!target) return;

  // Track filter button
  const filterBtn = target.closest<HTMLButtonElement>('[data-filter-track]');
  if (filterBtn) {
    state.activeTrack = (filterBtn.dataset.filterTrack as 'all' | TrackId) || 'all';
    renderApp('modules-section');
    return;
  }

  // Reader view / markdown source toggle
  const modeBtn = target.closest<HTMLButtonElement>('[data-reader-mode]');
  if (modeBtn) {
    state.readerMode = modeBtn.dataset.readerMode === 'markdown' ? 'markdown' : 'rendered';
    renderApp();
    return;
  }

  // Code block Copy button
  const copyCodeBtn = target.closest<HTMLButtonElement>('[data-copy-code]');
  if (copyCodeBtn) {
    const decoded = decodeURIComponent(copyCodeBtn.dataset.copyCode || '');
    await copyText(decoded);
    const original = copyCodeBtn.textContent;
    copyCodeBtn.textContent = 'Copied';
    setTimeout(() => {
      copyCodeBtn.textContent = original || 'Copy';
    }, 1500);
    return;
  }

  // Quick search term
  const quickSearch = target.closest<HTMLButtonElement>('[data-quick-search]');
  if (quickSearch) {
    state.searchQuery = quickSearch.dataset.quickSearch || '';
    const input = document.getElementById('search-input') as HTMLInputElement | null;
    const list = document.getElementById('search-results');
    if (input) input.value = state.searchQuery;
    if (list) list.innerHTML = renderSearchResultsList(searchHandbook(state.searchQuery), state.searchQuery);
    input?.focus();
    return;
  }

  // Search result link clicked
  if (target.closest('[data-search-jump]')) {
    state.searchOpen = false;
    return;
  }

  // Named actions
  const actionEl = target.closest<HTMLElement>('[data-action]');
  if (!actionEl) return;
  const action = actionEl.dataset.action;

  if (action === 'toggle-theme') {
    state.dark = !state.dark;
    applyTheme();
    renderApp();
  } else if (action === 'open-search') {
    state.searchOpen = true;
    renderApp();
  } else if (action === 'close-search') {
    state.searchOpen = false;
    renderApp();
  } else if (action === 'toggle-mobile-nav') {
    state.mobileNavOpen = !state.mobileNavOpen;
    renderApp();
  } else if (action === 'close-mobile-nav') {
    state.mobileNavOpen = false;
    renderApp();
  } else if (action === 'font-dec') {
    state.fontSizePx = Math.max(14, state.fontSizePx - 1);
    applyFontSize();
  } else if (action === 'font-inc') {
    state.fontSizePx = Math.min(20, state.fontSizePx + 1);
    applyFontSize();
  } else if (action === 'copy-md') {
    const doc = getDocById(state.route);
    if (doc) {
      const md = `# ${doc.title}\n\n${doc.markdown}`;
      await copyText(md);
      actionEl.textContent = 'Copied MD';
      setTimeout(() => {
        actionEl.textContent = 'Copy MD';
      }, 1500);
    }
  } else if (action === 'download-md') {
    const doc = getDocById(state.route);
    if (doc) {
      downloadFile(`fde-${doc.id}.md`, `# ${doc.title}\n\n${doc.markdown}`);
    }
  } else if (action === 'download-all-md') {
    downloadFile('fde-complete-handbook.md', buildFullHandbookMarkdown());
  } else if (action === 'print-doc') {
    window.print();
  } else if (action === 'toggle-complete') {
    const docId = actionEl.dataset.docId;
    if (docId) {
      if (state.completedIds.has(docId)) {
        state.completedIds.delete(docId);
      } else {
        state.completedIds.add(docId);
      }
      saveSet(STORAGE_KEYS.completed, state.completedIds);
      renderApp('__preserve__');
    }
  } else if (action === 'edit-email') {
    state.editingEmail = true;
    state.emailError = null;
    renderApp('__preserve__');
  } else if (action === 'cancel-edit-email') {
    state.editingEmail = false;
    state.emailError = null;
    renderApp('__preserve__');
  } else if (action === 'clear-email') {
    state.emailRecord = null;
    state.editingEmail = true;
    state.emailError = null;
    saveEmailRecord(null);
    renderApp('__preserve__');
  }
});

// Completion Email Form Submission
document.addEventListener('submit', (event) => {
  const form = event.target as HTMLFormElement | null;
  if (!form || !form.matches('[data-completion-email-form]')) return;
  event.preventDefault();

  const data = new FormData(form);
  const primaryEmail = String(data.get('primaryEmail') || '').trim();
  const optionalEmail = String(data.get('optionalEmail') || '').trim();

  if (!primaryEmail || !isValidEmail(primaryEmail)) {
    state.emailError = 'Please enter a valid primary email address.';
    renderApp('__preserve__');
    return;
  }

  if (optionalEmail && !isValidEmail(optionalEmail)) {
    state.emailError = 'Optional secondary email must be a valid email address or left blank.';
    renderApp('__preserve__');
    return;
  }

  const record: EmailRecord = {
    primaryEmail,
    optionalEmail,
    savedAt: new Date().toISOString(),
  };
  state.emailRecord = record;
  state.editingEmail = false;
  state.emailError = null;
  saveEmailRecord(record);
  renderApp('__preserve__');
});

// Checklist checkbox persistence
document.addEventListener('change', (event) => {
  const input = event.target as HTMLInputElement | null;
  if (!input || !input.dataset.checklistKey) return;
  const key = input.dataset.checklistKey;
  if (input.checked) {
    state.checkedItems.add(key);
  } else {
    state.checkedItems.delete(key);
  }
  saveSet(STORAGE_KEYS.checklists, state.checkedItems);
  const labelSpan = input.nextElementSibling;
  if (labelSpan) {
    labelSpan.classList.toggle('line-through', input.checked);
    labelSpan.classList.toggle('text-slate-400', input.checked);
    labelSpan.classList.toggle('dark:text-slate-500', input.checked);
  }
});

// Live search input filtering without re-rendering full page
document.addEventListener('input', (event) => {
  const input = event.target as HTMLInputElement | null;
  if (!input || input.id !== 'search-input') return;
  state.searchQuery = input.value;
  const resultsEl = document.getElementById('search-results');
  if (resultsEl) {
    resultsEl.innerHTML = renderSearchResultsList(searchHandbook(state.searchQuery), state.searchQuery);
  }
});

// Keyboard shortcuts ('/' or Cmd/Ctrl+K for search, Escape to close)
document.addEventListener('keydown', (event) => {
  const activeTag = (document.activeElement?.tagName || '').toLowerCase();
  const isTyping = activeTag === 'input' || activeTag === 'textarea';

  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    state.searchOpen = !state.searchOpen;
    renderApp();
    return;
  }

  if (event.key === '/' && !isTyping && !state.searchOpen) {
    event.preventDefault();
    state.searchOpen = true;
    renderApp();
    return;
  }

  if (event.key === 'Escape') {
    if (state.searchOpen || state.mobileNavOpen) {
      state.searchOpen = false;
      state.mobileNavOpen = false;
      renderApp();
    }
  }
});

// Hash Routing
window.addEventListener('hashchange', () => {
  const parsed = parseRouteFromHash();
  state.route = parsed.route;
  state.mobileNavOpen = false;
  state.searchOpen = false;
  if (getDocById(parsed.route)) {
    state.lastVisitedDoc = parsed.route;
    try {
      localStorage.setItem(STORAGE_KEYS.lastDoc, parsed.route);
    } catch {
      // ignore
    }
  }
  renderApp(parsed.anchor);
});

// Boot
applyTheme();
applyFontSize();
renderApp(initialRoute.anchor);
