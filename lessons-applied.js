/* Security, Delivery, Applied */

L({
  id: "authentication",
  module: "application-security",
  title: "Authentication: Passwords, Sessions, and Passkeys",
  duration: "10 min",
  level: "Beginner",
  description: "Trace how a system verifies identity and manages sign-in with password hashing, sessions, and stronger factors.",
  learn: [
    "Why passwords must be salted and hashed with a slow function",
    "How server-side sessions and cookies prove identity",
    "How passkeys replace shared secrets with public-key challenges",
    "Why sign-out and session revocation need explicit storage"
  ],
  problem: "The application stores passwords directly and keeps sessions in a cookie that never expires. A database leak exposes every credential, and a stolen cookie grants permanent access.",
  keyIdea: "Authentication proves an identity once, then issues a revocable credential. Never store reusable passwords in plaintext, and make stolen session tokens expirable.",
  scene: "security",
  labels: { client: "user", auth: "auth service", vault: "session store", api: "protected API", key: "password hash" },
  metrics: [
    M("SIGN-IN", 240, "ms"),
    M("SESSIONS", 4200000, "active"),
    M("MFA COVERAGE", 63, "%"),
    M("SESSION TTL", 15, "min"),
    M("BREACHES", 0, "events")
  ],
  steps: [
    { title: "Create an account", text: "The user chooses a password. The server must verify it later without keeping the original secret anywhere.", active: ["client-auth"], label: "sign up · email + password" },
    { title: "Hash with salt", text: "A unique salt is added and the password runs through a deliberately slow hash such as Argon2id. The database stores only the salt and hash.", active: ["auth-vault", "auth-key"], label: "Argon2id · per-user salt" },
    { title: "Store the user record", text: "The auth service writes the user and password hash. The hash is one-way; a database leak does not immediately reveal passwords.", active: ["auth-vault"], label: "users · hash" },
    { title: "Sign in", text: "The user submits a password. The server hashes it with the stored salt and compares using a constant-time check.", active: ["client-auth", "auth-vault"], label: "verify · constant time" },
    { title: "Create a session", text: "On success, the server creates an opaque session ID, stores server-side state, and sets a Secure, HttpOnly, SameSite cookie.", active: ["auth-vault", "api-client"], label: "Set-Cookie · HttpOnly" },
    { title: "Validate the session", text: "Each protected request sends the cookie. The API checks the session store instead of trusting user data in the cookie.", active: ["client-api", "api-vault"], label: "session lookup · user 42" },
    { title: "Passkey sign-in", text: "With a passkey, the server sends a random challenge. The device signs it with a private key, and the server verifies the public key.", active: ["client-auth", "auth-key"], label: "WebAuthn challenge · verify" },
    { title: "Revoke and expire", text: "Sign-out deletes the server-side session. Short lifetimes, rotation, and device lists limit the damage from a stolen token.", active: ["auth-vault", "api-client"], label: "DELETE session · rotate" },
    { title: "Add stronger factors", text: "MFA, passkeys, and risk-based checks reduce account takeover. Recovery flows need the same care, because they are another way to prove identity.", active: ["client-auth", "auth-vault", "auth-key"], label: "MFA · recovery codes" }
  ]
});

L({
  id: "authorization",
  module: "application-security",
  title: "Authorization: Access Control and Permissions",
  duration: "8 min",
  level: "Intermediate",
  description: "Check what an authenticated user can access using ownership, roles, policies, and least privilege.",
  learn: [
    "Authentication versus authorization",
    "How ownership and role checks differ",
    "Why policy decisions belong close to the data access",
    "How least privilege and audit logs reduce blast radius"
  ],
  problem: "A user changes the ID in a URL and reads another customer's invoice. The app knows who they are but never checks whether this resource belongs to them.",
  keyIdea: "Every protected action needs both identity and a policy decision. Deny by default, check at the resource boundary, and audit sensitive grants.",
  scene: "security",
  labels: { client: "user", auth: "policy engine", vault: "roles", api: "resource", key: "ownership check" },
  metrics: [
    M("DENIED", 2.1, "%"),
    M("CHECK TIME", 8, "ms"),
    M("ROLES", 3, "roles"),
    M("POLICY EVAL", 1.2, "ms"),
    M("AUDIT COVERAGE", 100, "%")
  ],
  steps: [
    { title: "Authenticated, not authorized", text: "The user is signed in, so the app knows their ID. That does not mean they may read every invoice; the resource check is separate.", active: ["client-auth"], label: "user 42 · GET /invoices/91" },
    { title: "Ownership check", text: "The invoice row includes owner_id. The handler checks it against the authenticated user before returning data.", active: ["auth-api", "api-vault"], label: "invoice.owner_id == user.id" },
    { title: "Role-based access", text: "An admin may read all invoices. Roles grant capabilities, but roles alone are coarse; an admin of tenant A should not access tenant B.", active: ["auth-vault"], label: "role: support · tenant scope" },
    { title: "Attribute and policy checks", text: "Policies can consider tenant, resource state, time, and relationship. Evaluate the policy with the same data the operation will use.", active: ["auth-api", "auth-vault"], label: "allow if owner or tenant admin" },
    { title: "Deny by default", text: "If no rule grants access, refuse. A forgotten route should fail closed, not expose data because a middleware did not run.", active: ["api-client"], label: "no match → 403" },
    { title: "Least privilege", text: "Services and users receive only the permissions they need. A reporting job should not hold write access to the payments database.", active: ["auth-vault", "api-vault"], label: "scoped tokens · short TTL" },
    { title: "Prevent IDOR", text: "Never trust a resource ID from the client alone. Include tenant and owner predicates in the query, not only in a post-fetch check.", active: ["auth-api", "api-vault"], label: "WHERE owner_id = current_user" },
    { title: "Audit and review", text: "Log privileged actions and permission changes. Regular access reviews catch accumulated grants that no one remembers approving.", active: ["auth-vault", "api-vault", "key-api"], label: "audit log · quarterly review" }
  ]
});

L({
  id: "encryption",
  module: "application-security",
  title: "Encryption in Transit and at Rest",
  duration: "9 min",
  level: "Intermediate",
  description: "Compare protections for network traffic, stored data, and the keys and secrets those protections depend on.",
  learn: [
    "What TLS protects in transit and what it does not",
    "How data-at-rest encryption works with KMS keys",
    "Why key rotation and secret management matter",
    "How defense in depth covers different threats"
  ],
  problem: "The team encrypts the database volume but sends API traffic over plain HTTP and stores cloud credentials in a repository. Encryption exists, yet the important paths remain exposed.",
  keyIdea: "Encryption converts readable data into ciphertext; the key is the real asset. Protect traffic, storage, and keys, and rotate them when exposure is possible.",
  scene: "security",
  labels: { client: "browser", auth: "TLS", vault: "KMS", api: "database", key: "data key" },
  metrics: [
    M("HANDSHAKE", 42, "ms"),
    M("ENCRYPTED", 100, "%"),
    M("KEY ROTATION", 90, "days"),
    M("KEY EXPOSURE", 0, "events"),
    M("AT REST", 256, "bit AES")
  ],
  steps: [
    { title: "Plain HTTP is readable", text: "Without TLS, anyone on the path can read or modify requests and responses, including cookies and tokens.", active: ["client-auth"], label: "http:// · plaintext" },
    { title: "TLS handshake", text: "The client verifies the server certificate and negotiates keys. Modern TLS uses ephemeral key exchange, so a stolen server key does not decrypt past sessions.", active: ["client-auth"], label: "certificate + key exchange" },
    { title: "Encrypted transit", text: "Application data travels inside the TLS channel. TLS protects the path, not the endpoints: malware on either machine can still read the plaintext.", active: ["client-auth", "auth-api"], label: "encrypted in transit" },
    { title: "Encrypt at rest", text: "The database encrypts pages or volumes with a key held by a key management service. A stolen disk does not reveal readable rows.", active: ["api-vault", "vault-key"], label: "AES-256 · KMS key" },
    { title: "Envelope encryption", text: "A data key encrypts the data; the KMS encrypts that data key. Rotating the key-encryption key does not require re-encrypting every object immediately.", active: ["vault-key", "api-vault"], label: "DEK + KEK" },
    { title: "Rotate keys", text: "Define rotation and revocation procedures. Old ciphertext must remain decryptable during migration, but exposed keys must stop working.", active: ["vault-key"], label: "rotate · re-wrap DEKs" },
    { title: "Manage secrets", text: "Passwords, tokens, and private keys belong in a secret manager with access control and audit, not in source code or container images.", active: ["vault-key", "auth-api"], label: "secret manager · short-lived" },
    { title: "Defense in depth", text: "Encryption complements authorization, input validation, least privilege, and monitoring. It does not replace them; each layer covers a different failure.", active: ["client-auth", "auth-api", "vault-key"], label: "layers, not a switch" }
  ]
});

L({
  id: "testing",
  module: "testing-delivery",
  title: "Testing Strategies for System Changes",
  duration: "9 min",
  level: "Beginner",
  description: "Compare unit, integration, contract, end-to-end, and load tests by what each can check.",
  learn: [
    "What each test layer is good at catching",
    "Why test speed changes how often you run it",
    "How contract tests protect service boundaries",
    "How load tests differ from functional tests"
  ],
  problem: "The team has thousands of unit tests but still ships broken database queries and incompatible API changes. The suite is green while integration behavior is wrong.",
  keyIdea: "Different test layers answer different questions. Put fast tests close to logic, add integration and contract coverage at boundaries, and use a few end-to-end tests for critical journeys.",
  scene: "delivery",
  labels: { repo: "change", build: "build", test: "test suite", deploy: "preview", prod: "production" },
  metrics: [
    M("COVERAGE", 82, "%"),
    M("TEST TIME", 6, "min"),
    M("FLAKE RATE", 1.2, "%"),
    M("ESCAPED BUGS", 0.3, "/week"),
    M("E2E TESTS", 14, "tests")
  ],
  steps: [
    { title: "A change is proposed", text: "A small change touches a pricing function and the API response. The test plan should target both the logic and the boundary.", active: ["repo-build"], label: "pricing + API change" },
    { title: "Unit tests", text: "Unit tests exercise one function or class with dependencies replaced. They are fast and precise, ideal for edge cases and business rules.", active: ["build-test"], label: "price(…) · 200 cases" },
    { title: "Integration tests", text: "Integration tests use a real database or service adapter. They catch SQL errors, serialization mismatches, and configuration that mocked tests miss.", active: ["build-test"], label: "real DB · migrations" },
    { title: "Contract tests", text: "Producer and consumer verify the same schema. A contract test catches a removed field before an independent deploy breaks another service.", active: ["build-test", "test-deploy"], label: "openapi / pact · compatible" },
    { title: "End-to-end tests", text: "A few tests drive the critical user journey through the full stack. They are slow and flaky, so keep them focused on checkout, sign-in, and payment.", active: ["test-deploy", "deploy-prod"], label: "sign in → checkout → receipt" },
    { title: "Load tests", text: "Load tests answer how the system behaves under concurrency. They are not pass/fail unit tests; they reveal saturation points and tail latency.", active: ["deploy-prod"], label: "2× peak · soak 30 min" },
    { title: "Choose the risk", text: "Do not test every path at every layer. Spend integration and E2E effort where a failure would be costly or hard to observe.", active: ["build-test", "test-deploy"], label: "risk-based coverage" },
    { title: "Keep the suite trusted", text: "A flaky test teaches people to ignore red builds. Quarantine instability, measure escaped defects, and delete tests that no longer protect behavior.", active: ["test-deploy", "deploy-prod"], label: "trusted signal > test count" }
  ]
});

L({
  id: "cicd",
  module: "testing-delivery",
  title: "CI/CD and Safer Deployments",
  duration: "9 min",
  level: "Intermediate",
  description: "Follow a build through automated checks and release, then compare rollout and rollback strategies.",
  learn: [
    "How a commit becomes a reproducible artifact",
    "Why canary and blue-green deployments reduce risk",
    "How feature flags separate deploy from release",
    "Why rollback must be planned and tested"
  ],
  problem: "Deployments happen manually at night. A bad release takes an hour to detect, and rolling back requires rebuilding from a laptop with unclear dependencies.",
  keyIdea: "Automate the path from commit to artifact, release gradually, watch user-facing signals, and make rollback a fast, practiced operation.",
  scene: "delivery",
  labels: { repo: "commit", build: "CI pipeline", test: "checks", deploy: "canary", prod: "production" },
  metrics: [
    M("BUILD TIME", 4.2, "min"),
    M("DEPLOYS", 12, "/day"),
    M("ROLLBACK", 45, "s"),
    M("CANARY", 5, "%"),
    M("FAILED RELEASES", 0.8, "%")
  ],
  steps: [
    { title: "Commit to a branch", text: "A pull request triggers the pipeline. The exact commit hash is the input, so every later artifact can be traced back to source.", active: ["repo-build"], label: "commit 9f3c2a1" },
    { title: "Build once", text: "CI compiles and packages an immutable artifact. Build once and promote the same bytes through environments instead of rebuilding differently.", active: ["repo-build"], label: "artifact · sha256" },
    { title: "Run automated checks", text: "Linting, unit, integration, and security checks run in parallel. A failed required check blocks the merge.", active: ["build-test"], label: "tests + SAST + dependency scan" },
    { title: "Deploy to staging", text: "The artifact reaches a staging environment with production-like configuration. Smoke tests confirm it starts and can reach dependencies.", active: ["test-deploy"], label: "smoke test · migrations" },
    { title: "Canary release", text: "A small slice of production traffic goes to the new version. Compare error rate, latency, and business metrics against the baseline.", active: ["deploy-prod"], label: "5% traffic · 10 min" },
    { title: "Progressive rollout", text: "If the canary is healthy, increase traffic in steps. Automatic rollback triggers on a clear regression, not on every tiny fluctuation.", active: ["deploy-prod"], label: "5% → 25% → 100%" },
    { title: "Rollback or forward-fix", text: "Revert the artifact or route traffic back to the previous version. Database migrations need backward-compatible steps so rollback remains possible.", active: ["prod-deploy", "deploy-prod"], label: "previous version ready" },
    { title: "Separate deploy from release", text: "Feature flags let code ship dark and enable per cohort. A flag can stop a bad feature without rebuilding or redeploying the service.", active: ["deploy-prod", "test-deploy"], label: "deploy dark · enable 1%" }
  ]
});

L({
  id: "hld-lld",
  module: "applied-system-design",
  title: "High-Level and Low-Level Design",
  duration: "9 min",
  level: "Intermediate",
  description: "Move from the system architecture to the internals of one service and the contracts that connect it to others.",
  learn: [
    "What a high-level design should communicate",
    "Why API contracts and data models make a design concrete",
    "How to zoom into one service for low-level design",
    "How failure and timing details expose hidden assumptions"
  ],
  problem: "A whiteboard has boxes labeled API, cache, and database, but the design cannot be implemented. The boxes have no contracts, ownership, data model, or failure behavior.",
  keyIdea: "High-level design shows components and flows; low-level design shows the contracts, state, indexes, and failure paths inside a component. Both are required to build.",
  scene: "api",
  labels: { client: "requirements", gateway: "high-level design", a: "service A", b: "service B", c: "low-level contract" },
  metrics: [
    M("COMPONENTS", 6, "boxes"),
    M("APIS", 4, "contracts"),
    M("LATENCY BUDGET", 250, "ms"),
    M("FAILURE MODES", 7, "paths"),
    M("REVIEW", 1, "round")
  ],
  steps: [
    { title: "Clarify requirements", text: "Functional behavior, scale, freshness, and availability constraints shape the design. Write assumptions before drawing boxes.", active: ["client-gateway"], label: "users · scale · SLOs" },
    { title: "High-level components", text: "Show clients, gateways, services, stores, and the main flows. Each box should have a clear responsibility and owner.", active: ["gateway-a", "gateway-b"], label: "edge → services → stores" },
    { title: "Choose the boundaries", text: "Split where data ownership and change cadence differ. A boundary that forces synchronous calls for every read may be the wrong boundary.", active: ["gateway-a", "gateway-b"], label: "bounded contexts" },
    { title: "Define API contracts", text: "Specify methods, payloads, status codes, idempotency, pagination, and versioning. The contract is the interface another team can build against.", active: ["a-client", "b-client"], label: "OpenAPI · error schema" },
    { title: "Model the data", text: "For each store, define keys, access patterns, indexes, retention, and consistency needs. The access pattern should justify the schema.", active: ["gateway-b", "b-client"], label: "tables · keys · indexes" },
    { title: "Draw the sequence", text: "Trace a request through the components, including timeouts, retries, and asynchronous steps. Sequence diagrams expose missing handoffs.", active: ["client-gateway", "gateway-a", "a-client"], label: "happy path + failure path" },
    { title: "Zoom into one service", text: "Low-level design covers modules, state machines, concurrency, storage choices, and the internal API. Make the critical path executable in someone's head.", active: ["gateway-a"], label: "state machine · transaction boundary" },
    { title: "Review failure and cost", text: "Name the bottlenecks, single points of failure, and operational cost. A design is complete when the team can explain how it breaks.", active: ["gateway-a", "gateway-b", "b-client"], label: "failure modes · capacity" }
  ]
});

L({
  id: "url-shortener",
  module: "applied-system-design",
  title: "System Design Case Study: URL Shortener",
  duration: "11 min",
  level: "Advanced",
  description: "Design a URL shortener and evaluate code generation, redirects, caching, and abuse controls.",
  learn: [
    "How to create short codes without collisions or coordination",
    "Why redirects are read-heavy and cache-friendly",
    "When to return 301 versus 302",
    "How abuse and privacy affect a simple service"
  ],
  problem: "Millions of long URLs need short, durable codes. Reads outnumber writes by orders of magnitude, redirects must be fast, and attackers will try to hide malicious destinations.",
  keyIdea: "Treat the short code as the primary key. Generate it without a central bottleneck, cache hot mappings at the edge, and keep redirect latency tiny.",
  scene: "request",
  labels: { you: "user", dns: "short.link", server: "redirect service", db: "URL store" },
  metrics: [
    M("CREATE", 18, "ms"),
    M("REDIRECT", 6, "ms"),
    M("CACHE HIT", 96, "%"),
    M("LINKS", 2400000000, "links"),
    M("ABUSE BLOCKED", 0.4, "%")
  ],
  steps: [
    { title: "Create a short link", text: "A client submits a long URL and optional expiry. The service validates the scheme, checks a blocklist, and prepares a mapping from code to URL.", active: ["you-server"], label: "POST /links · long URL" },
    { title: "Generate a code", text: "A counter, a random base62 token, or a time-sortable ID can produce a short code. Random codes avoid a central sequence but need collision checks.", active: ["server-db"], label: "base62 · 7 chars" },
    { title: "Check collisions", text: "The short code is the primary key. Insert with a uniqueness constraint; on collision, generate another code or use a conditional write.", active: ["server-db"], label: "INSERT … ON CONFLICT" },
    { title: "Store the mapping", text: "The record includes code, destination, owner, creation time, expiry, and abuse status. The destination is data, never code to execute.", active: ["server-db"], label: "code → URL · owner" },
    { title: "Redirect", text: "A browser requests /abc123. The service reads the mapping and returns an HTTP redirect with the long URL in the Location header.", active: ["you-server"], label: "GET /abc123 → 302" },
    { title: "Cache hot links", text: "The same codes are requested repeatedly. An edge or application cache serves the mapping without touching the database on every redirect.", active: ["server-db", "you-server"], label: "edge hit · 6 ms" },
    { title: "Choose 301 or 302", text: "A permanent 301 lets browsers cache aggressively; a temporary 302 keeps the service in control of every click. Analytics and mutability favor 302.", active: ["server-db", "you-server"], label: "302 · Cache-Control: short" },
    { title: "Track asynchronously", text: "Click analytics should not block the redirect. Emit an event and let a worker aggregate counts and geography.", active: ["server-db"], label: "event → analytics worker" },
    { title: "Control abuse", text: "Rate-limit creation, scan destinations against threat feeds, expire unused links, and provide reporting. A URL shortener can become a phishing gateway.", active: ["you-server", "server-db"], label: "rate limit · blocklist · report" }
  ]
});

L({
  id: "news-feed",
  module: "applied-system-design",
  title: "System Design Case Study: News Feed",
  duration: "11 min",
  level: "Advanced",
  description: "Compare computing feeds on read with preparing them on write, then combine the approaches for different workloads.",
  learn: [
    "How fan-out on read and fan-out on write differ",
    "Why celebrity accounts create a fan-out problem",
    "How feed caches and ranking affect freshness",
    "How deletes and privacy propagate through precomputed feeds"
  ],
  problem: "A social feed must show recent posts from hundreds of followed accounts, ranked for each reader. Precomputing every feed is expensive for celebrities; computing on read is slow for users who follow many people.",
  keyIdea: "Fan-out on write makes reads cheap but writes expensive; fan-out on read makes writes cheap but reads expensive. Use a hybrid based on follower count and latency goals.",
  scene: "feed",
  labels: { you: "reader", api: "feed API", cache: "feed cache", fanout: "fan-out workers", db: "post store" },
  metrics: [
    M("FEED READ", 120, "ms"),
    M("FANOUT", 2100, "ms"),
    M("CACHE HIT", 88, "%"),
    M("POSTS", 450000000, "/day"),
    M("REFRESH", 30, "s")
  ],
  steps: [
    { title: "The reader opens the feed", text: "The app asks for the next page of posts from accounts the user follows, ranked by relevance and recency.", active: ["you-api"], label: "GET /feed?cursor=…" },
    { title: "Fan-out on read", text: "The service reads recent posts from each followed account and merges them at request time. Writes are cheap, but a user following 2,000 accounts pays for every read.", active: ["api-cache", "api-fanout", "fanout-db"], label: "merge 2,000 sources" },
    { title: "Fan-out on write", text: "When a user posts, a worker inserts the post into each follower's precomputed feed. Reads become a single lookup, but a celebrity post creates millions of writes.", active: ["fanout-db", "fanout-cache"], label: "post → 1M feed lists" },
    { title: "Hybrid for celebrities", text: "Normal accounts fan out on write; high-follower accounts stay in a merged source. Readers combine the precomputed feed with recent celebrity posts.", active: ["fanout-cache", "fanout-db", "api-cache"], label: "precomputed + merged sources" },
    { title: "Cache the first page", text: "Most readers open the first page. Cache it briefly per user, and invalidate or merge new posts based on a version or cursor.", active: ["api-cache", "cache-you"], label: "first page · cache 30 s" },
    { title: "Rank within the page", text: "Ranking happens after candidate selection. Keep the candidate set bounded so scoring and feature lookups stay within the latency budget.", active: ["api-cache", "cache-you"], label: "500 candidates → top 20" },
    { title: "New posts and pagination", text: "A cursor marks a stable position so new posts do not shift pages. A refresh request merges newer items at the top.", active: ["you-api", "api-cache"], label: "cursor · stable pagination" },
    { title: "Deletes and privacy", text: "Deleting a post must remove it from precomputed feeds or filter it at read time. Privacy changes are a correctness issue, not just a cache invalidation detail.", active: ["fanout-db", "db-cache", "cache-you"], label: "tombstone · visibility filter" }
  ]
});

L({
  id: "messaging",
  module: "applied-system-design",
  title: "System Design Case Study: Messaging",
  duration: "12 min",
  level: "Advanced",
  description: "Design message persistence, reconnect and offline delivery, deduplication, and ordering within a conversation.",
  learn: [
    "Why messages are persisted before delivery",
    "How a cursor lets an offline client catch up",
    "How per-conversation sequence numbers preserve order",
    "Why deduplication and delivery receipts are separate"
  ],
  problem: "Two users chat across mobile networks. Messages arrive out of order, a reconnect duplicates a send, and an offline user needs every message since their last read without downloading the entire history.",
  keyIdea: "Persist each message once, assign a per-conversation sequence, and let clients resume from a cursor. Push is an optimization; storage is the source of truth.",
  scene: "realtime",
  labels: { phone1: "sender", phone2: "receiver", gateway: "chat gateway", broker: "pub/sub", db: "message store", presence: "presence" },
  metrics: [
    M("SEND", 38, "ms"),
    M("DELIVERY", 99.95, "%"),
    M("RECONNECT", 1.8, "s"),
    M("DUPLICATES", 0, "messages"),
    M("ORDERING", 100, "%")
  ],
  steps: [
    { title: "Sender writes a message", text: "The sender's client assigns a client-generated ID and sends the message over its connection. The server must not acknowledge until the message is durable.", active: ["phone1-gateway"], label: "message · client_id 9f2" },
    { title: "Persist before fanout", text: "The chat service appends the message to the conversation log. Storage is the source of truth; delivery can be retried from here.", active: ["gateway-broker", "broker-db"], label: "append · conversation 42" },
    { title: "Assign a sequence", text: "A per-conversation sequence number gives a total order within that chat. Global ordering is unnecessary and would create a bottleneck.", active: ["broker-db"], label: "seq 1,204 · conversation 42" },
    { title: "Deliver to the receiver", text: "The broker publishes the message and the receiver's gateway pushes it over an open socket. The sender receives an acknowledgment with the server ID.", active: ["broker-phone2", "gateway-phone1"], label: "push · seq 1,204" },
    { title: "Receiver is offline", text: "If no socket is open, the broker stores the event for later. Push notifications are a hint; the client still fetches authoritative messages.", active: ["broker-db"], label: "offline · queued" },
    { title: "Reconnect with a cursor", text: "The client reconnects and asks for messages after its last known sequence. The server returns the missed range, then resumes live delivery.", active: ["phone2-gateway", "broker-db", "broker-phone2"], label: "after=1200 · catch up" },
    { title: "Deduplicate retries", text: "A send may be retried after a timeout even though it succeeded. Store the client ID per sender and return the existing message instead of inserting twice.", active: ["phone1-gateway", "gateway-broker"], label: "client_id unique per sender" },
    { title: "Order within a conversation", text: "Sequence numbers are assigned at one writer per conversation. Clients display in sequence order; timestamps alone are not a safe order.", active: ["broker-db", "broker-phone2"], label: "order by seq · not clock" },
    { title: "Receipts and presence", text: "Delivered and read receipts are separate events. Presence is ephemeral and may be wrong, so never use it as proof of message delivery.", active: ["gateway-presence", "presence-gateway", "broker-phone2"], label: "receipt · heartbeat · TTL" }
  ]
});
