/* ============================================================
   Design Easy — router & view switching
   ============================================================ */

const AppRouter = {
  root: document.getElementById("app"),
  header: document.getElementById("site-header"),
  footer: document.getElementById("site-footer"),

  init() {
    window.addEventListener("hashchange", function () {
      AppRouter.route();
    });
    window.addEventListener("load", function () {
      AppRouter.route();
    });
  },

  route() {
    const hash = location.hash || "#/";
    const parts = hash.slice(2).split("/").filter(Boolean);
    const first = parts[0] || "";

    if (first === "lesson") {
      const lessonId = parts[1];
      const step = parseInt(parts[2], 10) || 1;
      const lesson = findLesson(lessonId);
      if (!lesson) {
        AppRouter.renderNotFound();
        return;
      }
      AppRouter.renderLesson(lesson, step);
    } else if (first === "course") {
      AppRouter.renderHome();
      AppUI.openDrawer();
    } else if (first === "search") {
      AppRouter.renderHome();
      AppUI.openSearch();
    } else if (first === "privacy") {
      AppRouter.renderPrivacyPolicy();
    } else if (first === "terms") {
      AppRouter.renderTerms();
    } else {
      AppRouter.renderHome();
    }
  },

  navigate(hash) {
    location.hash = hash;
  },

  /* Find where the user should resume.
     Returns a lesson URL like "#/lesson/id/step" or null if nothing started. */
  getResumeUrl() {
    const progress = AppState.progress;
    const lessonIds = Object.keys(progress);
    if (lessonIds.length === 0) return null;

    let resume = null;
    lessonIds.forEach(function (id) {
      const p = progress[id];
      const lesson = findLesson(id);
      if (!lesson) return;
      const completed = p.completedSteps.length >= lesson.steps.length;
      if (!completed) {
        const lastStep = p.lastStep || 1;
        const url = "#/lesson/" + id + "/" + lastStep;
        if (!resume || lastStep > resume.step) {
          resume = { url: url, step: lastStep };
        }
      }
    });
    return resume ? resume.url : null;
  },

  /* Check if all lessons are completed */
  isCourseComplete() {
    const completed = AppState.completedLessonIds();
    return completed.length >= LESSONS.length;
  },

  /* Check if any progress exists */
  hasAnyProgress() {
    return Object.keys(AppState.progress).length > 0;
  },

  clear() {
    if (window.AppDiagram && AppDiagram.stop) AppDiagram.stop();
    this.root.innerHTML = "";
  },

  renderHome() {
    this.clear();
    AppUI.handleRouteChange();
    AppUI.closeSearch();
    document.title = "Design Easy — System Design in 40 Animated Lessons";

    const container = document.createElement("div");
    container.className = "page home-page";
    container.id = "home-view";

    // Hero
    const hero = document.createElement("section");
    hero.className = "hero";
    hero.innerHTML = `
      <div class="hero-copy">
        <div class="hero-kicker">
          <span class="spark">✦</span>
          <strong>All 40 lessons free</strong>
        </div>
        <h1>
          <span class="title-line">Design Easy</span>
          <span class="accent">System Design in 40 Animated Lessons</span>
        </h1>
        <p class="hero-lead">
          Trace requests step-by-step through animated diagrams with timing
          metrics and traffic figures at every stage. No paywall, no locked
          lessons — everything is open and free in your browser.
        </p>
        <div class="hero-actions">
          ${(function () {
            const resumeUrl = AppRouter.getResumeUrl();
            const isComplete = AppRouter.isCourseComplete();
            const hasProgress = AppRouter.hasAnyProgress();

            if (isComplete) {
              return `<button class="btn btn-lg btn-green" id="hero-start" disabled>${t("courseComplete")}</button>`;
            }
            if (hasProgress && resumeUrl) {
              return `<button class="btn btn-lg btn-green" id="hero-start">${t("continueCourse")}</button>`;
            }
            return `<button class="btn btn-lg btn-green" id="hero-start">${t("startCourse")}</button>`;
          })()}
        </div>
        <div class="hero-stats">
          <div class="hero-stat"><strong>40</strong><span>lessons</span></div>
          <div class="hero-stat"><strong>9</strong><span>modules</span></div>
          <div class="hero-stat"><strong>100%</strong><span>free</span></div>
        </div>
      </div>
      <div class="hero-art">
        <div class="hero-demo">
          <div class="hero-demo-top">
            <div class="window-dots"><i></i><i></i><i></i></div>
            <div class="spacer">designeasy.app</div>
            <button class="icon-btn round" style="padding:0; min-height:0; height:24px; width:24px; border-radius:50%;"><svg viewBox="0 0 24 24"><path d="M18 12h-1M9 12H8M12 18h-1M12 8h-1M15.19 15.19l-2 2M8.81 8.81l2 2M15.19 8.81l-2 2M8.81 15.19l2-2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
          </div>
          <div class="demo-stage" id="hero-stage"></div>
          <div class="hero-demo-foot">
            <div><small>DNS</small><strong id="m-dns">24 ms</strong></div>
            <div><small>CONNECT</small><strong id="m-connect">60 ms</strong></div>
            <div><small>REQUEST + SERVER</small><strong id="m-server">55 ms</strong></div>
            <div><small>DOWNLOAD</small><strong id="m-download">20 ms</strong></div>
          </div>
        </div>
        <div class="hero-sticker">FREE<br><small>NO PAYWALL</small></div>
        <div class="hero-note"><i class="dot"></i>Teaching numbers only</div>
      </div>
    `;

    container.appendChild(hero);

    // How it works
    const how = document.createElement("section");
    how.className = "section how-section";
    how.id = "how-it-works";
    how.innerHTML = `
      <div class="section-head center">
        <h2 class="section-title">${t("howItWorks")}</h2>
        <p class="section-lead">Choose any lesson and start immediately — every lesson is unlocked.</p>
      </div>
      <div class="how-grid">
        <div class="how-card">
          <div class="how-num" style="--tone: var(--tone-yellow)">1</div>
          <h3>Pick a lesson</h3>
          <p>Open the course menu in the top bar to browse all nine modules, or search for a concept. Start with <strong>The Web Request Lifecycle</strong> if you are new.</p>
        </div>
        <div class="how-card">
          <div class="how-num" style="--tone: var(--tone-green)">2</div>
          <h3>Trace the request</h3>
          <p>Follow the active connection in the animated diagram and compare the timing figures shown at each step.</p>
        </div>
        <div class="how-card">
          <div class="how-num" style="--tone: var(--tone-sky)">3</div>
          <h3>Advance and replay</h3>
          <p>Use <strong>Next</strong> to move forward, <strong>Back</strong> to return, or <strong>Replay this step (R)</strong> to watch an animation again.</p>
        </div>
        <div class="how-card">
          <div class="how-num" style="--tone: var(--tone-aqua)">4</div>
          <h3>Pick up where you left off</h3>
          <p>Your progress saves to this browser automatically — no account needed.</p>
        </div>
      </div>
    `;
    container.appendChild(how);

    // Features
    const features = document.createElement("section");
    features.className = "section";
    features.id = "features";
    features.innerHTML = `
      <div class="section-head center">
        <h2 class="section-title">${t("features")}</h2>
        <p class="section-lead">Everything in Design Easy is built to teach system design visually, without gating.</p>
      </div>
      <div class="feature-grid">
        <div class="feature-card">
          <div class="feature-icon" style="--tone: var(--tone-green)"><svg viewBox="0 0 24 24"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg></div>
          <h3>40 animated lessons across nine modules</h3>
          <p>Work from request fundamentals through caching, databases, queues, reliability, security, and complete application designs.</p>
        </div>
        <div class="feature-card">
          <div class="feature-icon" style="--tone: var(--tone-sky)"><svg viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg></div>
          <h3>Step-by-step playback</h3>
          <p>Follow the active connection in the diagram and compare the timing or traffic figures shown in the lesson.</p>
        </div>
        <div class="feature-card">
          <div class="feature-icon" style="--tone: var(--tone-lilac)"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"></circle><path d="m21 21l-4.3-4.3"/></svg></div>
          <h3>Search, themes, local progress</h3>
          <p>Jump back to a topic, switch between light and dark themes, and continue where you left off in the same browser.</p>
        </div>
      </div>
    `;
    container.appendChild(features);

    // Use cases
    const uses = document.createElement("section");
    uses.className = "section";
    uses.id = "use-cases";
    uses.innerHTML = `
      <div class="section-head center">
        <h2 class="section-title">${t("useCases")}</h2>
        <p class="section-lead">Learn fundamentals, prepare for interviews, or review architecture decisions — all lessons free.</p>
      </div>
      <div class="usecase-grid">
        <div class="usecase-card" style="--tone: var(--tone-yellow)">
          <div class="usecase-top">
            <div class="usecase-num">01</div>
            <svg class="usecase-icon" viewBox="0 0 24 24"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
          </div>
          <h3>Learn backend fundamentals</h3>
          <p>Trace a web request before tackling multi-service systems — DNS, TCP/TLS, server work, and response.</p>
        </div>
        <div class="usecase-card" style="--tone: var(--tone-green)">
          <div class="usecase-top">
            <div class="usecase-num">02</div>
            <svg class="usecase-icon" viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
          </div>
          <h3>Interview preparation</h3>
          <p>Use the URL shortener, news feed, and chat case studies to practice explaining storage, bottlenecks, and trade-offs.</p>
        </div>
        <div class="usecase-card" style="--tone: var(--tone-sky)">
          <div class="usecase-top">
            <div class="usecase-num">03</div>
            <svg class="usecase-icon" viewBox="0 0 24 24"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
          </div>
          <h3>Review architecture decisions</h3>
          <p>Revisit load balancing, cache behavior, replication, and other design choices before team discussions.</p>
        </div>
      </div>
    `;
    container.appendChild(uses);

    // FAQ
    const faq = document.createElement("section");
    faq.className = "section";
    faq.id = "faq";
    faq.innerHTML = `
      <div class="section-head center">
        <h2 class="section-title">${t("faq")}</h2>
        <p class="section-lead">Common questions about Design Easy.</p>
      </div>
      <div class="faq-list">
        <details class="faq-item">
          <summary>Is Design Easy free?</summary>
          <div class="faq-answer"><p>Yes. All 40 lessons across all nine modules are free and unlocked. There is no paywall, no account requirement, and no premium tier.</p></div>
        </details>
        <details class="faq-item">
          <summary>What does the Design Easy system design course cover?</summary>
          <div class="faq-answer"><p>Forty animated lessons across nine modules: Core Concepts, System Scaling, Data Systems, Service Communication, System Reliability, System Architecture, Application Security, Testing &amp; Delivery, and Applied System Design.</p></div>
        </details>
        <details class="faq-item">
          <summary>How should I use Design Easy for system design interview prep?</summary>
          <div class="faq-answer"><p>Start with Core Concepts to build the request lifecycle mental model, then work through the URL shortener, news feed, and messaging case studies to practice explaining designs and bottlenecks.</p></div>
        </details>
        <details class="faq-item">
          <summary>What order should I take the Design Easy lessons in?</summary>
          <div class="faq-answer"><p>Work through modules in order from Core Concepts, or jump directly to any lesson — none are locked and all are free.</p></div>
        </details>
        <details class="faq-item">
          <summary>Can I use Design Easy's latency numbers for capacity planning?</summary>
          <div class="faq-answer"><p>No. ${t("disclaimer")}</p></div>
        </details>
      </div>
    `;
    container.appendChild(faq);

    // Disclaimer
    const disclaimer = document.createElement("div");
    disclaimer.className = "disclaimer";
    disclaimer.innerHTML = `
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
      <div><strong>Teaching examples only.</strong> ${t("disclaimer")}</div>
    `;
    container.appendChild(disclaimer);

    // Technical references
    const refs = document.createElement("section");
    refs.className = "section refs-section";
    refs.id = "tech-refs";
    refs.innerHTML = `
      <div class="section-head">
        <h2 class="section-title">${t("techRefs")}</h2>
      </div>
      <div class="ref-list">
        <a class="ref-row" href="https://www.rfc-editor.org/rfc/rfc1034" target="_blank" rel="noopener">
          <div class="ref-icon"><svg viewBox="0 0 24 24"><path d="M3 3h18v18H3z"/></svg></div>
          <div><small>RFC reference</small><strong>The Web Request Lifecycle · RFC 1034</strong></div>
          <div class="arrow">→</div>
        </a>
        <a class="ref-row" href="https://www.rfc-editor.org/rfc/rfc9111" target="_blank" rel="noopener">
          <div class="ref-icon"><svg viewBox="0 0 24 24"><path d="M3 3h18v18H3z"/></svg></div>
          <div><small>RFC reference</small><strong>Caching · RFC 9111 — HTTP Caching</strong></div>
          <div class="arrow">→</div>
        </a>
        <a class="ref-row" href="https://www.postgresql.org/docs/current/tutorial-transactions.html" target="_blank" rel="noopener">
          <div class="ref-icon"><svg viewBox="0 0 24 24"><path d="M3 3h18v18H3z"/></svg></div>
          <div><small>Database reference</small><strong>Transactions · PostgreSQL Documentation</strong></div>
          <div class="arrow">→</div>
        </a>
        <a class="ref-row" href="https://kafka.apache.org/intro/" target="_blank" rel="noopener">
          <div class="ref-icon"><svg viewBox="0 0 24 24"><path d="M3 3h18v18H3z"/></svg></div>
          <div><small>Event reference</small><strong>Publish/Subscribe · Apache Kafka Introduction</strong></div>
          <div class="arrow">→</div>
        </a>
      </div>
    `;
    container.appendChild(refs);

    // More from us
    const more = document.createElement("section");
    more.className = "section more-section";
    more.innerHTML = `
      <div class="section-head center">
        <h2 class="section-title">${t("moreFromUs")}</h2>
        <p class="section-lead">Related learning products from the same team.</p>
      </div>
      <div class="more-grid">
        <a class="more-card" style="--tone: var(--tone-green)" href="https://roboticslab.app/" target="_blank" rel="noopener">
          <div class="tag">Robotics Lab</div>
          <h3>Virtual electronics lab</h3>
          <p>Arduino, ESP32, and Raspberry Pi in 3D.</p>
        </a>
        <a class="more-card" style="--tone: var(--tone-sky)" href="https://bytesizedalgorithms.app/" target="_blank" rel="noopener">
          <div class="tag">Byte Sized Algorithms</div>
          <h3>Data structures &amp; algorithms</h3>
          <p>Interactive visual lessons.</p>
        </a>
        <a class="more-card" style="--tone: var(--tone-peach)" href="https://sparktowheels.app/" target="_blank" rel="noopener">
          <div class="tag">Spark to Wheels</div>
          <h3>How cars work</h3>
          <p>Interactive diagrams and explanations.</p>
        </a>
        <a class="more-card" style="--tone: var(--tone-lilac)" href="https://wellstructuredqueries.com/" target="_blank" rel="noopener">
          <div class="tag">Well Structured Queries</div>
          <h3>SQL lessons</h3>
          <p>Interactive SQL training.</p>
        </a>
      </div>
    `;
    container.appendChild(more);

    this.root.appendChild(container);

    // Start the illustrated hero diorama
    if (window.AppDiagram && AppDiagram.renderHero) {
      AppDiagram.renderHero(container.querySelector(".demo-stage"));
    }

    // Wire hero buttons
    container.querySelector("#hero-start").addEventListener("click", function () {
      if (AppRouter.isCourseComplete()) return;
      const resumeUrl = AppRouter.getResumeUrl();
      AppRouter.navigate(resumeUrl || "#/lesson/web-request-lifecycle/1");
    });

    // Progress widgets (if present)
    AppRouter.updateOutlineProgress();
  },

  updateOutlineProgress() {
    const pctEl = document.getElementById("outline-progress");
    const doneEl = document.getElementById("outline-completed");
    const fill = document.querySelector(".progress-fill");
    if (!pctEl) return;
    const pct = AppState.progressPercent();
    pctEl.textContent = pct + "%";
    const totalLessons = LESSONS.length;
    const completed = AppState.completedLessonIds().length;
    if (doneEl) doneEl.textContent = completed + " / " + totalLessons;
    if (fill) fill.style.width = pct + "%";
  },

  renderLesson(lesson, step) {
    this.clear();
    AppUI.handleRouteChange();
    AppUI.closeSearch();
    AppUI.closeSheet();
    AppState.currentLesson = lesson;
    AppState.paused = false;
    AppState.isFullscreen = false;
    document.body.classList.remove("diagram-lock");
    AppState.currentStep = Math.min(Math.max(step, 1), lesson.steps.length);
    document.title = lesson.title + " — Design Easy";

    const container = document.createElement("div");
    container.className = "page lesson-page";
    container.id = "lesson-view";

    const module = COURSE_MODULES.find(function (m) { return m.id === lesson.module; }) || {};
    const lessonOf = LESSONS.filter(function (l) { return l.module === lesson.module; }).length;
    const lessonIndex = LESSONS.filter(function (l) { return l.module === lesson.module; }).indexOf(lesson) + 1;

    // Timing lessons (ms phases ending in TOTAL) get a visual elapsed timeline.
    const isTiming = lesson.metrics.length > 1 &&
      lesson.metrics[lesson.metrics.length - 1].label.toUpperCase() === "TOTAL" &&
      lesson.metrics.every(function (m) { return m.unit === "ms"; });
    const timingParts = isTiming ? lesson.metrics.slice(0, -1) : [];
    const totalMetric = isTiming ? lesson.metrics[lesson.metrics.length - 1] : null;
    const segTones = ["var(--green)", "var(--yellow)", "var(--orange)", "var(--aqua)", "var(--lilac)"];

    function metricText(base, unit) {
      let txt;
      if (typeof base === "number" && base >= 1e9) txt = Math.round((base / 1e9) * 100) / 100 + "B";
      else if (typeof base === "number" && base >= 1e6) txt = Math.round((base / 1e6) * 100) / 100 + "M";
      else if (typeof base === "number" && base >= 1e5) txt = Math.round((base / 1e3) * 100) / 100 + "K";
      else txt = String(base);
      return unit ? txt + " " + unit : txt;
    }

    container.innerHTML = `
      <div class="breadcrumb">
        <a href="#/" class="text-link">${module.number}. ${module.title}</a>
        <span class="slash">/</span>
        <span>${t("lesson")} ${lessonIndex} of ${lessonOf}</span>
      </div>

      <div class="lesson-header">
        <div class="lesson-header-main">
          <h1 class="lesson-title">${lesson.title}</h1>
          <div class="lesson-badges">
            <span class="meta-pill"><svg viewBox="0 0 24 24"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg>${lesson.duration}</span>
            <span class="meta-pill">${lesson.level}</span>
            <span class="meta-pill yellow"><svg viewBox="0 0 24 24"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg>${lesson.stepCount} steps</span>
          </div>
          <p class="lesson-desc">${lesson.description}</p>
        </div>
      </div>

      <div class="metric-bar${isTiming ? " is-timing" : ""}" id="metric-bar">
        ${isTiming ? `
        <div class="metric-head">
          <div class="metric-head-title">
            <span class="metric-kicker">Timing timeline</span>
            <span class="metric-note">Teaching example timings, not real measurements.</span>
          </div>
          <div class="metric-elapsed" id="metric-elapsed" aria-live="polite">
            <span class="metric-elapsed-label">Elapsed</span>
            <strong id="metric-elapsed-value">—</strong>
            <span class="metric-elapsed-of">of <span id="metric-total-value">${totalMetric.base} ${totalMetric.unit}</span> total</span>
          </div>
        </div>
        <div class="metric-timeline" id="metric-timeline" aria-hidden="true">
          ${timingParts.map(function (m, i) {
            return `<div class="metric-seg" data-seg="${i}" style="flex: ${m.base} 1 0; --seg-tone: ${segTones[i % segTones.length]};" title="${m.label}: ${m.base} ${m.unit}">
              <i class="metric-seg-fill"></i>
            </div>`;
          }).join("")}
        </div>` : ""}
        <div class="metric-cells">
          ${lesson.metrics.map(function (m, i) {
            const isTotal = isTiming && i === lesson.metrics.length - 1;
            return `<div class="metric-cell${isTotal ? " is-total" : ""}" id="metric-${i}">
              <div class="metric-label">${m.label}</div>
              <div class="metric-value">${isTiming ? "—" : metricText(m.base, m.unit)}</div>
            </div>`;
          }).join("")}
        </div>
      </div>

      <div class="lesson-layout" id="lesson-layout">
        <div class="lesson-main">
          <div class="diagram-card" id="diagram-card">
            <div class="diagram-stage" id="diagram-stage"></div>
            <div class="diagram-caption" id="diagram-caption">
              <span class="cap-step" id="cap-step">Step 1</span>
              <span class="cap-title" id="cap-title"></span>
            </div>
            <div class="diagram-legend" id="diagram-legend">
              <span><i></i>request</span>
              <span><i class="resp"></i>response</span>
              <span><i class="hand"></i>handshake</span>
            </div>
            <button class="icon-btn diagram-fullscreen-close" id="btn-close-fullscreen" title="Exit full screen">×</button>

            <div class="player-panel" id="player-panel">
              <div class="player-head">
                <div class="diagram-status" id="diagram-status"><i></i><span id="status-text">live</span></div>
                <div class="player-step-meta">
                  <span class="player-completed" id="player-completed">0 of ${lesson.stepCount} completed</span>
                  <span class="player-step-count">Step <b id="cur-step-num">${AppState.currentStep}</b> of ${lesson.stepCount}</span>
                </div>
              </div>

              <div class="player-rail steps-scroll" id="player-rail">
                <div class="steps-track" id="steps-track"></div>
              </div>

              <div class="player-controls">
                <div class="player-transport">
                  <button type="button" class="player-btn" id="btn-replay" title="Replay this step (R)" aria-label="Replay this step">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 2.6-6.3"/><path d="M3 4v5h5"/></svg>
                  </button>
                  <button type="button" class="player-btn" id="btn-prev-step" title="Previous step (←)" aria-label="Previous step">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>
                  </button>
                  <button type="button" class="player-btn is-primary" id="btn-pause" title="Pause traffic (Space)" aria-label="Pause traffic" aria-pressed="false">
                    <svg class="pause-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>
                    <span class="pause-label">Pause</span>
                  </button>
                  <button type="button" class="player-btn" id="btn-next-step" title="Next step (→)" aria-label="Next step">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg>
                  </button>
                </div>
                <div class="player-tools">
                  <button type="button" class="player-btn player-speed" id="btn-speed" title="Playback speed" aria-label="Playback speed: 1x">1×</button>
                  <div class="player-settings-wrap">
                    <button type="button" class="player-btn" id="btn-settings" title="Diagram settings" aria-label="Diagram settings" aria-expanded="false" aria-controls="player-menu">
                      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.09a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.09a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
                    </button>
                    <div class="player-menu" id="player-menu" hidden>
                      <button type="button" id="menu-reset-view">
                        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 2.6-6.3"/><path d="M3 4v5h5"/></svg> Reset view
                      </button>
                      <button type="button" id="menu-replay">
                        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg> Replay this step
                      </button>
                      <p class="menu-note">Drag the scene to pan the plane. Double-click it to reset the view.</p>
                    </div>
                  </div>
                  <button type="button" class="player-btn" id="btn-fullscreen" title="Full screen diagram" aria-label="Full screen diagram">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/></svg>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div class="lesson-bottom-nav">
            <button class="btn nav-btn back" id="btn-back" disabled title="Previous step (arrow left)">
              <svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg>
              <span>Back</span>
            </button>
            <button class="btn nav-btn next" id="btn-next" title="Next step (arrow right)">
              <span class="next-kicker" id="next-kicker">Next step</span>
              <span class="next-title" id="next-title">Next: ${lesson.steps[Math.min(AppState.currentStep, lesson.steps.length - 1)]?.title || ""}</span>
              <svg class="next-arrow" viewBox="0 0 24 24"><path d="M9 18l6-6-6-6"/></svg>
            </button>
          </div>
          <div class="shortcut-row">
            <span><kbd>←</kbd><kbd>→</kbd> navigate</span>
            <span><kbd>R</kbd> replay</span>
            <span><kbd>Space</kbd> pause</span>
            <span><kbd>Ctrl+K</kbd> search</span>
          </div>
        </div>

        <aside class="lesson-sidebar">
          <div class="side-card step-card">
            <div class="side-card-head">
              <span class="side-step-label">${t("step")} ${AppState.currentStep} / ${lesson.stepCount}</span>
              <span class="side-step-badge">live</span>
            </div>
            <h2 class="side-step-title" id="side-step-title">${lesson.steps[AppState.currentStep - 1]?.title || ""}</h2>
            <p class="side-step-text" id="side-step-text">${lesson.steps[AppState.currentStep - 1]?.text || ""}</p>
          </div>

          <div class="side-card about-card">
            <div class="side-block">
              <p class="eyebrow">${t("problem")}</p>
              <p>${lesson.problem}</p>
            </div>
            <div class="side-block key-idea">
              <p class="eyebrow">${t("keyIdea")}</p>
              <p>${lesson.keyIdea}</p>
            </div>
          </div>

          <div class="side-card learn-card">
            <h3>${t("youllLearn")}</h3>
            <ul class="learn-list">
              ${lesson.learn.map(function (item) {
                return `<li><span class="learn-check"><svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg></span>${item}</li>`;
              }).join("")}
            </ul>
          </div>

          <div class="side-card progress-card" id="lesson-progress-card">
            <p class="eyebrow">${t("progress")}</p>
            <h2 class="progress-title" id="progress-title">0 of ${lesson.stepCount} steps completed</h2>
            <div class="progress-meter" id="lesson-progress-meter" role="progressbar" aria-valuemin="0" aria-valuemax="${lesson.stepCount}" aria-valuenow="0" aria-label="Lesson progress"><i id="lesson-progress-fill"></i></div>
            <p class="progress-text" id="progress-text">Complete each step to finish the lesson.</p>
            <div class="progress-actions" id="progress-actions"></div>
          </div>
        </aside>
      </div>
    `;

    this.root.appendChild(container);

    // Populate the numbered step tracker
    const track = container.querySelector("#steps-track");
    lesson.steps.forEach(function (s, i) {
      const n = i + 1;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "step-node";
      btn.dataset.step = String(n);
      btn.textContent = String(n);
      btn.title = "Step " + n + ": " + s.title;
      btn.setAttribute("aria-label", "Step " + n + ": " + s.title);
      track.appendChild(btn);
      if (i < lesson.steps.length - 1) {
        const connector = document.createElement("span");
        connector.className = "step-connector";
        connector.setAttribute("aria-hidden", "true");
        track.appendChild(connector);
      }
    });

    // Bind lesson interactions
    AppLesson.bind(container, lesson);
    AppLesson.renderStep(AppState.currentStep);
    AppRouter.updateOutlineProgress();
  },

  renderNotFound() {
    this.clear();
    AppUI.closeDrawer();
    AppUI.closeSearch();
    document.title = "Lesson not found — Design Easy";

    const container = document.createElement("div");
    container.className = "page not-found";
    container.innerHTML = `
      <h1>404</h1>
      <p>That lesson isn't in the course outline. All 40 lessons are free and listed on the home page.</p>
      <button class="btn btn-green" id="btn-back-home">Back to home</button>
    `;
    this.root.appendChild(container);
    container.querySelector("#btn-back-home").addEventListener("click", function () {
      AppRouter.navigate("#/");
    });
  },

  renderPrivacyPolicy() {
    this.clear();
    AppUI.closeDrawer();
    AppUI.closeSearch();
    document.title = t("legalPrivacyTitle") + " — Design Easy";

    const container = document.createElement("div");
    container.className = "page legal-page";
    container.id = "privacy-view";
    container.innerHTML = `
      <div class="legal-header">
        <button class="btn btn-ghost icon-btn round" id="legal-back" title="${t("legalBack")}">←</button>
        <h1 class="legal-title">${t("legalPrivacyTitle")}</h1>
      </div>
      <div class="legal-content">
        <p>${t("legalIntro")}</p>
        <h2>${t("legalDataCollected")}</h2>
        <p>${t("legalLocalStorage")}</p>
        <h2>Cookies &amp; Tracking</h2>
        <p>${t("legalCookies")}</p>
        <h2>Your Rights</h2>
        <p>${t("legalYourRights")}</p>
        <p>${t("legalContact")}</p>
        <p class="legal-updated">${t("legalLastUpdated")}</p>
      </div>
      <div class="legal-footer">
        <button class="btn btn-green" id="legal-back-home">${t("legalBack")}</button>
      </div>
    `;
    this.root.appendChild(container);
    container.querySelector("#legal-back").addEventListener("click", function () { AppRouter.navigate("#/"); });
    container.querySelector("#legal-back-home").addEventListener("click", function () { AppRouter.navigate("#/"); });
  },

  renderTerms() {
    this.clear();
    AppUI.closeDrawer();
    AppUI.closeSearch();
    document.title = t("legalTermsTitle") + " — Design Easy";

    const container = document.createElement("div");
    container.className = "page legal-page";
    container.id = "terms-view";
    container.innerHTML = `
      <div class="legal-header">
        <button class="btn btn-ghost icon-btn round" id="legal-back" title="${t("legalBack")}">←</button>
        <h1 class="legal-title">${t("legalTermsTitle")}</h1>
      </div>
      <div class="legal-content">
        <p>${t("legalTermsIntro")}</p>
        <h2>Use of the App</h2>
        <p>${t("legalUse")}</p>
        <h2>${t("legalNoWarranty").split(". ")[0]}</h2>
        <p>${t("legalNoWarranty")}</p>
        <h2>${t("legalNoLiability")}</h2>
        <p>${t("legalChanges")}</p>
        <p>${t("legalGoverning")}</p>
        <p class="legal-updated">${t("legalLastUpdated")}</p>
      </div>
      <div class="legal-footer">
        <button class="btn btn-green" id="legal-back-home">${t("legalBack")}</button>
      </div>
    `;
    this.root.appendChild(container);
    container.querySelector("#legal-back").addEventListener("click", function () { AppRouter.navigate("#/"); });
    container.querySelector("#legal-back-home").addEventListener("click", function () { AppRouter.navigate("#/"); });
  }
};
