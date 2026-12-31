/* ============================================================
   Design Easy — 2D isometric scene definitions
   Node layout, edges, step routes and palette for every lesson
   scene plus the home-page hero diorama. Coordinates are (x, z)
   on the ground plane; the renderer projects them isometrically.
   ============================================================ */

const CLAY_COLORS = {
  peach: "#f2ab8e",
  coral: "#ee8e7c",
  yellow: "#f3c860",
  gold: "#eeb43e",
  green: "#a5d28f",
  mint: "#8fd0b0",
  sky: "#93c6ea",
  blue: "#7fa9df",
  lilac: "#b8a5e3",
  aqua: "#86d3ca",
  rose: "#f0a4b4",
  cream: "#f6ead6",
  orange: "#f39a5b",
  slate: "#a7b8c7",
  lime: "#c8d982"
};

const CLAY_CAMERA = { az: 0, el: 36, dist: 16.0, target: [0, 0.2, 0.3] };

function clayScene(extra) {
  return Object.assign({
    tint: "#e8eef2",
    tintDark: "#16232e",
    accent: "#9acbe8",
    camera: Object.assign({}, CLAY_CAMERA),
    nodes: [],
    edges: [],
    routes: {}
  }, extra);
}

/* Circular layout helper for the consistent-hashing ring. */
function ringSceneNodes() {
  const cx = 0, cz = -0.12, radius = 2.22;
  const colors = [
    CLAY_COLORS.green, CLAY_COLORS.sky, CLAY_COLORS.yellow,
    CLAY_COLORS.peach, CLAY_COLORS.lilac, CLAY_COLORS.aqua
  ];
  const nodes = [];
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 3;
    nodes.push({
      id: "n" + (i + 1),
      type: "server",
      label: "N" + (i + 1),
      sub: "node " + (i + 1),
      x: cx + Math.cos(a) * radius,
      z: cz + Math.sin(a) * radius,
      color: colors[i],
      shape: "puck",
      scale: 0.74,
      labelDx: Math.cos(a) * 0.82,
      labelDz: Math.sin(a) * 0.82 + 0.12,
      labelY: 0.05
    });
  }
  return nodes;
}

const CLAY_SCENES = {
  /* ----------------------------------------------------------
     Request lifecycle / URL shortener
     ---------------------------------------------------------- */
  request: clayScene({
    id: "request",
    tint: "#cddfec",
    tintDark: "#13232f",
    accent: "#8fc4e8",
    camera: { az: -0.03, el: 36, dist: 16.0, target: [0, 0.25, 0.28] },
    nodes: [
      { id: "you", type: "you", label: "you", sub: "browser", x: -4.15, z: 1.2, color: CLAY_COLORS.peach },
      { id: "dns", type: "dns", label: "DNS resolver", sub: "cached · 5 min", x: -1.3, z: -1.85, color: CLAY_COLORS.yellow },
      { id: "server", type: "server", label: "web server", sub: "app tier", x: 1.1, z: 0.85, color: CLAY_COLORS.green },
      { id: "db", type: "db", label: "database", sub: "primary", x: 4.2, z: -1.25, color: CLAY_COLORS.lilac }
    ],
    edges: [
      { id: "you-dns", from: "you", to: "dns", bend: 0.14, lift: 0.6, style: "hand" },
      { id: "you-server", from: "you", to: "server", bend: 0.24, lift: 0.38 },
      { id: "server-db", from: "server", to: "db", bend: 0.12, lift: 0.45 }
    ],
    routes: {
      "you-dns": [["you-dns", 1]],
      "dns-you": [["you-dns", -1]],
      "you-server": [["you-server", 1]],
      "server-you": [["you-server", -1]],
      "server-db": [["server-db", 1]],
      "db-server": [["server-db", -1]]
    }
  }),

  /* ----------------------------------------------------------
     Load balancer / scaling / reliability
     ---------------------------------------------------------- */
  network: clayScene({
    id: "network",
    tint: "#e6eedc",
    tintDark: "#172720",
    accent: "#a8cf8f",
    camera: { az: 0.02, el: 36, dist: 16.2, target: [0.1, 0.2, 0.3] },
    nodes: [
      { id: "clients", type: "user", label: "clients", sub: "traffic", x: -4.5, z: -1.35, color: CLAY_COLORS.peach, scale: 0.9, labelMode: "above" },
      { id: "lb", type: "gateway", label: "load balancer", sub: "entry", x: -0.1, z: -1.95, color: CLAY_COLORS.yellow, labelMode: "above" },
      { id: "s1", type: "server", label: "app-1", sub: "", x: -3.25, z: 1.2, color: CLAY_COLORS.green },
      { id: "s2", type: "server", label: "app-2", sub: "", x: 0.0, z: 1.72, color: CLAY_COLORS.green },
      { id: "s3", type: "server", label: "app-3", sub: "", x: 3.25, z: 1.2, color: CLAY_COLORS.green },
      { id: "db", type: "db", label: "session store", sub: "shared", x: 4.5, z: -0.7, color: CLAY_COLORS.lilac, scale: 0.92, labelMode: "above" }
    ],
    edges: [
      { id: "clients-lb", from: "clients", to: "lb", bend: -0.08, lift: 0.36 },
      { id: "lb-s1", from: "lb", to: "s1", bend: 0.12, lift: 0.32 },
      { id: "lb-s2", from: "lb", to: "s2", bend: 0.0, lift: 0.28 },
      { id: "lb-s3", from: "lb", to: "s3", bend: -0.12, lift: 0.32 },
      { id: "s1-db", from: "s1", to: "db", bend: -0.12, lift: 0.38 },
      { id: "s2-db", from: "s2", to: "db", bend: 0.16, lift: 0.36 },
      { id: "s3-db", from: "s3", to: "db", bend: 0.12, lift: 0.3 },
      { id: "s1-s2", from: "s1", to: "s2", bend: 0.38, lift: 0.46 },
      { id: "s1-s3", from: "s1", to: "s3", bend: -0.8, lift: 0.95 }
    ],
    routes: {
      "you-lb": [["clients-lb", 1]],
      "lb-s1": [["lb-s1", 1]],
      "lb-s2": [["lb-s2", 1]],
      "lb-s3": [["lb-s3", 1]],
      "s1-db": [["s1-db", 1]],
      "s2-db": [["s2-db", 1]],
      "s3-db": [["s3-db", 1]],
      "s1-s2": [["s1-s2", 1]],
      "s1-s3": [["s1-s3", 1]]
    }
  }),

  /* ----------------------------------------------------------
     Caching / CDNs / object storage
     ---------------------------------------------------------- */
  cache: clayScene({
    id: "cache",
    tint: "#f7e9d4",
    tintDark: "#2a2219",
    accent: "#f0bf7a",
    camera: { az: 0.02, el: 36, dist: 16.0, target: [0, 0.22, 0.3] },
    nodes: [
      { id: "viewer", type: "you", label: "browser", sub: "viewer", x: -4.25, z: 1.25, color: CLAY_COLORS.peach },
      { id: "edge", type: "cache", label: "edge cache", sub: "CDN PoP", x: -1.75, z: -1.75, color: CLAY_COLORS.yellow },
      { id: "cache", type: "cache", label: "app cache", sub: "shared", x: 0.85, z: 1.15, color: CLAY_COLORS.sky },
      { id: "origin", type: "server", label: "origin server", sub: "app", x: 2.85, z: -1.45, color: CLAY_COLORS.green },
      { id: "db", type: "db", label: "database", sub: "source", x: 4.45, z: 0.75, color: CLAY_COLORS.lilac, scale: 0.92 }
    ],
    edges: [
      { id: "you-edge", from: "viewer", to: "edge", bend: 0.1, lift: 0.48, style: "hand" },
      { id: "edge-cache", from: "edge", to: "cache", bend: 0.16, lift: 0.42 },
      { id: "cache-origin", from: "cache", to: "origin", bend: 0.14, lift: 0.4 },
      { id: "origin-db", from: "origin", to: "db", bend: 0.1, lift: 0.36 }
    ],
    routes: {
      "you-edge": [["you-edge", 1]],
      "edge-cache": [["edge-cache", 1]],
      "cache-origin": [["cache-origin", 1]],
      "origin-cache": [["cache-origin", -1]],
      "origin-db": [["origin-db", 1]],
      "cache-you": [["edge-cache", -1], ["you-edge", -1]]
    }
  }),

  /* ----------------------------------------------------------
     Databases: indexes, storage engines, replication, sharding
     ---------------------------------------------------------- */
  database: clayScene({
    id: "database",
    tint: "#e5e8f4",
    tintDark: "#191f30",
    accent: "#b3a6e2",
    camera: { az: -0.02, el: 36, dist: 16.2, target: [0, 0.22, 0.34] },
    nodes: [
      { id: "app", type: "api", label: "app", sub: "query", x: -4.1, z: 0.15, color: CLAY_COLORS.peach },
      { id: "primary", type: "db", label: "primary", sub: "leader", x: 1.45, z: -1.95, color: CLAY_COLORS.yellow, labelMode: "above" },
      { id: "disk", type: "db", label: "WAL log", sub: "durable disk", x: -0.25, z: 0.65, color: CLAY_COLORS.slate, scale: 0.9 },
      { id: "replica1", type: "replica", label: "replica 1", sub: "read", x: -2.75, z: 2.2, color: CLAY_COLORS.sky },
      { id: "replica2", type: "replica", label: "replica 2", sub: "read", x: 3.05, z: 2.2, color: CLAY_COLORS.lilac }
    ],
    edges: [
      { id: "app-primary", from: "app", to: "primary", bend: 0.12, lift: 0.4 },
      { id: "primary-disk", from: "primary", to: "disk", bend: 0.0, lift: 0.3 },
      { id: "primary-replica1", from: "primary", to: "replica1", bend: -0.16, lift: 0.42 },
      { id: "primary-replica2", from: "primary", to: "replica2", bend: 0.16, lift: 0.42 },
      { id: "replica1-disk", from: "replica1", to: "disk", bend: 0.2, lift: 0.34 },
      { id: "replica2-disk", from: "replica2", to: "disk", bend: -0.2, lift: 0.34 },
      { id: "app-replica1", from: "app", to: "replica1", bend: 0.22, lift: 0.38 },
      { id: "app-replica2", from: "app", to: "replica2", bend: -0.18, lift: 1.45 }
    ],
    routes: {
      "app-primary": [["app-primary", 1]],
      "primary-disk": [["primary-disk", 1]],
      "primary-replica1": [["primary-replica1", 1]],
      "replica1-primary": [["primary-replica1", -1]],
      "primary-replica2": [["primary-replica2", 1]],
      "replica2-primary": [["primary-replica2", -1]],
      "replica1-disk": [["replica1-disk", 1]],
      "replica2-disk": [["replica2-disk", 1]],
      "app-replica1": [["app-replica1", 1]],
      "replica1-app": [["app-replica1", -1]],
      "app-replica2": [["app-replica2", 1]],
      "replica2-app": [["app-replica2", -1]]
    }
  }),

  /* ----------------------------------------------------------
     Queues / pub-sub / sagas / batch & stream
     ---------------------------------------------------------- */
  queue: clayScene({
    id: "queue",
    tint: "#f3ecd9",
    tintDark: "#262219",
    accent: "#ecc86b",
    camera: { az: 0.02, el: 36, dist: 16.2, target: [0, 0.22, 0.34] },
    nodes: [
      { id: "producer", type: "api", label: "request", sub: "producer", x: -4.5, z: 0.3, color: CLAY_COLORS.peach },
      { id: "queue", type: "queue", label: "job queue", sub: "buffer", x: -0.1, z: -2.0, color: CLAY_COLORS.yellow },
      { id: "w1", type: "server", label: "worker A", sub: "", x: -2.85, z: 1.8, color: CLAY_COLORS.green },
      { id: "w2", type: "server", label: "worker B", sub: "", x: 1.65, z: 1.9, color: CLAY_COLORS.sky },
      { id: "store", type: "db", label: "job store", sub: "results", x: 4.5, z: -0.7, color: CLAY_COLORS.lilac }
    ],
    edges: [
      { id: "producer-queue", from: "producer", to: "queue", bend: 0.15, lift: 0.46 },
      { id: "queue-w1", from: "queue", to: "w1", bend: -0.16, lift: 0.4 },
      { id: "queue-w2", from: "queue", to: "w2", bend: 0.14, lift: 0.4 },
      { id: "w1-store", from: "w1", to: "store", bend: 0.36, lift: 0.62 },
      { id: "w2-store", from: "w2", to: "store", bend: 0.14, lift: 0.42 },
      { id: "store-producer", from: "store", to: "producer", bend: 0.72, lift: 1.0 }
    ],
    routes: {
      "producer-queue": [["producer-queue", 1]],
      "queue-w1": [["queue-w1", 1]],
      "queue-w2": [["queue-w2", 1]],
      "w1-store": [["w1-store", 1]],
      "w2-store": [["w2-store", 1]],
      "store-producer": [["store-producer", 1]]
    }
  }),

  /* ----------------------------------------------------------
     Realtime / messaging
     ---------------------------------------------------------- */
  realtime: clayScene({
    id: "realtime",
    tint: "#dcf0ee",
    tintDark: "#142625",
    accent: "#86d2c8",
    camera: { az: 0.02, el: 36, dist: 16.2, target: [0, 0.22, 0.34] },
    nodes: [
      { id: "phone1", type: "user", label: "sender", sub: "client", x: -4.4, z: -1.3, color: CLAY_COLORS.peach, labelMode: "above" },
      { id: "phone2", type: "user", label: "receiver", sub: "client", x: -4.4, z: 1.7, color: CLAY_COLORS.rose },
      { id: "gateway", type: "gateway", label: "chat gateway", sub: "pub/sub", x: -1.5, z: 0.2, color: CLAY_COLORS.yellow },
      { id: "broker", type: "queue", label: "broker", sub: "event log", x: 1.5, z: 0.6, color: CLAY_COLORS.lilac, labelMode: "above", labelDz: -1.5 },
      { id: "db", type: "db", label: "message store", sub: "history", x: 1.5, z: 2.25, color: CLAY_COLORS.sky, scale: 0.9 },
      { id: "presence", type: "presence", label: "presence", sub: "heartbeat", x: 4.55, z: -0.9, color: CLAY_COLORS.aqua, scale: 0.9 }
    ],
    edges: [
      { id: "phone1-gateway", from: "phone1", to: "gateway", bend: 0.1, lift: 0.38 },
      { id: "phone2-gateway", from: "phone2", to: "gateway", bend: -0.1, lift: 0.38 },
      { id: "gateway-broker", from: "gateway", to: "broker", bend: 0.06, lift: 0.32 },
      { id: "broker-db", from: "broker", to: "db", bend: 0.0, lift: 0.32 },
      { id: "gateway-presence", from: "gateway", to: "presence", bend: -0.35, lift: 0.82 }
    ],
    routes: {
      "phone1-gateway": [["phone1-gateway", 1]],
      "gateway-phone1": [["phone1-gateway", -1]],
      "phone2-gateway": [["phone2-gateway", 1]],
      "gateway-phone2": [["phone2-gateway", -1]],
      "broker-phone2": [["phone2-gateway", -1]],
      "gateway-broker": [["gateway-broker", 1]],
      "broker-db": [["broker-db", 1]],
      "gateway-presence": [["gateway-presence", 1]],
      "presence-gateway": [["gateway-presence", -1]]
    }
  }),

  /* ----------------------------------------------------------
     API styles / data models / unique IDs / HLD & LLD
     ---------------------------------------------------------- */
  api: clayScene({
    id: "api",
    tint: "#ece2f4",
    tintDark: "#221d2d",
    accent: "#c0a8e6",
    camera: { az: 0.02, el: 36, dist: 15.8, target: [0.15, 0.22, 0.3] },
    nodes: [
      { id: "client", type: "user", label: "client", sub: "app", x: -4.65, z: 0.2, color: CLAY_COLORS.peach },
      { id: "gateway", type: "gateway", label: "API edge", sub: "gateway", x: -1.45, z: 0.2, color: CLAY_COLORS.yellow },
      { id: "a", type: "server", label: "REST", sub: "resources", x: 2.05, z: -1.95, color: CLAY_COLORS.green, scale: 0.86, labelDz: 0.85 },
      { id: "b", type: "server", label: "RPC", sub: "methods", x: 2.75, z: 0.35, color: CLAY_COLORS.sky, scale: 0.86, labelDz: 0.85 },
      { id: "c", type: "server", label: "GraphQL", sub: "typed fields", x: 2.05, z: 2.6, color: CLAY_COLORS.lilac, scale: 0.86, labelDz: 0.85 }
    ],
    edges: [
      { id: "client-gateway", from: "client", to: "gateway", bend: 0.0, lift: 0.34 },
      { id: "gateway-a", from: "gateway", to: "a", bend: 0.18, lift: 0.42 },
      { id: "gateway-b", from: "gateway", to: "b", bend: 0.0, lift: 0.34 },
      { id: "gateway-c", from: "gateway", to: "c", bend: -0.18, lift: 0.42 }
    ],
    routes: {
      "client-gateway": [["client-gateway", 1]],
      "gateway-a": [["gateway-a", 1]],
      "gateway-b": [["gateway-b", 1]],
      "gateway-c": [["gateway-c", 1]],
      "a-client": [["gateway-a", -1], ["client-gateway", -1]],
      "b-client": [["gateway-b", -1], ["client-gateway", -1]],
      "c-client": [["gateway-c", -1], ["client-gateway", -1]]
    }
  }),

  /* ----------------------------------------------------------
     News feed
     ---------------------------------------------------------- */
  feed: clayScene({
    id: "feed",
    tint: "#f7e5df",
    tintDark: "#2a1f1e",
    accent: "#f0a9a0",
    camera: { az: 0.02, el: 36, dist: 16.2, target: [0, 0.22, 0.34] },
    nodes: [
      { id: "reader", type: "user", label: "reader", sub: "feed", x: -4.5, z: 0.2, color: CLAY_COLORS.peach },
      { id: "api", type: "gateway", label: "feed API", sub: "gateway", x: -0.9, z: -1.95, color: CLAY_COLORS.yellow },
      { id: "cache", type: "cache", label: "feed cache", sub: "timelines", x: -2.8, z: 2.0, color: CLAY_COLORS.sky },
      { id: "fanout", type: "server", label: "fan-out workers", sub: "", x: 2.0, z: 2.0, color: CLAY_COLORS.green },
      { id: "db", type: "db", label: "post store", sub: "durable", x: 4.4, z: -0.8, color: CLAY_COLORS.lilac }
    ],
    edges: [
      { id: "reader-api", from: "reader", to: "api", bend: 0.1, lift: 0.4 },
      { id: "api-cache", from: "api", to: "cache", bend: -0.1, lift: 0.36 },
      { id: "api-fanout", from: "api", to: "fanout", bend: 0.15, lift: 0.4 },
      { id: "fanout-db", from: "fanout", to: "db", bend: 0.1, lift: 0.36 },
      { id: "db-api", from: "db", to: "api", bend: 0.1, lift: 0.4 },
      { id: "fanout-cache", from: "fanout", to: "cache", bend: -0.2, lift: 0.42 },
      { id: "cache-reader", from: "cache", to: "reader", bend: 0.1, lift: 0.36 },
      { id: "db-cache", from: "db", to: "cache", bend: -0.15, lift: 0.58 }
    ],
    routes: {
      "you-api": [["reader-api", 1]],
      "api-cache": [["api-cache", 1]],
      "api-fanout": [["api-fanout", 1]],
      "fanout-db": [["fanout-db", 1]],
      "db-api": [["db-api", 1]],
      "fanout-cache": [["fanout-cache", 1]],
      "cache-you": [["cache-reader", 1]],
      "db-cache": [["db-cache", 1]]
    }
  }),

  /* ----------------------------------------------------------
     Security: authentication, authorization, encryption
     ---------------------------------------------------------- */
  security: clayScene({
    id: "security",
    tint: "#ebe8df",
    tintDark: "#1e2428",
    accent: "#e2a18a",
    camera: { az: 0.02, el: 36, dist: 16.2, target: [0, 0.22, 0.3] },
    nodes: [
      { id: "client", type: "user", label: "user", sub: "browser", x: -4.4, z: 0.3, color: CLAY_COLORS.peach },
      { id: "auth", type: "api", label: "auth service", sub: "OAuth · sessions", x: -1.2, z: -1.85, color: CLAY_COLORS.yellow },
      { id: "vault", type: "db", label: "session store", sub: "records", x: -2.5, z: 2.0, color: CLAY_COLORS.sky },
      { id: "api", type: "server", label: "protected API", sub: "resources", x: 2.0, z: 1.3, color: CLAY_COLORS.green },
      { id: "key", type: "lock", label: "key mgmt", sub: "KMS", x: 4.5, z: -1.0, color: CLAY_COLORS.rose }
    ],
    edges: [
      { id: "client-auth", from: "client", to: "auth", bend: 0.1, lift: 0.4 },
      { id: "auth-vault", from: "auth", to: "vault", bend: -0.15, lift: 0.38 },
      { id: "client-api", from: "client", to: "api", bend: 0.32, lift: 0.36 },
      { id: "api-vault", from: "api", to: "vault", bend: 0.15, lift: 0.46 },
      { id: "auth-key", from: "auth", to: "key", bend: -0.2, lift: 0.6 },
      { id: "key-api", from: "key", to: "api", bend: 0.1, lift: 0.32 },
      { id: "auth-api", from: "auth", to: "api", bend: 0.15, lift: 0.46 },
      { id: "vault-key", from: "vault", to: "key", bend: -0.55, lift: 0.9 }
    ],
    routes: {
      "client-auth": [["client-auth", 1]],
      "auth-vault": [["auth-vault", 1]],
      "client-api": [["client-api", 1]],
      "api-client": [["client-api", -1]],
      "api-vault": [["api-vault", 1]],
      "auth-key": [["auth-key", 1]],
      "key-api": [["key-api", 1]],
      "auth-api": [["auth-api", 1]],
      "vault-key": [["vault-key", 1]]
    }
  }),

  /* ----------------------------------------------------------
     Testing & CI/CD pipeline (previously fell back to network)
     ---------------------------------------------------------- */
  delivery: clayScene({
    id: "delivery",
    tint: "#ebefdd",
    tintDark: "#1e261c",
    accent: "#b9d28a",
    camera: { az: 0.0, el: 36, dist: 16.2, target: [0, 0.22, 0.3] },
    nodes: [
      { id: "repo", type: "repo", label: "repo", sub: "commit", x: -4.6, z: 0.75, color: CLAY_COLORS.peach },
      { id: "build", type: "server", label: "build", sub: "CI runner", x: -2.3, z: -1.3, color: CLAY_COLORS.sky },
      { id: "test", type: "security", label: "test suite", sub: "checks", x: 0.0, z: 0.75, color: CLAY_COLORS.yellow },
      { id: "deploy", type: "gateway", label: "staging", sub: "deploy", x: 2.3, z: -1.3, color: CLAY_COLORS.lilac },
      { id: "prod", type: "cloud", label: "production", sub: "live", x: 4.6, z: 0.75, color: CLAY_COLORS.green }
    ],
    edges: [
      { id: "repo-build", from: "repo", to: "build", bend: 0.22, lift: 0.42 },
      { id: "build-test", from: "build", to: "test", bend: -0.22, lift: 0.42 },
      { id: "test-deploy", from: "test", to: "deploy", bend: 0.22, lift: 0.42 },
      { id: "deploy-prod", from: "deploy", to: "prod", bend: -0.22, lift: 0.42 }
    ],
    routes: {
      "repo-build": [["repo-build", 1]],
      "build-test": [["build-test", 1]],
      "test-deploy": [["test-deploy", 1]],
      "deploy-prod": [["deploy-prod", 1]],
      "prod-deploy": [["deploy-prod", -1]]
    }
  }),

  /* ----------------------------------------------------------
     Consistent hashing ring (special scene)
     ---------------------------------------------------------- */
  ring: clayScene({
    id: "ring",
    special: "ring",
    tint: "#e3eee0",
    tintDark: "#18261f",
    accent: "#f0c35a",
    camera: { az: 0.0, el: 49, dist: 15.8, target: [0, 0.05, 0.12] },
    nodes: ringSceneNodes(),
    edges: [],
    routes: {}
  }),

  /* ----------------------------------------------------------
     CAP theorem (special scene)
     ---------------------------------------------------------- */
  cap: clayScene({
    id: "cap",
    special: "cap",
    tint: "#f2e6da",
    tintDark: "#29211b",
    accent: "#e99b7f",
    camera: { az: 0.0, el: 36, dist: 15.8, target: [0, 0.32, 0.3] },
    nodes: [
      { id: "a", type: "db", label: "replica A", sub: "primary side", x: -2.45, z: 0.15, color: CLAY_COLORS.green },
      { id: "b", type: "db", label: "replica B", sub: "secondary side", x: 2.45, z: 0.15, color: CLAY_COLORS.sky }
    ],
    edges: [
      { id: "a-b", from: "a", to: "b", bend: 0.0, lift: 0.34 }
    ],
    routes: {}
  }),

  /* ----------------------------------------------------------
     Consensus / replicated log (special scene)
     ---------------------------------------------------------- */
  consensus: clayScene({
    id: "consensus",
    special: "consensus",
    tint: "#e6eaf1",
    tintDark: "#19222d",
    accent: "#f0c35a",
    camera: { az: 0.0, el: 35, dist: 16.3, target: [0, 0.42, 0.2] },
    nodes: [
      { id: "n1", type: "leader", label: "leader", sub: "term 7", x: 0.0, z: -1.85, color: CLAY_COLORS.yellow, scale: 0.94, labelMode: "above", labelDx: 1.75, labelDz: -0.35 },
      { id: "n2", type: "server", label: "follower 1", sub: "", x: -2.95, z: 1.2, color: CLAY_COLORS.sky, scale: 0.94 },
      { id: "n3", type: "server", label: "follower 2", sub: "", x: 2.95, z: 1.2, color: CLAY_COLORS.green, scale: 0.94 }
    ],
    edges: [
      { id: "n1-n2", from: "n1", to: "n2", bend: -0.18, lift: 0.44 },
      { id: "n1-n3", from: "n1", to: "n3", bend: 0.18, lift: 0.44 },
      { id: "n2-n3", from: "n2", to: "n3", bend: 0.42, lift: 0.48 }
    ],
    routes: {}
  }),

  /* ----------------------------------------------------------
     Home hero diorama (special looping scene)
     ---------------------------------------------------------- */
  hero: clayScene({
    id: "hero",
    special: "hero",
    tint: "#f5e8d4",
    tintDark: "#17232d",
    accent: "#9acbe8",
    camera: { az: 0.08, el: 35, dist: 15.0, target: [0, 0.25, 0.28] },
    nodes: [
      { id: "you", type: "you", label: "browser", sub: "you", x: -3.75, z: 0.95, color: CLAY_COLORS.peach, scale: 0.9 },
      { id: "dns", type: "dns", label: "DNS resolver", sub: "cached · 5 min", x: -1.25, z: -1.55, color: CLAY_COLORS.yellow, scale: 0.9 },
      { id: "server", type: "server", label: "web server", sub: "app tier", x: 1.25, z: 0.95, color: CLAY_COLORS.green, scale: 0.9 },
      { id: "db", type: "db", label: "database", sub: "primary", x: 3.75, z: -1.35, color: CLAY_COLORS.lilac, scale: 0.9 }
    ],
    edges: [
      { id: "you-dns", from: "you", to: "dns", bend: 0.16, lift: 0.55, style: "hand" },
      { id: "you-server", from: "you", to: "server", bend: 0.22, lift: 0.36 },
      { id: "server-db", from: "server", to: "db", bend: 0.14, lift: 0.44 }
    ],
    routes: {}
  })
};

/* ============================================================
   Per-lesson scenes
   Every lesson gets its own composition. People appear wherever
   a human is part of the story, props name the concept, and the
   layout follows the flow instead of reusing one template.
   Edge ids are "from-to" and automatically become routes in both
   directions (forward = orange request, reverse = green reply).
   ============================================================ */

function lessonScene(def) {
  const routes = {};
  (def.edges || []).forEach(function (e) {
    if (!routes[e.id]) routes[e.id] = [[e.id, 1]];
    const rev = e.from + "-" + e.to;
    if (!routes[rev]) routes[rev] = [[e.id, -1]];
    const revId = e.to + "-" + e.from;
    if (!routes[revId]) routes[revId] = [[e.id, -1]];
  });
  return Object.assign({
    tint: "#dfe5eb",
    tintDark: "#1a2027",
    accent: "#b9ee4a",
    camera: { az: 0.02, el: 36, dist: 16.0, target: [0, 0.24, 0.3] },
    nodes: [],
    edges: []
  }, def, { routes: Object.assign(routes, def.routes || {}) });
}

const LESSON_SCENES = {};

/* ----------------------------------------------------------
   Module 01 - Core Concepts
   ---------------------------------------------------------- */
Object.assign(LESSON_SCENES, {

  "web-request-lifecycle": lessonScene({
    id: "web-request-lifecycle",
    camera: { az: -0.05, el: 35, dist: 15.8, target: [0, 0.3, 0.3] },
    nodes: [
      { id: "you", figure: "reader", shirt: "mOrange", label: "you", sub: "type a URL", x: -4.5, z: 0.6, scale: 0.95 },
      { id: "dns", type: "dns", label: "DNS resolver", sub: "name -> IP", x: -1.7, z: -1.7 },
      { id: "server", type: "server", label: "web server", sub: "builds the page", x: 0.6, z: 0.5 },
      { id: "db", type: "db", label: "database", sub: "your data", x: 3.9, z: -1.2 }
    ],
    edges: [
      { id: "you-dns", from: "you", to: "dns", bend: 0.14, lift: 0.6, style: "hand" },
      { id: "you-server", from: "you", to: "server", bend: 0.22, lift: 0.36 },
      { id: "server-db", from: "server", to: "db", bend: 0.12, lift: 0.44 }
    ]
  }),

  "latency-throughput": lessonScene({
    id: "latency-throughput",
    camera: { az: 0.03, el: 36, dist: 15.9, target: [0, 0.28, 0.3] },
    nodes: [
      { id: "producer", figure: "developer", shirt: "mBlue", label: "producer", sub: "sends requests", x: -4.5, z: 0.5, scale: 0.95 },
      { id: "queue", type: "queue", label: "queue", sub: "absorbs bursts", x: -1.6, z: -0.3 },
      { id: "w1", type: "server", label: "worker 1", sub: "works steadily", x: 1.2, z: -1.7 },
      { id: "w2", type: "server", label: "worker 2", sub: "parallel lane", x: 1.2, z: 1.25 },
      { id: "store", type: "db", label: "result store", sub: "writes finish", x: 4.2, z: -0.3 }
    ],
    edges: [
      { id: "producer-queue", from: "producer", to: "queue", bend: 0.08, lift: 0.34 },
      { id: "queue-w1", from: "queue", to: "w1", bend: 0.06, lift: 0.3 },
      { id: "queue-w2", from: "queue", to: "w2", bend: 0.06, lift: 0.3 },
      { id: "w1-store", from: "w1", to: "store", bend: 0.1, lift: 0.4 },
      { id: "w2-store", from: "w2", to: "store", bend: 0.12, lift: 0.4 }
    ]
  }),

  "capacity-estimation": lessonScene({
    id: "capacity-estimation",
    camera: { az: 0.04, el: 37, dist: 16.2, target: [0, 0.24, 0.35] },
    nodes: [
      { id: "you", figure: "reader", shirt: "mOrange", label: "you", sub: "product traffic", x: -4.6, z: 1.2, scale: 0.92 },
      { id: "lb", type: "funnel", label: "load balancer", sub: "splits the load", x: -2.3, z: -1.3 },
      { id: "s1", type: "server", label: "app-1", sub: "1 vCPU / 2 GB", x: 0.2, z: 1.4 },
      { id: "s2", type: "server", label: "app-2", sub: "same shape", x: 2.4, z: 1.4 },
      { id: "s3", type: "server", label: "app-3", sub: "same shape", x: 4.6, z: 1.35, scale: 0.92 },
      { id: "db", type: "db", label: "database", sub: "size + IOPS", x: 2.4, z: -1.6 }
    ],
    edges: [
      { id: "you-lb", from: "you", to: "lb", bend: 0.1, lift: 0.38 },
      { id: "lb-s1", from: "lb", to: "s1", bend: 0.08, lift: 0.3 },
      { id: "lb-s2", from: "lb", to: "s2", bend: 0.06, lift: 0.42 },
      { id: "lb-s3", from: "lb", to: "s3", bend: 0.14, lift: 0.5 },
      { id: "s1-db", from: "s1", to: "db", bend: 0.1, lift: 0.4 },
      { id: "s2-db", from: "s2", to: "db", bend: 0.0, lift: 0.32 },
      { id: "s3-db", from: "s3", to: "db", bend: -0.12, lift: 0.44 }
    ]
  }),

  "scaling-up-vs-out": lessonScene({
    id: "scaling-up-vs-out",
    camera: { az: 0.02, el: 36, dist: 16.1, target: [0, 0.26, 0.3] },
    nodes: [
      { id: "you", figure: "reader", shirt: "mGreen", label: "you", sub: "growing traffic", x: -4.7, z: 0.7, scale: 0.92 },
      { id: "lb", type: "gateway", label: "load balancer", sub: "entry point", x: -2.7, z: -0.7 },
      { id: "s1", type: "server", label: "scale up", sub: "one bigger box", x: 0.2, z: -1.6, scale: 1.1 },
      { id: "db", type: "db", label: "shared DB", sub: "state lives here", x: 0.5, z: 1.3 },
      { id: "s2", type: "server", label: "scale out", sub: "add small boxes", x: 2.9, z: -1.1, scale: 0.86 },
      { id: "s3", type: "server", label: "show more", sub: "add, not enlarge", x: 3.7, z: 1.5, scale: 0.86 }
    ],
    edges: [
      { id: "you-lb", from: "you", to: "lb", bend: 0.08, lift: 0.34 },
      { id: "lb-s1", from: "lb", to: "s1", bend: 0.08, lift: 0.3 },
      { id: "lb-s2", from: "lb", to: "s2", bend: -0.06, lift: 0.48 },
      { id: "lb-s3", from: "lb", to: "s3", bend: -0.12, lift: 0.56 },
      { id: "s1-db", from: "s1", to: "db", bend: 0.08, lift: 0.36 },
      { id: "s2-db", from: "s2", to: "db", bend: -0.06, lift: 0.42 }
    ]
  }),

  "load-balancing": lessonScene({
    id: "load-balancing",
    camera: { az: -0.02, el: 36, dist: 16.0, target: [0, 0.28, 0.3] },
    nodes: [
      { id: "you", figure: "reader", shirt: "mOrange", label: "you", sub: "many requests", x: -4.6, z: 0.8, scale: 0.94 },
      { id: "lb", type: "funnel", label: "load balancer", sub: "round robin", x: -2.2, z: -0.2 },
      { id: "s1", type: "server", label: "app-1", sub: "healthy", x: 0.2, z: -1.6 },
      { id: "s2", type: "server", label: "app-2", sub: "can fail", x: 2.4, z: -1.6 },
      { id: "s3", type: "server", label: "app-3", sub: "healthy", x: 4.6, z: -0.5, scale: 0.92 },
      { id: "db", type: "db", label: "shared DB", sub: "all servers read", x: 1.2, z: 1.7, scale: 0.94 }
    ],
    edges: [
      { id: "you-lb", from: "you", to: "lb", bend: 0.1, lift: 0.36 },
      { id: "lb-s1", from: "lb", to: "s1", bend: 0.1, lift: 0.32 },
      { id: "lb-s2", from: "lb", to: "s2", bend: 0.02, lift: 0.42 },
      { id: "lb-s3", from: "lb", to: "s3", bend: -0.06, lift: 0.5 },
      { id: "s1-db", from: "s1", to: "db", bend: 0.1, lift: 0.4 },
      { id: "s2-db", from: "s2", to: "db", bend: -0.02, lift: 0.38 },
      { id: "s3-db", from: "s3", to: "db", bend: 0.1, lift: 0.46 }
    ]
  }),

  "stateless-services": lessonScene({
    id: "stateless-services",
    camera: { az: 0.01, el: 37, dist: 16.1, target: [0, 0.24, 0.32] },
    nodes: [
      { id: "you", figure: "reader", shirt: "mViolet", label: "you", sub: "logged in", x: -4.5, z: 0.4, scale: 0.94 },
      { id: "lb", type: "gateway", label: "load balancer", sub: "any server works", x: -2.1, z: 0.2 },
      { id: "s1", type: "server", label: "app-1", sub: "no local session", x: 0.2, z: -1.6 },
      { id: "s2", type: "server", label: "app-2", sub: "no local session", x: 2.5, z: -1.6 },
      { id: "s3", type: "server", label: "app-3", sub: "added anytime", x: 4.5, z: -0.2, scale: 0.94 },
      { id: "db", type: "db", label: "session store", sub: "shared state", x: 1.3, z: 1.75, scale: 0.94 }
    ],
    edges: [
      { id: "you-lb", from: "you", to: "lb", bend: 0.06, lift: 0.32 },
      { id: "lb-s1", from: "lb", to: "s1", bend: 0.08, lift: 0.32 },
      { id: "lb-s2", from: "lb", to: "s2", bend: 0.02, lift: 0.42 },
      { id: "lb-s3", from: "lb", to: "s3", bend: -0.08, lift: 0.44 },
      { id: "s1-db", from: "s1", to: "db", bend: 0.1, lift: 0.38 },
      { id: "s2-db", from: "s2", to: "db", bend: -0.1, lift: 0.38 },
      { id: "s3-db", from: "s3", to: "db", bend: 0.1, lift: 0.42 }
    ]
  }),

  "caching": lessonScene({
    id: "caching",
    camera: { az: -0.04, el: 36, dist: 16.0, target: [0, 0.26, 0.3] },
    nodes: [
      { id: "you", figure: "reader", shirt: "mOrange", label: "you", sub: "asks for a page", x: -4.6, z: 0.9, scale: 0.94 },
      { id: "edge", type: "cloud", label: "edge", sub: "browser / CDN", x: -2.5, z: -1.1 },
      { id: "cache", type: "cache", label: "cache", sub: "fast in-memory", x: -0.2, z: 0.45 },
      { id: "origin", type: "server", label: "origin", sub: "source of truth", x: 2.4, z: -1.0 },
      { id: "db", type: "db", label: "database", sub: "slow disk", x: 4.4, z: 0.9 }
    ],
    edges: [
      { id: "you-edge", from: "you", to: "edge", bend: 0.08, lift: 0.34 },
      { id: "edge-cache", from: "edge", to: "cache", bend: 0.08, lift: 0.34 },
      { id: "cache-origin", from: "cache", to: "origin", bend: 0.08, lift: 0.34 },
      { id: "origin-db", from: "origin", to: "db", bend: 0.08, lift: 0.4 }
    ]
  }),

  "cdns": lessonScene({
    id: "cdns",
    camera: { az: 0.04, el: 35, dist: 16.0, target: [0, 0.28, 0.3] },
    nodes: [
      { id: "you", figure: "reader", shirt: "mTeal", label: "you", sub: "viewer in Sydney", x: -4.6, z: 0.9, scale: 0.94 },
      { id: "edge", type: "globe", label: "CDN edge", sub: "PoP near you", x: -2.4, z: -1.1 },
      { id: "cache", type: "cache", label: "edge cache", sub: "cached copy", x: -0.1, z: 0.45 },
      { id: "origin", type: "server", label: "origin", sub: "home server", x: 2.5, z: -1.0 },
      { id: "db", type: "db", label: "origin DB", sub: "source of truth", x: 4.5, z: 0.9 }
    ],
    edges: [
      { id: "you-edge", from: "you", to: "edge", bend: -0.08, lift: 0.34 },
      { id: "edge-cache", from: "edge", to: "cache", bend: -0.08, lift: 0.34 },
      { id: "cache-origin", from: "cache", to: "origin", bend: -0.08, lift: 0.34 },
      { id: "origin-db", from: "origin", to: "db", bend: -0.08, lift: 0.4 }
    ]
  })

});

/* ----------------------------------------------------------
   Module 02 - Data & Storage
   ---------------------------------------------------------- */
Object.assign(LESSON_SCENES, {

  "sql-nosql": lessonScene({
    id: "sql-nosql",
    camera: { az: 0.03, el: 36, dist: 16.1, target: [0, 0.26, 0.3] },
    nodes: [
      { id: "client", figure: "developer", shirt: "mBlue", label: "client app", sub: "your backend", x: -4.6, z: 0.5, scale: 0.94 },
      { id: "gateway", type: "gateway", label: "API gateway", sub: "one door in", x: -2.1, z: 0.1 },
      { id: "a", type: "table", label: "SQL", sub: "tables + joins", x: 0.5, z: -1.65 },
      { id: "b", type: "file", label: "document", sub: "flexible JSON", x: 3.6, z: -0.1 },
      { id: "c", type: "hash", label: "key-value", sub: "shards + cache", x: 1.3, z: 1.85, scale: 0.94 }
    ],
    edges: [
      { id: "client-gateway", from: "client", to: "gateway", bend: 0.06, lift: 0.34 },
      { id: "gateway-a", from: "gateway", to: "a", bend: 0.08, lift: 0.32 },
      { id: "gateway-b", from: "gateway", to: "b", bend: -0.02, lift: 0.42 },
      { id: "gateway-c", from: "gateway", to: "c", bend: 0.1, lift: 0.36 }
    ]
  }),

  "indexes": lessonScene({
    id: "indexes",
    camera: { az: -0.03, el: 36, dist: 16.0, target: [0, 0.26, 0.28] },
    nodes: [
      { id: "app", figure: "developer", shirt: "mGreen", label: "app", sub: "runs a query", x: -4.7, z: 0.2, scale: 0.94 },
      { id: "primary", type: "db", label: "primary", sub: "writes rows", x: -1.7, z: -0.1 },
      { id: "replica1", type: "replica", label: "replica 1", sub: "serves reads", x: 1.4, z: -1.7 },
      { id: "replica2", type: "replica", label: "replica 2", sub: "serves reads", x: 1.4, z: 1.6 },
      { id: "disk", type: "disk", label: "disk", sub: "pages on disk", x: 4.7, z: 0.0 }
    ],
    edges: [
      { id: "app-primary", from: "app", to: "primary", bend: 0.06, lift: 0.34 },
      { id: "primary-replica1", from: "primary", to: "replica1", bend: 0.1, lift: 0.36 },
      { id: "primary-replica2", from: "primary", to: "replica2", bend: 0.1, lift: 0.36 },
      { id: "primary-disk", from: "primary", to: "disk", bend: 0.0, lift: 0.28 },
      { id: "replica1-disk", from: "replica1", to: "disk", bend: -0.1, lift: 0.34 },
      { id: "replica2-disk", from: "replica2", to: "disk", bend: 0.1, lift: 0.34 }
    ]
  }),

  "storage-engines": lessonScene({
    id: "storage-engines",
    camera: { az: 0.03, el: 35, dist: 16.1, target: [0, 0.26, 0.3] },
    nodes: [
      { id: "app", figure: "developer", shirt: "mAmber", label: "app", sub: "write + read", x: -4.7, z: 0.3, scale: 0.94 },
      { id: "primary", type: "db", label: "primary", sub: "B-tree vs LSM", x: -1.8, z: 0.2 },
      { id: "replica1", type: "replica", label: "replica 1", sub: "copies pages", x: 0.4, z: -1.7 },
      { id: "replica2", type: "replica", label: "replica 2", sub: "copies pages", x: 0.4, z: 1.8 },
      { id: "disk", type: "disk", label: "disk", sub: "sequential vs random", x: 4.5, z: 0.2 }
    ],
    edges: [
      { id: "app-primary", from: "app", to: "primary", bend: 0.06, lift: 0.34 },
      { id: "primary-disk", from: "primary", to: "disk", bend: 0.0, lift: 0.3 },
      { id: "primary-replica1", from: "primary", to: "replica1", bend: 0.1, lift: 0.36 },
      { id: "primary-replica2", from: "primary", to: "replica2", bend: 0.1, lift: 0.36 },
      { id: "replica1-disk", from: "replica1", to: "disk", bend: -0.1, lift: 0.36 },
      { id: "replica2-disk", from: "replica2", to: "disk", bend: 0.1, lift: 0.36 }
    ]
  }),

  "replication": lessonScene({
    id: "replication",
    camera: { az: -0.02, el: 36, dist: 16.2, target: [0, 0.26, 0.25] },
    nodes: [
      { id: "app", figure: "developer", shirt: "mBlue", label: "app", sub: "reads + writes", x: -4.4, z: 0.2, scale: 0.94 },
      { id: "primary", type: "db", label: "primary", sub: "takes all writes", x: -1.5, z: 0.2 },
      { id: "disk", type: "disk", label: "primary disk", sub: "write-ahead log", x: -0.2, z: -2.0, labelMode: "above", labelDz: -1.72 },
      { id: "replica1", type: "replica", label: "replica 1", sub: "read copy", x: 2.3, z: -1.3, labelMode: "above", labelDz: -1.72 },
      { id: "replica2", type: "replica", label: "replica 2", sub: "read copy", x: 2.2, z: 1.65 }
    ],
    edges: [
      { id: "app-primary", from: "app", to: "primary", bend: 0.06, lift: 0.34 },
      { id: "primary-disk", from: "primary", to: "disk", bend: 0.0, lift: 0.3 },
      { id: "primary-replica1", from: "primary", to: "replica1", bend: 0.1, lift: 0.36 },
      { id: "primary-replica2", from: "primary", to: "replica2", bend: 0.12, lift: 0.36 }
    ]
  }),

  "sharding": lessonScene({
    id: "sharding",
    camera: { az: 0.02, el: 37, dist: 16.3, target: [0, 0.24, 0.35] },
    nodes: [
      { id: "app", figure: "developer", shirt: "mGreen", label: "app", sub: "routes by key", x: -4.5, z: 0.3, scale: 0.94 },
      { id: "primary", type: "db", label: "shard 1", sub: "keys A - F", x: -1.3, z: -1.6 },
      { id: "replica1", type: "db", label: "shard 2", sub: "keys G - M", x: -1.3, z: 1.7 },
      { id: "replica2", type: "db", label: "shard 3", sub: "keys N - Z", x: 1.7, z: 0.0 },
      { id: "disk", type: "disk", label: "disk", sub: "each shard its own", x: 4.5, z: 0.1 }
    ],
    edges: [
      { id: "app-primary", from: "app", to: "primary", bend: 0.08, lift: 0.34 },
      { id: "app-replica1", from: "app", to: "replica1", bend: 0.08, lift: 0.34 },
      { id: "app-replica2", from: "app", to: "replica2", bend: 0.04, lift: 0.32 },
      { id: "primary-disk", from: "primary", to: "disk", bend: 0.26, lift: 0.52 },
      { id: "replica1-disk", from: "replica1", to: "disk", bend: 0.28, lift: 0.54 },
      { id: "replica2-disk", from: "replica2", to: "disk", bend: 0.02, lift: 0.34 }
    ]
  }),

  "unique-ids": lessonScene({
    id: "unique-ids",
    camera: { az: 0.04, el: 36, dist: 16.1, target: [0, 0.26, 0.3] },
    nodes: [
      { id: "client", figure: "developer", shirt: "mPink", label: "client", sub: "needs an ID", x: -4.6, z: 0.7, scale: 0.94 },
      { id: "gateway", type: "gateway", label: "ID service", sub: "generates unique", x: -2.1, z: 0.0 },
      { id: "a", type: "chip", label: "snowflake ID", sub: "time + machine + seq", x: 1.0, z: -1.7 },
      { id: "b", type: "hash", label: "UUID v4", sub: "random 128-bit", x: 3.6, z: -0.6 },
      { id: "c", type: "token", label: "ULID", sub: "sortable + random", x: 1.2, z: 1.8, scale: 0.94 }
    ],
    edges: [
      { id: "client-gateway", from: "client", to: "gateway", bend: 0.06, lift: 0.34 },
      { id: "gateway-a", from: "gateway", to: "a", bend: 0.08, lift: 0.34 },
      { id: "gateway-b", from: "gateway", to: "b", bend: -0.04, lift: 0.44 },
      { id: "gateway-c", from: "gateway", to: "c", bend: 0.1, lift: 0.38 }
    ]
  }),

  "transactions": lessonScene({
    id: "transactions",
    camera: { az: -0.03, el: 36, dist: 16.1, target: [0, 0.26, 0.3] },
    nodes: [
      { id: "app", figure: "developer", shirt: "mViolet", label: "app", sub: "transfer $50", x: -4.5, z: 0.3, scale: 0.94 },
      { id: "primary", type: "db", label: "primary", sub: "single writer", x: -0.8, z: -1.2 },
      { id: "disk", type: "disk", label: "WAL on disk", sub: "commit log", x: -0.8, z: 1.7 },
      { id: "replica1", type: "replica", label: "replica 1", sub: "applies in order", x: 2.2, z: -1.5 },
      { id: "replica2", type: "replica", label: "replica 2", sub: "applies in order", x: 3.4, z: 1.5 }
    ],
    edges: [
      { id: "app-primary", from: "app", to: "primary", bend: 0.08, lift: 0.38 },
      { id: "primary-disk", from: "primary", to: "disk", bend: 0.0, lift: 0.3 },
      { id: "replica1-primary", from: "replica1", to: "primary", bend: 0.08, lift: 0.36 },
      { id: "replica2-primary", from: "replica2", to: "primary", bend: 0.1, lift: 0.42 }
    ]
  }),

  "object-storage": lessonScene({
    id: "object-storage",
    camera: { az: 0.04, el: 36, dist: 16.0, target: [0, 0.26, 0.3] },
    nodes: [
      { id: "you", figure: "reader", shirt: "mSky", label: "you", sub: "uploads a photo", x: -4.6, z: 0.9, scale: 0.94 },
      { id: "edge", type: "cloud", label: "CDN / edge", sub: "signed URL", x: -2.5, z: -1.1 },
      { id: "cache", type: "cache", label: "cache", sub: "hot objects", x: -0.1, z: 0.45 },
      { id: "origin", type: "bucket", label: "object store", sub: "buckets of blobs", x: 2.5, z: -1.0 },
      { id: "db", type: "db", label: "metadata DB", sub: "names + owners", x: 4.5, z: 0.9 }
    ],
    edges: [
      { id: "you-edge", from: "you", to: "edge", bend: 0.08, lift: 0.34 },
      { id: "edge-cache", from: "edge", to: "cache", bend: 0.08, lift: 0.34 },
      { id: "cache-origin", from: "cache", to: "origin", bend: 0.08, lift: 0.34 },
      { id: "origin-db", from: "origin", to: "db", bend: 0.08, lift: 0.4 }
    ]
  }),

  "apis": lessonScene({
    id: "apis",
    camera: { az: -0.04, el: 36, dist: 16.1, target: [0, 0.26, 0.3] },
    nodes: [
      { id: "client", figure: "developer", shirt: "mBlue", label: "client", sub: "web + mobile app", x: -4.6, z: 0.5, scale: 0.94 },
      { id: "gateway", type: "gateway", label: "API gateway", sub: "auth, limits, routes", x: -2.1, z: 0.0 },
      { id: "a", type: "api", label: "REST", sub: "GET /users/42", x: 1.0, z: -1.75 },
      { id: "b", type: "api", label: "GraphQL", sub: "one smart query", x: 2.0, z: 1.75 },
      { id: "c", type: "api", label: "gRPC", sub: "fast binary call", x: 4.4, z: 0.0, scale: 0.94 }
    ],
    edges: [
      { id: "client-gateway", from: "client", to: "gateway", bend: 0.06, lift: 0.34 },
      { id: "gateway-a", from: "gateway", to: "a", bend: 0.1, lift: 0.34 },
      { id: "gateway-b", from: "gateway", to: "b", bend: 0.12, lift: 0.38 },
      { id: "gateway-c", from: "gateway", to: "c", bend: -0.04, lift: 0.44 }
    ]
  })

});

/* ----------------------------------------------------------
   Module 03 - Messaging, Real-time & Networking
   ---------------------------------------------------------- */
Object.assign(LESSON_SCENES, {

  "queues": lessonScene({
    id: "queues",
    camera: { az: 0.02, el: 36, dist: 16.0, target: [0, 0.26, 0.3] },
    nodes: [
      { id: "producer", figure: "developer", shirt: "mOrange", label: "producer", sub: "enqueues jobs", x: -4.6, z: 0.3, scale: 0.94 },
      { id: "queue", type: "queue", label: "queue", sub: "durable buffer", x: -1.7, z: 0.0 },
      { id: "w1", type: "server", label: "worker 1", sub: "pulls at own pace", x: 1.1, z: -1.5 },
      { id: "w2", type: "server", label: "worker 2", sub: "scales separately", x: 1.1, z: 1.5 },
      { id: "store", type: "db", label: "store", sub: "results saved", x: 4.3, z: 0.0 }
    ],
    edges: [
      { id: "producer-queue", from: "producer", to: "queue", bend: 0.08, lift: 0.34 },
      { id: "queue-w1", from: "queue", to: "w1", bend: 0.08, lift: 0.32 },
      { id: "queue-w2", from: "queue", to: "w2", bend: 0.08, lift: 0.34 },
      { id: "w1-store", from: "w1", to: "store", bend: 0.08, lift: 0.36 },
      { id: "w2-store", from: "w2", to: "store", bend: 0.1, lift: 0.4 }
    ]
  }),

  "pubsub": lessonScene({
    id: "pubsub",
    camera: { az: 0.02, el: 36, dist: 16.4, target: [0, 0.26, 0.35] },
    nodes: [
      { id: "producer", figure: "developer", shirt: "mOrange", label: "producer", sub: "publishes an event", x: -4.4, z: 1.0, scale: 0.94 },
      { id: "queue", type: "queue", label: "topic", sub: "fan-out on publish", x: -1.7, z: -0.2 },
      { id: "w1", figure: "reader", shirt: "mGreen", label: "subscriber A", sub: "gets a copy", x: 0.25, z: 1.65, scale: 0.92 },
      { id: "w2", figure: "reader", shirt: "mPink", label: "subscriber B", sub: "own copy", x: 2.5, z: -1.55, scale: 0.92, labelMode: "above", labelDz: -2.3 },
      { id: "store", type: "db", label: "event log", sub: "replay history", x: 4.5, z: 0.6 }
    ],
    edges: [
      { id: "producer-queue", from: "producer", to: "queue", bend: 0.08, lift: 0.36 },
      { id: "queue-w1", from: "queue", to: "w1", bend: 0.06, lift: 0.34 },
      { id: "queue-w2", from: "queue", to: "w2", bend: 0.04, lift: 0.36 },
      { id: "w1-store", from: "w1", to: "store", bend: 0.08, lift: 0.36 },
      { id: "store-producer", from: "store", to: "producer", bend: 0.34, lift: 0.8 }
    ]
  }),

  "realtime": lessonScene({
    id: "realtime",
    camera: { az: 0.03, el: 36, dist: 16.3, target: [0, 0.26, 0.3] },
    nodes: [
      { id: "phone1", figure: "reader", shirt: "mBlue", label: "Alice's phone", sub: "subscribed", x: -4.6, z: 0.4, scale: 0.94 },
      { id: "gateway", type: "gateway", label: "WS gateway", sub: "keeps sockets open", x: -2.0, z: -0.9 },
      { id: "presence", type: "presence", label: "presence", sub: "who is online", x: 0.4, z: 2.0, scale: 0.92 },
      { id: "broker", type: "queue", label: "pub/sub broker", sub: "fans out", x: 1.1, z: -1.7 },
      { id: "db", type: "db", label: "history DB", sub: "last messages", x: 3.4, z: -2.0, scale: 0.92 },
      { id: "phone2", figure: "reader", shirt: "mPink", label: "Bob's phone", sub: "gets the push", x: 4.6, z: 1.25, scale: 0.94 }
    ],
    edges: [
      { id: "phone1-gateway", from: "phone1", to: "gateway", bend: 0.06, lift: 0.34 },
      { id: "phone2-gateway", from: "phone2", to: "gateway", bend: -0.06, lift: 0.38 },
      { id: "gateway-broker", from: "gateway", to: "broker", bend: 0.06, lift: 0.34 },
      { id: "broker-phone2", from: "broker", to: "phone2", bend: 0.08, lift: 0.34 },
      { id: "broker-db", from: "broker", to: "db", bend: 0.0, lift: 0.3 },
      { id: "gateway-presence", from: "gateway", to: "presence", bend: 0.0, lift: 0.3 }
    ]
  }),

  "redundancy": lessonScene({
    id: "redundancy",
    camera: { az: 0.01, el: 37, dist: 16.3, target: [0, 0.24, 0.3] },
    nodes: [
      { id: "you", figure: "reader", shirt: "mOrange", label: "you", sub: "still browsing", x: -4.6, z: -0.9, scale: 0.94 },
      { id: "lb", type: "funnel", label: "load balancer", sub: "health checks", x: -1.6, z: 1.2 },
      { id: "s1", type: "server", label: "app-1", sub: "zone A", x: 0.2, z: -1.4, scale: 0.94 },
      { id: "s2", type: "server", label: "app-2", sub: "zone B", x: 2.4, z: -1.4, scale: 0.94 },
      { id: "s3", type: "server", label: "app-3", sub: "zone C", x: 4.5, z: -1.4, scale: 0.94 },
      { id: "db", type: "db", label: "replicated DB", sub: "no single point", x: 4.4, z: 1.3, scale: 0.94 }
    ],
    edges: [
      { id: "you-lb", from: "you", to: "lb", bend: 0.08, lift: 0.42 },
      { id: "lb-s1", from: "lb", to: "s1", bend: 0.08, lift: 0.42 },
      { id: "lb-s2", from: "lb", to: "s2", bend: 0.02, lift: 0.5 },
      { id: "lb-s3", from: "lb", to: "s3", bend: -0.08, lift: 0.56 },
      { id: "s1-db", from: "s1", to: "db", bend: 0.1, lift: 0.5 },
      { id: "s2-db", from: "s2", to: "db", bend: 0.06, lift: 0.44 },
      { id: "s3-db", from: "s3", to: "db", bend: 0.06, lift: 0.36 }
    ]
  }),

  "rate-limiting": lessonScene({
    id: "rate-limiting",
    camera: { az: -0.02, el: 36, dist: 16.0, target: [0, 0.26, 0.3] },
    nodes: [
      { id: "you", figure: "reader", shirt: "mYellow", label: "you", sub: "fast client", x: -4.6, z: 0.4, scale: 0.94 },
      { id: "lb", type: "bucket", label: "rate limiter", sub: "token bucket", x: -1.9, z: 0.2 },
      { id: "s1", type: "server", label: "app-1", sub: "allowed", x: 0.2, z: -1.5 },
      { id: "s2", type: "server", label: "app-2", sub: "allowed", x: 2.4, z: -1.5 },
      { id: "s3", type: "server", label: "app-3", sub: "429 when empty", x: 4.6, z: -1.3, scale: 0.92 },
      { id: "db", type: "db", label: "database", sub: "protected", x: 2.0, z: 1.9, scale: 0.94 }
    ],
    edges: [
      { id: "you-lb", from: "you", to: "lb", bend: 0.08, lift: 0.34 },
      { id: "lb-s1", from: "lb", to: "s1", bend: 0.08, lift: 0.32 },
      { id: "lb-s2", from: "lb", to: "s2", bend: 0.0, lift: 0.4 },
      { id: "lb-s3", from: "lb", to: "s3", bend: -0.08, lift: 0.46 },
      { id: "s1-db", from: "s1", to: "db", bend: 0.1, lift: 0.42 },
      { id: "s2-db", from: "s2", to: "db", bend: 0.02, lift: 0.34 },
      { id: "s3-db", from: "s3", to: "db", bend: 0.1, lift: 0.46 }
    ]
  }),

  "timeouts-retries": lessonScene({
    id: "timeouts-retries",
    camera: { az: 0.03, el: 36, dist: 16.1, target: [0, 0.26, 0.3] },
    nodes: [
      { id: "lb", type: "gateway", label: "caller / LB", sub: "never waits forever", x: -4.5, z: 0.3 },
      { id: "s1", type: "clock", label: "timeout guard", sub: "cut slow call at 2s", x: -1.7, z: 0.0 },
      { id: "s2", type: "server", label: "first try", sub: "slow, then down", x: 1.2, z: -1.5 },
      { id: "s3", type: "server", label: "retry / fallback", sub: "second attempt", x: 1.2, z: 1.6 },
      { id: "db", type: "db", label: "database", sub: "answers fast", x: 4.3, z: 0.0 }
    ],
    edges: [
      { id: "lb-s1", from: "lb", to: "s1", bend: 0.06, lift: 0.34 },
      { id: "s1-s2", from: "s1", to: "s2", bend: 0.08, lift: 0.34 },
      { id: "s1-s3", from: "s1", to: "s3", bend: 0.1, lift: 0.36 },
      { id: "s2-db", from: "s2", to: "db", bend: 0.1, lift: 0.42 },
      { id: "s3-db", from: "s3", to: "db", bend: 0.1, lift: 0.36 }
    ]
  }),

  "observability": lessonScene({
    id: "observability",
    camera: { az: 0.02, el: 36, dist: 16.2, target: [0, 0.26, 0.3] },
    nodes: [
      { id: "you", figure: "operator", shirt: "mTeal", label: "on-call engineer", sub: "reads the signals", x: -4.4, z: 1.35, scale: 0.94 },
      { id: "dash", type: "chart", label: "dashboards", sub: "metrics, logs, traces", x: -5.0, z: -1.6, labelMode: "above", labelDz: -1.72 },
      { id: "lb", type: "funnel", label: "load balancer", sub: "every request", x: -1.9, z: -0.25 },
      { id: "s1", type: "server", label: "app-1", sub: "emits metrics", x: 0.4, z: -1.75, labelMode: "above", labelDz: -1.72 },
      { id: "s2", type: "server", label: "app-2", sub: "emits logs", x: 2.7, z: -1.75, labelMode: "above", labelDz: -1.72 },
      { id: "s3", type: "server", label: "app-3", sub: "emits traces", x: 4.9, z: -1.6, scale: 0.9, labelMode: "above", labelDz: -1.72 },
      { id: "db", type: "db", label: "database", sub: "slow query spotted", x: 2.1, z: 1.4, scale: 0.94 }
    ],
    edges: [
      { id: "you-lb", from: "you", to: "lb", bend: 0.08, lift: 0.4 },
      { id: "you-dash", from: "you", to: "dash", bend: 0.06, lift: 0.3 },
      { id: "lb-s1", from: "lb", to: "s1", bend: 0.1, lift: 0.32 },
      { id: "lb-s2", from: "lb", to: "s2", bend: 0.08, lift: 0.46 },
      { id: "lb-s3", from: "lb", to: "s3", bend: -0.1, lift: 0.54 },
      { id: "s1-db", from: "s1", to: "db", bend: 0.1, lift: 0.42 },
      { id: "s2-db", from: "s2", to: "db", bend: 0.02, lift: 0.34 },
      { id: "s3-db", from: "s3", to: "db", bend: 0.1, lift: 0.46 }
    ]
  }),

  "microservices": lessonScene({
    id: "microservices",
    camera: { az: -0.03, el: 36, dist: 16.2, target: [0, 0.26, 0.3] },
    nodes: [
      { id: "you", figure: "reader", shirt: "mOrange", label: "you", sub: "one checkout", x: -4.7, z: 0.7, scale: 0.94 },
      { id: "lb", type: "gateway", label: "API gateway", sub: "routes to services", x: -2.5, z: 0.1 },
      { id: "s1", type: "server", label: "orders svc", sub: "own database", x: 0.0, z: -1.65, labelMode: "above", labelDz: -1.72 },
      { id: "s2", type: "server", label: "payments svc", sub: "own database", x: 2.35, z: -1.65, labelMode: "above", labelDz: -1.72 },
      { id: "s3", type: "server", label: "shipping svc", sub: "own database", x: 4.7, z: -1.55, scale: 0.9, labelMode: "above", labelDz: -1.72 },
      { id: "db", type: "db", label: "service DBs", sub: "one per service", x: 2.2, z: 1.45, scale: 0.94 }
    ],
    edges: [
      { id: "you-lb", from: "you", to: "lb", bend: 0.06, lift: 0.32 },
      { id: "lb-s1", from: "lb", to: "s1", bend: 0.08, lift: 0.34 },
      { id: "lb-s2", from: "lb", to: "s2", bend: 0.08, lift: 0.44 },
      { id: "lb-s3", from: "lb", to: "s3", bend: -0.08, lift: 0.54 },
      { id: "s1-db", from: "s1", to: "db", bend: 0.1, lift: 0.44 },
      { id: "s2-db", from: "s2", to: "db", bend: 0.06, lift: 0.42 },
      { id: "s3-db", from: "s3", to: "db", bend: 0.06, lift: 0.38 }
    ]
  }),

  "service-discovery": lessonScene({
    id: "service-discovery",
    camera: { az: 0.02, el: 36, dist: 16.2, target: [0, 0.26, 0.3] },
    nodes: [
      { id: "you", figure: "reader", shirt: "mSky", label: "you", sub: "opens the app", x: -4.7, z: 1.0, scale: 0.94 },
      { id: "lb", type: "gateway", label: "load balancer", sub: "asks who is healthy", x: -1.6, z: 0.25 },
      { id: "reg", type: "dns", label: "service registry", sub: "names -> instances", x: -2.9, z: -2.0 },
      { id: "s1", type: "server", label: "orders", sub: "x3 instances", x: 0.6, z: -1.6 },
      { id: "s2", type: "server", label: "payments", sub: "x2 instances", x: 2.8, z: -1.6 },
      { id: "s3", type: "server", label: "shipping", sub: "x2 instances", x: 4.7, z: -1.4, scale: 0.92 },
      { id: "db", type: "db", label: "databases", sub: "behind each service", x: 2.3, z: 1.5, scale: 0.94 }
    ],
    edges: [
      { id: "you-lb", from: "you", to: "lb", bend: 0.08, lift: 0.38 },
      { id: "lb-reg", from: "lb", to: "reg", bend: 0.08, lift: 0.36 },
      { id: "lb-s1", from: "lb", to: "s1", bend: 0.08, lift: 0.32 },
      { id: "lb-s2", from: "lb", to: "s2", bend: 0.06, lift: 0.4 },
      { id: "lb-s3", from: "lb", to: "s3", bend: -0.1, lift: 0.46 },
      { id: "s1-db", from: "s1", to: "db", bend: 0.1, lift: 0.44 },
      { id: "s2-db", from: "s2", to: "db", bend: 0.02, lift: 0.34 },
      { id: "s3-db", from: "s3", to: "db", bend: 0.1, lift: 0.46 }
    ]
  })

});

/* ----------------------------------------------------------
   Module 04 & 05 - Reliability, Security, Delivery
   ---------------------------------------------------------- */
Object.assign(LESSON_SCENES, {

  "sagas": lessonScene({
    id: "sagas",
    camera: { az: 0.02, el: 36, dist: 16.4, target: [0, 0.26, 0.35] },
    nodes: [
      { id: "producer", figure: "developer", shirt: "mViolet", label: "order service", sub: "starts a saga", x: -4.4, z: -1.0, scale: 0.94 },
      { id: "queue", type: "queue", label: "command queue", sub: "one step at a time", x: -1.5, z: 0.1 },
      { id: "w1", type: "server", label: "step 1: charge", sub: "succeeds", x: 1.3, z: -1.5 },
      { id: "w2", type: "server", label: "step 2: ship", sub: "can fail", x: 1.3, z: 1.4 },
      { id: "store", type: "db", label: "saga state", sub: "progress + undo steps", x: 4.3, z: 0.0 }
    ],
    edges: [
      { id: "producer-queue", from: "producer", to: "queue", bend: 0.1, lift: 0.36 },
      { id: "queue-w1", from: "queue", to: "w1", bend: 0.06, lift: 0.32 },
      { id: "queue-w2", from: "queue", to: "w2", bend: 0.06, lift: 0.32 },
      { id: "w1-store", from: "w1", to: "store", bend: 0.08, lift: 0.36 },
      { id: "w2-store", from: "w2", to: "store", bend: 0.08, lift: 0.36 },
      { id: "store-producer", from: "store", to: "producer", bend: -0.34, lift: 0.78 }
    ]
  }),

  "batch-stream": lessonScene({
    id: "batch-stream",
    camera: { az: 0.03, el: 36, dist: 16.3, target: [0, 0.26, 0.3] },
    nodes: [
      { id: "producer", figure: "developer", shirt: "mAmber", label: "data source", sub: "clicks, orders, logs", x: -4.6, z: -1.1, scale: 0.94 },
      { id: "queue", type: "queue", label: "event stream", sub: "append-only log", x: -1.7, z: 0.95 },
      { id: "w1", type: "clock", label: "batch job", sub: "runs every hour", x: 1.9, z: -1.5, labelMode: "above", labelDz: -1.78 },
      { id: "w2", type: "server", label: "stream job", sub: "runs every few seconds", x: 1.3, z: 1.35 },
      { id: "store", type: "db", label: "warehouse", sub: "both write here", x: 4.4, z: -1.0, scale: 0.94 }
    ],
    edges: [
      { id: "producer-queue", from: "producer", to: "queue", bend: 0.08, lift: 0.4 },
      { id: "queue-w1", from: "queue", to: "w1", bend: 0.06, lift: 0.38 },
      { id: "queue-w2", from: "queue", to: "w2", bend: 0.06, lift: 0.34 },
      { id: "w1-store", from: "w1", to: "store", bend: 0.06, lift: 0.42 },
      { id: "w2-store", from: "w2", to: "store", bend: 0.06, lift: 0.38 }
    ]
  }),

  "authentication": lessonScene({
    id: "authentication",
    camera: { az: -0.03, el: 36, dist: 16.3, target: [0, 0.26, 0.3] },
    nodes: [
      { id: "client", figure: "reader", shirt: "mBlue", label: "you", sub: "signs in", x: -4.6, z: 0.8, scale: 0.94 },
      { id: "auth", type: "gateway", label: "auth service", sub: "who are you?", x: -2.5, z: -1.2 },
      { id: "key", type: "key", label: "password hash", sub: "never stored plain", x: -1.4, z: 1.8, scale: 0.94 },
      { id: "api", type: "api", label: "API", sub: "accepts the token", x: 1.2, z: 0.6 },
      { id: "vault", type: "lock", label: "data vault", sub: "keys + secrets", x: 4.0, z: -0.7 }
    ],
    edges: [
      { id: "client-auth", from: "client", to: "auth", bend: 0.08, lift: 0.36 },
      { id: "auth-key", from: "auth", to: "key", bend: 0.08, lift: 0.34 },
      { id: "auth-vault", from: "auth", to: "vault", bend: 0.1, lift: 0.44 },
      { id: "client-api", from: "client", to: "api", bend: 0.06, lift: 0.3 },
      { id: "api-vault", from: "api", to: "vault", bend: 0.08, lift: 0.36 }
    ]
  }),

  "authorization": lessonScene({
    id: "authorization",
    camera: { az: 0.02, el: 36, dist: 16.3, target: [0, 0.26, 0.3] },
    nodes: [
      { id: "client", figure: "reader", shirt: "mGreen", label: "you", sub: "signed in as Alice", x: -4.6, z: 0.6, scale: 0.94 },
      { id: "auth", type: "gateway", label: "auth service", sub: "who is Alice?", x: -2.2, z: 1.1 },
      { id: "key", type: "key", label: "roles + permissions", sub: "edit, delete, admin", x: -1.9, z: -1.5, scale: 0.94 },
      { id: "api", type: "api", label: "API", sub: "can Alice delete this?", x: 1.0, z: -0.6 },
      { id: "vault", type: "lock", label: "data vault", sub: "only allowed rows", x: 3.9, z: 0.9 }
    ],
    edges: [
      { id: "client-auth", from: "client", to: "auth", bend: 0.08, lift: 0.34 },
      { id: "auth-api", from: "auth", to: "api", bend: 0.12, lift: 0.44 },
      { id: "key-api", from: "key", to: "api", bend: 0.08, lift: 0.4 },
      { id: "api-vault", from: "api", to: "vault", bend: 0.1, lift: 0.36 },
      { id: "auth-vault", from: "auth", to: "vault", bend: 0.16, lift: 0.58 }
    ]
  }),

  "encryption": lessonScene({
    id: "encryption",
    camera: { az: 0.03, el: 36, dist: 16.3, target: [0, 0.26, 0.3] },
    nodes: [
      { id: "client", figure: "reader", shirt: "mTeal", label: "you", sub: "sends a secret", x: -4.6, z: 0.5, scale: 0.94 },
      { id: "auth", type: "gateway", label: "auth service", sub: "identity check", x: -2.2, z: -0.5 },
      { id: "api", type: "api", label: "app server", sub: "encrypts before write", x: 0.4, z: 0.5 },
      { id: "vault", type: "lock", label: "encrypted store", sub: "ciphertext only", x: 2.5, z: -0.9 },
      { id: "key", type: "key", label: "key manager", sub: "KMS holds keys", x: 4.3, z: 1.0, scale: 0.94 }
    ],
    edges: [
      { id: "client-auth", from: "client", to: "auth", bend: 0.06, lift: 0.34 },
      { id: "auth-api", from: "auth", to: "api", bend: 0.06, lift: 0.34 },
      { id: "api-vault", from: "api", to: "vault", bend: 0.06, lift: 0.34 },
      { id: "vault-key", from: "vault", to: "key", bend: 0.06, lift: 0.34 }
    ]
  }),

  "testing": lessonScene({
    id: "testing",
    camera: { az: 0.04, el: 35, dist: 16.5, target: [0, 0.26, 0.3] },
    nodes: [
      { id: "dev", figure: "developer", shirt: "mBlue", label: "developer", sub: "opens a PR", x: -4.5, z: 1.05, scale: 0.9 },
      { id: "repo", type: "repo", label: "git repo", sub: "main branch", x: -2.8, z: -0.9, scale: 0.94 },
      { id: "build", type: "chip", label: "build", sub: "compile + package", x: -0.8, z: 0.75, scale: 0.94 },
      { id: "test", type: "security", label: "tests", sub: "unit + integration", x: 1.0, z: -0.95, scale: 0.94, labelMode: "above" },
      { id: "deploy", type: "cloud", label: "deploy", sub: "to staging", x: 2.7, z: 0.8, scale: 0.94 },
      { id: "prod", type: "globe", label: "production", sub: "real users", x: 4.5, z: -0.65, scale: 0.92, labelMode: "above" }
    ],
    edges: [
      { id: "dev-repo", from: "dev", to: "repo", bend: 0.06, lift: 0.3 },
      { id: "repo-build", from: "repo", to: "build", bend: 0.06, lift: 0.34 },
      { id: "build-test", from: "build", to: "test", bend: 0.06, lift: 0.34 },
      { id: "test-deploy", from: "test", to: "deploy", bend: 0.06, lift: 0.34 },
      { id: "deploy-prod", from: "deploy", to: "prod", bend: 0.06, lift: 0.34 }
    ]
  }),

  "cicd": lessonScene({
    id: "cicd",
    camera: { az: -0.03, el: 36, dist: 16.4, target: [0, 0.26, 0.3] },
    nodes: [
      { id: "dev", figure: "developer", shirt: "mGreen", label: "developer", sub: "merges a PR", x: -4.5, z: 1.1, scale: 0.9 },
      { id: "repo", type: "repo", label: "git repo", sub: "new commit", x: -2.9, z: -0.75, scale: 0.94 },
      { id: "build", type: "chip", label: "CI build", sub: "fresh image", x: -0.6, z: -0.75, scale: 0.94 },
      { id: "test", type: "security", label: "test stage", sub: "must pass", x: 1.5, z: -0.75, scale: 0.94 },
      { id: "deploy", type: "cloud", label: "deploy", sub: "rolls out", x: 3.7, z: -0.75, scale: 0.94 },
      { id: "prod", type: "globe", label: "production", sub: "users see it", x: 2.2, z: 1.75, scale: 0.92 }
    ],
    edges: [
      { id: "dev-repo", from: "dev", to: "repo", bend: 0.06, lift: 0.3 },
      { id: "repo-build", from: "repo", to: "build", bend: 0.06, lift: 0.34 },
      { id: "build-test", from: "build", to: "test", bend: 0.06, lift: 0.34 },
      { id: "test-deploy", from: "test", to: "deploy", bend: 0.06, lift: 0.34 },
      { id: "deploy-prod", from: "deploy", to: "prod", bend: 0.06, lift: 0.34 }
    ]
  }),

  "hld-lld": lessonScene({
    id: "hld-lld",
    camera: { az: 0.02, el: 36, dist: 16.1, target: [0, 0.26, 0.3] },
    nodes: [
      { id: "client", figure: "developer", shirt: "mOrange", label: "you", sub: "designs the system", x: -4.6, z: 0.9, scale: 0.94 },
      { id: "gateway", type: "gateway", label: "API contract", sub: "shared blueprint", x: -2.2, z: 0.3 },
      { id: "a", type: "file", label: "HLD", sub: "boxes + arrows, 10k ft", x: 0.4, z: -1.2 },
      { id: "b", type: "table", label: "LLD", sub: "schema + classes", x: 2.5, z: 0.9 }
    ],
    edges: [
      { id: "client-gateway", from: "client", to: "gateway", bend: 0.06, lift: 0.34 },
      { id: "gateway-a", from: "gateway", to: "a", bend: 0.08, lift: 0.34 },
      { id: "gateway-b", from: "gateway", to: "b", bend: 0.1, lift: 0.36 }
    ]
  }),

  "url-shortener": lessonScene({
    id: "url-shortener",
    camera: { az: 0.03, el: 36, dist: 16.1, target: [0, 0.26, 0.3] },
    nodes: [
      { id: "you", figure: "reader", shirt: "mOrange", label: "you", sub: "clicks a short link", x: -4.7, z: 0.45, scale: 0.94 },
      { id: "server", type: "server", label: "shortener", sub: "code -> long URL", x: -1.5, z: 0.3 },
      { id: "ids", type: "chip", label: "ID generator", sub: "base62 counter", x: -2.6, z: -1.9, scale: 0.94, labelMode: "above" },
      { id: "cache", type: "cache", label: "hot link cache", sub: "popular codes", x: 1.6, z: -1.3, scale: 0.94 },
      { id: "db", type: "db", label: "URL table", sub: "code -> target", x: 3.9, z: 0.4 }
    ],
    edges: [
      { id: "you-server", from: "you", to: "server", bend: 0.06, lift: 0.34 },
      { id: "server-db", from: "server", to: "db", bend: 0.0, lift: 0.36 },
      { id: "server-ids", from: "server", to: "ids", bend: 0.08, lift: 0.34 },
      { id: "server-cache", from: "server", to: "cache", bend: 0.08, lift: 0.36 }
    ]
  }),

  "news-feed": lessonScene({
    id: "news-feed",
    camera: { az: -0.02, el: 36, dist: 16.2, target: [0, 0.26, 0.3] },
    nodes: [
      { id: "you", figure: "reader", shirt: "mOrange", label: "you", sub: "opens the feed", x: -4.6, z: 0.6, scale: 0.94 },
      { id: "api", type: "api", label: "feed API", sub: "merges posts", x: -2.0, z: 0.3 },
      { id: "fanout", type: "server", label: "fan-out worker", sub: "pushes new posts", x: 0.7, z: 1.55 },
      { id: "cache", type: "cache", label: "feed cache", sub: "pre-built timelines", x: 0.3, z: -1.45, labelMode: "above", labelDz: -1.78 },
      { id: "db", type: "db", label: "post DB", sub: "all posts", x: 3.9, z: 0.4 }
    ],
    edges: [
      { id: "you-api", from: "you", to: "api", bend: 0.06, lift: 0.34 },
      { id: "api-cache", from: "api", to: "cache", bend: 0.08, lift: 0.34 },
      { id: "api-fanout", from: "api", to: "fanout", bend: 0.08, lift: 0.36 },
      { id: "fanout-db", from: "fanout", to: "db", bend: 0.08, lift: 0.36 },
      { id: "fanout-cache", from: "fanout", to: "cache", bend: 0.08, lift: 0.42 },
      { id: "db-cache", from: "db", to: "cache", bend: 0.08, lift: 0.36 }
    ]
  }),

  "messaging": lessonScene({
    id: "messaging",
    camera: { az: 0.03, el: 36, dist: 16.3, target: [0, 0.26, 0.35] },
    nodes: [
      { id: "phone1", figure: "reader", shirt: "mBlue", label: "Alice's phone", sub: "sends a message", x: -4.5, z: -0.9, scale: 0.94 },
      { id: "gateway", type: "gateway", label: "chat gateway", sub: "auth + routing", x: -2.4, z: -0.4 },
      { id: "presence", type: "presence", label: "presence", sub: "online + typing", x: -0.3, z: 2.2, scale: 0.9 },
      { id: "broker", type: "queue", label: "message broker", sub: "durable inbox", x: 0.3, z: -1.4 },
      { id: "db", type: "db", label: "message store", sub: "history + receipts", x: 2.8, z: -1.85, scale: 0.92 },
      { id: "phone2", figure: "reader", shirt: "mPink", label: "Bob's phone", sub: "gets the message", x: 4.6, z: 1.45, scale: 0.94 }
    ],
    edges: [
      { id: "phone1-gateway", from: "phone1", to: "gateway", bend: 0.06, lift: 0.34 },
      { id: "phone2-gateway", from: "phone2", to: "gateway", bend: -0.06, lift: 0.4 },
      { id: "gateway-broker", from: "gateway", to: "broker", bend: 0.06, lift: 0.34 },
      { id: "broker-phone2", from: "broker", to: "phone2", bend: 0.08, lift: 0.36 },
      { id: "broker-db", from: "broker", to: "db", bend: 0.0, lift: 0.3 },
      { id: "gateway-presence", from: "gateway", to: "presence", bend: 0.0, lift: 0.3 }
    ]
  })

});
/* __LESSON_SCENES_END__ */
