L({
  id: "web-request-lifecycle",
  module: "core-concepts",
  title: "The Web Request Lifecycle",
  duration: "9 min",
  level: "Beginner",
  description: "Follow a sample page load through DNS, connection setup, server work, and the response.",
  learn: [
    "What DNS does and why resolvers cache answers",
    "Why a connection costs round trips before any data moves",
    "The path from browser to server to database and back",
    "Where page-load time actually goes"
  ],
  problem: "A page feels slow, but the server says requests take only a few milliseconds. The delay is spread across name resolution, network round trips, database work, asset downloads, and browser rendering.",
  keyIdea: "A web request is a relay, not a single hop. Measure each stage separately so you optimize the stage that is actually slow.",
  scene: "request",
  labels: { you: "you", dns: "DNS resolver", server: "web server", db: "database" },
  metrics: [
    M("DNS LOOKUP", 24, "ms"),
    M("CONNECT", 60, "ms"),
    M("REQUEST + SERVER", 55, "ms"),
    M("DOWNLOAD", 20, "ms"),
    M("TOTAL", 159, "ms")
  ],
  technicalReference: { label: "RFC 1034 — Domain Names: Concepts and Facilities", url: "https://www.rfc-editor.org/rfc/rfc1034" },
  steps: [
    {
      title: "Open the page", text: "You enter designeasy.app and press Enter. Before any request can leave the browser, it needs an IP address for that name.", active: ["you-dns"], label: "where is designeasy.app?", figures: ["24 ms", "—", "—", "—", "24 ms"]
    },
    {
      title: "Resolve the name", text: "The recursive resolver checks its cache, then asks the root, TLD, and authoritative name servers. The answer is cached for later requests.", active: ["dns-you"], label: "A 203.0.113.42 · cached 5 min", figures: ["24 ms", "—", "—", "—", "24 ms"]
    },
    {
      title: "Open a connection", text: "The browser performs a TCP handshake, then negotiates TLS. These round trips happen before the server sees the HTTP request.", active: ["you-server"], label: "TCP + TLS handshake", figures: ["24 ms", "60 ms", "—", "—", "84 ms"]
    },
    {
      title: "Send the request", text: "The browser sends a GET with headers, cookies, and the path it wants. Reusing a connection skips the handshake entirely.", active: ["you-server"], label: "GET / HTTP/2", figures: ["24 ms", "60 ms", "5 ms", "—", "89 ms"]
    },
    {
      title: "Server receives it", text: "A load balancer forwards the request to an application instance. Middleware checks the session, parses the URL, and chooses a handler.", active: ["you-server"], label: "session valid · route /home", figures: ["24 ms", "60 ms", "9 ms", "—", "93 ms"]
    },
    {
      title: "Query the data", text: "The handler asks the database for the lesson catalog and user progress. A prepared, indexed query returns the rows the page needs.", active: ["server-db"], label: "SELECT … FROM lessons", figures: ["24 ms", "60 ms", "55 ms", "—", "139 ms"]
    },
    {
      title: "Build the response", text: "The server renders HTML from the rows, adds cache headers, and compresses the body. The response starts streaming back to the browser.", active: ["db-server", "server-you"], label: "HTML · 120 KB · gzip", figures: ["24 ms", "60 ms", "55 ms", "—", "139 ms"]
    },
    {
      title: "Download and parse", text: "The browser downloads the body, parses the HTML, and starts building the DOM. This transfer and parse time is visible as download time.", active: ["server-you"], label: "120 KB over the wire", figures: ["24 ms", "60 ms", "55 ms", "20 ms", "159 ms"]
    },
    {
      title: "Fetch page assets", text: "The HTML points to CSS, JavaScript, and images. The browser reuses the open connection and requests the critical assets in parallel.", active: ["you-server", "server-you"], label: "reuse connection · parallel fetches", figures: ["24 ms", "0 ms", "35 ms", "26 ms", "85 ms"]
    },
    {
      title: "Page is ready", text: "The browser has the critical assets and can render. A repeat visit can skip DNS and connection setup because both answers are cached.", active: ["server-you"], label: "page ready · 75 ms", figures: ["0 ms", "0 ms", "55 ms", "20 ms", "75 ms"]
    }
  ]
});

L({
  id: "latency-throughput",
  module: "core-concepts",
  title: "Request Latency and System Throughput",
  duration: "8 min",
  level: "Beginner",
  description: "Compare per-request latency and completion rate, then see how queueing affects tail latency.",
  learn: [
    "The difference between latency and throughput",
    "Why queues form when arrivals outpace service",
    "How utilization pushes up p95 and p99 latency",
    "Why adding capacity is not the only overload response"
  ],
  problem: "Each request is fast in isolation, yet users complain during peak traffic. The system is not failing; work is arriving faster than it can be completed, so queues grow and tail latency explodes.",
  keyIdea: "Throughput is the rate work leaves the system. Latency is how long one item spends waiting plus being served. Near saturation, waiting dominates.",
  scene: "queue",
  labels: { producer: "incoming traffic", queue: "request queue", w1: "service budget", w2: "tail requests", store: "completed work" },
  metrics: [
    M("ARRIVAL RATE", 1200, "req/s"),
    M("SERVICE TIME", 35, "ms"),
    M("P50", 42, "ms"),
    M("P99", 240, "ms"),
    M("THROUGHPUT", 1080, "req/s")
  ],
  steps: [
    { title: "One request arrives", text: "A single request reaches an otherwise idle server. With no queue in front of it, its latency is almost exactly its service time.", active: ["producer-queue"], label: "1 request · no queue" },
    { title: "Measure service time", text: "The worker spends 35 ms handling the request. This is the useful work the system can do per request, not the user's total wait.", active: ["queue-w1"], label: "service time · 35 ms" },
    { title: "Traffic speeds up", text: "Requests now arrive at 1,200 per second while the worker can finish about 1,080 per second. The gap does not disappear; it becomes a queue.", active: ["producer-queue"], label: "arrivals · 1,200/s" },
    { title: "The queue builds", text: "Little's Law says queue length is arrival rate multiplied by time in system. As the queue grows, newly arrived requests wait behind older work.", active: ["queue-w2"], label: "waiting · 35 ms → 240 ms" },
    { title: "Saturation bends the curve", text: "At high utilization, small changes in traffic create large changes in wait time. A 10% traffic spike can double the p99.", active: ["queue-w1", "queue-w2"], label: "utilization · 90%+" },
    { title: "Tail latency moves first", text: "The median request may still look acceptable while the slowest 1% wait seconds. Averages hide the queue; percentiles reveal it.", active: ["queue-w2"], label: "p99 · 240 ms" },
    { title: "Protect the system", text: "The team adds capacity, caches repeated work, and sheds low-priority traffic. The goal is to keep arrivals below sustainable throughput.", active: ["w1-store", "w2-store"], label: "drain queue · add capacity" },
    { title: "Latency and throughput together", text: "A healthy system reports both: how fast each request is and how much work completes. Optimizing one without watching the other invites a new bottleneck.", active: ["producer-queue", "w1-store"], label: "steady state · 75% utilization" }
  ]
});

L({
  id: "capacity-estimation",
  module: "core-concepts",
  title: "Capacity Estimation",
  duration: "9 min",
  level: "Beginner",
  description: "Use a sample workload to estimate request rates, servers, storage, bandwidth, and cache memory.",
  learn: [
    "Turn daily users and actions into average and peak QPS",
    "Estimate storage from object size, count, and retention",
    "Size cache memory from a working set and hit rate",
    "Add headroom without hiding uncertainty"
  ],
  problem: "A design review asks how many servers and how much storage you need. Guessing a big number is expensive; guessing small fails under load. You need a transparent estimate with visible assumptions.",
  keyIdea: "Capacity math is not about precision. It is about exposing assumptions, finding the dominant term, and adding an explicit safety margin.",
  scene: "network",
  labels: { you: "1M daily users", lb: "API gateway", s1: "app tier", s2: "cache tier", s3: "data tier", db: "bandwidth budget" },
  metrics: [
    M("READ QPS", 12000, "req/s"),
    M("WRITE QPS", 3000, "req/s"),
    M("APP SERVERS", 18, "nodes"),
    M("STORAGE", 2400, "GB"),
    M("CACHE", 96, "GB")
  ],
  steps: [
    { title: "Start with the workload", text: "Assume one million daily active users, each opening the product ten times and making ten read actions per session. Write down every input.", active: ["you-lb"], label: "1M DAU · 10 sessions/day" },
    { title: "Convert to average QPS", text: "One hundred million daily reads divided by 86,400 seconds is about 1,160 reads per second. Writes are a smaller fraction of actions.", active: ["you-lb"], label: "average reads · ~1,160/s" },
    { title: "Apply a peak factor", text: "Traffic is not flat. A peak of 5–10× average is common for consumer products. Use the peak rate when choosing capacity.", active: ["lb-s1"], label: "peak · 6× average" },
    { title: "Size application servers", text: "If one instance handles 500 requests per second at the target latency, peak read traffic needs 14 instances. Add spare capacity for failure and headroom.", active: ["lb-s1"], label: "peak 7k/s ÷ 500 = 14" },
    { title: "Estimate storage", text: "Multiply objects by bytes and replication factor. A million new media items at 2 MB each is 2 TB per copy before retention and metadata.", active: ["lb-s3", "s3-db"], label: "2 TB/day · 30-day retention" },
    { title: "Estimate bandwidth", text: "Egress is request rate times response size. Video and images dominate; JSON responses usually do not. Include cache misses, not just average traffic.", active: ["lb-s1", "s1-db"], label: "12k req/s × 150 KB ≈ 1.8 GB/s" },
    { title: "Size the cache", text: "If 20% of items serve 80% of reads, cache the hot working set rather than the whole dataset. Add overhead for keys and eviction policy.", active: ["lb-s2"], label: "hot set · 96 GB + overhead" },
    { title: "State the uncertainty", text: "Present a low, expected, and high estimate. The useful answer is a range plus the assumptions that would move it most.", active: ["lb-s1", "lb-s2", "lb-s3"], label: "estimate range · review assumptions" }
  ]
});

L({
  id: "scaling-up-vs-out",
  module: "system-scaling",
  title: "Scaling Up vs Scaling Out",
  duration: "8 min",
  level: "Beginner",
  description: "Compare adding resources to one server with adding servers, including how each changes capacity and failure handling.",
  learn: [
    "When vertical scaling is the simplest next move",
    "Why horizontal scaling needs routing and shared state",
    "How failure domains change as you add machines",
    "The cost curve and operational limits of each approach"
  ],
  problem: "The application is outgrowing one machine. Do you buy a bigger server or add more servers? Each path changes performance, cost, deployment, and what happens when hardware fails.",
  keyIdea: "Scale up until the next size is too expensive or too fragile. Scale out when you need redundancy and can remove per-instance state.",
  scene: "network",
  labels: { you: "traffic", lb: "entry point", s1: "1 large server", s2: "2 medium servers", s3: "many small servers", db: "shared data" },
  metrics: [
    M("THROUGHPUT", 8000, "req/s"),
    M("P99", 120, "ms"),
    M("INSTANCES", 1, "nodes"),
    M("COST", 420, "USD/hr"),
    M("FAILURE IMPACT", 100, "%")
  ],
  steps: [
    { title: "One server hits a ceiling", text: "CPU, memory, and connection limits all sit inside one machine. When the first resource saturates, the whole application slows.", active: ["you-lb", "lb-s1"], label: "single node · bottleneck" },
    { title: "Scale up", text: "Move to a machine with more cores, RAM, and network capacity. This is the least invasive change because the application code does not need to know.", active: ["lb-s1"], label: "32 vCPU · 128 GB RAM" },
    { title: "Watch the cost curve", text: "The largest machines cost disproportionately more and still have a hard ceiling. At some point another doubling buys less useful capacity than it costs.", active: ["lb-s1"], label: "2× size · 2.6× cost" },
    { title: "A bigger node is still one node", text: "Scaling up improves capacity but not failure tolerance. Maintenance, a kernel bug, or a rack failure still takes the entire service down.", active: ["lb-s1", "s1-db"], label: "failure domain · unchanged" },
    { title: "Add a second server", text: "Two smaller servers share the traffic. Now a load balancer must choose where each request goes, and shared state must live somewhere both can reach.", active: ["you-lb", "lb-s1", "lb-s2"], label: "horizontal · 2 instances" },
    { title: "Remove local state", text: "Sessions, uploads, and cached files cannot live only on one instance. Move them to shared stores so either instance can serve the next request.", active: ["lb-s1", "lb-s2", "s2-db"], label: "state → shared store" },
    { title: "Survive a failure", text: "If one instance dies, the load balancer routes around it. Capacity drops, but the service stays available if the remaining nodes have headroom.", active: ["lb-s2", "s2-db"], label: "node down · traffic rerouted" },
    { title: "Choose with eyes open", text: "Scale up for simplicity and quick relief. Scale out for redundancy and elastic capacity, accepting the operational cost of routing and distributed state.", active: ["lb-s1", "lb-s2", "lb-s3"], label: "trade-off · capacity vs complexity" }
  ]
});

L({
  id: "load-balancing",
  module: "system-scaling",
  title: "Load Balancing and Health Checks",
  duration: "10 min",
  level: "Beginner",
  description: "Route requests across servers, compare scheduling policies, and see what health checks and failover can do.",
  learn: [
    "How round robin, least connections, and consistent hashing differ",
    "Why health checks need a useful readiness signal",
    "How a failed instance leaves rotation and recovers",
    "Where load balancers can become a bottleneck themselves"
  ],
  problem: "Requests reach a single public address, but several application instances sit behind it. The router must spread work fairly and stop sending traffic to broken or unready nodes.",
  keyIdea: "A load balancer turns a pool of instances into one service. The scheduling policy and health signal determine whether that pool is efficient or fragile.",
  scene: "network",
  labels: { you: "requests", lb: "load balancer", s1: "app-1", s2: "app-2", s3: "app-3", db: "session store" },
  metrics: [
    M("HEALTHY HOSTS", 3, "nodes"),
    M("P99", 88, "ms"),
    M("ERROR RATE", 0.02, "%"),
    M("REQUESTS", 8000, "req/s"),
    M("FAILOVER", 40, "ms")
  ],
  steps: [
    { title: "One address, many servers", text: "Clients connect to a stable endpoint. Behind it, a pool of identical application instances is ready to accept connections.", active: ["you-lb"], label: "api.example.com → pool" },
    { title: "Round robin", text: "Each new request goes to the next instance in order. This is simple and even when requests cost the same, but it ignores current load.", active: ["lb-s1", "lb-s2", "lb-s3"], label: "1 → 2 → 3 → 1" },
    { title: "Least connections", text: "The balancer sends work to the instance with the fewest active requests. Slow or expensive requests no longer pile onto one node by turn.", active: ["lb-s2"], label: "least outstanding requests" },
    { title: "Health check passes", text: "Each instance exposes a lightweight endpoint. A successful response keeps the node in rotation and updates its status.", active: ["lb-s1", "lb-s2", "lb-s3"], label: "GET /health → 200 OK" },
    { title: "A node fails", text: "Instance app-2 stops responding. Existing connections may fail, but the balancer detects the failure and prevents new requests from reaching it.", active: ["lb-s2"], label: "app-2 · unhealthy", states: { s2: "down" } },
    { title: "Remove it from rotation", text: "The health check fails repeatedly, so the balancer marks app-2 down. Traffic shifts to the remaining capacity without a DNS change.", active: ["lb-s1", "lb-s3"], label: "2 healthy nodes remain", states: { s2: "down", s1: "ok", s3: "ok" } },
    { title: "Retry safely", text: "If a request was already on the failed node, the gateway may retry once on a healthy node. The retry must be safe for non-idempotent operations.", active: ["lb-s1", "s1-db"], label: "retry once · idempotent request", states: { s2: "down" } },
    { title: "Recovery and readiness", text: "When app-2 returns, it warms caches and passes readiness checks before receiving traffic. Liveness alone is not enough.", active: ["lb-s2"], label: "warm up → ready → in rotation", states: { s2: "new" } },
    { title: "Balance the balance", text: "The balancer itself needs redundancy and capacity. Monitor its connection rate, latency, and health-check accuracy along with the instances behind it.", active: ["you-lb", "lb-s1", "lb-s2", "lb-s3"], label: "two balancers · active/standby" }
  ]
});

L({
  id: "stateless-services",
  module: "system-scaling",
  title: "Stateless Services and Shared State",
  duration: "8 min",
  level: "Beginner",
  description: "Move session and file state out of individual application instances so another instance can serve the next request.",
  learn: [
    "Why local sessions break horizontal scaling",
    "How shared session stores and object storage help",
    "Why sticky sessions are a temporary compromise",
    "How statelessness improves deploys and autoscaling"
  ],
  problem: "The service runs on three instances, but a user is randomly logged out because their session lives in the memory of one machine. Deployments and autoscaling make the problem worse.",
  keyIdea: "An application instance should be replaceable. Keep durable client state in shared, purpose-built stores, and let any instance handle the next request.",
  scene: "network",
  labels: { you: "requests", lb: "load balancer", s1: "app A", s2: "app B", s3: "app C", db: "shared state" },
  metrics: [
    M("SESSION HIT", 98, "%"),
    M("INSTANCES", 6, "nodes"),
    M("P99", 74, "ms"),
    M("SCALE TIME", 45, "s"),
    M("ERROR RATE", 0.01, "%")
  ],
  steps: [
    { title: "Session in local memory", text: "The user signs in on app A. Their session object is stored in that process's memory, and app A returns a cookie.", active: ["you-lb", "lb-s1"], label: "sign in → session on app A" },
    { title: "Next request goes elsewhere", text: "The balancer sends the next request to app B. It cannot see app A's memory, so the user appears signed out.", active: ["lb-s2"], label: "app B · no session" },
    { title: "Sticky sessions are a patch", text: "Pinning a user to one instance hides the problem, but that instance becomes a single point of failure and skews load.", active: ["lb-s1"], label: "cookie pinning · fragile" },
    { title: "Move sessions to a shared store", text: "Both instances read and write a shared session store. The cookie carries only an opaque session ID, never user data.", active: ["lb-s1", "s1-db", "lb-s2", "s2-db"], label: "session ID → shared store" },
    { title: "Move uploaded files out", text: "Local disk has the same problem. Uploads go to object storage and the database stores metadata and an access-controlled reference.", active: ["lb-s1", "s1-db"], label: "file bytes → object storage" },
    { title: "Externalize configuration", text: "Environment-specific settings and secrets come from a configuration service or environment variables, not a file that exists on one server.", active: ["lb-s3", "s3-db"], label: "config from environment" },
    { title: "Any instance serves any request", text: "The balancer can route freely. A request can start on app C and finish on app A without losing identity or context.", active: ["lb-s1", "lb-s2", "lb-s3"], label: "replaceable instances" },
    { title: "Deploy and scale safely", text: "Old instances can drain and disappear while new ones come up. Autoscaling no longer risks logging everyone out.", active: ["lb-s1", "lb-s3"], label: "rolling deploy · session preserved" }
  ]
});

L({
  id: "caching",
  module: "system-scaling",
  title: "Caching, Freshness, and Invalidation",
  duration: "11 min",
  level: "Beginner",
  description: "Use caching to reduce repeated work and examine stale data, eviction, and simultaneous cache misses.",
  learn: [
    "How a cache hit removes an origin round trip",
    "How TTLs trade freshness for fewer fetches",
    "Why invalidation and stampedes need a plan",
    "When a shared cache is the wrong place for data"
  ],
  problem: "The product page repeats the same expensive query thousands of times per minute. The data changes occasionally, but the database is doing identical work on every request.",
  keyIdea: "A cache stores a copy to avoid repeated work. Decide up front how stale a copy may be, how it will be invalidated, and what happens when many clients miss at once.",
  scene: "cache",
  labels: { you: "browser", edge: "edge cache", cache: "application cache", origin: "origin server", db: "database" },
  metrics: [
    M("EDGE", 3, "ms"),
    M("CACHE", 2, "ms"),
    M("ORIGIN", 46, "ms"),
    M("DATABASE", 18, "ms"),
    M("TOTAL", 69, "ms")
  ],
  technicalReference: { label: "RFC 9111 — HTTP Caching", url: "https://www.rfc-editor.org/rfc/rfc9111" },
  steps: [
    { title: "Request a product page", text: "A shopper opens a popular product. Their browser already has a cached HTML shell, but the price and stock are fetched separately.", active: ["you-edge"], label: "GET /product/42", figures: ["3 ms", "—", "—", "—", "3 ms"] },
    { title: "Check the edge cache", text: "The nearest edge has a fresh copy keyed by URL and variant, so it can answer without contacting the origin.", active: ["edge-cache"], label: "cache hit · age 18 s", figures: ["3 ms", "2 ms", "—", "—", "5 ms"] },
    { title: "A miss reaches the origin", text: "Another product is not cached. The edge forwards the request to the application, which checks its own shared cache before touching the database.", active: ["edge-cache", "cache-origin"], label: "MISS · key product:43", figures: ["3 ms", "2 ms", "46 ms", "—", "51 ms"] },
    { title: "Fetch the source of truth", text: "On a second miss, the origin queries the database. The result includes the data and headers that describe how long it may be reused.", active: ["origin-db"], label: "SELECT product, inventory", figures: ["3 ms", "2 ms", "46 ms", "18 ms", "69 ms"] },
    { title: "Store with a TTL", text: "The response is written to the cache with a short time-to-live. The TTL is a promise about acceptable staleness, not a guarantee that data changed.", active: ["origin-cache", "cache-you"], label: "store · TTL 60 s", figures: ["3 ms", "2 ms", "46 ms", "18 ms", "69 ms"] },
    { title: "Serve many readers", text: "The next thousand requests hit the cached copy. Origin load drops sharply and tail latency improves because the database is no longer in the path.", active: ["edge-cache", "cache-you"], label: "1 origin fetch → 1,000 hits", figures: ["1 ms", "1 ms", "—", "—", "2 ms"] },
    { title: "Data becomes stale", text: "An operator changes the price. Cached copies may show the old value until the TTL expires or a write explicitly invalidates them.", active: ["cache-you"], label: "stale until 12:01:00", figures: ["3 ms", "2 ms", "—", "—", "5 ms"] },
    { title: "Invalidate on write", text: "The update path deletes or versions the cache key. A versioned key makes old entries unreadable immediately, even before they are evicted.", active: ["origin-db", "origin-cache"], label: "write → invalidate product:43", figures: ["3 ms", "2 ms", "46 ms", "18 ms", "69 ms"] },
    { title: "Eviction under pressure", text: "When memory fills, the cache evicts entries according to its policy. LRU is common, but a scan can flush useful hot data if the policy is naive.", active: ["cache-origin"], label: "memory full · evict by LRU", figures: ["3 ms", "2 ms", "46 ms", "—", "51 ms"] },
    { title: "Avoid the stampede", text: "When a hot key expires, thousands of requests can miss together. Request coalescing or a short stale-while-revalidate window lets one request refill it.", active: ["edge-cache", "cache-origin", "origin-db"], label: "single-flight refill", figures: ["3 ms", "2 ms", "46 ms", "18 ms", "69 ms"] }
  ]
});

L({
  id: "cdns",
  module: "system-scaling",
  title: "Content Delivery Networks (CDNs)",
  duration: "9 min",
  level: "Beginner",
  description: "See how edge caches affect latency and origin load, and when a response should stay out of shared caches.",
  learn: [
    "How anycast and edge caches shorten the network path",
    "The difference between edge hits, shield hits, and origin fetches",
    "Which responses are safe to cache publicly",
    "How purges and versioned URLs change deployment"
  ],
  problem: "Users around the world wait on an origin in one region. Static assets are identical for everyone, yet every viewer crosses an ocean to download them again.",
  keyIdea: "A CDN moves a copy closer to the viewer and absorbs repeat traffic. Cache only content that is safe to share, and version assets so a purge is rarely urgent.",
  scene: "cache",
  labels: { you: "viewer", edge: "nearest edge", cache: "edge cache", origin: "origin shield", db: "object storage" },
  metrics: [
    M("EDGE HIT", 96, "%"),
    M("EDGE TTFB", 12, "ms"),
    M("ORIGIN RPS", 240, "req/s"),
    M("EGRESS", 1800, "MB/s"),
    M("MISS RATE", 4, "%")
  ],
  steps: [
    { title: "A viewer in Sydney", text: "The viewer requests a CSS file and a product image. Without a CDN, both would travel to an origin in Virginia on every visit.", active: ["you-edge"], label: "Sydney → origin · ~200 ms RTT" },
    { title: "DNS points to the nearest edge", text: "The CDN resolves the hostname to an edge location close to the viewer. Anycast routing also helps keep paths short.", active: ["you-edge"], label: "edge · Sydney PoP" },
    { title: "Edge cache hit", text: "The edge already has the asset from another viewer in the region. It returns the bytes in a few milliseconds without contacting the origin.", active: ["edge-cache"], label: "HIT · 12 ms TTFB" },
    { title: "Edge miss goes to the shield", text: "A new image is not at the edge. The edge requests it from a regional origin shield, which protects the main origin from every edge at once.", active: ["cache-origin"], label: "MISS → shield" },
    { title: "Shield fetches the object", text: "The shield also misses, so the object is read from durable object storage and cached on the way back. Future edges can reuse it.", active: ["origin-db", "origin-cache"], label: "object storage · 2.1 MB" },
    { title: "Cache immutable assets for a year", text: "Fingerprinted filenames make the content immutable. A long max-age is safe because a new deploy produces a new URL.", active: ["edge-cache", "cache-you"], label: "app.9f3c.js · max-age 1 year" },
    { title: "Keep private responses out", text: "Account pages and API responses with cookies are marked private or no-store. A shared cache must never serve one user's data to another.", active: ["you-edge", "edge-cache"], label: "Set-Cookie · private, no-store" },
    { title: "Purge or version", text: "For rare mutable assets, version the key or purge the edge. Prefer versioning: a purge takes time to propagate and can create a stampede.", active: ["cache-origin", "origin-cache"], label: "version key · avoid mass purge" }
  ]
});
