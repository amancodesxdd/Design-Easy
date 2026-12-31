/* ============================================================
   Design Easy — lesson player
   Step navigation, playback controls, progress, metrics, diagram.
   ============================================================ */

const AppLesson = {
  lesson: null,
  container: null,
  raf: null,
  stepStartTime: 0,
  speed: 1,
  _lessonId: null,
  _timing: false,
  _hasFigures: false,

  bind(container, lesson) {
    this.container = container;
    this.lesson = lesson;
    this.stop();

    const self = this;
    this._timing = lesson.metrics.length > 1 &&
      lesson.metrics[lesson.metrics.length - 1].label.toUpperCase() === "TOTAL" &&
      lesson.metrics.every(function (m) { return m.unit === "ms"; });
    this._hasFigures = lesson.steps.some(function (s) {
      return Array.isArray(s.figures) && s.figures.length > 0;
    });

    // Keep playback speed while stepping through a lesson, reset for a new lesson.
    if (this._lessonId !== lesson.id) {
      this._lessonId = lesson.id;
      this.speed = 1;
    }
    if (window.AppDiagram && AppDiagram.setSpeed) AppDiagram.setSpeed(this.speed);
    this.updateSpeedButton();

    // Transport controls
    container.querySelector("#btn-replay").addEventListener("click", function () {
      AppLesson.replay();
    });
    container.querySelector("#btn-pause").addEventListener("click", function () {
      AppLesson.togglePause();
    });
    container.querySelector("#btn-prev-step").addEventListener("click", function () {
      AppLesson.goToStep(AppState.currentStep - 1);
    });
    container.querySelector("#btn-next-step").addEventListener("click", function () {
      AppLesson.goToStep(AppState.currentStep + 1);
    });
    container.querySelector("#btn-speed").addEventListener("click", function () {
      AppLesson.cycleSpeed();
    });

    // Settings popover
    container.querySelector("#btn-settings").addEventListener("click", function (e) {
      e.stopPropagation();
      AppLesson.toggleSettingsMenu();
    });
    container.querySelector("#menu-reset-view").addEventListener("click", function () {
      if (window.AppDiagram && AppDiagram.resetView) AppDiagram.resetView();
      AppLesson.closeSettingsMenu();
      AppLesson.showToast("View reset");
    });
    container.querySelector("#menu-replay").addEventListener("click", function () {
      AppLesson.closeSettingsMenu();
      AppLesson.replay();
    });

    // Fullscreen
    container.querySelector("#btn-fullscreen").addEventListener("click", function () {
      AppLesson.toggleFullscreen();
    });
    container.querySelector("#btn-close-fullscreen").addEventListener("click", function () {
      AppLesson.exitFullscreen();
    });

    // Bottom navigation (context-aware: next step, finish lesson, or next lesson)
    container.querySelector("#btn-back").addEventListener("click", function () {
      AppLesson.goToStep(AppState.currentStep - 1);
    });
    container.querySelector("#btn-next").addEventListener("click", function () {
      AppLesson.handleNextAction();
    });

    // Progress card actions (delegated: the action changes per step)
    const actions = container.querySelector("#progress-actions");
    if (actions) {
      actions.addEventListener("click", function (e) {
        const btn = e.target.closest("button");
        if (!btn) return;
        if (btn.id === "btn-mark-done") AppLesson.markCurrentStepDone();
        else if (btn.id === "btn-complete-lesson") AppLesson.completeLesson();
        else if (btn.id === "btn-review") AppLesson.goToStep(1);
      });
    }

    // Numbered step rail
    container.querySelectorAll(".step-node").forEach(function (node) {
      node.addEventListener("click", function () {
        const step = parseInt(node.dataset.step, 10);
        if (!isNaN(step)) AppLesson.goToStep(step);
      });
    });

    // Close the settings popover when clicking elsewhere
    if (!this._docClickHandler) {
      this._docClickHandler = function (e) {
        if (!AppLesson.container) return;
        const wrap = AppLesson.container.querySelector(".player-settings-wrap");
        if (wrap && !wrap.contains(e.target)) AppLesson.closeSettingsMenu();
      };
      document.addEventListener("click", this._docClickHandler);
    }

    // Global keyboard shortcuts (registered once, guarded while typing or in modals)
    this.initShortcuts();
  },

  initShortcuts() {
    if (this._keyHandler) return;
    this._keyHandler = function (e) {
      const view = document.getElementById("lesson-view");
      if (!view || !AppState.currentLesson) return;
      const target = e.target;
      const tag = (target && target.tagName) || "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (target && target.isContentEditable)) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (AppState.isSearchOpen) return;
      if (e.key === "Escape") {
        const menu = view.querySelector("#player-menu");
        if (menu && !menu.hidden) {
          e.preventDefault();
          AppLesson.closeSettingsMenu();
          return;
        }
        if (AppState.isFullscreen) {
          e.preventDefault();
          AppLesson.exitFullscreen();
          return;
        }
      }
      const signin = document.getElementById("signin-modal");
      if (signin && !signin.hidden) return;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        AppLesson.goToStep(AppState.currentStep - 1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        AppLesson.goToStep(AppState.currentStep + 1);
      } else if (e.key === "r" || e.key === "R") {
        e.preventDefault();
        AppLesson.replay();
      } else if (e.key === " ") {
        e.preventDefault();
        AppLesson.togglePause();
      }
    };
    document.addEventListener("keydown", this._keyHandler);
  },

  renderStep(step) {
    if (!this.lesson) return;
    step = Math.min(Math.max(step, 1), this.lesson.steps.length);
    AppState.currentStep = step;

    const lesson = this.lesson;
    const stepData = lesson.steps[step - 1];
    if (!stepData) return;

    const container = this.container;

    // Step rail + progress card
    this.updateStepTracker();
    this.updateProgressUI();

    // Caption
    container.querySelector("#cur-step-num").textContent = step;
    container.querySelector("#cap-step").textContent = "STEP " + step;
    container.querySelector("#cap-title").textContent = stepData.title;

    // Sidebar step card
    const sideLabel = container.querySelector(".side-step-label");
    if (sideLabel) sideLabel.textContent = t("step") + " " + step + " / " + lesson.steps.length;
    container.querySelector("#side-step-title").textContent = stepData.title;
    container.querySelector("#side-step-text").textContent = stepData.text;
    container.querySelector(".side-step-badge").textContent = AppState.paused ? "paused" : "live";

    // Pause button + diagram card state
    this.updatePauseButton();
    const card = container.querySelector("#diagram-card");
    if (card) card.classList.toggle("is-paused", AppState.paused);

    // Navigation buttons
    this.updateNavButtons();

    // Metrics (timing lessons show elapsed time and a phase timeline)
    this.updateMetrics(stepData.figures || lesson.metrics.map(function () { return "—"; }));

    // Diagram
    AppDiagram.render(stepData, lesson, AppState.paused);

    AppRouter.updateOutlineProgress();
    AppUI.syncDrawer();
  },

  updateStepTracker() {
    if (!this.lesson || !this.container) return;
    const lesson = this.lesson;
    const step = AppState.currentStep;
    const p = AppState.getLessonProgress(lesson.id);
    const done = {};
    p.completedSteps.forEach(function (s) { done[s] = true; });

    this.container.querySelectorAll(".step-node").forEach(function (node) {
      const n = parseInt(node.dataset.step, 10);
      const isDone = !!done[n];
      const isCurrent = n === step;
      node.classList.toggle("is-done", isDone);
      node.classList.toggle("is-active", isCurrent);
      node.classList.toggle("is-upcoming", !isDone && !isCurrent);
      if (isCurrent) node.setAttribute("aria-current", "step");
      else node.removeAttribute("aria-current");
      const state = isCurrent ? "current step" : isDone ? "completed" : "upcoming";
      const title = (lesson.steps[n - 1] || {}).title || "";
      node.setAttribute("aria-label", "Step " + n + " (" + state + "): " + title);
    });
    this.container.querySelectorAll(".step-connector").forEach(function (conn, i) {
      conn.classList.toggle("is-done", !!done[i + 1]);
    });

    const activeNode = this.container.querySelector(".step-node.is-active");
    const scroller = this.container.querySelector(".steps-scroll");
    if (activeNode && scroller) {
      const targetLeft = activeNode.offsetLeft - scroller.clientWidth / 2 + activeNode.clientWidth / 2;
      scroller.scrollTo({ left: Math.max(0, targetLeft), behavior: "smooth" });
    }

    const completedEl = this.container.querySelector("#player-completed");
    if (completedEl) {
      completedEl.textContent = p.completedSteps.length + " of " + lesson.steps.length + " completed";
    }
  },

  updateProgressUI() {
    if (!this.lesson || !this.container) return;
    const lesson = this.lesson;
    const total = lesson.steps.length;
    const step = AppState.currentStep;
    const p = AppState.getLessonProgress(lesson.id);
    const completed = p.completedSteps.filter(function (s) { return s >= 1 && s <= total; }).length;
    const allDone = completed >= total;
    const atEnd = step >= total;

    const card = this.container.querySelector("#lesson-progress-card");
    const title = this.container.querySelector("#progress-title");
    const fill = this.container.querySelector("#lesson-progress-fill");
    const meter = this.container.querySelector("#lesson-progress-meter");
    const text = this.container.querySelector("#progress-text");
    const actions = this.container.querySelector("#progress-actions");
    if (!card || !title || !fill || !meter || !text || !actions) return;

    title.textContent = completed + " of " + total + " steps completed";
    fill.style.width = Math.round((completed / total) * 100) + "%";
    meter.setAttribute("aria-valuenow", String(completed));
    meter.setAttribute("aria-valuetext", completed + " of " + total + " steps completed");
    card.classList.toggle("is-complete", allDone);

    let html = "";
    if (allDone) {
      text.textContent = "Lesson complete — nicely done. Your progress is saved in this browser.";
      const next = this.nextLesson();
      if (next) {
        html += `<a class="btn btn-sm btn-green" href="${lessonUrl(next.id, 1)}" id="btn-next-lesson">Next lesson: ${next.title} <span aria-hidden="true">→</span></a>`;
      } else {
        html += `<a class="btn btn-sm btn-green" href="#/course" id="btn-back-course">Back to course</a>`;
      }
      html += `<button class="btn btn-sm btn-ghost" type="button" id="btn-review">Review from step 1</button>`;
    } else if (atEnd) {
      text.textContent = "You're on the last step. Complete it to finish the lesson.";
      html += `<button class="btn btn-sm btn-green" type="button" id="btn-complete-lesson">Complete lesson</button>`;
    } else {
      text.textContent = "Complete each step to finish the lesson.";
      if (p.completedSteps.indexOf(step) !== -1) {
        html += `<span class="progress-done-tag"><svg viewBox="0 0 24 24" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>Step ${step} complete</span>`;
      } else {
        html += `<button class="btn btn-sm btn-ghost" type="button" id="btn-mark-done">Mark step ${step} done</button>`;
      }
    }
    actions.innerHTML = html;
  },

  nextLesson() {
    if (!this.lesson) return null;
    const i = LESSONS.indexOf(this.lesson);
    return i >= 0 && i < LESSONS.length - 1 ? LESSONS[i + 1] : null;
  },

  updateNavButtons() {
    if (!this.lesson || !this.container) return;
    const lesson = this.lesson;
    const total = lesson.steps.length;
    const step = AppState.currentStep;
    const p = AppState.getLessonProgress(lesson.id);
    const allDone = p.completedSteps.length >= total;

    const backBtn = this.container.querySelector("#btn-back");
    const nextBtn = this.container.querySelector("#btn-next");
    const prevBtn = this.container.querySelector("#btn-prev-step");
    const nextStepBtn = this.container.querySelector("#btn-next-step");
    const nextKicker = this.container.querySelector("#next-kicker");
    const nextTitle = this.container.querySelector("#next-title");

    if (backBtn) backBtn.disabled = step <= 1;
    if (prevBtn) prevBtn.disabled = step <= 1;
    if (nextStepBtn) {
      nextStepBtn.disabled = step >= total;
      nextStepBtn.title = step >= total ? "Last step" : "Next step (→)";
    }

    if (!nextBtn) return;
    const nextStep = lesson.steps[step];
    if (nextStep) {
      nextBtn.disabled = false;
      nextBtn.classList.remove("is-finish", "is-complete");
      if (nextKicker) nextKicker.textContent = "Next step";
      if (nextTitle) nextTitle.textContent = "Next: " + nextStep.title;
      nextBtn.title = "Next step (arrow right)";
    } else if (!allDone) {
      nextBtn.disabled = false;
      nextBtn.classList.add("is-finish");
      nextBtn.classList.remove("is-complete");
      if (nextKicker) nextKicker.textContent = "Final step";
      if (nextTitle) nextTitle.textContent = "Complete this lesson";
      nextBtn.title = "Mark this step complete";
    } else {
      const next = this.nextLesson();
      nextBtn.disabled = false;
      nextBtn.classList.remove("is-finish");
      nextBtn.classList.add("is-complete");
      if (next) {
        if (nextKicker) nextKicker.textContent = "Lesson complete";
        if (nextTitle) nextTitle.textContent = "Next: " + next.title;
        nextBtn.title = "Open the next lesson";
      } else {
        if (nextKicker) nextKicker.textContent = "Course complete";
        if (nextTitle) nextTitle.textContent = "Back to the course outline";
        nextBtn.title = "Back to the course outline";
      }
    }
  },

  handleNextAction() {
    if (!this.lesson) return;
    const total = this.lesson.steps.length;
    const step = AppState.currentStep;
    if (step < total) {
      this.goToStep(step + 1);
      return;
    }
    const p = AppState.getLessonProgress(this.lesson.id);
    if (p.completedSteps.length < total) {
      this.completeLesson();
      return;
    }
    const next = this.nextLesson();
    if (next) location.hash = lessonUrl(next.id, 1);
    else location.hash = "#/course";
  },

  updateMetrics(figures) {
    const container = this.container;
    const timing = this._timing;
    figures.forEach(function (val, i) {
      const cell = container.querySelector("#metric-" + i);
      if (!cell) return;
      const valueEl = cell.querySelector(".metric-value");
      if (!valueEl) return;
      if (timing) {
        const pending = val === "—" || val === undefined;
        valueEl.textContent = pending ? "—" : val;
        cell.classList.toggle("is-active", !pending);
        cell.classList.toggle("is-pending", pending);
      } else if (val !== "—" && val !== undefined) {
        valueEl.textContent = val;
        cell.classList.add("is-active");
      }
    });
    // Highlight current metric column if step has a specific index
    const step = this.lesson.steps[AppState.currentStep - 1];
    if (step && step.metricIndex !== undefined) {
      container.querySelectorAll(".metric-cell").forEach(function (cell, i) {
        cell.classList.toggle("is-active", i === step.metricIndex);
      });
    }
    if (timing) this.updateTimeline(figures);
  },

  updateTimeline(figures) {
    if (!this.lesson || !this.container) return;
    const metrics = this.lesson.metrics;
    const totalIdx = metrics.length - 1;
    const totalBase = metrics[totalIdx].base || 1;
    const unit = metrics[totalIdx].unit || "";
    const segs = this.container.querySelectorAll(".metric-seg");
    let sum = 0;

    segs.forEach(function (seg, i) {
      const base = metrics[i].base || 1;
      const raw = figures[i];
      const pending = raw === "—" || raw === undefined;
      const num = pending ? 0 : parseFloat(String(raw).replace(/[^0-9.\-]/g, ""));
      const val = isNaN(num) ? 0 : num;
      const pct = Math.max(0, Math.min(100, (val / base) * 100));
      const fill = seg.querySelector(".metric-seg-fill");
      if (fill) fill.style.width = pct.toFixed(1) + "%";
      seg.classList.toggle("is-pending", pending);
      seg.classList.toggle("is-filled", !pending && pct > 0);
      seg.title = metrics[i].label + ": " + (pending ? "not reached yet" : raw) + " (baseline " + base + " " + metrics[i].unit + ")";
      if (!pending) sum += val;
    });

    const totalRaw = figures[totalIdx];
    let elapsed = null;
    if (totalRaw !== "—" && totalRaw !== undefined) {
      const parsed = parseFloat(String(totalRaw).replace(/[^0-9.\-]/g, ""));
      elapsed = isNaN(parsed) ? sum : parsed;
    }

    const elapsedEl = this.container.querySelector("#metric-elapsed-value");
    const totalEl = this.container.querySelector("#metric-total-value");
    const wrap = this.container.querySelector("#metric-elapsed");
    if (elapsedEl) elapsedEl.textContent = elapsed === null ? "—" : elapsed + " " + unit;
    if (totalEl) totalEl.textContent = totalBase + " " + unit;
    if (wrap) wrap.classList.toggle("is-over", elapsed !== null && elapsed > totalBase);
  },

  goToStep(step) {
    if (!this.lesson) return;
    const total = this.lesson.steps.length;
    step = Math.min(Math.max(step, 1), total);
    if (step === AppState.currentStep) {
      this.replay();
      return;
    }
    // Moving forward marks the steps you pass as completed.
    if (step > AppState.currentStep) {
      for (let s = AppState.currentStep; s < step; s++) {
        AppState.markStepDone(this.lesson.id, s);
      }
    }
    this.stop();
    AppState.paused = false;
    this.closeSettingsMenu();
    this.updatePauseButton();
    this.renderStep(step);
    location.hash = "#/lesson/" + this.lesson.id + "/" + step;
  },

  replay() {
    if (!this.lesson) return;
    this.stop();
    AppState.paused = false;
    this.updatePauseButton();
    AppDiagram.render(this.lesson.steps[AppState.currentStep - 1], this.lesson, false);
    this.renderStep(AppState.currentStep);
  },

  togglePause() {
    if (!this.lesson) return;
    AppState.paused = !AppState.paused;
    const step = this.lesson.steps[AppState.currentStep - 1];
    AppDiagram.render(step, this.lesson, AppState.paused);
    this.syncPauseUI();
  },

  syncPauseUI() {
    if (!this.container) return;
    const paused = AppState.paused;
    const card = this.container.querySelector("#diagram-card");
    if (card) card.classList.toggle("is-paused", paused);
    const status = this.container.querySelector("#diagram-status");
    if (status) {
      const dot = status.querySelector("i");
      const txt = status.querySelector("span");
      if (dot) dot.style.background = paused ? "var(--orange)" : "var(--green-deep)";
      if (txt) txt.textContent = paused ? "paused" : "live";
    }
    const badge = this.container.querySelector(".side-step-badge");
    if (badge) badge.textContent = paused ? "paused" : "live";
    this.updatePauseButton();
  },

  updatePauseButton() {
    if (!this.container) return;
    const btn = this.container.querySelector("#btn-pause");
    if (!btn) return;
    const paused = AppState.paused;
    const label = btn.querySelector(".pause-label");
    if (label) label.textContent = paused ? "Play" : "Pause";
    btn.title = (paused ? "Resume traffic" : "Pause traffic") + " (Space)";
    btn.setAttribute("aria-pressed", paused ? "true" : "false");
    btn.setAttribute("aria-label", paused ? "Resume traffic" : "Pause traffic");
    btn.classList.toggle("is-playing", paused);
    const icon = btn.querySelector(".pause-icon");
    if (icon) {
      icon.innerHTML = paused
        ? `<path d="M8 5v14l11-7z"/>`
        : `<rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/>`;
    }
  },

  cycleSpeed() {
    const speeds = [0.5, 1, 1.5, 2];
    const idx = speeds.indexOf(this.speed);
    this.speed = speeds[(idx + 1) % speeds.length];
    if (window.AppDiagram && AppDiagram.setSpeed) AppDiagram.setSpeed(this.speed);
    this.updateSpeedButton();
    this.showToast("Playback speed: " + this.speed + "×");
  },

  updateSpeedButton() {
    if (!this.container) return;
    const btn = this.container.querySelector("#btn-speed");
    if (!btn) return;
    btn.textContent = this.speed + "×";
    btn.setAttribute("aria-label", "Playback speed: " + this.speed + "x");
    btn.classList.toggle("is-changed", this.speed !== 1);
  },

  toggleSettingsMenu() {
    if (!this.container) return;
    const menu = this.container.querySelector("#player-menu");
    const btn = this.container.querySelector("#btn-settings");
    if (!menu || !btn) return;
    const open = menu.hidden;
    menu.hidden = !open;
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    btn.classList.toggle("is-open", open);
  },

  closeSettingsMenu() {
    if (!this.container) return;
    const menu = this.container.querySelector("#player-menu");
    const btn = this.container.querySelector("#btn-settings");
    if (menu && !menu.hidden) menu.hidden = true;
    if (btn) {
      btn.setAttribute("aria-expanded", "false");
      btn.classList.remove("is-open");
    }
  },

  toggleFullscreen() {
    const card = this.container.querySelector("#diagram-card");
    if (!card) return;
    if (AppState.isFullscreen) {
      this.exitFullscreen();
    } else {
      AppState.isFullscreen = true;
      this.closeSettingsMenu();
      card.classList.add("is-fullscreen");
      document.body.classList.add("diagram-lock");
    }
  },

  exitFullscreen() {
    AppState.isFullscreen = false;
    const card = this.container.querySelector("#diagram-card");
    if (card) card.classList.remove("is-fullscreen");
    document.body.classList.remove("diagram-lock");
  },

  stop() {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = null;
  },

  markCurrentStepDone() {
    if (!this.lesson) return;
    const step = AppState.currentStep;
    AppState.markStepDone(this.lesson.id, step);
    this.updateStepTracker();
    this.updateProgressUI();
    this.updateNavButtons();
    this.showToast("Step " + step + " marked done");
    AppRouter.updateOutlineProgress();
    AppUI.syncDrawer();
  },

  completeLesson() {
    if (!this.lesson) return;
    const total = this.lesson.steps.length;
    for (let s = 1; s <= total; s++) {
      AppState.markStepDone(this.lesson.id, s);
    }
    this.updateStepTracker();
    this.updateProgressUI();
    this.updateNavButtons();
    this.showToast("Lesson complete — " + total + " of " + total + " steps done");
    AppRouter.updateOutlineProgress();
    AppUI.syncDrawer();
  },

  showToast(msg) {
    AppUI.showToast(msg);
  }
};
