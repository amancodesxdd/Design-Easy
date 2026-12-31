/* Design Easy — curriculum data
   All lessons are free and unlocked. Timings and traffic figures are teaching examples. */

const COURSE_MODULES = [
  { id: "core-concepts", number: "01", title: "Core Concepts", blurb: "Build the mental model: what happens to a request, how latency behaves, and how to size a system." },
  { id: "system-scaling", number: "02", title: "System Scaling", blurb: "Add capacity without losing your footing. Balance traffic, remove local state, cache carefully, and serve from the edge." },
  { id: "data-systems", number: "03", title: "Data Systems", blurb: "Choose models, indexes, storage engines, replicas, shards, IDs, and consistency guarantees on purpose." },
  { id: "service-communication", number: "04", title: "Service Communication", blurb: "Connect services with APIs, queues, events, and the right transport for live updates." },
  { id: "system-reliability", number: "05", title: "System Reliability", blurb: "Plan for failures before they happen: redundancy, overload control, retries, and observability." },
  { id: "system-architecture", number: "06", title: "System Architecture", blurb: "Draw boundaries between services, discover instances, coordinate workflows, and process data continuously." },
  { id: "application-security", number: "07", title: "Application Security", blurb: "Prove who a user is, decide what they may do, and protect data and keys along the way." },
  { id: "testing-delivery", number: "08", title: "Testing & Delivery", blurb: "Ship changes with confidence using layered tests, automated pipelines, and safer release patterns." },
  { id: "applied-system-design", number: "09", title: "Applied System Design", blurb: "Put the whole toolkit to work in high-level design, low-level contracts, and three end-to-end case studies." }
];

const LESSONS = [];

function M(label, base, unit) {
  return { label: label, base: base, unit: unit || "" };
}

function L(lesson) {
  const mod = COURSE_MODULES.find(function (m) { return m.id === lesson.module; });
  lesson.moduleTitle = mod ? mod.title : lesson.module;
  lesson.moduleNumber = mod ? mod.number : "00";
  lesson.stepCount = lesson.steps.length;
  lesson.isFree = true;
  lesson.keywords = buildKeywords(lesson);
  LESSONS.push(lesson);
  return lesson;
}

/* Build search keywords from a lesson's title, description, learn points and module.
   This lets readers find a lesson by topic words (cache, database, api, …) even when
   the word is not in the lesson title. */
function buildKeywords(lesson) {
  const sources = [
    lesson.title || "",
    lesson.description || "",
    lesson.moduleTitle || "",
    (lesson.learn || []).join(" "),
    (lesson.keyIdea || ""),
    (lesson.problem || "")
  ];
  const text = sources.join(" ").toLowerCase();
  const words = text.split(/[\s,;:./–—\-()]+/);
  const stop = new Set(["the","and","for","with","from","how","why","what","when","where","into","onto","this","that","are","was","will","can","has","have","had","not","but","or","a","an","of","to","in","on","at","by","be","as","it","its","is"]);
  const out = [];
  const seen = new Set();
  for (let i = 0; i < words.length; i++) {
    const w = words[i].replace(/[^a-z0-9]+/g, "");
    if (w.length < 3 || stop.has(w) || seen.has(w)) continue;
    seen.add(w);
    out.push(w);
    if (out.length >= 10) break;
  }
  return out;
}

const SCENE_IDS = {
  REQUEST: "request",
  NETWORK: "network",
  CACHE: "cache",
  DATABASE: "database",
  QUEUE: "queue",
  REALTIME: "realtime",
  DELIVERY: "delivery",
  API: "api",
  FEED: "feed",
  SECURITY: "security",
  RING: "ring",
  CAP: "cap",
  CONSENSUS: "consensus"
};
