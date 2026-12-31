/* ============================================================
   Design Easy — UI shell
   Header, search, footer, drawer, toasts, global shortcuts.
   ============================================================ */

const BRAND_MARK_SVG = `<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><rect x="3" y="3" width="58" height="58" rx="17" fill="#b9dc9c" stroke="#1c2a3a" stroke-width="3.5"/><path d="M23 41 41 23" fill="none" stroke="#1c2a3a" stroke-width="6" stroke-linecap="round"/><circle cx="23" cy="41" r="9.5" fill="#fffaf0" stroke="#1c2a3a" stroke-width="3.5"/><circle cx="41" cy="23" r="8" fill="#f5c863" stroke="#1c2a3a" stroke-width="3.5"/></svg>`;

const AppUI = {
  header: document.getElementById("site-header"),
  footer: document.getElementById("site-footer"),
  searchModal: document.getElementById("search-modal"),
  searchInput: document.getElementById("lesson-search"),
  searchResults: document.getElementById("search-results"),
  searchCount: document.getElementById("search-count"),
  drawer: document.getElementById("course-drawer"),
  drawerBackdrop: document.getElementById("drawer-backdrop"),
  drawerBody: document.getElementById("drawer-body"),
  toast: document.getElementById("toast"),
  searchResultEls: [],
  searchActiveIndex: 0,

  init() {
    this.buildHeader();
    this.bindHeader();
    this.bindSearch();
    this.bindDrawer();
    this.buildFooter();
    this.bindModalClose();
    this.bindGlobalShortcuts();
    this.syncDrawer();
    this.syncThemeButton();
  },

  buildHeader() {
    this.header.innerHTML = `
      <div class="site-header">
        <button class="menu-toggle icon-btn" id="btn-menu" aria-label="Open menu" title="Menu">
          <svg viewBox="0 0 24 24"><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
        </button>
        <a class="brand" href="#/" aria-label="Design Easy home">
          <div class="brand-mark">${BRAND_MARK_SVG}</div>
          <div class="brand-word"><span class="hl">Design</span> <span class="hl">Easy</span></div>
        </a>
        <div class="search-trigger" id="search-trigger" role="button" aria-label="Search lessons & concepts">
          <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"></circle><path d="m16 16 5 5"/></svg>
          <span class="placeholder">Search lessons & concepts…</span>
          <kbd>Ctrl</kbd><kbd>K</kbd>
        </div>
        <div class="top-nav">
          <button class="btn course-btn" id="btn-course">${t("course")}</button>
          <button class="btn btn-ghost icon-btn round" id="btn-theme" aria-label="Switch theme" title="${t("themeDark")}">
            <svg viewBox="0 0 24 24"><path d="M12 3a6 6 0 0 0 9 9a9 9 0 0 1-9-9z"/></svg>
          </button>
        </div>
      </div>
    `;
  },

  syncThemeButton() {
    const btn = document.getElementById("btn-theme");
    if (!btn) return;
    const dark = AppState.theme === "dark";
    const label = dark ? t("themeLight") : t("themeDark");
    btn.setAttribute("aria-label", label);
    btn.title = label;
    const svg = btn.querySelector("svg");
    if (svg) {
      svg.innerHTML = dark
        ? `<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>`
        : `<path d="M12 3a6 6 0 0 0 9 9a9 9 0 0 1-9-9z"/>`;
    }
  },

  bindHeader() {
    document.getElementById("btn-menu").addEventListener("click", () => this.toggleDrawer());
    document.getElementById("btn-course").addEventListener("click", () => {
      AppUI.closeSearch();
      AppUI.toggleDrawer();
    });
    document.getElementById("search-trigger").addEventListener("click", () => this.openSearch());
    document.getElementById("btn-theme").addEventListener("click", () => {
      AppState.toggleTheme();
      AppUI.syncThemeButton();
    });
  },

  bindModalClose() {
    document.querySelectorAll("[data-close-modal]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        AppUI.closeSheet();
      });
    });
    const signin = document.getElementById("signin-modal");
    if (signin) {
      signin.addEventListener("click", function (e) {
        if (e.target === signin) AppUI.closeSheet();
      });
    }
  },

  bindSearch() {
    this.searchInput.addEventListener("input", function () {
      AppUI.renderSearchResults(this.value);
    });
    this.searchInput.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        AppUI.moveSearchSelection(1);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        AppUI.moveSearchSelection(-1);
      } else if (e.key === "Enter") {
        e.preventDefault();
        const item = AppUI.searchResultEls[AppUI.searchActiveIndex];
        if (item) item.click();
      }
    });
    this.searchModal.addEventListener("click", function (e) {
      if (e.target === AppUI.searchModal) AppUI.closeSearch();
    });
  },

  openSearch() {
    AppState.isSearchOpen = true;
    this.searchModal.hidden = false;
    document.body.classList.add("search-open");
    this.searchInput.value = "";
    this.searchInput.focus();
    this.renderSearchResults("");
  },

  closeSearch() {
    AppState.isSearchOpen = false;
    this.searchModal.hidden = true;
    document.body.classList.remove("search-open");
  },

  setSearchActive(index) {
    if (!this.searchResultEls.length) {
      this.searchActiveIndex = 0;
      return;
    }
    this.searchActiveIndex = Math.max(0, Math.min(index, this.searchResultEls.length - 1));
    this.searchResultEls.forEach(function (el, i) {
      el.classList.toggle("is-selected", i === AppUI.searchActiveIndex);
    });
    const active = this.searchResultEls[this.searchActiveIndex];
    if (active && active.scrollIntoView) active.scrollIntoView({ block: "nearest" });
  },

  moveSearchSelection(delta) {
    if (!this.searchResultEls.length) return;
    let next = this.searchActiveIndex + delta;
    if (next < 0) next = this.searchResultEls.length - 1;
    if (next >= this.searchResultEls.length) next = 0;
    this.setSearchActive(next);
  },

  renderSearchResults(query) {
    const q = query.toLowerCase().trim();
    this.searchResults.innerHTML = "";
    this.searchResultEls = [];
    this.searchActiveIndex = 0;
    const results = q ? rankSearch(q) : LESSONS.slice();
    this.searchCount.textContent = results.length + " " + (results.length === 1 ? "result" : "results");
    if (!q) {
      this.searchResults.innerHTML = `<div class="command-group-label">All lessons</div>`;
    } else if (!results.length) {
      this.searchResults.innerHTML = `<div class="command-empty"><strong>No lessons found</strong><span>Try a different keyword</span></div>`;
      return;
    } else {
      this.searchResults.innerHTML = `<div class="command-group-label">Results for <strong>${this.escapeHtml(query)}</strong></div>`;
    }

    results.forEach(function (lesson, i) {
      const item = document.createElement("button");
      item.type = "button";
      item.className = "search-result" + (i === 0 ? " is-selected" : "");
      const mod = COURSE_MODULES.find(function (m) { return m.id === lesson.module; });
      const modNum = mod ? mod.number : "00";
      const title = AppUI.highlight(lesson.title, q);
      const desc = AppUI.highlight(lesson.description, q);
      const kw = q ? lesson.keywords.filter(function (k) { return k.includes(q); }).slice(0, 3) : [];
      item.innerHTML = `
        <div>
          <span class="res-title">${title}</span>
          ${mod ? `<span class="res-sub">${AppUI.escapeHtml(mod.title)}</span>` : ""}
          <span class="res-desc">${AppUI.escapeHtml(desc)}</span>
          ${kw.length ? `<div class="res-keywords">${kw.map(function (k) { return "<span>" + AppUI.escapeHtml(k) + "</span>"; }).join("")}</div>` : ""}
        </div>
        <div class="res-meta">${lesson.duration}</div>
      `;
      item.addEventListener("mouseenter", function () {
        AppUI.setSearchActive(i);
      });
      item.addEventListener("click", function () {
        AppUI.closeSearch();
        AppRouter.navigate("#/lesson/" + lesson.id + "/1");
      });
      this.searchResults.appendChild(item);
      this.searchResultEls.push(item);
    }, this);
  },

  escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  },

  highlight(text, q) {
    if (!q) return text;
    const lower = text.toLowerCase();
    const i = lower.indexOf(q);
    if (i === -1) return text;
    return text.slice(0, i) + "<mark>" + text.slice(i, i + q.length) + "</mark>" + text.slice(i + q.length);
  },

  bindDrawer() {
    this.drawerBackdrop.addEventListener("click", () => this.closeDrawer());
    this.drawer.querySelector("[data-close-drawer]").addEventListener("click", () => this.closeDrawer());
  },

  /* On desktop the course sidebar docks beside the page (see styles.css);
     on smaller screens it stays a full overlay drawer. */
  isDockedDrawer() {
    return window.matchMedia("(min-width: 901px)").matches;
  },

  /* Called by the router when a new page is rendered. Docked sidebars stay
     open beside the page; overlay drawers close on navigation. */
  handleRouteChange() {
    if (AppState.isDrawerOpen && !this.isDockedDrawer()) this.closeDrawer();
  },

  toggleDrawer() {
    if (AppState.isDrawerOpen) this.closeDrawer(); else this.openDrawer();
  },

  openDrawer() {
    AppState.isDrawerOpen = true;
    this.drawer.hidden = false;
    this.drawerBackdrop.hidden = false;
    document.body.classList.add("drawer-open");
    this.syncDrawer();
  },

  closeDrawer() {
    AppState.isDrawerOpen = false;
    this.drawer.hidden = true;
    this.drawerBackdrop.hidden = true;
    document.body.classList.remove("drawer-open");
  },

  syncDrawer() {
    if (!AppState.isDrawerOpen) return;
    const body = this.drawerBody;
    /* remember which modules the reader had expanded before re-rendering */
    const openMods = {};
    body.querySelectorAll(".drawer-module[open]").forEach(function (d) { openMods[d.dataset.mod] = true; });
    const curMod = AppState.currentLesson ? AppState.currentLesson.module : null;

    body.innerHTML = `
      <div class="drawer-cta">
        <button class="btn btn-lg btn-green" style="width:100%" id="drawer-start">${t("startCourse")}</button>
      </div>
    `;
    body.querySelector("#drawer-start").addEventListener("click", () => {
      if (!this.isDockedDrawer()) this.closeDrawer();
      AppRouter.navigate("#/lesson/web-request-lifecycle/1");
    });

    COURSE_MODULES.forEach(function (mod) {
      const modLessons = LESSONS.filter(function (l) { return l.module === mod.id; });
      const details = document.createElement("details");
      details.className = "drawer-module";
      details.dataset.mod = mod.id;
      /* keep expanded modules open, and always reveal the module of the current lesson */
      if (openMods[mod.id] || curMod === mod.id) details.open = true;
      details.innerHTML = `
        <summary>
          <span class="mnum">${mod.number}</span>
          ${mod.title}
          <span class="mcount">${modLessons.length}</span>
        </summary>
        <div class="drawer-lessons"></div>
      `;
      const list = details.querySelector(".drawer-lessons");
      modLessons.forEach(function (lesson, i) {
        const p = AppState.getLessonProgress(lesson.id);
        const done = p.completedSteps.length >= lesson.steps.length;
        const cur = AppState.currentLesson && AppState.currentLesson.id === lesson.id && AppState.currentStep === (p.lastStep || 1);
        const row = document.createElement("a");
        row.className = "drawer-lesson" + (done ? " is-done" : "") + (cur ? " is-current" : "");
        row.href = "#/lesson/" + lesson.id + "/1";
        row.innerHTML = `<span class="dnum">${i + 1}</span>${lesson.title}`;
        row.addEventListener("click", function (e) {
          e.preventDefault();
          if (!this.isDockedDrawer()) this.closeDrawer();
          AppRouter.navigate("#/lesson/" + lesson.id + "/1");
        }.bind(this));
        list.appendChild(row);
      }, this);
      body.appendChild(details);
    }, this);
  },

  buildFooter() {
    if (!this.footer) return;
    this.footer.innerHTML = `
      <footer class="site-footer">
        <div class="footer-inner">
          <div class="footer-top">
            <div>
              <div class="footer-brand">
                <div class="brand-mark" aria-hidden="true">${BRAND_MARK_SVG}</div>
                Design Easy
              </div>
              <p class="footer-tagline">Learn system design by tracing requests through real architectures, one animated step at a time. Every lesson is open and free in your browser.</p>
              <span class="footer-free"><i></i>All 40 lessons free · no paywall</span>
            </div>
            <div class="footer-cols">
              <div class="footer-col">
                <h4>Legal</h4>
                <a href="#/privacy">Privacy Policy</a>
                <a href="#/terms">Terms & Conditions</a>
              </div>
              <div class="footer-col">
                <h4>Course</h4>
                <a href="#/" data-footer-drawer>Course outline</a>
                <a href="#/" data-footer-scroll="how-it-works">How it works</a>
                <a href="#/" data-footer-scroll="use-cases">Use cases</a>
                <a href="#/" data-footer-scroll="faq">FAQ</a>
              </div>
              <div class="footer-col">
                <h4>Explore</h4>
                <a href="#/lesson/web-request-lifecycle/1">Start lesson 1</a>
                <a href="#/" data-footer-scroll="tech-refs">Technical references</a>
                <a href="#/" data-footer-search>Search lessons</a>
                <a href="#/" data-footer-drawer>All 40 lessons</a>
              </div>
            </div>
          </div>
          <div class="footer-bottom">
            <span>© 2026 Design Easy. Teaching examples only — measure your own workloads before production decisions.</span>
            <div class="footer-links">
              <a href="#/">Home</a>
              <a href="#/" data-footer-drawer>Course outline</a>
              <a href="#/" data-footer-search>Search</a>
            </div>
          </div>
        </div>
      </footer>
    `;

    this.footer.querySelectorAll("[data-footer-scroll]").forEach(function (link) {
      link.addEventListener("click", function (e) {
        e.preventDefault();
        const id = link.dataset.footerScroll;
        const go = function () {
          const el = document.getElementById(id);
          if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
        };
        if (location.hash && location.hash !== "#/") {
          location.hash = "#/";
          setTimeout(go, 80);
        } else {
          go();
        }
      });
    });
    this.footer.querySelectorAll("[data-footer-drawer]").forEach(function (link) {
      link.addEventListener("click", function (e) {
        e.preventDefault();
        if (AppState.isSearchOpen) AppUI.closeSearch();
        if (location.hash && location.hash !== "#/") {
          location.hash = "#/";
          setTimeout(function () { AppUI.openDrawer(); }, 80);
        } else {
          AppUI.openDrawer();
        }
      });
    });
    this.footer.querySelectorAll("[data-footer-search]").forEach(function (link) {
      link.addEventListener("click", function (e) {
        e.preventDefault();
        AppUI.openSearch();
      });
    });
  },

  openSheet(id) {
    document.getElementById(id).hidden = false;
    document.body.classList.add("search-open");
  },

  closeSheet() {
    const sheet = document.getElementById("signin-modal");
    if (sheet) sheet.hidden = true;
    if (!AppState.isSearchOpen && !AppState.isDrawerOpen) {
      document.body.classList.remove("search-open");
    }
  },

  bindGlobalShortcuts() {
    document.addEventListener("keydown", function (e) {
      if ((e.ctrlKey || e.metaKey) && (e.key === "k" || e.key === "K")) {
        e.preventDefault();
        if (AppState.isSearchOpen) AppUI.closeSearch();
        else AppUI.openSearch();
        return;
      }
      if (e.key === "Escape") {
        const signin = document.getElementById("signin-modal");
        if (signin && !signin.hidden) AppUI.closeSheet();
        if (AppState.isSearchOpen) AppUI.closeSearch();
        if (AppState.isDrawerOpen) AppUI.closeDrawer();
      }
    });
  },

  showToast(msg) {
    this.toast.textContent = msg;
    this.toast.classList.add("is-visible");
    setTimeout(function () {
      AppUI.toast.classList.remove("is-visible");
    }, 2500);
  }
};

/* Rank lessons for a search query so the best guess floats to the top,
   updating instantly as the reader types each letter. */
function rankSearch(q) {
  const scored = LESSONS.map(function (l) {
    const t = l.title.toLowerCase();
    const d = l.description.toLowerCase();
    const m = l.moduleTitle.toLowerCase();
    const kw = (l.keywords || []).map(function (k) { return k.toLowerCase(); });
    const learn = (l.learn || []).join(" ").toLowerCase();
    let score = 0;
    if (t.startsWith(q)) score += 120;
    else if (t.includes(q)) score += 70;
    if (m.startsWith(q)) score += 45;
    else if (m.includes(q)) score += 25;
    if (kw.some(function (k) { return k.startsWith(q); })) score += 40;
    else if (kw.some(function (k) { return k.includes(q); })) score += 20;
    if (d.includes(q)) score += 15;
    if (learn.includes(q)) score += 10;
    if (l.steps.some(function (s) { return s.title.toLowerCase().includes(q); })) score += 8;
    if (l.steps.some(function (s) { return s.text.toLowerCase().includes(q); })) score += 4;
    return { lesson: l, score: score };
  }).filter(function (x) { return x.score > 0; });
  scored.sort(function (a, b) { return b.score - a.score || a.lesson.title.localeCompare(b.lesson.title); });
  return scored.map(function (x) { return x.lesson; });
}
