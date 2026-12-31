/* Service Communication, Reliability, Architecture */

L({
  id: "apis",
  module: "service-communication",
  title: "API Design with REST, RPC, and GraphQL",
  duration: "9 min",
  level: "Beginner",
  description: "Compare three API approaches by examining payloads, round trips, pagination, and versioning.",
  learn: [
    "When resource-oriented REST is a good default",
    "How RPC maps a method call over the network",
    "How GraphQL lets clients select fields",
    "Why pagination, errors, and versioning matter more than style"
  ],
  problem: "A mobile screen needs a user, their last three orders, and two product names. One API style requires three round trips, another returns huge over-fetched payloads, and clients are still coupled to server changes.",
  keyIdea: "API style is a contract, not a badge. Optimize for consumer needs, cacheability, clear errors, and an evolution path that does not break old clients.",
  scene: "api",
  labels: { client: "client", gateway: "API edge", a: "REST", b: "RPC", c: "GraphQL" },
  metrics: [
    M("ROUND TRIPS", 3, "calls"),
    M("PAYLOAD", 42, "KB"),
    M("LATENCY", 180, "ms"),
    M("CACHEABLE", 90, "%"),
    M("VERSIONS", 2, "versions")
  ],
  steps: [
    { title: "Start with the screen", text: "The client needs a user, three orders, and product names. The API contract should make this common composition straightforward without exposing the database.", active: ["client-gateway"], label: "screen requirements" },
    { title: "REST resources", text: "REST models nouns: /users/42 and /users/42/orders. HTTP methods carry intent, and URLs and status codes make the contract predictable.", active: ["gateway-a"], label: "GET /users/42/orders?limit=3" },
    { title: "REST round trips", text: "Separate resources mean separate requests. The client may need three calls, each with its own latency and failure mode, unless the API offers a composition endpoint.", active: ["gateway-a", "a-client"], label: "3 requests · 3 chances to fail" },
    { title: "RPC method calls", text: "RPC exposes actions such as GetUserDashboard. It can return exactly the screen data in one call and feels like a local function to the client.", active: ["gateway-b", "b-client"], label: "GetUserDashboard(user_id)" },
    { title: "GraphQL selects fields", text: "The client sends a query describing the fields it needs. One request can traverse relationships, but the server must defend against expensive queries.", active: ["gateway-c", "c-client"], label: "query { user { orders { … } } }" },
    { title: "Watch over-fetching", text: "A generic REST object may return 50 fields when the screen needs four. GraphQL reduces over-fetching, while REST benefits from HTTP and CDN caching.", active: ["a-client", "c-client"], label: "42 KB payload · 4 KB used" },
    { title: "Paginate everything", text: "Cursor pagination keeps large collections bounded and stable while new rows arrive. Offset pagination drifts and becomes slow on large tables.", active: ["gateway-a", "gateway-b", "gateway-c"], label: "?after=cursor_123" },
    { title: "Version and deprecate", text: "Add fields compatibly, document deprecations, and give clients time to migrate. An explicit version is a promise; silent breaking changes are not.", active: ["gateway-a", "gateway-c"], label: "additive change · deprecation window" }
  ]
});

L({
  id: "queues",
  module: "service-communication",
  title: "Message Queues and Background Workers",
  duration: "10 min",
  level: "Intermediate",
  description: "Move slow work off the request path and handle backlog, retries, duplicate processing, and worker failures.",
  learn: [
    "How enqueueing separates request latency from work time",
    "What acknowledgment and visibility timeouts guarantee",
    "Why at-least-once delivery requires idempotency",
    "How to scale workers without overwhelming a dependency"
  ],
  problem: "Uploading a video takes two minutes to transcode, but the HTTP request should not stay open that long. Meanwhile, a worker crash must not lose the job.",
  keyIdea: "A queue stores work until a consumer successfully finishes it. Because delivery is usually at least once, make handlers idempotent and track job state.",
  scene: "queue",
  labels: { producer: "request", queue: "job queue", w1: "worker pool", w2: "retry lane", store: "job store" },
  metrics: [
    M("ENQUEUE", 3, "ms"),
    M("QUEUE DEPTH", 1200, "jobs"),
    M("PROCESSING", 2.4, "s"),
    M("RETRIES", 1.8, "%"),
    M("DUPLICATES", 0.2, "%")
  ],
  steps: [
    { title: "Slow work on the request path", text: "Video transcoding blocks the HTTP handler for minutes. Timeouts, retries, and client disconnects all multiply the wasted work.", active: ["producer-queue"], label: "request waits 2 min" },
    { title: "Enqueue and return", text: "The API writes a job record and returns 202 Accepted with a status URL. The user gets a fast response while work proceeds in the background.", active: ["producer-queue"], label: "202 Accepted · job 1842" },
    { title: "Worker pulls a job", text: "A worker reserves the next job. The queue hides it from other workers for a visibility timeout so two workers do not start it by accident.", active: ["queue-w1"], label: "reserve · timeout 60 s" },
    { title: "Acknowledge on success", text: "After transcoding and storing outputs, the worker acknowledges the message. Only then does the queue delete it.", active: ["w1-store"], label: "output stored → ACK" },
    { title: "Worker crashes", text: "If the worker dies before acknowledging, the visibility timeout expires and the job becomes available again. At-least-once delivery saves the job.", active: ["queue-w2"], label: "timeout → redeliver" },
    { title: "Retry with backoff", text: "A dependency outage should not spin immediately. Exponential backoff plus jitter spreads retries and gives the dependency time to recover.", active: ["queue-w2"], label: "1 s → 4 s → 16 s" },
    { title: "Duplicates are normal", text: "A successful worker may crash before acknowledging, so the queue delivers the job twice. Use an idempotency key to make the handler safe to repeat.", active: ["queue-w1", "w1-store"], label: "job 1842 · already processed" },
    { title: "Handle poison messages", text: "A job that always fails should go to a dead-letter queue after a retry limit. Keep the payload and error context for inspection.", active: ["queue-w2", "w2-store"], label: "move to DLQ · alert" },
    { title: "Scale the workers", text: "Backlog depth is the signal to add workers, but the downstream database may become the bottleneck. Scale consumers only as fast as the dependency can handle.", active: ["producer-queue", "queue-w1", "queue-w2"], label: "backlog → add consumers" }
  ]
});

L({
  id: "pubsub",
  module: "service-communication",
  title: "Publish/Subscribe and Event Delivery",
  duration: "9 min",
  level: "Intermediate",
  description: "Compare direct service calls with event publication and see how subscriptions, replay, and an outbox affect delivery.",
  learn: [
    "How publish/subscribe decouples producers from consumers",
    "Why consumer groups and replay change delivery behavior",
    "How an outbox avoids losing events after a database commit",
    "Why duplicate events are expected and must be idempotent"
  ],
  problem: "The order service directly calls billing, search, and analytics after checkout. Every new consumer requires a code change, and a timeout in analytics can fail an order that was already charged.",
  keyIdea: "Publish a fact once and let independent subscribers react. The broker handles fanout, but delivery is usually at least once and ordering is scoped.",
  scene: "queue",
  labels: { producer: "order service", queue: "event log", w1: "billing", w2: "search", store: "outbox" },
  metrics: [
    M("EVENTS", 24000, "events/s"),
    M("CONSUMER LAG", 400, "ms"),
    M("DELIVERIES", 2400000, "events"),
    M("DUPLICATES", 0.3, "%"),
    M("RETENTION", 7, "days")
  ],
  steps: [
    { title: "Direct calls couple services", text: "Checkout calls billing, search, email, and analytics in sequence. A slow consumer extends the request, and adding another consumer means changing the producer.", active: ["producer-queue", "queue-w1", "queue-w2"], label: "4 synchronous calls" },
    { title: "Publish an event", text: "The order service records OrderPlaced and publishes it. The event describes what happened; consumers decide what to do about it.", active: ["producer-queue"], label: "OrderPlaced · order 8471" },
    { title: "Broker fans out", text: "Each subscribed consumer group receives the event independently. Billing and search can process at their own rates without blocking checkout.", active: ["queue-w1", "queue-w2"], label: "fanout · independent offsets" },
    { title: "Consumer lag", text: "If search falls behind, its lag grows but billing keeps up. Monitor per-consumer lag because overall broker health hides a stalled subscriber.", active: ["queue-w2"], label: "search lag · 400 ms" },
    { title: "Replay from retention", text: "The broker retains events for a window. A new search index can rebuild from history instead of asking the producer for a special backfill API.", active: ["producer-queue", "queue-w1", "queue-w2"], label: "replay · offset 1,240,000" },
    { title: "Outbox for atomicity", text: "A database commit and a broker publish are two systems. The outbox pattern writes the event in the same transaction, then a relay publishes it.", active: ["producer-queue", "store-producer"], label: "commit order + outbox row" },
    { title: "Expect duplicates", text: "The relay may publish twice after a crash. Consumers store processed event IDs or use idempotent upserts so replay is safe.", active: ["queue-w1", "w1-store"], label: "event_id · dedupe" },
    { title: "Respect ordering scope", text: "Ordering is usually guaranteed per partition or key, not across the whole topic. Key events by order ID so related changes stay ordered.", active: ["producer-queue", "queue-w1"], label: "partition key = order_id" }
  ]
});

L({
  id: "realtime",
  module: "service-communication",
  title: "Real-Time Updates with Polling, SSE, and WebSockets",
  duration: "9 min",
  level: "Intermediate",
  description: "Compare update transports and examine connection scaling, offline recovery, and presence.",
  learn: [
    "How polling, long polling, SSE, and WebSockets differ",
    "Why persistent connections change server capacity planning",
    "How to resume after a disconnect without losing updates",
    "Why presence and delivery guarantees are separate problems"
  ],
  problem: "A chat interface needs updates quickly, but short polling sends mostly empty requests. A persistent connection improves latency but introduces connection state, fanout, and reconnect complexity.",
  keyIdea: "Choose the simplest transport that meets the freshness requirement. Persistent connections shift cost from request rate to connection count and need explicit resume semantics.",
  scene: "realtime",
  labels: { phone1: "sender", phone2: "receiver", gateway: "realtime gateway", broker: "pub/sub", db: "message store", presence: "presence" },
  metrics: [
    M("LATENCY", 45, "ms"),
    M("CONNECTIONS", 1200000, "sockets"),
    M("FANOUT", 8000, "msg/s"),
    M("RECONNECT", 1.8, "s"),
    M("DELIVERY", 99.95, "%")
  ],
  steps: [
    { title: "The freshness requirement", text: "A new chat message should reach the other participant in under a second. Decide the acceptable delay before choosing a transport.", active: ["phone1-gateway"], label: "target · < 1 s" },
    { title: "Short polling", text: "The client asks for new messages every few seconds. This is simple and works through most proxies, but adds empty requests and delay.", active: ["phone2-gateway"], label: "GET /messages · every 3 s" },
    { title: "Long polling", text: "The server holds the request open until there is an update or a timeout. Latency drops, but a server still pays for each waiting connection.", active: ["phone2-gateway", "gateway-broker"], label: "hold up to 25 s" },
    { title: "Server-sent events", text: "SSE keeps a one-way stream from server to browser. It is a good fit for feeds and notifications that do not need client messages over the same channel.", active: ["gateway-phone2"], label: "text/event-stream" },
    { title: "WebSocket handshake", text: "A WebSocket upgrades one HTTP connection into a bidirectional channel. Both sides can send frames without repeated request overhead.", active: ["phone1-gateway"], label: "101 Switching Protocols" },
    { title: "Fanout across gateways", text: "The sender's gateway publishes to a broker; the receiver's gateway subscribes and pushes the message. One user may be connected to any gateway instance.", active: ["gateway-broker", "broker-phone2"], label: "publish → subscriber gateway" },
    { title: "Offline and resume", text: "When the receiver reconnects, it presents the last message cursor. The server replays missed messages from storage instead of assuming the socket was reliable.", active: ["broker-db", "broker-phone2"], label: "resume after message 8841" },
    { title: "Presence is separate", text: "Presence is ephemeral state. Heartbeats and TTLs mark a user online, but a missed heartbeat can mean a dead connection or a sleeping device.", active: ["gateway-presence", "presence-gateway"], label: "heartbeat 20 s · TTL 60 s" }
  ]
});

L({
  id: "redundancy",
  module: "system-reliability",
  title: "Redundancy, Failover, and Recovery",
  duration: "9 min",
  level: "Intermediate",
  description: "Use redundancy across failure domains, and compare recovery time and data loss targets.",
  learn: [
    "What a failure domain is and why racks and zones matter",
    "The difference between RTO and RPO",
    "How active-passive and active-active recovery differ",
    "Why backups and replicas serve different purposes"
  ],
  problem: "One database server and one application server work fine until a zone loses power. The service is down, and the latest backup is six hours old.",
  keyIdea: "Redundancy places copies in independent failure domains. Recovery objectives define how fast and how complete restoration must be; test them, do not assume them.",
  scene: "network",
  labels: { you: "traffic", lb: "failover router", s1: "zone A", s2: "zone B", s3: "zone C", db: "backup" },
  metrics: [
    M("AVAILABILITY", 99.99, "%"),
    M("RTO", 4, "min"),
    M("RPO", 30, "s"),
    M("ZONES", 3, "zones"),
    M("REPLICAS", 6, "nodes")
  ],
  steps: [
    { title: "One copy is not redundancy", text: "A single instance in one zone has a single failure domain. A disk, host, rack, or zone failure can take it down.", active: ["you-lb", "lb-s1"], label: "single zone · one copy" },
    { title: "Add a standby", text: "A second instance runs in another zone and stays ready to take over. It may be active-passive, receiving replicated state but no user traffic.", active: ["lb-s1", "lb-s2"], label: "standby · zone B" },
    { title: "Separate failure domains", text: "Place replicas across racks, zones, or regions so one physical event cannot remove every copy. Correlated failures defeat redundancy.", active: ["lb-s1", "lb-s2", "lb-s3"], label: "3 zones · independent power" },
    { title: "Failover", text: "Health checks detect the failed active node and direct traffic to the standby. The switch has a cost measured by recovery time objective (RTO).", active: ["lb-s2"], label: "RTO · 4 min", states: { s1: "down", s2: "leader" } },
    { title: "Measure data loss", text: "Asynchronous replication may lose recent writes. Recovery point objective (RPO) states the maximum acceptable loss, not a promise that no data is lost.", active: ["lb-s2", "s2-db"], label: "RPO · 30 s", states: { s1: "down" } },
    { title: "Active-active", text: "Both sites serve traffic and replicate data. Failover can be nearly instant, but write conflicts and global consistency become harder.", active: ["lb-s1", "lb-s2", "lb-s3"], label: "both active · conflict policy" },
    { title: "Backups are not replicas", text: "A replica mirrors a bad delete. Backups retain point-in-time history and protect against corruption or accidental deletion, but restoring takes longer.", active: ["s1-db", "s2-db"], label: "PITR backup · separate account" },
    { title: "Test recovery", text: "Run failover and restore drills. An untested runbook is a hypothesis; measure how long it actually takes and which data actually comes back.", active: ["lb-s1", "lb-s2", "s1-db"], label: "game day · restore verified" }
  ]
});

L({
  id: "rate-limiting",
  module: "system-reliability",
  title: "Rate Limiting and Overload Protection",
  duration: "9 min",
  level: "Intermediate",
  description: "Compare request budgets and rate-limit algorithms, then see when a system may need to shed load.",
  learn: [
    "How fixed and sliding windows, token buckets, and leaky buckets behave",
    "Why limits need a key such as user, IP, or tenant",
    "How distributed counters stay approximately correct",
    "When rejecting work is healthier than queueing it"
  ],
  problem: "A retry loop and a noisy tenant send ten times the normal traffic. Every request is accepted, queues grow, and legitimate users experience timeouts.",
  keyIdea: "Rate limiting protects shared capacity by making an explicit decision about which traffic to admit. Choose the algorithm and key from the fairness goal.",
  scene: "network",
  labels: { you: "requests", lb: "rate limiter", s1: "token bucket", s2: "sliding window", s3: "overload queue", db: "shed load" },
  metrics: [
    M("ALLOWED", 8000, "req/s"),
    M("REJECTED", 12, "%"),
    M("BURST", 20, "tokens"),
    M("WINDOW", 1, "s"),
    M("ADDED LATENCY", 2, "ms")
  ],
  steps: [
    { title: "Traffic exceeds the budget", text: "A client sends more requests than the service can safely handle. Without admission control, every request joins the same queue and latency rises for everyone.", active: ["you-lb"], label: "10× normal traffic" },
    { title: "Choose the key", text: "Limits can apply per user, API key, IP, tenant, or route. Per-user fairness is different from protecting a shared database from all traffic.", active: ["you-lb"], label: "key · user_id or tenant" },
    { title: "Fixed window", text: "Count requests in one-second buckets and reset at the boundary. It is simple, but traffic can burst at the edge of two windows.", active: ["lb-s1"], label: "00:00–00:01 · 8,000 max" },
    { title: "Sliding window", text: "A rolling window smooths boundary bursts by counting the last N seconds. It costs more state but produces a fairer limit.", active: ["lb-s2"], label: "rolling 1 s counter" },
    { title: "Token bucket", text: "Tokens refill at a steady rate up to a burst capacity. A client may spend several tokens at once, then must wait for the bucket to refill.", active: ["lb-s1"], label: "capacity 20 · refill 8/s" },
    { title: "Distributed counters", text: "Several gateways share a limit. Counters in a shared store or approximate local windows plus a global budget avoid one central bottleneck.", active: ["lb-s1", "lb-s2", "lb-s3"], label: "regional budgets · sync" },
    { title: "Queue or shed", text: "Queueing is useful for short bursts; it is harmful when the backlog cannot drain before timeouts. Shedding low-priority work protects the core.", active: ["lb-s3", "s3-db"], label: "priority queue · drop low tier" },
    { title: "Tell the client", text: "Return 429 with a clear Retry-After and quota headers. Respectful limits and jittered backoff prevent clients from making the storm worse.", active: ["lb-s1", "lb-s2", "lb-s3"], label: "429 · Retry-After: 2" }
  ]
});

L({
  id: "timeouts-retries",
  module: "system-reliability",
  title: "Timeouts, Retries, and Circuit Breakers",
  duration: "10 min",
  level: "Intermediate",
  description: "See how timeouts, backoff, and circuit breakers behave under dependency failures, and when idempotency matters.",
  learn: [
    "Why every remote call needs a deadline",
    "How exponential backoff and jitter reduce retry storms",
    "How a circuit breaker stops repeated doomed calls",
    "Why retries require idempotent operations"
  ],
  problem: "A downstream dependency slows down. The caller waits, retries immediately, and adds more load. Threads exhaust, the failure spreads, and an isolated incident becomes an outage.",
  keyIdea: "Fail fast with a deadline, retry only safe operations with backoff, and stop calling a dependency that is clearly unhealthy. Recovery is gradual.",
  scene: "network",
  labels: { you: "caller", lb: "gateway", s1: "service A", s2: "slow dependency", s3: "circuit breaker", db: "fallback" },
  metrics: [
    M("TIMEOUT", 800, "ms"),
    M("P99", 2400, "ms"),
    M("RETRIES", 3, "attempts"),
    M("ERROR RATE", 0.4, "%"),
    M("BREAKER", 30, "s open")
  ],
  steps: [
    { title: "A dependency slows down", text: "Service A calls service B. B normally responds in 80 ms; today it takes several seconds and sometimes never answers.", active: ["lb-s1", "s1-s2"], label: "B latency · 80 ms → 5 s" },
    { title: "No timeout, no bound", text: "Without a deadline, callers hold connections and threads until the OS gives up. The slow dependency consumes resources in the caller too.", active: ["s1-s2"], label: "waiting · no deadline" },
    { title: "Set a deadline", text: "The caller sets a timeout and a total request budget. When the deadline passes, it stops waiting and frees the resource.", active: ["s1-s2"], label: "timeout · 800 ms" },
    { title: "Retry with backoff", text: "Transient errors may succeed after a pause. Exponential backoff with jitter avoids synchronized retries from thousands of clients.", active: ["lb-s1", "s1-s2"], label: "200 ms → 800 ms → 2 s + jitter" },
    { title: "Retry only safe work", text: "A non-idempotent charge may have succeeded even though the response was lost. Retrying it can double-charge. Use an idempotency key.", active: ["s1-s2", "s2-db"], label: "Idempotency-Key · charge 42" },
    { title: "Open the circuit", text: "After repeated failures, the breaker stops sending calls for a cooldown. Requests fail fast or use a fallback instead of consuming every resource.", active: ["s1-s2", "s1-s3"], label: "OPEN · fail fast", states: { s2: "down" } },
    { title: "Probe for recovery", text: "After the cooldown, the breaker allows a small number of trial calls. Success closes it gradually; failure reopens it.", active: ["s1-s2"], label: "HALF-OPEN · 3 probes" },
    { title: "Contain the blast radius", text: "Use separate connection pools, bulkheads, and fallback responses per dependency. A slow non-critical service should not take down the checkout path.", active: ["lb-s1", "s1-s2", "s1-s3", "s3-db"], label: "bulkhead · isolated pools" }
  ]
});

L({
  id: "observability",
  module: "system-reliability",
  title: "Observability with Metrics, Logs, and Traces",
  duration: "9 min",
  level: "Intermediate",
  description: "Use three observability signals to detect an incident, locate a slow dependency, and verify the fix.",
  learn: [
    "What metrics, logs, and traces each answer",
    "How correlation IDs connect one request across services",
    "How to find a slow dependency without guessing",
    "Why dashboards and alerts need user-centered symptoms"
  ],
  problem: "Users say checkout is slow. The dashboard shows many green host metrics, logs are enormous, and no one can tell which service or query is responsible for the tail latency.",
  keyIdea: "Metrics tell you that something changed, traces show where time went, and logs provide context. Correlate them by request, service, and time.",
  scene: "network",
  labels: { you: "incident", lb: "dashboard", s1: "metrics", s2: "logs", s3: "traces", db: "root cause" },
  metrics: [
    M("DETECTION", 3, "min"),
    M("P99", 1800, "ms"),
    M("TRACE RATE", 2, "%"),
    M("LOG VOLUME", 1400, "GB/day"),
    M("TIME TO FIX", 12, "min")
  ],
  steps: [
    { title: "An alert fires", text: "The checkout success rate drops and p99 latency rises. The alert should describe a user-visible symptom, not just a busy CPU.", active: ["you-lb"], label: "alert · checkout p99 > 1.5 s" },
    { title: "Metrics narrow the time", text: "A dashboard shows the change began at 14:32 and affects one region. Metrics are cheap aggregates that reveal when and where to look.", active: ["lb-s1"], label: "14:32 · eu-west-1" },
    { title: "Logs add context", text: "Structured logs show timeout errors from the payment client. Sampling keeps volume manageable, but the sample must include failures.", active: ["lb-s2"], label: "payment timeout · trace_id=…" },
    { title: "Traces show the path", text: "A slow trace breaks latency down by span. The checkout handler is fast; 1.4 seconds sit in a downstream inventory call.", active: ["lb-s3"], label: "checkout 1.8 s · inventory 1.4 s" },
    { title: "Follow the dependency", text: "The inventory span reveals a database query missing an index. Correlating trace IDs with logs shows the same query timing out.", active: ["s3-db"], label: "SELECT … 1.2 s · no index" },
    { title: "Fix and verify", text: "Add the index and deploy. Watch the same p99 metric and a sample trace to confirm the pathological span disappears.", active: ["lb-s1", "lb-s3"], label: "deploy · p99 back to 240 ms" },
    { title: "Add better instrumentation", text: "Instrument the user journey, not only hosts. Record errors with status codes, retry counts, and dependency latency so the next incident is easier.", active: ["lb-s1", "lb-s2", "lb-s3"], label: "RED / USE metrics + exemplars" },
    { title: "Keep signals proportional", text: "High-cardinality logs and traces are expensive. Sample heavily, retain aggregates longer, and alert on symptoms that page a human.", active: ["lb-s2", "lb-s3", "s3-db"], label: "sampling · retention · SLO alerts" }
  ]
});

L({
  id: "microservices",
  module: "system-architecture",
  title: "Monoliths and Microservices: Design Trade-offs",
  duration: "10 min",
  level: "Intermediate",
  description: "Compare deployment, data ownership, and operational trade-offs, then examine an incremental migration.",
  learn: [
    "Why a monolith is often the right starting point",
    "What bounded contexts give service boundaries",
    "How independent deployability changes operations",
    "How to migrate incrementally with the strangler pattern"
  ],
  problem: "A growing product has one deployable application and one database. Teams block each other, but splitting into services too early adds network calls and distributed data problems.",
  keyIdea: "Microservices buy independent deployment and team ownership at the cost of distributed systems complexity. Split along real boundaries when the organization and workload justify it.",
  scene: "network",
  labels: { you: "product", lb: "edge", s1: "monolith", s2: "orders service", s3: "users service", db: "data ownership" },
  metrics: [
    M("DEPLOYS", 12, "/day"),
    M("LEAD TIME", 2, "h"),
    M("SERVICES", 3, "services"),
    M("P99", 140, "ms"),
    M("INCIDENTS", 0.3, "/week")
  ],
  steps: [
    { title: "Start with a monolith", text: "One deployable, one database, and simple in-process calls are a strength. Most products should earn distribution, not begin with it.", active: ["you-lb", "lb-s1"], label: "one deploy · one schema" },
    { title: "Where the monolith hurts", text: "Teams block on one release train. A small change requires deploying everything, and one noisy component can exhaust shared resources.", active: ["lb-s1", "s1-db"], label: "shared release · shared pool" },
    { title: "Find bounded contexts", text: "Orders, users, and inventory have distinct language, rules, and change cadence. Boundaries should follow the business model, not the folder tree.", active: ["lb-s1"], label: "bounded contexts first" },
    { title: "Split one service", text: "Extract the order workflow behind an API. It gets its own deploy pipeline and owns its data; other services call it instead of sharing tables.", active: ["lb-s2"], label: "orders · own schema" },
    { title: "Accept network reality", text: "A local function call becomes a network call with latency, retries, partial failure, and versioning. Design contracts and fallbacks before splitting.", active: ["lb-s2", "s2-db"], label: "timeouts · contracts · retries" },
    { title: "Independent deploys", text: "Each service can release on its own cadence. Observability, tracing, and on-call ownership must follow, or independence becomes confusion.", active: ["lb-s2", "lb-s3"], label: "separate pipelines · ownership" },
    { title: "Migrate with a strangler", text: "Route a slice of traffic to the new service, keep the old path as fallback, and move data with dual writes and verification. Expand, migrate, then contract.", active: ["lb-s1", "lb-s2", "lb-s3"], label: "5% → 50% → 100%" },
    { title: "Measure the trade", text: "Track deploy frequency, lead time, failure recovery, and operational load. The right boundary reduces coordination cost without exploding distributed system cost.", active: ["lb-s1", "lb-s2", "lb-s3", "s3-db"], label: "team + workload fit" }
  ]
});

L({
  id: "service-discovery",
  module: "system-architecture",
  title: "Service Discovery, Registries, and Gateways",
  duration: "8 min",
  level: "Intermediate",
  description: "Follow service lookup through instance churn, and distinguish registration, readiness, and gateway routing.",
  learn: [
    "Why static instance lists fail as services scale",
    "How registration, lookup, and health states work",
    "The difference between liveness and readiness",
    "How gateways and clients cache discovery results"
  ],
  problem: "A service has twenty-four instances that scale up and down several times a day. Hard-coded IPs go stale, and a newly starting instance receives traffic before it can serve it.",
  keyIdea: "A registry tracks instances and their readiness. Consumers resolve through it or a gateway, but discovery results are caches that must expire and fail safely.",
  scene: "network",
  labels: { you: "client", lb: "gateway", s1: "instance A", s2: "instance B", s3: "instance C", db: "registry" },
  metrics: [
    M("LOOKUP", 3, "ms"),
    M("TTL", 10, "s"),
    M("INSTANCES", 24, "nodes"),
    M("CHURN", 18, "/day"),
    M("STALE ROUTES", 0.02, "%")
  ],
  steps: [
    { title: "A service needs a dependency", text: "Checkout needs inventory. It could hard-code an IP, but addresses change on deploy, scale, and recovery.", active: ["you-lb"], label: "checkout → inventory?" },
    { title: "Static configuration goes stale", text: "A list in a config file works until an instance moves. Rolling deploys and autoscaling turn a static list into a source of failed requests.", active: ["lb-s1", "s1-db"], label: "config IP · instance gone" },
    { title: "Register on startup", text: "An instance registers its address, port, and health endpoint with a registry. Registration should happen after the instance is ready to serve.", active: ["s1-db"], label: "PUT /instances/inventory-7" },
    { title: "Readiness, not just liveness", text: "Liveness says the process is alive; readiness says it can serve traffic. Discovery should use readiness so warming instances are excluded.", active: ["lb-s2", "s2-db"], label: "GET /ready → 200" },
    { title: "Gateway resolves", text: "The gateway queries the registry, chooses a healthy instance, and forwards the request. Connect timeouts and bounded retries handle race conditions.", active: ["you-lb", "lb-s1"], label: "resolve → route" },
    { title: "Handle instance churn", text: "Instances are added and removed continuously. TTLs, heartbeats, and deregistration on shutdown keep the registry close to reality.", active: ["lb-s2", "lb-s3"], label: "drain · deregister" },
    { title: "Cache with caution", text: "Clients and gateways cache discovery results for performance. A short TTL bounds staleness, and a failed address should be ejected quickly.", active: ["lb-s1", "lb-s3"], label: "TTL 10 s · eject failed" },
    { title: "Fail gracefully", text: "If the registry is unavailable, use the last known good set and alert. Discovery is infrastructure; it cannot become a hard dependency on every request.", active: ["lb-s1", "lb-s2", "lb-s3", "s3-db"], label: "last-known-good + alert" }
  ]
});

L({
  id: "sagas",
  module: "system-architecture",
  title: "Distributed Workflows with Sagas",
  duration: "10 min",
  level: "Advanced",
  description: "Coordinate local transactions and use compensating actions to handle failures in a workflow that spans services.",
  learn: [
    "Why a single ACID transaction cannot span independent services",
    "How a saga orders local transactions and compensations",
    "Why retries and idempotency are essential",
    "How to make stuck workflows visible and recoverable"
  ],
  problem: "Checkout reserves inventory, charges a card, and creates an order in three services. If payment fails after inventory is reserved, the reservation must be released without leaving inconsistent state.",
  keyIdea: "A saga is a sequence of local transactions with explicit compensating actions. It provides eventual consistency, not atomic isolation, so every step must be observable and repeatable.",
  scene: "queue",
  labels: { producer: "order service", queue: "saga log", w1: "inventory", w2: "payments", store: "compensation" },
  metrics: [
    M("STEPS", 5, "steps"),
    M("SUCCESS", 99.7, "%"),
    M("COMPENSATION", 0.3, "%"),
    M("P99", 1200, "ms"),
    M("STUCK", 0, "workflows")
  ],
  steps: [
    { title: "One workflow, several services", text: "Checkout must reserve inventory, charge payment, and create an order. Each service owns its database, so a single database transaction cannot cover all three.", active: ["producer-queue"], label: "checkout spans 3 services" },
    { title: "Local transaction 1", text: "Order service creates the order in Pending state and starts a saga. This local commit is real; it will be completed or compensated later.", active: ["producer-queue"], label: "order · Pending" },
    { title: "Reserve inventory", text: "Inventory service reserves the item and records a reservation ID. The reservation is durable and visible to subsequent steps.", active: ["queue-w1"], label: "reserve SKU-42 · hold 10 min" },
    { title: "Charge payment", text: "Payment authorizes the card. If it succeeds, the workflow continues; if it fails, the saga stops and begins compensating prior steps.", active: ["queue-w2"], label: "authorize $84.00" },
    { title: "A step fails", text: "Suppose payment declines. The order must not remain pending forever, and the reserved inventory must be released.", active: ["queue-w2"], label: "decline · insufficient funds", states: { w2: "down" } },
    { title: "Compensate", text: "Payment records no charge; inventory releases the reservation. Compensations undo effects, but they are not rollbacks: a refund is a new transaction.", active: ["w1-store", "w2-store"], label: "release hold · mark order failed" },
    { title: "Persist saga state", text: "A saga log records each step and its outcome. If the process crashes, it resumes from the last known step instead of restarting blindly.", active: ["producer-queue", "store-producer"], label: "state machine · last step" },
    { title: "Retry idempotently", text: "A timeout does not mean failure. Retry with the same idempotency key so a reservation or charge is not applied twice.", active: ["queue-w1", "queue-w2"], label: "same key · safe retry" },
    { title: "Surface stuck workflows", text: "Alert on sagas that exceed a time limit and provide an operator tool to retry or compensate. Eventual consistency needs a human recovery path.", active: ["producer-queue", "w1-store", "w2-store"], label: "stuck > 5 min · alert" }
  ]
});

L({
  id: "batch-stream",
  module: "system-architecture",
  title: "Batch and Stream Processing Trade-offs",
  duration: "9 min",
  level: "Advanced",
  description: "Compare scheduled batches and continuous processing, including windows, late data, lag, and deduplication.",
  learn: [
    "What batch processing optimizes for",
    "How streaming frameworks handle windows and late events",
    "Why watermarks and idempotency matter",
    "When a hybrid architecture makes sense"
  ],
  problem: "A dashboard needs fresh metrics, but the nightly batch job is six hours behind. Moving everything to streaming adds complexity and cost; staying batch-only loses timely decisions.",
  keyIdea: "Batch is simple, efficient, and bounded by a schedule. Streaming is fresher but must handle unbounded input, late data, and exactly-once or duplicate-safe outputs.",
  scene: "queue",
  labels: { producer: "events", queue: "stream", w1: "batch job", w2: "stream job", store: "warehouse" },
  metrics: [
    M("DATA AGE", 6, "h"),
    M("STREAM LAG", 2, "s"),
    M("EVENTS", 24000, "events/s"),
    M("DUPLICATES", 0.1, "%"),
    M("WINDOW", 5, "min")
  ],
  steps: [
    { title: "Start with the freshness need", text: "Daily finance reconciliation can wait until morning; fraud detection cannot. The freshness requirement decides the processing model.", active: ["producer-queue"], label: "freshness target" },
    { title: "Scheduled batch", text: "A job reads yesterday's data, computes aggregates, and writes results. It is efficient and easy to replay, but results only update on schedule.", active: ["queue-w1", "w1-store"], label: "02:00 · daily aggregate" },
    { title: "Continuous stream", text: "Events are processed as they arrive. Dashboards update in seconds, but the system must run continuously and handle unbounded state.", active: ["producer-queue", "queue-w2"], label: "event → window → output" },
    { title: "Windows define the question", text: "Tumbling, sliding, and session windows answer different questions. Choose a window by business meaning, not by what is easiest to implement.", active: ["queue-w2"], label: "5 min tumbling · 1 min slide" },
    { title: "Late data needs a policy", text: "A phone reconnects and uploads events from an hour ago. Watermarks or allowed lateness decide whether to update an old window or send it to a side path.", active: ["producer-queue", "queue-w2"], label: "event time vs processing time" },
    { title: "Lag is a health signal", text: "Consumer lag measures how far behind the stream is. A growing lag may mean insufficient capacity, a hot partition, or a slow sink.", active: ["queue-w2", "w2-store"], label: "lag · 2 s" },
    { title: "Deduplicate and commit", text: "At-least-once processing repeats events. Use event IDs and idempotent upserts or transactional sinks so retries do not double-count revenue.", active: ["queue-w1", "queue-w2", "w2-store"], label: "upsert by event_id" },
    { title: "Use a hybrid", text: "Stream a fast approximation for dashboards and run a batch job later for authoritative reconciliation. Many systems benefit from both paths.", active: ["queue-w1", "queue-w2", "w1-store", "w2-store"], label: "speed layer + batch layer" }
  ]
});
