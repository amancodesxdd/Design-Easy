/* ============================================================
   Design Easy — English strings
   ============================================================ */

const STRINGS = {
  search: "Search lessons & concepts…", books: "Books", course: "Course",
  themeDark: "Switch to dark theme", themeLight: "Switch to light theme", signIn: "Sign in with Google",
  menu: "Open menu", home: "Home", lesson: "Lesson", lessons: "lessons", modules: "modules", step: "Step",
  of: "of", min: "min", beginner: "Beginner", intermediate: "Intermediate", advanced: "Advanced",
  replay: "Replay this step", pause: "Pause traffic", resume: "Resume traffic",
  fullscreen: "Show the diagram full screen", exitFullscreen: "Exit full screen", back: "Back", next: "Next",
  inThisLesson: "In this lesson", problem: "Problem", keyIdea: "Key idea", youllLearn: "You'll learn",
  readLesson: "Read lesson", continueLearning: "Continue learning", startCourse: "Start the course", continueCourse: "Continue course", courseComplete: "Course complete",
  browseOutline: "Browse the outline", allFree: "All 40 lessons free", progress: "Your progress",
  notStarted: "Not started", howItWorks: "How it works", features: "Features", useCases: "Use cases",
  faq: "FAQ", techRefs: "Technical references", moreFromUs: "More from us",
  disclaimer: "The diagrams and timings are teaching examples. For production decisions, measure your own workload and test how the system behaves under load.",
  support: "Customer support", pricing: "Pricing", about: "About", contact: "Contact", privacy: "Privacy",
  terms: "Terms of Service", close: "Close", noResults: "No lessons found", searchHint: "Type to search lessons, concepts, and steps",
  localProgress: "Saved in this browser", homeTitle: "System Design in 40 Animated Lessons",
  courseOutline: "The Design Easy course outline", startHere: "Start here", viewOutline: "View the full outline",
  completed: "Completed", continue: "Continue", outlineIntro: "Forty interactive lessons, nine modules, no locked content. Trace requests through real architectures and build judgment one step at a time.",
  readTime: "read", allFreeShort: "100% free", searchResults: "results", lessonOf: "Lesson", keyboard: "Shortcuts",
  legalPrivacyTitle: "Privacy Policy",
  legalTermsTitle: "Terms & Conditions",
  legalBack: "Back to home",
  legalIntro: "Design Easy is a free, client-side system design learning app. It runs entirely in your browser and does not send your data to any server.",
  legalDataCollected: "We do not collect personal data.",
  legalLocalStorage: "Your lesson progress and theme preference are saved to your browser's local storage (keys: dts-progress, dts-theme). This data stays on your device and is never transmitted anywhere. You can clear it at any time by clearing your browser data or completing the course again.",
  legalCookies: "This site does not set cookies and does not use third-party tracking, analytics, or advertising scripts. The only storage used is your browser's local storage for your own progress and theme.",
  legalYourRights: "Because no personal data is collected or stored on any server, there is nothing to access, correct, or delete on our side. To remove your local progress and theme, clear your browser's site data for this page.",
  legalContact: "Questions? You can reach us through the course footer contact link.",
  legalLastUpdated: "Last updated: December 2026",
  legalTermsIntro: "These terms govern your use of Design Easy (designeasy.app), a free system design learning application.",
  legalUse: "Use of the app. All 40 lessons are free and unlocked. There is no paywall, no account requirement, and no premium tier.",
  legalNoWarranty: "No warranty. Design Easy is provided \"as is\" for teaching purposes. The diagrams, timings, and traffic figures are teaching examples, not real measurements. For production decisions, measure your own workload and test how the system behaves under load.",
  legalNoLiability: "Limitation of liability. To the fullest extent permitted by law, the creators are not liable for any damages arising from your use of or reliance on Design Easy.",
  legalChanges: "Changes. We may update these terms and the privacy policy from time to time. Continued use of the app constitutes acceptance of the updated terms.",
  legalGoverning: "Governing law. These terms are governed by the laws of the jurisdiction in which you access the app.",
};

function t(key) {
  return STRINGS[key] || key;
}
