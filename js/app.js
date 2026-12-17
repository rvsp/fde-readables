(function (global) {
  'use strict';

  var C = global.FDE_CURRICULUM;
  var MD = global.FDE_MARKDOWN;
  var escapeHtml = MD.escapeHtml;
  var slugify = MD.slugify;
  var renderMarkdown = MD.renderMarkdown;

  var STORAGE_KEYS = {
    completed: 'fde_completed_modules_v1',
    checklists: 'fde_checklists_v1',
    lastDoc: 'fde_last_doc_v1',
    fontSize: 'fde_font_size_v1',
    theme: 'fde_theme',
    emails: 'fde_completion_emails_v1'
  };

  function storageGet(key) {
    try {
      return global.localStorage.getItem(key);
    } catch (_e) {
      return null;
    }
  }

  function storageSet(key, val) {
    try {
      global.localStorage.setItem(key, val);
    } catch (_e) {
      // ignore offline or quota restrictions
    }
  }

  function storageRemove(key) {
    try {
      global.localStorage.removeItem(key);
    } catch (_e) {
      // ignore
    }
  }

  function loadSet(key) {
    try {
      var raw = storageGet(key);
      if (!raw) return new Set();
      var arr = JSON.parse(raw);
      return Array.isArray(arr)
        ? new Set(arr.filter(function (v) { return typeof v === 'string'; }))
        : new Set();
    } catch (_e) {
      return new Set();
    }
  }

  function saveSet(key, set) {
    storageSet(key, JSON.stringify(Array.from(set)));
  }

  function loadEmailRecord() {
    try {
      var raw = storageGet(STORAGE_KEYS.emails);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (parsed && typeof parsed.primaryEmail === 'string' && parsed.primaryEmail.trim()) {
        return {
          primaryEmail: parsed.primaryEmail.trim(),
          optionalEmail: typeof parsed.optionalEmail === 'string' ? parsed.optionalEmail.trim() : '',
          savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : new Date().toISOString()
        };
      }
      return null;
    } catch (_e) {
      return null;
    }
  }

  function saveEmailRecord(record) {
    if (!record) {
      storageRemove(STORAGE_KEYS.emails);
    } else {
      storageSet(STORAGE_KEYS.emails, JSON.stringify(record));
    }
  }

  function isValidEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }

  function parseRouteFromHash() {
    var hash = global.location.hash.replace(/^#/, '');
    if (!hash || hash === 'curriculum' || hash === 'modules') {
      return { route: 'curriculum', anchor: hash === 'modules' ? 'modules-section' : null };
    }
    var parts = hash.split('/');
    var page = parts[0];
    var anchor = parts.slice(1).join('/') || null;
    if (page === 'reference') return { route: 'reference', anchor: anchor };
    if (C.getDocById(page)) return { route: page, anchor: anchor };
    return { route: 'curriculum', anchor: null };
  }

  var initialRoute = parseRouteFromHash();
  var savedEmails = loadEmailRecord();

  var state = {
    route: initialRoute.route,
    activeTrack: 'all',
    readerMode: 'rendered',
    completedIds: loadSet(STORAGE_KEYS.completed),
    checkedItems: loadSet(STORAGE_KEYS.checklists),
    lastVisitedDoc: storageGet(STORAGE_KEYS.lastDoc) || 'module-01',
    fontSizePx: Number(storageGet(STORAGE_KEYS.fontSize)) || 16,
    dark: document.documentElement.classList.contains('dark'),
    searchOpen: false,
    searchQuery: '',
    mobileNavOpen: false,
    emailRecord: savedEmails,
    editingEmail: !savedEmails,
    emailError: null
  };

  var currentToc = [];
  var scrollCleanup = null;

  function applyTheme() {
    document.documentElement.classList.toggle('dark', state.dark);
    storageSet(STORAGE_KEYS.theme, state.dark ? 'dark' : 'light');
  }

  function applyFontSize() {
    document.documentElement.style.setProperty('--reader-font-size', state.fontSizePx + 'px');
    storageSet(STORAGE_KEYS.fontSize, String(state.fontSizePx));
  }

  function downloadFile(filename, content) {
    var blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () {
        return fallbackCopy(text);
      });
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function fallbackCopy(text) {
    var area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    var ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (_e) {
      ok = false;
    }
    document.body.removeChild(area);
    return ok;
  }

  function renderGuviLogo(extraClass) {
    var cls = extraClass ? ' ' + extraClass : '';
    return (
      '<img src="assets/images/hcl-guvi-logo-light.webp" alt="HCL GUVI" class="logo-light' + cls + '" />' +
      '<img src="assets/images/hcl-guvi-logo-dark.webp" alt="HCL GUVI" class="logo-dark' + cls + '" />'
    );
  }

  function renderHeader() {
    var activeNav =
      state.route === 'curriculum'
        ? 'curriculum'
        : state.route === 'capstone'
          ? 'capstone'
          : state.route === 'reference'
            ? 'reference'
            : 'modules';

    var continueDoc = C.getDocById(state.lastVisitedDoc) || C.MODULES[0];
    var ctaLabel =
      state.completedIds.size > 0 || state.lastVisitedDoc !== 'module-01'
        ? 'Continue ' + (continueDoc.numberLabel === 'CAP' ? 'Capstone' : 'Module ' + continueDoc.numberLabel)
        : 'Start Module 01';

    function navClass(key) {
      return 'nav-link' + (activeNav === key ? ' is-active' : '');
    }

    var themeIcon = state.dark
      ? '<svg class="icon-svg-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>'
      : '<svg class="icon-svg-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';

    return (
      '<header class="site-header">' +
      '<div class="container header-inner">' +
      '<a href="#curriculum" class="brand">' +
      renderGuviLogo('brand-logo') +
      '<span class="brand-divider" aria-hidden="true"></span>' +
      '<span class="brand-text">FDE Readables</span>' +
      '</a>' +
      '<nav aria-label="Primary" class="primary-nav">' +
      '<a href="#curriculum" class="' + navClass('curriculum') + '">Curriculum</a>' +
      '<a href="#module-01" class="' + navClass('modules') + '">Modules</a>' +
      '<a href="#capstone" class="' + navClass('capstone') + '">Capstone</a>' +
      '<a href="#reference" class="' + navClass('reference') + '">Reference</a>' +
      '</nav>' +
      '<div class="header-actions">' +
      '<button type="button" data-action="toggle-theme" aria-label="Toggle color theme" class="btn btn-outline btn-sm">' +
      themeIcon +
      '<span class="theme-label">' + (state.dark ? 'Light' : 'Dark') + '</span>' +
      '</button>' +
      '<a href="#' + continueDoc.id + '" class="btn btn-primary btn-sm">' + escapeHtml(ctaLabel) + '</a>' +
      '</div>' +
      '</div>' +
      '<nav aria-label="Mobile navigation" class="mobile-subnav">' +
      '<a href="#curriculum" class="' + navClass('curriculum') + '">Curriculum</a>' +
      '<a href="#module-01" class="' + navClass('modules') + '">Modules</a>' +
      '<a href="#capstone" class="' + navClass('capstone') + '">Capstone</a>' +
      '<a href="#reference" class="' + navClass('reference') + '">Reference</a>' +
      '</nav>' +
      (C.getDocById(state.route)
        ? '<div class="progress-track"><div id="reading-progress-bar"></div></div>'
        : '') +
      '</header>'
    );
  }

  function renderResilientImage(src, alt, caption, extraClass) {
    return (
      '<div class="resilient-img-wrap ' + (extraClass || '') + '">' +
      '<img src="' + escapeHtml(src) + '" alt="' + escapeHtml(alt) + '" loading="lazy" ' +
      'onerror="this.style.display=\'none\'; this.nextElementSibling.style.display=\'flex\';" />' +
      '<div class="img-fallback">' +
      '<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">' +
      '<rect x="3" y="3" width="18" height="18" rx="2" />' +
      '<path d="M3 15l5-5 4 4 3-3 6 6" />' +
      '</svg>' +
      '<span>' + escapeHtml(caption) + '</span>' +
      '</div>' +
      '</div>'
    );
  }

  function renderModuleCard(mod) {
    var done = state.completedIds.has(mod.id);
    return (
      '<article class="module-card">' +
      '<a href="#' + mod.id + '">' +
      renderResilientImage(mod.image, mod.imageAlt, mod.title, 'card-media') +
      '</a>' +
      '<div class="card-body">' +
      '<div class="card-meta">' +
      '<span class="font-mono tabular-nums">Module ' + mod.numberLabel + ' &middot; ' + mod.readMinutes + ' min read</span>' +
      (done ? '<span class="status-done">Completed</span>' : '') +
      '</div>' +
      '<h3 class="card-title"><a href="#' + mod.id + '">' + escapeHtml(mod.title) + '</a></h3>' +
      '<p class="card-summary">' + escapeHtml(mod.summary) + '</p>' +
      '<div class="card-footer">' +
      '<span class="card-topics">' + escapeHtml(mod.keyTopics.slice(0, 3).join(' &middot; ')) + '</span>' +
      '<a href="#' + mod.id + '" class="card-cta">Read Chapter &rarr;</a>' +
      '</div>' +
      '</div>' +
      '</article>'
    );
  }

  function renderCompletionEmailCard(context) {
    var completedCount = C.MODULES.filter(function (m) { return state.completedIds.has(m.id); }).length;
    var capstoneDone = state.completedIds.has('capstone');
    var record = state.emailRecord;
    var showForm = state.editingEmail || !record;

    var heading =
      context === 'overview'
        ? 'Completion Record & Email'
        : completedCount === C.MODULES.length
          ? 'All 10 Modules Completed — Save Your Email'
          : 'Save Your Completion Email';

    var bodyHtml = showForm
      ? (
        '<form data-completion-email-form style="margin-top:1.1rem">' +
        '<p class="section-desc" style="margin-top:0">Enter your email address (and an optional secondary email) to keep alongside your local module completion progress.</p>' +
        '<div class="form-grid">' +
        '<div>' +
        '<label for="fde-primary-email-' + context + '" class="field-label">Email address</label>' +
        '<input id="fde-primary-email-' + context + '" name="primaryEmail" type="email" required autocomplete="email" ' +
        'value="' + escapeHtml(record ? record.primaryEmail : '') + '" placeholder="you@company.com" class="text-input" />' +
        '</div>' +
        '<div>' +
        '<label for="fde-optional-email-' + context + '" class="field-label">Optional email</label>' +
        '<input id="fde-optional-email-' + context + '" name="optionalEmail" type="email" autocomplete="email" ' +
        'value="' + escapeHtml(record ? record.optionalEmail : '') + '" placeholder="alternate@domain.com (optional)" class="text-input" />' +
        '</div>' +
        '</div>' +
        (state.emailError ? '<p class="error-text" role="alert">' + escapeHtml(state.emailError) + '</p>' : '') +
        '<div class="hero-actions" style="margin-top:1rem">' +
        '<button type="submit" class="btn btn-primary btn-sm">Save Email</button>' +
        (record ? '<button type="button" data-action="cancel-edit-email" class="btn btn-outline btn-sm">Cancel</button>' : '') +
        '</div>' +
        '</form>'
      )
      : (
        '<div class="email-summary-row">' +
        '<div style="font-size:0.88rem">' +
        '<div><span style="color:var(--text-subtle)">Primary email:</span> <strong>' + escapeHtml(record.primaryEmail) + '</strong></div>' +
        (record.optionalEmail
          ? '<div style="margin-top:0.25rem"><span style="color:var(--text-subtle)">Optional email:</span> <strong>' + escapeHtml(record.optionalEmail) + '</strong></div>'
          : '') +
        '</div>' +
        '<div class="toolbar-actions">' +
        '<button type="button" data-action="edit-email" class="btn btn-outline btn-sm">Edit</button>' +
        '<button type="button" data-action="clear-email" class="btn btn-danger-outline btn-sm">Clear</button>' +
        '</div>' +
        '</div>'
      );

    return (
      '<div class="surface-card">' +
      '<div class="card-header-row">' +
      '<div>' +
      '<div class="kicker" style="margin-bottom:0.2rem">Progress Tracker &middot; <span class="font-mono tabular-nums">' + completedCount + '/10</span> Modules' + (capstoneDone ? ' &middot; Capstone Completed' : '') + '</div>' +
      '<h2 class="section-heading" style="font-size:1.35rem">' + escapeHtml(heading) + '</h2>' +
      '</div>' +
      (record && !showForm ? '<span class="status-done" style="font-size:0.75rem">Saved locally</span>' : '') +
      '</div>' +
      bodyHtml +
      '</div>'
    );
  }

  function renderOverview() {
    var completedCount = C.MODULES.filter(function (m) { return state.completedIds.has(m.id); }).length;
    var filteredModules = state.activeTrack === 'all'
      ? C.MODULES
      : C.MODULES.filter(function (m) { return m.track === state.activeTrack; });

    return (
      '<main class="container page-main">' +
      '<section class="hero-grid">' +
      '<div class="hero-copy">' +
      '<div>' +
      '<p class="kicker">HCL GUVI &middot; Forward Deployed Engineer &middot; Common Add-on Curriculum</p>' +
      '<h1 class="hero-title">The complete technical handbook for Forward Deployed Engineers.</h1>' +
      '<p class="hero-subtitle">Ten structured, field-ready chapters covering customer discovery, resilient Python integrations, enterprise data pipelines, SSO security, private cloud VPCs, permission-aware RAG, AI agents with MCP, evaluation CI, compliance, and PoC-to-production delivery.</p>' +
      '</div>' +
      '<div class="hero-actions">' +
      '<a href="#module-01" class="btn btn-dark">Begin Reading &mdash; Module 01</a>' +
      '<button type="button" data-action="open-search" class="btn btn-outline">' +
      '<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>' +
      '<span>Search All Modules</span><span class="kbd-hint">/</span>' +
      '</button>' +
      '</div>' +
      '</div>' +
      '<div>' +
      '<figure class="hero-figure">' +
      renderResilientImage(
        C.HERO_IMAGE,
        'Editorial systems architecture blueprint unfolding across a studio drafting desk',
        'FDE Systems Architecture Blueprint',
        ''
      ) +
      '</figure>' +
      '</div>' +
      '</section>' +

      '<section id="modules-section" class="section-block">' +
      '<div class="catalog-header">' +
      '<div>' +
      '<h2 class="section-heading">Curriculum Modules</h2>' +
      '<p class="section-desc">Select any chapter to open the distraction-free Markdown reader, inspect architecture diagrams, and track readiness checklists.</p>' +
      '</div>' +
      '<div class="track-tabs" role="tablist" aria-label="Filter modules by track">' +
      C.TRACKS.map(function (track) {
        var active = state.activeTrack === track.id;
        return (
          '<button type="button" role="tab" aria-selected="' + active + '" data-filter-track="' + track.id + '" class="track-tab' + (active ? ' is-active' : '') + '">' +
          escapeHtml(track.label) +
          '</button>'
        );
      }).join('') +
      '</div>' +
      '</div>' +
      '<div class="module-grid">' +
      filteredModules.map(renderModuleCard).join('') +
      '</div>' +
      '</section>' +

      '<section class="section-bordered">' +
      '<div class="spotlight-card">' +
      '<div>' +
      '<div class="spotlight-kicker">Capstone Track &middot; End-to-End Synthesis</div>' +
      '<h2 class="section-heading">' + escapeHtml(C.CAPSTONE_MODULE.title) + '</h2>' +
      '<p class="section-desc" style="font-size:0.95rem;line-height:1.65;max-width:44rem">' + escapeHtml(C.CAPSTONE_MODULE.summary) + '</p>' +
      '<div class="spotlight-topics">' + escapeHtml(C.CAPSTONE_MODULE.keyTopics.join(' · ')) + '</div>' +
      '</div>' +
      '<div class="spotlight-action">' +
      '<a href="#capstone" class="btn btn-primary">Open Capstone Brief</a>' +
      '</div>' +
      '</div>' +
      '</section>' +

      '<section class="section-bordered">' +
      '<div style="margin-bottom:1.25rem">' +
      '<h2 class="section-heading">Program Curriculum Overview</h2>' +
      '<p class="section-desc">Complete roadmap across all ten modules plus the end-to-end capstone deployment.</p>' +
      '</div>' +
      '<div class="data-table-card">' +
      '<table class="data-table">' +
      '<thead><tr><th style="width:3.5rem">#</th><th>Module</th><th class="hide-sm">Focus Track</th><th class="text-right">Status</th></tr></thead>' +
      '<tbody>' +
      C.MODULES.map(function (m) {
        var done = state.completedIds.has(m.id);
        return (
          '<tr>' +
          '<td class="font-mono tabular-nums" style="color:var(--text-subtle)">' + m.numberLabel + '</td>' +
          '<td><a href="#' + m.id + '" style="font-weight:600;color:var(--text-primary)">' + escapeHtml(m.title) + '</a></td>' +
          '<td class="hide-sm" style="color:var(--text-subtle)">' + escapeHtml(m.trackLabel) + '</td>' +
          '<td class="text-right ' + (done ? 'status-done' : 'status-unread') + '" style="font-size:0.75rem">' + (done ? 'Completed' : 'Unread') + '</td>' +
          '</tr>'
        );
      }).join('') +
      '<tr class="row-total">' +
      '<td></td><td>Total Core Modules</td><td class="hide-sm"></td>' +
      '<td class="text-right font-mono tabular-nums" style="font-size:0.75rem">' + completedCount + '/10</td>' +
      '</tr>' +
      '<tr>' +
      '<td class="font-mono" style="font-size:0.75rem;color:var(--text-subtle)">CAP</td>' +
      '<td><a href="#capstone" style="font-weight:600;color:var(--accent-text)">' + escapeHtml(C.CAPSTONE_MODULE.title) + '</a></td>' +
      '<td class="hide-sm" style="color:var(--text-subtle)">End-to-End Synthesis</td>' +
      '<td class="text-right ' + (state.completedIds.has('capstone') ? 'status-done' : 'status-unread') + '" style="font-size:0.75rem">' + (state.completedIds.has('capstone') ? 'Completed' : 'Optional') + '</td>' +
      '</tr>' +
      '</tbody>' +
      '</table>' +
      '</div>' +
      '</section>' +

      '<section id="completion-record" class="section-bordered">' +
      renderCompletionEmailCard('overview') +
      '</section>' +
      '</main>'
    );
  }

  function renderSidebarNav(currentId) {
    var completedCount = C.MODULES.filter(function (m) { return state.completedIds.has(m.id); }).length;
    var pct = Math.round((completedCount / C.MODULES.length) * 100);

    return (
      '<div class="sidebar-stack">' +
      '<button type="button" data-action="open-search" class="search-trigger-btn">' +
      '<span style="display:flex;align-items:center;gap:0.45rem">' +
      '<svg class="icon-svg-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>' +
      '<span>Search handbook&hellip;</span>' +
      '</span>' +
      '<span class="kbd-hint">/</span>' +
      '</button>' +
      '<div>' +
      '<div class="progress-meta"><span>Reading Progress</span><span class="font-mono tabular-nums">' + completedCount + '/10 (' + pct + '%)</span></div>' +
      '<div class="progress-bar-bg"><div class="progress-bar-fill" style="width:' + pct + '%"></div></div>' +
      '</div>' +
      '<nav aria-label="Chapters" class="chapter-nav">' +
      C.ALL_DOCS.map(function (doc) {
        var active = doc.id === currentId;
        var done = state.completedIds.has(doc.id);
        return (
          '<a href="#' + doc.id + '" class="chapter-link' + (active ? ' is-active' : '') + '">' +
          '<span class="chapter-link-title">' +
          '<span class="font-mono tabular-nums" style="font-size:0.74rem;flex-shrink:0">' + doc.numberLabel + '</span>' +
          '<span>' + escapeHtml(doc.shortTitle) + '</span>' +
          '</span>' +
          '<span class="font-mono ' + (done ? 'status-done' : '') + '" style="font-size:0.74rem;flex-shrink:0">' +
          (done ? '&#10003;' : '') +
          '</span>' +
          '</a>'
        );
      }).join('') +
      '</nav>' +
      '</div>'
    );
  }

  function renderReader(doc) {
    var rendered = renderMarkdown(doc.markdown, doc.id, state.checkedItems);
    currentToc = rendered.toc;

    var docIndex = C.ALL_DOCS.findIndex(function (d) { return d.id === doc.id; });
    var prevDoc = docIndex > 0 ? C.ALL_DOCS[docIndex - 1] : null;
    var nextDoc = docIndex < C.ALL_DOCS.length - 1 ? C.ALL_DOCS[docIndex + 1] : null;
    var isCompleted = state.completedIds.has(doc.id);
    var fullRawMarkdown = '# ' + C.formatDocHeading(doc) + '\n\n' + doc.markdown;
    var mobileLabel = doc.id === 'capstone' ? 'All Chapters (Capstone)' : 'All Chapters (' + doc.numberLabel + '/10)';

    return (
      '<div class="container reader-shell">' +
      '<div class="mobile-bar">' +
      '<button type="button" data-action="toggle-mobile-nav" class="btn btn-outline btn-sm">' +
      '<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 6h16M4 12h16M4 18h16"/></svg>' +
      '<span>' + mobileLabel + '</span>' +
      '</button>' +
      '<button type="button" data-action="open-search" class="btn btn-outline btn-sm">Search</button>' +
      '</div>' +

      '<div class="reader-layout">' +
      '<aside class="sidebar-left">' + renderSidebarNav(doc.id) + '</aside>' +

      '<main style="min-width:0">' +
      '<article class="reader-article">' +
      '<header class="chapter-header">' +
      '<div class="breadcrumbs">' +
      '<a href="#curriculum">Curriculum</a>' +
      '<span aria-hidden="true">/</span>' +
      '<span class="font-mono tabular-nums">' + (doc.id === 'capstone' ? 'Capstone' : 'Module ' + doc.numberLabel) + '</span>' +
      '<span aria-hidden="true">&middot;</span>' +
      '<span>' + escapeHtml(doc.trackLabel) + '</span>' +
      '<span aria-hidden="true">&middot;</span>' +
      '<span class="tabular-nums">' + doc.readMinutes + ' min read</span>' +
      '</div>' +
      '<h1 class="chapter-title">' + escapeHtml(doc.title) + '</h1>' +
      '<p class="chapter-summary">' + escapeHtml(doc.summary) + '</p>' +

      '<div id="reader-toolbar">' +
      '<div class="segmented">' +
      '<button type="button" data-reader-mode="rendered" class="seg-btn' + (state.readerMode === 'rendered' ? ' is-active' : '') + '">Reading View</button>' +
      '<button type="button" data-reader-mode="markdown" class="seg-btn' + (state.readerMode === 'markdown' ? ' is-active' : '') + '">Markdown Source</button>' +
      '</div>' +
      '<div class="toolbar-actions">' +
      '<button type="button" data-action="font-dec" aria-label="Decrease font size" class="btn btn-outline btn-sm">A-</button>' +
      '<button type="button" data-action="font-inc" aria-label="Increase font size" class="btn btn-outline btn-sm">A+</button>' +
      '<button type="button" data-action="copy-md" class="btn btn-outline btn-sm">Copy MD</button>' +
      '<button type="button" data-action="download-md" class="btn btn-outline btn-sm">Export .md</button>' +
      '</div>' +
      '</div>' +
      '</header>' +

      '<figure class="chapter-plate">' +
      renderResilientImage(doc.image, doc.imageAlt, doc.imageCaption, '') +
      '<figcaption class="figure-caption">' + escapeHtml(doc.imageCaption) + '</figcaption>' +
      '</figure>' +

      (state.readerMode === 'rendered'
        ? '<div class="fde-prose">' + rendered.html + '</div>'
        : (
          '<div class="raw-md-box">' +
          '<div class="raw-md-meta"><span class="font-mono">' + doc.id + '.md</span><span class="tabular-nums">' + fullRawMarkdown.length.toLocaleString() + ' characters</span></div>' +
          '<pre class="raw-md-pre">' + escapeHtml(fullRawMarkdown) + '</pre>' +
          '</div>'
        )
      ) +

      '<footer id="module-footer-nav">' +
      '<div class="complete-row">' +
      '<div>' +
      '<div style="font-size:0.9rem;font-weight:600;color:var(--text-primary)">' + (isCompleted ? 'Chapter marked complete' : 'Finished reading this module?') + '</div>' +
      '<div style="font-size:0.78rem;color:var(--text-subtle);margin-top:0.2rem">Progress is saved locally in your browser across all 10 modules.</div>' +
      '</div>' +
      '<button type="button" data-action="toggle-complete" data-doc-id="' + doc.id + '" class="btn btn-sm ' + (isCompleted ? 'btn-success' : 'btn-dark') + '">' +
      (isCompleted ? 'Completed &#10003; (Undo)' : 'Mark Module Complete') +
      '</button>' +
      '</div>' +

      '<div class="prev-next-grid">' +
      (prevDoc
        ? '<a href="#' + prevDoc.id + '" class="pager-card"><div class="pager-kicker">&larr; Previous Chapter</div><div class="pager-title">' + prevDoc.numberLabel + '. ' + escapeHtml(prevDoc.shortTitle) + '</div></a>'
        : '<div class="pager-spacer"></div>') +
      (nextDoc
        ? '<a href="#' + nextDoc.id + '" class="pager-card pager-card-next"><div class="pager-kicker">Next Chapter &rarr;</div><div class="pager-title">' + nextDoc.numberLabel + '. ' + escapeHtml(nextDoc.shortTitle) + '</div></a>'
        : '<a href="#reference" class="pager-card pager-card-next"><div class="pager-kicker">Field Cheatsheets &rarr;</div><div class="pager-title">Open Quick Reference Guide</div></a>') +
      '</div>' +

      ((doc.id === 'module-10' || doc.id === 'capstone' || C.MODULES.every(function (m) { return state.completedIds.has(m.id); }))
        ? '<div id="completion-record" style="margin-top:2rem;padding-top:2rem;border-top:1px solid var(--border-subtle)">' + renderCompletionEmailCard('reader') + '</div>'
        : '') +
      '</footer>' +
      '</article>' +
      '</main>' +

      '<aside class="sidebar-right">' +
      '<div class="toc-heading">On This Page</div>' +
      '<nav id="toc-nav" aria-label="On this page" class="toc-list">' +
      currentToc.map(function (item) {
        return (
          '<a href="#' + doc.id + '/' + item.id + '" data-toc-id="' + item.id + '" class="toc-link' + (item.level === 3 ? ' is-sub' : '') + '">' +
          escapeHtml(item.text) +
          '</a>'
        );
      }).join('') +
      '</nav>' +
      '<div class="syllabus-box">' +
      '<div class="toc-heading">Syllabus Coverage</div>' +
      '<ul class="syllabus-list">' +
      doc.keyTopics.map(function (t) { return '<li>&middot; ' + escapeHtml(t) + '</li>'; }).join('') +
      '</ul>' +
      '</div>' +
      '</aside>' +
      '</div>' +
      '</div>' +

      (state.mobileNavOpen
        ? (
          '<div id="mobile-drawer" class="mobile-drawer">' +
          '<div data-action="close-mobile-nav" class="backdrop-scrim"></div>' +
          '<div class="drawer-panel">' +
          '<div class="drawer-header">' +
          '<span class="font-editorial" style="font-weight:600">Chapters</span>' +
          '<button type="button" data-action="close-mobile-nav" class="btn btn-outline btn-sm">Close</button>' +
          '</div>' +
          renderSidebarNav(doc.id) +
          '</div>' +
          '</div>'
        )
        : '')
    );
  }

  function renderReference() {
    return (
      '<main class="container-narrow page-main">' +
      '<div class="catalog-header" style="padding-bottom:2rem;border-bottom:1px solid var(--border)">' +
      '<div>' +
      '<p class="kicker" style="margin-bottom:0.4rem">FDE Readables &middot; Quick Reference Sheets</p>' +
      '<h1 class="hero-title" style="font-size:clamp(1.85rem,3.2vw,2.5rem)">Enterprise Architecture Reference</h1>' +
      '<p class="section-desc" style="font-size:0.96rem;max-width:42rem">Side-by-side field decision tables distilled from all 10 modules for live discovery workshops, InfoSec reviews, and FDE system design interviews.</p>' +
      '</div>' +
      '<button type="button" data-action="download-all-md" class="btn btn-dark">Export Complete Handbook (.md)</button>' +
      '</div>' +

      '<div style="display:flex;flex-direction:column;gap:2.75rem;margin-top:2.25rem">' +
      '<section>' +
      '<h2 class="section-heading" style="margin-bottom:1rem">1. Cloud-Agnostic Service Equivalents</h2>' +
      '<div class="data-table-card"><table class="data-table">' +
      '<thead><tr><th>Layer</th><th>AWS</th><th>Microsoft Azure</th><th>Google Cloud (GCP)</th></tr></thead>' +
      '<tbody>' +
      '<tr><td><strong>Private Connectivity</strong></td><td>VPC + PrivateLink</td><td>VNet + Private Link</td><td>VPC + Private Service Connect</td></tr>' +
      '<tr><td><strong>Managed Containers</strong></td><td>ECS Fargate</td><td>Azure Container Apps</td><td>Cloud Run</td></tr>' +
      '<tr><td><strong>Postgres + Vectors</strong></td><td>RDS / Aurora + pgvector</td><td>Azure Postgres Flexible</td><td>Cloud SQL / AlloyDB</td></tr>' +
      '<tr><td><strong>Managed LLM</strong></td><td>Amazon Bedrock</td><td>Azure OpenAI / AI Foundry</td><td>Vertex AI</td></tr>' +
      '<tr><td><strong>Secrets Management</strong></td><td>AWS Secrets Manager</td><td>Azure Key Vault</td><td>Secret Manager</td></tr>' +
      '</tbody></table></div>' +
      '</section>' +

      '<section>' +
      '<h2 class="section-heading" style="margin-bottom:1rem">2. Enterprise Auth &amp; Protocol Selector</h2>' +
      '<div class="data-table-card"><table class="data-table">' +
      '<thead><tr><th>Scenario</th><th>Recommended Standard</th><th>Critical FDE Detail</th></tr></thead>' +
      '<tbody>' +
      '<tr><td><strong>Human Web / SPA Login</strong></td><td class="font-mono" style="font-size:0.78rem">OAuth 2.0 Auth Code + PKCE + OIDC</td><td>Verify JWT signature via IdP JWKS; never use Implicit flow</td></tr>' +
      '<tr><td><strong>Legacy Enterprise SSO</strong></td><td class="font-mono" style="font-size:0.78rem">SAML 2.0</td><td>Track X.509 certificate expiration dates in runbook</td></tr>' +
      '<tr><td><strong>Automated Offboarding</strong></td><td class="font-mono" style="font-size:0.78rem">SCIM 2.0</td><td>Syncs HR termination &amp; group removals immediately</td></tr>' +
      '<tr><td><strong>Scheduled Pipeline / MCP</strong></td><td class="font-mono" style="font-size:0.78rem">OAuth Client Credentials / mTLS</td><td>Short-lived tokens scoped to least-privilege actions</td></tr>' +
      '</tbody></table></div>' +
      '</section>' +

      '<section>' +
      '<h2 class="section-heading" style="margin-bottom:1rem">3. AI Pattern Decision Matrix</h2>' +
      '<div class="data-table-card"><table class="data-table">' +
      '<thead><tr><th>Pattern</th><th>Use When</th><th>Avoid When</th></tr></thead>' +
      '<tbody>' +
      '<tr><td><strong>Deterministic SQL / Rules</strong></td><td>Exact financial math, SLA timers, known schemas</td><td>Unstructured PDF reasoning or free-text synthesis</td></tr>' +
      '<tr><td><strong>Enterprise RAG (Hybrid + ACL)</strong></td><td>Frequently changing SOPs, contracts, tickets needing citations</td><td>Aggregating 50,000 tabular database rows (use Text-to-SQL)</td></tr>' +
      '<tr><td><strong>LangGraph + MCP + HITL</strong></td><td>Multi-system diagnosis &amp; guarded enterprise write actions</td><td>Steps are completely fixed ahead of time (use workflow)</td></tr>' +
      '<tr><td><strong>Fine-Tuning</strong></td><td>Strict domain format/latency at scale with thousands of labels</td><td>Injecting fresh company knowledge (belongs in RAG)</td></tr>' +
      '</tbody></table></div>' +
      '</section>' +
      '</div>' +
      '</main>'
    );
  }

  function searchHandbook(query) {
    var q = query.trim().toLowerCase();
    if (!q) return [];
    var results = [];

    for (var d = 0; d < C.ALL_DOCS.length; d++) {
      var doc = C.ALL_DOCS[d];
      var lines = doc.markdown.split('\n');
      var usedSlugs = new Map();
      var currentHeadingText = null;
      var currentHeadingId = null;
      var docMatches = 0;

      if (doc.title.toLowerCase().indexOf(q) !== -1 || doc.summary.toLowerCase().indexOf(q) !== -1) {
        results.push({ doc: doc, snippet: doc.summary, headingId: null, headingText: null });
        docMatches++;
      }

      for (var i = 0; i < lines.length; i++) {
        var trimmed = lines[i].trim();
        var h = trimmed.match(/^(#{1,4})\s+(.+)$/);
        if (h) {
          var cleanBase = h[2].trim();
          var slug = slugify(cleanBase) || 'section';
          var count = usedSlugs.get(slug) || 0;
          usedSlugs.set(slug, count + 1);
          var finalId = count === 0 ? slug : slug + '-' + (count + 1);
          if (h[1].length === 2 || h[1].length === 3) {
            currentHeadingText = cleanBase.replace(/[`*]/g, '');
            currentHeadingId = finalId;
          }
        }
        if (trimmed.toLowerCase().indexOf(q) !== -1 && trimmed.indexOf(':::diagram') !== 0 && docMatches < 3) {
          var clean = trimmed.replace(/[#*`>|]/g, '').trim();
          if (clean.length > 10) {
            results.push({
              doc: doc,
              snippet: clean.length > 155 ? clean.slice(0, 155) + '…' : clean,
              headingId: currentHeadingId,
              headingText: currentHeadingText
            });
            docMatches++;
          }
        }
      }
    }
    return results.slice(0, 18);
  }

  function renderSearchResultsList(results, query) {
    if (!query.trim()) {
      var terms = ['PrivateLink', 'pgvector', 'MCP', 'OAuth 2.0', 'LangGraph', 'promptfoo', 'DPDP', 'dbt'];
      return (
        '<div style="padding:1.25rem;font-size:0.78rem;color:var(--text-subtle)">' +
        '<div style="font-weight:600;color:var(--text-secondary)">Suggested topics</div>' +
        '<div class="quick-chips">' +
        terms.map(function (term) {
          return '<button type="button" data-quick-search="' + term + '" class="chip-btn">' + term + '</button>';
        }).join('') +
        '</div>' +
        '</div>'
      );
    }

    if (results.length === 0) {
      return '<div style="padding:2rem;text-align:center;font-size:0.88rem;color:var(--text-subtle)">No matches found for &ldquo;' + escapeHtml(query) + '&rdquo;.</div>';
    }

    return results.map(function (r) {
      var href = r.headingId ? '#' + r.doc.id + '/' + r.headingId : '#' + r.doc.id;
      return (
        '<a href="' + href + '" data-search-jump class="search-hit">' +
        '<div class="search-hit-meta">' +
        (r.doc.id === 'capstone' ? 'Capstone' : 'Module ' + r.doc.numberLabel) +
        ' &middot; ' + escapeHtml(r.doc.shortTitle) +
        (r.headingText ? ' / ' + escapeHtml(r.headingText) : '') +
        '</div>' +
        '<div class="search-hit-snippet">' + escapeHtml(r.snippet) + '</div>' +
        '</a>'
      );
    }).join('');
  }

  function renderSearchModal() {
    if (!state.searchOpen) return '';
    var results = searchHandbook(state.searchQuery);
    return (
      '<div id="search-modal" class="modal-backdrop" role="dialog" aria-modal="true" aria-label="Search handbook">' +
      '<div data-action="close-search" class="backdrop-scrim"></div>' +
      '<div class="search-dialog">' +
      '<div class="search-input-row">' +
      '<svg class="icon-svg" style="color:var(--text-faint)" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>' +
      '<input id="search-input" type="search" value="' + escapeHtml(state.searchQuery) + '" placeholder="Search across all 10 modules (e.g., PrivateLink, pgvector, MCP, SCIM, DPDP, dbt)..." class="search-field" />' +
      '<button type="button" data-action="close-search" class="search-esc">ESC</button>' +
      '</div>' +
      '<div id="search-results" class="search-results">' +
      renderSearchResultsList(results, state.searchQuery) +
      '</div>' +
      '</div>' +
      '</div>'
    );
  }

  function renderFooter() {
    var year = new Date().getFullYear();
    return (
      '<footer class="site-footer">' +
      '<div class="container footer-inner">' +
      '<div class="footer-brand">' +
      renderGuviLogo('footer-logo') +
      '<div>Forward Deployed Engineer (FDE): Common Add-on &middot; Technical Handbook</div>' +
      '<div>&copy; ' + year + ' HCL GUVI Geek Network Pvt. Ltd. All rights reserved.</div>' +
      '</div>' +
      '<div class="footer-links">' +
      '<a href="#curriculum">Curriculum</a>' +
      '<a href="#module-01">Modules</a>' +
      '<a href="#capstone">Capstone</a>' +
      '<a href="#reference">Quick Reference</a>' +
      '</div>' +
      '</div>' +
      '</footer>'
    );
  }

  function setupScrollBehaviors() {
    if (scrollCleanup) {
      scrollCleanup();
      scrollCleanup = null;
    }

    var progressBar = document.getElementById('reading-progress-bar');
    var tocLinks = Array.from(document.querySelectorAll('#toc-nav a[data-toc-id]'));
    if (!progressBar && tocLinks.length === 0) return;

    function onScroll() {
      if (progressBar) {
        var scrollable = document.documentElement.scrollHeight - global.innerHeight;
        var ratio = scrollable > 0 ? Math.min(1, Math.max(0, global.scrollY / scrollable)) : 0;
        progressBar.style.transform = 'scaleX(' + ratio + ')';
      }

      if (tocLinks.length > 0) {
        var activeId = null;
        for (var i = 0; i < currentToc.length; i++) {
          var el = document.getElementById(currentToc[i].id);
          if (el && el.getBoundingClientRect().top <= 130) {
            activeId = currentToc[i].id;
          }
        }
        if (!activeId && currentToc.length > 0) activeId = currentToc[0].id;
        for (var j = 0; j < tocLinks.length; j++) {
          tocLinks[j].classList.toggle('is-active', tocLinks[j].dataset.tocId === activeId);
        }
      }
    }

    global.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    scrollCleanup = function () { global.removeEventListener('scroll', onScroll); };
  }

  function renderApp(scrollAnchor) {
    var root = document.getElementById('app');
    if (!root) return;

    var doc = C.getDocById(state.route);
    var bodyHtml = state.route === 'reference'
      ? renderReference()
      : doc
        ? renderReader(doc)
        : renderOverview();

    root.innerHTML = renderHeader() + bodyHtml + renderFooter() + renderSearchModal();
    setupScrollBehaviors();

    if (state.searchOpen) {
      var input = document.getElementById('search-input');
      if (input) {
        input.focus();
        input.setSelectionRange(input.value.length, input.value.length);
      }
    } else if (scrollAnchor === '__preserve__') {
      // keep existing scroll offset
    } else if (scrollAnchor) {
      requestAnimationFrame(function () {
        var target = document.getElementById(scrollAnchor);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    } else {
      global.scrollTo({ top: 0, behavior: 'auto' });
    }
  }

  document.addEventListener('click', function (event) {
    var target = event.target;
    if (!target || !target.closest) return;

    var filterBtn = target.closest('[data-filter-track]');
    if (filterBtn) {
      state.activeTrack = filterBtn.dataset.filterTrack || 'all';
      renderApp('modules-section');
      return;
    }

    var modeBtn = target.closest('[data-reader-mode]');
    if (modeBtn) {
      state.readerMode = modeBtn.dataset.readerMode === 'markdown' ? 'markdown' : 'rendered';
      renderApp('__preserve__');
      return;
    }

    var copyCodeBtn = target.closest('[data-copy-code]');
    if (copyCodeBtn) {
      var decoded = decodeURIComponent(copyCodeBtn.dataset.copyCode || '');
      copyText(decoded).then(function () {
        var original = copyCodeBtn.textContent;
        copyCodeBtn.textContent = 'Copied';
        setTimeout(function () { copyCodeBtn.textContent = original || 'Copy'; }, 1500);
      });
      return;
    }

    var quickSearch = target.closest('[data-quick-search]');
    if (quickSearch) {
      state.searchQuery = quickSearch.dataset.quickSearch || '';
      var input = document.getElementById('search-input');
      var list = document.getElementById('search-results');
      if (input) input.value = state.searchQuery;
      if (list) list.innerHTML = renderSearchResultsList(searchHandbook(state.searchQuery), state.searchQuery);
      if (input) input.focus();
      return;
    }

    var searchJump = target.closest('[data-search-jump]');
    if (searchJump) {
      var href = searchJump.getAttribute('href') || '';
      state.searchOpen = false;
      if (global.location.hash === href) {
        event.preventDefault();
        var parsedSame = parseRouteFromHash();
        state.route = parsedSame.route;
        renderApp(parsedSame.anchor);
      }
      return;
    }

    var actionEl = target.closest('[data-action]');
    if (!actionEl) return;
    var action = actionEl.dataset.action;

    if (action === 'toggle-theme') {
      state.dark = !state.dark;
      applyTheme();
      renderApp('__preserve__');
    } else if (action === 'open-search') {
      state.searchOpen = true;
      renderApp('__preserve__');
    } else if (action === 'close-search') {
      state.searchOpen = false;
      renderApp('__preserve__');
    } else if (action === 'toggle-mobile-nav') {
      state.mobileNavOpen = !state.mobileNavOpen;
      renderApp('__preserve__');
    } else if (action === 'close-mobile-nav') {
      state.mobileNavOpen = false;
      renderApp('__preserve__');
    } else if (action === 'font-dec') {
      state.fontSizePx = Math.max(14, state.fontSizePx - 1);
      applyFontSize();
    } else if (action === 'font-inc') {
      state.fontSizePx = Math.min(20, state.fontSizePx + 1);
      applyFontSize();
    } else if (action === 'copy-md') {
      var copyDoc = C.getDocById(state.route);
      if (copyDoc) {
        copyText('# ' + C.formatDocHeading(copyDoc) + '\n\n' + copyDoc.markdown).then(function () {
          actionEl.textContent = 'Copied MD';
          setTimeout(function () { actionEl.textContent = 'Copy MD'; }, 1500);
        });
      }
    } else if (action === 'download-md') {
      var dlDoc = C.getDocById(state.route);
      if (dlDoc) {
        downloadFile('fde-' + dlDoc.id + '.md', '# ' + C.formatDocHeading(dlDoc) + '\n\n' + dlDoc.markdown);
      }
    } else if (action === 'download-all-md') {
      downloadFile('fde-complete-handbook.md', C.buildFullHandbookMarkdown());
    } else if (action === 'toggle-complete') {
      var docId = actionEl.dataset.docId;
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

  document.addEventListener('submit', function (event) {
    var form = event.target;
    if (!form || !form.matches || !form.matches('[data-completion-email-form]')) return;
    event.preventDefault();

    var data = new FormData(form);
    var primaryEmail = String(data.get('primaryEmail') || '').trim();
    var optionalEmail = String(data.get('optionalEmail') || '').trim();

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

    var record = {
      primaryEmail: primaryEmail,
      optionalEmail: optionalEmail,
      savedAt: new Date().toISOString()
    };
    state.emailRecord = record;
    state.editingEmail = false;
    state.emailError = null;
    saveEmailRecord(record);
    renderApp('__preserve__');
  });

  document.addEventListener('change', function (event) {
    var input = event.target;
    if (!input || !input.dataset || !input.dataset.checklistKey) return;
    var key = input.dataset.checklistKey;
    if (input.checked) {
      state.checkedItems.add(key);
    } else {
      state.checkedItems.delete(key);
    }
    saveSet(STORAGE_KEYS.checklists, state.checkedItems);
    var labelSpan = input.nextElementSibling;
    if (labelSpan) {
      labelSpan.classList.toggle('is-checked', input.checked);
    }
  });

  document.addEventListener('input', function (event) {
    var input = event.target;
    if (!input || input.id !== 'search-input') return;
    state.searchQuery = input.value;
    var resultsEl = document.getElementById('search-results');
    if (resultsEl) {
      resultsEl.innerHTML = renderSearchResultsList(searchHandbook(state.searchQuery), state.searchQuery);
    }
  });

  document.addEventListener('keydown', function (event) {
    var activeTag = (document.activeElement && document.activeElement.tagName || '').toLowerCase();
    var isTyping = activeTag === 'input' || activeTag === 'textarea';

    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      state.searchOpen = !state.searchOpen;
      renderApp('__preserve__');
      return;
    }

    if (event.key === '/' && !isTyping && !state.searchOpen) {
      event.preventDefault();
      state.searchOpen = true;
      renderApp('__preserve__');
      return;
    }

    if (event.key === 'Escape' && (state.searchOpen || state.mobileNavOpen)) {
      state.searchOpen = false;
      state.mobileNavOpen = false;
      renderApp('__preserve__');
    }
  });

  global.addEventListener('hashchange', function () {
    var parsed = parseRouteFromHash();
    state.route = parsed.route;
    state.mobileNavOpen = false;
    state.searchOpen = false;
    if (C.getDocById(parsed.route)) {
      state.lastVisitedDoc = parsed.route;
      storageSet(STORAGE_KEYS.lastDoc, parsed.route);
    }
    renderApp(parsed.anchor);
  });

  applyTheme();
  applyFontSize();
  renderApp(initialRoute.anchor);
})(window);
