/* ============================================================
   Design Easy — app state
   localStorage progress and theme. All lessons free.
   ============================================================ */

const STORAGE_KEYS = {
  PROGRESS: "dts-progress",
  THEME: "dts-theme"
};

const AppState = {
  theme: "light",
  progress: {}, // lessonId -> { completedSteps: number[], lastCompletedLessonId?, lastStep? }
  currentLesson: null,
  currentStep: 1,
  paused: false,
  isFullscreen: false,
  isDrawerOpen: false,
  isSearchOpen: false,

  init() {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.PROGRESS);
      this.progress = saved ? JSON.parse(saved) : {};
    } catch (e) {
      this.progress = {};
    }

    try {
      const t = localStorage.getItem(STORAGE_KEYS.THEME);
      if (t === "dark" || t === "light") this.theme = t;
    } catch (e) { /* ignore */ }

    document.documentElement.setAttribute("data-theme", this.theme);
  },

  saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEYS.PROGRESS, JSON.stringify(this.progress));
    } catch (e) { /* ignore */ }
  },

  setTheme(theme) {
    this.theme = theme;
    document.documentElement.setAttribute("data-theme", theme);
    try { localStorage.setItem(STORAGE_KEYS.THEME, theme); } catch (e) { /* ignore */ }
  },

  toggleTheme() {
    this.setTheme(this.theme === "light" ? "dark" : "light");
  },

  getLessonProgress(lessonId) {
    return this.progress[lessonId] || { completedSteps: [], lastStep: 1 };
  },

  markStepDone(lessonId, step) {
    const p = this.getLessonProgress(lessonId);
    if (!p.completedSteps.includes(step)) {
      p.completedSteps.push(step);
      p.completedSteps.sort(function (a, b) { return a - b; });
    }
    p.lastStep = Math.max(p.lastStep || 1, step);
    p.lastCompletedLessonId = lessonId;
    this.progress[lessonId] = p;
    this.saveProgress();
    return p;
  },

  completedLessonIds() {
    return Object.keys(this.progress).filter(function (id) {
      const p = this.progress[id];
      const lesson = findLesson(id);
      return lesson && p.completedSteps.length >= lesson.steps.length;
    }, this);
  },

  progressPercent() {
    const total = LESSONS.reduce(function (sum, l) { return sum + l.steps.length; }, 0);
    const done = Object.values(this.progress).reduce(function (sum, p) { return sum + p.completedSteps.length; }, 0);
    return total ? Math.round((done / total) * 100) : 0;
  }
};

function findLesson(id) {
  return LESSONS.find(function (l) { return l.id === id; });
}

function lessonUrl(lessonId, step) {
  return "#/lesson/" + lessonId + "/" + (step || 1);
}
