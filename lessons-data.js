/* Data Systems */

L({
  id: "sql-nosql",
  module: "data-systems",
  title: "Choosing SQL and NoSQL Databases",
  duration: "9 min",
  level: "Beginner",
  description: "Compare relational, document, and key–value models using access patterns and transaction requirements.",
  learn: [
    "Match a data model to the questions you ask",
    "When joins and transactions justify a relational database",
    "Where document and key–value models fit naturally",
    "Why one system can use more than one database"
  ],
  problem: "The team is choosing a database before the query patterns are clear. Someone wants schemaless documents; someone else needs multi-row transactions. The storage choice will be expensive to reverse.",
  keyIdea: "Start from access patterns and consistency requirements. The right model makes common reads simple and keeps invariants enforceable.",
  scene: "api",
  labels: { client: "access pattern", gateway: "data layer", a: "relational", b: "document", c: "key–value" },
  metrics: [
    M("READ QPS", 12000, "req/s"),
    M("READ LATENCY", 8, "ms"),
    M("WRITE LATENCY", 14, "ms"),
    M("JOIN COST", 2.4, "ms"),
    M("MODEL FIT", 86, "%")
  ],
  steps: [
    { title: "List the access patterns", text: "What do users read, how do they filter, and which writes must be atomic? Write these down before comparing database brands.", active: ["client-gateway"], label: "queries before products" },
    { title: "Relational rows and joins", text: "Users, orders, and payments have clear relationships. Joins and foreign keys keep the data consistent when several rows must change together.", active: ["gateway-a"], label: "JOIN users → orders" },
    { title: "Document model", text: "A product catalog with variable attributes stores naturally as documents. Reading one document returns the whole object without assembling rows.", active: ["gateway-b"], label: "one document · one read" },
    { title: "Key–value model", text: "Session lookup or a URL mapping is a single key access. A key–value store is simple, fast, and easy to scale when that is all you need.", active: ["gateway-c"], label: "GET session:abc" },
    { title: "Check transaction needs", text: "Payments and inventory need multi-record atomicity and constraints. If an operation cannot tolerate partial writes, a transactional store is a strong default.", active: ["gateway-a", "a-client"], label: "BEGIN → COMMIT" },
    { title: "Check query flexibility", text: "Analysts will ask unplanned questions. A relational model with a query planner is often better than building a new access path for every document field.", active: ["gateway-a", "gateway-b"], label: "ad-hoc filters and joins" },
    { title: "Scale the chosen model", text: "Relational systems can shard and replicate too. The real question is whether the chosen store supports your scale with acceptable operational cost.", active: ["a-client", "b-client", "c-client"], label: "measure before assuming limits" },
    { title: "Use more than one store", text: "Polyglot persistence is normal: relational for orders, a document store for content, a key–value cache for sessions. Accept the cost of keeping them in sync.", active: ["gateway-a", "gateway-b", "gateway-c"], label: "bounded contexts · separate stores" }
  ]
});

L({
  id: "indexes",
  module: "data-systems",
  title: "Database Indexes",
  duration: "9 min",
  level: "Intermediate",
  description: "Compare scans and indexed lookups, then examine how index design changes reads, writes, and query plans.",
  learn: [
    "Why a full table scan becomes expensive as data grows",
    "How a B-tree index narrows the search",
    "Why every index adds write and storage cost",
    "How composite index order changes which queries benefit"
  ],
  problem: "A query that was instant with ten thousand rows takes seconds with ten million. The database is scanning every row because there is no useful index for the filter.",
  keyIdea: "An index is a sorted access path that trades extra write work and disk space for faster reads. Build indexes for real query shapes, then verify with the query plan.",
  scene: "database",
  labels: { app: "query planner", primary: "B-tree index", replica1: "table heap", replica2: "write path", disk: "disk pages" },
  metrics: [
    M("ROWS SCANNED", 82000, "rows"),
    M("QUERY TIME", 3, "ms"),
    M("WRITE COST", 6, "ms"),
    M("INDEX SIZE", 42, "GB"),
    M("CACHE HIT", 97, "%")
  ],
  steps: [
    { title: "Query without an index", text: "The application filters orders by customer. Without a matching index, the database reads every row and checks the condition one by one.", active: ["app-primary", "primary-replica1"], label: "WHERE customer_id = 42" },
    { title: "The scan grows linearly", text: "Adding rows makes the scan slower. A 100 ms scan becomes seconds when the table grows by an order of magnitude.", active: ["replica1-disk"], label: "82,000 rows scanned" },
    { title: "Create a B-tree index", text: "The index stores customer IDs in sorted order with pointers to the matching rows. Building it requires a scan once; lookups are then logarithmic.", active: ["app-primary"], label: "CREATE INDEX ON orders(customer_id)" },
    { title: "Indexed lookup", text: "The planner seeks directly to the customer's entries and reads only the matching rows. The number of disk pages touched drops sharply.", active: ["primary-replica1"], label: "index seek · 24 rows" },
    { title: "Cover the query", text: "If the index includes every column the query needs, the database answers from the index and skips the table heap entirely.", active: ["primary-replica1"], label: "covering index · no heap fetch" },
    { title: "Pay on writes", text: "Every insert, update, and delete must maintain each index. More indexes mean more write amplification, more cache pressure, and more storage.", active: ["app-primary", "primary-replica2"], label: "5 indexes · 5 updates" },
    { title: "Composite order matters", text: "An index on (customer_id, created_at) serves filters on customer and recent orders. The reverse order does not serve a customer-only lookup as well.", active: ["primary-disk"], label: "(customer_id, created_at)" },
    { title: "Read the query plan", text: "Use EXPLAIN to confirm the planner uses the intended index. Statistics, functions on columns, and low selectivity can all send it back to a scan.", active: ["app-primary", "primary-replica1", "replica1-disk"], label: "EXPLAIN ANALYZE" },
    { title: "Index with intent", text: "Add indexes for frequent, selective queries; remove unused ones. The best set is a workload decision, not a checklist for every column.", active: ["app-primary", "primary-replica2"], label: "review usage · remove dead indexes" }
  ]
});

L({
  id: "storage-engines",
  module: "data-systems",
  title: "Database Storage Engines and Write Paths",
  duration: "10 min",
  level: "Advanced",
  description: "Follow writes through logs and storage structures, and compare B-tree and LSM-tree trade-offs.",
  learn: [
    "How a write-ahead log protects durability",
    "How B-trees update pages in place",
    "How LSM trees batch writes and compact later",
    "Why read, write, and space amplification trade off"
  ],
  problem: "Two databases promise the same query latency but behave differently under a write-heavy ingest. One has predictable reads and expensive random writes; the other writes quickly but must compact in the background.",
  keyIdea: "Storage engines organize bytes for different access shapes. B-trees favor predictable reads; LSM trees favor ingest and defer work to compaction.",
  scene: "database",
  labels: { app: "write request", primary: "write-ahead log", replica1: "B-tree pages", replica2: "LSM tree", disk: "disk" },
  metrics: [
    M("WRITE LATENCY", 2, "ms"),
    M("READ P99", 6, "ms"),
    M("WRITE AMP", 12, "×"),
    M("READ AMP", 3, "×"),
    M("DATA SIZE", 1000, "GB")
  ],
  steps: [
    { title: "A write arrives", text: "The database must make the change durable before acknowledging it, even if the process crashes immediately afterward.", active: ["app-primary"], label: "INSERT · durable?" },
    { title: "Append to the log", text: "The write-ahead log is appended sequentially and flushed. Sequential I/O is fast, and the log can replay the write after a crash.", active: ["primary-disk"], label: "WAL append · fsync" },
    { title: "Update memory", text: "The engine applies the change to an in-memory structure and may acknowledge the client before the main data files are updated.", active: ["app-primary"], label: "memtable / buffer pool" },
    { title: "B-tree updates pages", text: "A B-tree finds the leaf page and updates it in place. Page splits and random writes can be expensive, but reads follow a short tree path.", active: ["primary-replica1", "replica1-disk"], label: "in-place page update" },
    { title: "LSM batches writes", text: "An LSM tree writes immutable sorted runs. New writes go to memory and are flushed as files, making ingest cheap and sequential.", active: ["primary-replica2"], label: "memtable → SSTable" },
    { title: "Compaction moves work later", text: "Background compaction merges overlapping files and discards deleted versions. This controls read cost but consumes disk bandwidth and CPU.", active: ["replica2-disk"], label: "merge SSTables · background" },
    { title: "Amplification trade-offs", text: "A write may touch several files; a read may check several runs. Measure write amplification, read amplification, and space amplification together.", active: ["primary-replica1", "primary-replica2", "replica2-disk"], label: "write amp ↔ read amp" },
    { title: "Choose by workload", text: "Read-heavy transactional workloads often fit B-trees. High-volume append-heavy telemetry often fits LSM trees. Benchmark the actual operation mix.", active: ["primary-replica1", "primary-replica2"], label: "workload decides" }
  ]
});

L({
  id: "replication",
  module: "data-systems",
  title: "Database Replication and Failover",
  duration: "10 min",
  level: "Intermediate",
  description: "Use replicas for reads and recovery, and examine lag, read-after-write behavior, and failover.",
  learn: [
    "How primary–replica replication works",
    "Why replicas can return stale data",
    "How read-after-write routing protects user expectations",
    "What failover changes and what it cannot fix"
  ],
  problem: "The read replica is overloaded less than the primary, but a user updates their profile and immediately sees the old value. Meanwhile, a primary failure requires a promotion path that is rarely tested.",
  keyIdea: "Replication copies writes asynchronously or synchronously. Use replicas for scale and recovery, but route reads with freshness requirements in mind.",
  scene: "database",
  labels: { app: "client", primary: "primary", replica1: "replica 1", replica2: "replica 2", disk: "WAL stream" },
  metrics: [
    M("WRITE LATENCY", 12, "ms"),
    M("READ LATENCY", 6, "ms"),
    M("REPLICA LAG", 80, "ms"),
    M("FAILOVER", 30, "s"),
    M("STALE READS", 1.2, "%")
  ],
  steps: [
    { title: "Write to the primary", text: "All writes go to one primary so row order and conflicts stay under one coordinator. The primary acknowledges after its durability rule is met.", active: ["app-primary"], label: "UPDATE profile · primary" },
    { title: "Primary writes the log", text: "The change is recorded in the write-ahead log and streamed to replicas. Each replica applies the same ordered changes to its own copy.", active: ["primary-disk", "primary-replica1", "primary-replica2"], label: "WAL stream · ordered" },
    { title: "Read from a replica", text: "Read traffic spreads across replicas. This frees the primary for writes and lets read capacity grow by adding replicas.", active: ["replica1-app", "replica2-app"], label: "SELECT · read replica" },
    { title: "Lag creates stale reads", text: "A replica may be milliseconds behind. Reading immediately after a write can return the old value, which looks like a lost update to the user.", active: ["primary-replica1", "replica1-app"], label: "lag · 80 ms" },
    { title: "Route for read-after-write", text: "After a user writes, send their reads to the primary for a short window, or track the log position they have observed and require a replica to catch up.", active: ["app-primary"], label: "read-your-writes · sticky" },
    { title: "Primary fails", text: "The primary stops responding. Writes pause while the system detects the failure; reads can continue from replicas but may be stale.", active: ["primary"], label: "primary unreachable", states: { primary: "down" } },
    { title: "Promote a replica", text: "A replica is promoted and clients reconnect. The promotion point defines which writes survived, so the RPO depends on replication mode.", active: ["replica1-app"], label: "promote replica 1", states: { primary: "down", replica1: "leader" } },
    { title: "Reconcile and test", text: "The old primary may return with divergent data. Rebuild or reconcile it before rejoining, and rehearse failover so recovery is routine.", active: ["primary-replica2", "replica2-app"], label: "rejoin · tested failover" }
  ]
});

L({
  id: "sharding",
  module: "data-systems",
  title: "Database Sharding and Hotspots",
  duration: "10 min",
  level: "Advanced",
  description: "Compare range and hash sharding, then see how key choice affects hotspots and cross-shard queries.",
  learn: [
    "How a shard key distributes data and load",
    "When range sharding helps and when it concentrates traffic",
    "How hot keys and celebrity users break even hashing",
    "Why cross-shard queries and resharding are expensive"
  ],
  problem: "One database cannot hold the data or absorb the write rate. Splitting rows across machines seems obvious, but the chosen key can put most traffic on one shard or make common queries fan out everywhere.",
  keyIdea: "Shard for distribution and locality at the same time. The key determines which operations are cheap, which are hot, and which require scatter-gather.",
  scene: "database",
  labels: { app: "query router", primary: "shard A", replica1: "shard B", replica2: "shard C", disk: "hot shard" },
  metrics: [
    M("P99", 90, "ms"),
    M("SHARDS", 3, "nodes"),
    M("HOT SHARD", 62, "%"),
    M("CROSS-SHARD", 4, "%"),
    M("REBALANCE", 18, "min")
  ],
  steps: [
    { title: "Data exceeds one node", text: "Storage, write throughput, or both outgrow a single primary. Sharding partitions rows across independent databases.", active: ["app-primary"], label: "split the dataset" },
    { title: "Range sharding", text: "Rows are grouped by a sorted key, such as customer ID ranges. Range queries within a shard are efficient and adjacent data stays together.", active: ["app-primary", "app-replica1", "app-replica2"], label: "A: 0–9M · B: 9–18M" },
    { title: "Hash sharding", text: "A hash of the key selects a shard. This spreads ordinary keys evenly and avoids chronological hotspots in append-heavy workloads.", active: ["app-replica1", "app-replica2"], label: "hash(key) % 3" },
    { title: "Route each query", text: "The application or a routing tier extracts the shard key and sends the query to the right shard. Queries without the key must fan out.", active: ["app-primary"], label: "shard key → route" },
    { title: "A hot shard appears", text: "A celebrity account or a timestamp range receives disproportionate traffic. Even hashing cannot split one logical key that everyone reads.", active: ["app-replica2"], label: "one key · 62% of writes" },
    { title: "Salt or split the key", text: "Add a bucket suffix to spread one hot entity across shards, or cache its read path. This makes ordering and aggregation more complex.", active: ["app-primary", "app-replica2"], label: "key:bucket · fan-in later" },
    { title: "Cross-shard queries", text: "A query that omits the shard key must scatter to every shard and merge results. Keep secondary indexes or denormalized views for common cross-shard reads.", active: ["app-primary", "app-replica1", "app-replica2"], label: "scatter → gather" },
    { title: "Reshard without downtime", text: "Plan how data moves when shard count changes. Dual writes, backfills, and a routing switch let you rebalance gradually and verify counts.", active: ["app-primary", "app-replica1", "app-replica2", "disk"], label: "dual write → verify → switch" }
  ]
});

L({
  id: "consistent-hashing",
  module: "data-systems",
  title: "Consistent Hashing and Virtual Nodes",
  duration: "9 min",
  level: "Advanced",
  description: "See which keys move when a node joins or leaves, and how virtual nodes change load distribution.",
  learn: [
    "Why modulo hashing moves too many keys",
    "How a hash ring assigns keys to nodes",
    "How virtual nodes smooth load distribution",
    "How replication works on a ring"
  ],
  problem: "A distributed cache maps keys with hash(key) % N. When one of ten nodes fails, N changes and nearly every key remaps, causing a massive cold-cache miss storm.",
  keyIdea: "Place nodes and keys on the same hash ring. A key belongs to the next node clockwise, so only the keys owned by a departing node move.",
  scene: "ring",
  labels: {},
  metrics: [
    M("KEYS MOVED", 25, "%"),
    M("LOAD SKEW", 1.8, "×"),
    M("VNODES", 128, "per node"),
    M("NODES", 6, "nodes"),
    M("LOOKUPS", 2, "hops")
  ],
  steps: [
    { title: "Modulo hashing", text: "With four nodes, key K goes to hash(K) mod 4. The mapping is simple, but the divisor is tied to the current node count.", active: [], label: "hash(key) % 4", ringActive: ["n1"] },
    { title: "A node leaves", text: "Node 2 disappears. The modulus changes to 3, and most keys now map to a different node than before, even though only one node failed.", active: [], label: "4 → 3 nodes · mass remap", ringActive: ["n1", "n3"], ringLeave: "n2" },
    { title: "Place nodes on a ring", text: "Hash every node to a position on a circular space. The ring wraps around, so ownership can be found by walking clockwise from a key's hash.", active: [], label: "node hashes · 0…2³²", ringActive: ["n1", "n2", "n3", "n4"] },
    { title: "Keys belong to a successor", text: "Hash a key to the same ring and assign it to the first node clockwise. Each node owns the arc before it, not a random slice.", active: [], label: "key → next clockwise", ringActive: ["n1", "n2", "n3", "n4"] },
    { title: "Leaving moves only a neighbor's keys", text: "When a node leaves, its arc is absorbed by the next node. Keys owned by other nodes do not move, so the cache stays mostly warm.", active: [], label: "only node's arc moves", ringActive: ["n1", "n3"], ringLeave: "n2" },
    { title: "Joining behaves the same way", text: "A new node takes over the arc immediately before it. Only keys in that arc move to the newcomer, which can be copied gradually.", active: [], label: "new node · receives one arc", ringActive: ["n1", "n2", "n3", "n4"], ringJoin: "n4" },
    { title: "Virtual nodes smooth the arcs", text: "One position per node can produce uneven ownership. Give each physical node many virtual positions to average out the distribution.", active: [], label: "128 vnodes · even arcs", ringActive: ["n1", "n2", "n3", "n4"] },
    { title: "Replicate around the ring", text: "For durability, store each key on the next R distinct physical nodes clockwise. If one node fails, a replica still owns the data.", active: [], label: "R=3 · next distinct nodes", ringActive: ["n1", "n2", "n3", "n4"] }
  ]
});

L({
  id: "unique-ids",
  module: "data-systems",
  title: "Generating Unique IDs in Distributed Systems",
  duration: "9 min",
  level: "Intermediate",
  description: "Compare counters, UUIDs, and time-based IDs using coordination, indexing, and clock behavior.",
  learn: [
    "Why auto-increment breaks across independent writers",
    "How UUIDs trade size and locality for independence",
    "How time-sortable IDs improve index locality",
    "Where clock skew and coordination can still bite"
  ],
  problem: "Several services need to create records without asking a single database for the next number. IDs must be unique across regions, reasonably small, and usable as database keys.",
  keyIdea: "An ID scheme chooses where uniqueness comes from: coordination, randomness, time, or a combination. Each choice changes latency, sort order, and collision risk.",
  scene: "api",
  labels: { client: "request", gateway: "ID service", a: "counter", b: "UUID v4", c: "time-sortable" },
  metrics: [
    M("ID RATE", 120000, "ids/s"),
    M("COLLISION RISK", 0.00001, "%"),
    M("COORDINATION", 1, "RTT"),
    M("INDEX LOCALITY", 78, "%"),
    M("CLOCK DRIFT", 40, "ms")
  ],
  steps: [
    { title: "The uniqueness requirement", text: "Every order, message, and event needs an identifier that no other writer will reuse, even across regions and retries.", active: ["client-gateway"], label: "unique across writers" },
    { title: "Database auto-increment", text: "One database sequence is simple and compact, but every writer must coordinate with it. It also leaks volume and creates a central dependency.", active: ["gateway-a"], label: "one sequence · one coordinator" },
    { title: "Distributed counters", text: "Allocate ranges of numbers to each service. This preserves compact IDs but range allocation and clock-independent ordering need coordination.", active: ["gateway-a", "a-client"], label: "lease 1,000 IDs at a time" },
    { title: "UUID version 4", text: "Random 128-bit IDs need no coordination and collide with negligible probability. Their randomness hurts B-tree index locality and costs storage.", active: ["gateway-b", "b-client"], label: "128 random bits · no call" },
    { title: "Time-sortable IDs", text: "Prefix a timestamp to random or node-specific bits. New IDs sort near each other, which keeps inserts at the end of an index instead of scattering pages.", active: ["gateway-c", "c-client"], label: "timestamp · node · sequence" },
    { title: "Clocks are not perfect", text: "NTP adjustments, leap seconds, or a clock moving backward can break time-based ordering. Use a monotonic guard or wait out rollback.", active: ["gateway-c"], label: "clock rollback · guard" },
    { title: "Snowflake-style layout", text: "A common layout packs time, machine ID, and per-millisecond sequence. It is compact and sortable, but machine ID assignment must be reliable.", active: ["gateway-a", "gateway-c"], label: "41b time · 10b node · 12b seq" },
    { title: "Choose for the workload", text: "Use opaque UUIDs where clients generate IDs independently; use sortable IDs for high-volume indexed inserts; keep IDs out of URLs when enumeration matters.", active: ["gateway-a", "gateway-b", "gateway-c"], label: "uniqueness + locality + privacy" }
  ]
});

L({
  id: "cap-theorem",
  module: "data-systems",
  title: "The CAP Trade-off During Network Partitions",
  duration: "8 min",
  level: "Advanced",
  description: "See why a distributed system cannot guarantee both linearizable operations and availability during a network partition.",
  learn: [
    "What consistency, availability, and partition tolerance mean",
    "Why partitions force a choice for affected operations",
    "How AP systems reconcile divergent writes",
    "Why CAP is a narrow partition-time statement, not a general database ranking"
  ],
  problem: "Two replicas can talk normally, then the network between them fails. A client writes to both sides. One side must either refuse the operation or accept data that may conflict later.",
  keyIdea: "When the network is partitioned, each operation must choose: remain consistent by failing, or remain available by accepting divergence. Design the reconciliation path.",
  scene: "cap",
  labels: {},
  metrics: [
    M("AVAILABILITY", 99.95, "%"),
    M("WRITE LATENCY", 24, "ms"),
    M("REPLICAS", 3, "nodes"),
    M("PARTITION", 1, "split"),
    M("STALENESS", 1.4, "s")
  ],
  steps: [
    { title: "Two replicas, one system", text: "Replica A and replica B normally exchange updates. A client can write to either side and expect a coherent view of the data.", active: [], capMode: "normal" },
    { title: "The network splits", text: "The link between replicas fails. Each side can still serve clients, but they can no longer confirm what the other side knows.", active: [], capMode: "partition" },
    { title: "Choose consistency", text: "The system refuses writes that cannot reach a majority or quorum. It preserves a single history at the cost of availability for some clients.", active: [], capMode: "cp" },
    { title: "Or choose availability", text: "Each side accepts writes independently. Clients keep working, but the two histories may diverge and need reconciliation after healing.", active: [], capMode: "ap" },
    { title: "Observe the divergence", text: "The same record now has two values. Last-write-wins, merge logic, or manual resolution determines which value survives.", active: [], capMode: "diverge" },
    { title: "Heal and reconcile", text: "When the partition heals, the system exchanges versions and applies a conflict policy. The user may discover that an earlier successful write was overwritten.", active: [], capMode: "heal" },
    { title: "Place the choice per operation", text: "Reads may tolerate staleness while payments cannot. Choose consistency per operation, not once for the entire product, and document the behavior.", active: [], capMode: "mixed" }
  ]
});

L({
  id: "consensus",
  module: "data-systems",
  title: "Distributed Consensus and Leader Election",
  duration: "11 min",
  level: "Advanced",
  description: "Trace majority voting, leader election, and log commitment as nodes fail and recover.",
  learn: [
    "Why a majority quorum can make a decision",
    "How a leader appends and commits log entries",
    "What happens when a leader fails",
    "Why a stale leader cannot silently overwrite committed data"
  ],
  problem: "Several nodes must agree on one ordered history even while machines crash and messages arrive late. Without agreement, two nodes can both believe they are in charge.",
  keyIdea: "A quorum makes progress only when a majority participates. Terms and log indexes let nodes distinguish stale leaders from current committed history.",
  scene: "consensus",
  labels: {},
  metrics: [
    M("LEADERS", 1, "node"),
    M("COMMIT LATENCY", 18, "ms"),
    M("MAJORITY", 2, "/3"),
    M("TERM", 7, "term"),
    M("FAILOVER", 400, "ms")
  ],
  steps: [
    { title: "Three nodes, one log", text: "Nodes A, B, and C each keep a log. The goal is one committed order that survives any single node failure.", active: [], consensusState: "cluster" },
    { title: "A client proposes a write", text: "The request goes to the current leader. The leader assigns the next log index and appends the entry locally.", active: [], consensusState: "propose" },
    { title: "Replicate to followers", text: "The leader sends the entry to followers. They persist it and acknowledge; a mere append is not yet committed.", active: [], consensusState: "replicate" },
    { title: "Majority acknowledges", text: "With three nodes, the leader needs one follower acknowledgment for a majority. The entry is committed and can be applied to state.", active: [], consensusState: "commit" },
    { title: "The leader crashes", text: "Node A stops responding. No new commits occur until a majority elects a new leader with a higher term.", active: [], consensusState: "leaderdown" },
    { title: "Election timeout", text: "A follower waits a randomized timeout, then requests votes for the next term. Randomness reduces split votes.", active: [], consensusState: "election" },
    { title: "A new leader wins", text: "Node B receives votes from a majority and becomes leader. Its log contains the committed entry, so it can continue from the right index.", active: [], consensusState: "newleader" },
    { title: "Commit the next entry", text: "The new leader appends another entry, replicates it, and commits it once a majority acknowledges. The log remains one ordered history.", active: [], consensusState: "newcommit" },
    { title: "The old leader returns", text: "Node A rejoins with a stale term. It learns the higher term, discards uncommitted entries, and accepts the current log from the leader.", active: [], consensusState: "rejoin" }
  ]
});

L({
  id: "transactions",
  module: "data-systems",
  title: "Database Transactions and Isolation Levels",
  duration: "10 min",
  level: "Advanced",
  description: "Follow concurrent updates and compare what locking, isolation levels, and database constraints protect.",
  learn: [
    "Why a read-modify-write race loses updates",
    "What atomicity and isolation actually protect",
    "How read committed and serializable differ",
    "Why constraints and short transactions matter"
  ],
  problem: "Two requests read the same balance, each withdraws an amount, and both write back a value computed from the old balance. Money disappears even though each query was correct on its own.",
  keyIdea: "A transaction groups reads and writes into one unit. Isolation levels decide which concurrent anomalies are prevented, and those guarantees cost concurrency.",
  scene: "database",
  labels: { app: "transaction A", primary: "row balance", replica1: "transaction B", replica2: "isolation level", disk: "commit log" },
  metrics: [
    M("LOCK WAIT", 12, "ms"),
    M("THROUGHPUT", 2400, "tx/s"),
    M("LOST UPDATES", 0, "events"),
    M("ABORTS", 0.8, "%"),
    M("P99", 28, "ms")
  ],
  steps: [
    { title: "Two concurrent transfers", text: "Transaction A and transaction B both read a balance of 100 and plan to subtract 30. Their reads happen before either write.", active: ["app-primary", "replica1-primary"], label: "A reads 100 · B reads 100" },
    { title: "The lost update", text: "A writes 70 and B writes 70. One withdrawal disappears because each transaction overwrote the other's result.", active: ["app-primary", "replica1-primary"], label: "write 70 · write 70" },
    { title: "Wrap it in a transaction", text: "BEGIN and COMMIT define a unit. The database can apply atomicity: either both the debit and audit record commit, or neither does.", active: ["app-primary", "primary-disk"], label: "BEGIN · UPDATE · INSERT · COMMIT" },
    { title: "Lock the row", text: "A locking read reserves the row for the transaction. The second writer waits instead of reading stale state and computing a conflicting value.", active: ["app-primary", "replica1-primary"], label: "SELECT … FOR UPDATE" },
    { title: "Read committed", text: "Each statement sees data committed before it starts. This prevents dirty reads but still allows the same value to change between two statements in one transaction.", active: ["app-primary", "replica2-primary"], label: "statement-level snapshot" },
    { title: "Repeatable read and serializable", text: "Stronger isolation keeps a stable snapshot or makes concurrent transactions appear serial. It prevents more anomalies but increases conflicts and aborts.", active: ["replica2-primary", "replica1-primary"], label: "snapshot vs serial order" },
    { title: "Constraints are a backstop", text: "Unique keys, foreign keys, and check constraints enforce invariants even when application code has a gap. Do not rely on isolation alone for business rules.", active: ["app-primary", "primary-disk"], label: "balance >= 0 · unique id" },
    { title: "Keep transactions short", text: "Long transactions hold locks, bloat version chains, and increase deadlock risk. Validate outside the transaction; keep the critical section narrow.", active: ["app-primary", "replica1-primary", "primary-disk"], label: "small critical section" }
  ]
});

L({
  id: "object-storage",
  module: "data-systems",
  title: "Object Storage for Files and Media",
  duration: "9 min",
  level: "Intermediate",
  description: "Compare storing file bytes in a database with object storage, and trace uploads, processing, and delivery.",
  learn: [
    "Why large blobs do not belong in ordinary database rows",
    "How pre-signed uploads keep credentials off the client",
    "Where metadata and access control live",
    "How processing and delivery connect to object storage"
  ],
  problem: "Users upload photos and videos. The application stores files on local disk, which breaks when instances scale and fills databases with large blobs that make backups slow.",
  keyIdea: "Store large immutable bytes in object storage and keep searchable metadata in a database. Let clients upload directly with short-lived credentials.",
  scene: "cache",
  labels: { you: "client", edge: "upload path", cache: "object store", origin: "metadata DB", db: "CDN" },
  metrics: [
    M("UPLOAD", 38, "ms"),
    M("STORAGE", 12, "TB"),
    M("EGRESS", 2400, "MB/s"),
    M("DURABILITY", 99.999999999, "%"),
    M("PROCESSING", 2.1, "s")
  ],
  steps: [
    { title: "Bytes versus metadata", text: "A file has bytes, a content type, an owner, and permissions. The database is good at querying metadata; object storage is built for large immutable bytes.", active: ["you-edge"], label: "1 file · 4 MB" },
    { title: "Do not proxy through the app", text: "Uploading through an application instance wastes bandwidth and ties the upload to one process. The app should authorize the upload, not carry the bytes.", active: ["you-edge", "edge-cache"], label: "authorize · then upload directly" },
    { title: "Pre-signed upload", text: "The application issues a short-lived URL scoped to one object key. The client uploads directly to object storage, and credentials never reach the browser.", active: ["you-edge", "edge-cache"], label: "PUT · expires in 5 min" },
    { title: "Record metadata", text: "After upload, the application writes a row with the object key, owner, size, checksum, and processing state. The key is a reference, not the bytes.", active: ["cache-origin", "origin-db"], label: "INSERT media(id, key, owner)" },
    { title: "Process asynchronously", text: "A worker reads the object, creates thumbnails or transcodes video, and writes derived objects. The request path does not wait for this.", active: ["cache-origin", "origin-db"], label: "queue job · worker" },
    { title: "Deliver through the edge", text: "Public or signed CDN URLs serve derived assets from the edge. Cache immutable derivatives for a long time and version their keys.", active: ["cache-you", "origin-cache"], label: "CDN · cache-control 1 year" },
    { title: "Control access", text: "Objects are private by default. The application checks ownership, then issues a signed read URL or streams through an authorized endpoint.", active: ["you-edge", "cache-origin"], label: "policy check · signed GET" },
    { title: "Lifecycle and recovery", text: "Use versioning, lifecycle rules, and cross-region replication. Object storage durability still depends on deletion protections and tested restore procedures.", active: ["cache-origin", "origin-db"], label: "versioning · lifecycle · restore" }
  ]
});
