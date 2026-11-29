/* Elaborated answers part 3: x2, x4, x7, x8, j*, s*, t* */
/* ---------- x2 / Java quick ---------- */
e(`HashMap internals?`,
`An array of buckets; index = (hash ^ hash>>>16) & (n-1). Each bucket is a linked list that turns into a red-black tree when it reaches 8 nodes (table ≥ 64). When size exceeds capacity × 0.75 the table doubles and entries are redistributed. get/put are O(1) average, O(log n) worst with trees.`,
`map.put("SKU-1", 5): hash → bucket 3 → empty → new node. put("SKU-9", 2) also hashes to bucket 3 → chained after SKU-1.`,
`Why power-of-two capacity?; Why is it not thread-safe?; What if hashCode is constant?`,
`Using mutable objects as keys and changing them after insertion.`);
e(`synchronized vs ReentrantLock?`,
`Both give mutual exclusion and visibility. synchronized is block-scoped and released automatically. ReentrantLock adds tryLock with timeout, interruptible locking, fairness and multiple Conditions, but must be unlocked in finally.`,
`<code>if (lock.tryLock(200, MILLISECONDS)) { try { ... } finally { lock.unlock(); } }</code> avoids waiting forever on a busy resource.`,
`What is lock fairness?; Virtual threads and synchronized pinning?`,
`Forgetting unlock in finally.`);
e(`How do you avoid deadlocks?`,
`Acquire locks in a consistent global order, keep critical sections short, avoid calling unknown code while holding locks, use tryLock with timeouts, prefer higher-level concurrency utilities.`,
`Always lock accounts by ascending id when transferring between two accounts.`,
`How do you detect one in production?`,
`Nested synchronized blocks on objects in varying order.`);
e(`Are streams always faster?`,
`No. Streams add abstraction overhead and boxing; for small collections loops are often faster. Parallel streams help only for large, CPU-bound, independent work and share the common ForkJoinPool.`,
`Summing 10 Integers with a stream is slower than a loop; summing 50M numbers with IntStream.parallel may be faster.`,
`When are parallel streams dangerous in servers?`,
`Using parallel streams for I/O calls.`);
e(`Why are you switching?`,
`Frame it as growth: larger scope, architecture ownership, modern stack (CCv2, composable, integrations), and impact — with honest, positive reasons and no criticism of your employer.`,
`'I've delivered three Commerce releases end-to-end and led the checkout redesign; I want to own solution architecture across integrations, which this role offers.'`,
`What do you want in 3 years?`,
`Talking only about salary or complaining.`);
e(`Describe a production incident you owned.`,
`Use STAR: situation (impact, numbers), task (your role), actions (diagnosis steps, evidence, mitigation, fix), result (metrics, prevention, post-mortem).`,
`Checkout errors 12% after release → rollback in 15 min → root cause CSRF change → fix + regression test → error rate back to 0.3%.`,
`What would you do differently?`,
`Blaming others or omitting your own decisions.`);

/* ---------- x7 Business scenarios ---------- */
e(`Client: different prices for each customer segment. What do you ask first?`,
`Who defines segments and where they live (CRM, ERP, Commerce); source of truth for prices; number of segments/products; change frequency; currencies and tax; B2B vs B2C; whether prices must show before login. Then choose user price groups + price rows, or real-time ERP pricing.`,
`3 segments, prices from S/4 changing monthly → replicate as price rows per user price group.`,
`How do customers get assigned to segments?`,
`Designing before knowing the source of truth.`);
e(`Flash sale at midnight with limited stock. Design?`,
`Waiting room, CDN caching, scaled pods, pre-published time-boxed promotion, stock reservation with TTL and atomic decrement, per-customer limits, bot protection, monitoring and war room.`,
`See Scenario lab: Flash sale.`,
`How do you prevent overselling?`,
`Relying on cart-time stock checks only.`);
e(`Six countries with different catalogs, tax and languages. Structure?`,
`Shared product catalog with localized attributes; assortment differences via country catalogs or Solr filters; BaseSite/BaseStore per country; tax per store; content catalog hierarchy; price groups per currency.`,
`See Scenario lab: Six countries.`,
`Operational overhead?`,
`Copying the entire catalog per country.`);
e(`Buy online, return in store. What is involved?`,
`Order lookup from POS, return request in Commerce linked to order entries, refund via original payment, restock to store warehouse, customer notification, reconciliation with finance.`,
`See Scenario lab: Buy online, return in store.`,
`Offline POS?`,
`Two return systems with separate ledgers.`);
e(`Real-time ERP stock on the product page. Concerns?`,
`Latency and ERP load; use cached ATP or event-driven stock updates with short TTL, circuit breaker and fallback; show thresholds ('only 3 left') instead of exact numbers.`,
`PDP calls availability service with 300 ms timeout; falls back to indexed stock.`,
`Freshness requirement?`,
`Calling ERP for every PLP tile.`);
e(`Marketing wants daily homepage changes without developers.`,
`Flexible CMS components and templates, SmartEdit editing, staged content with approval and sync, time restrictions for scheduling, training.`,
`Hero banners scheduled a week ahead.`,
`Which components do you build?`,
`Building one-off components per campaign.`);
e(`Finance wants every order to reconcile with ERP and payment.`,
`Persist full price/tax breakdown at order time, immutable order snapshots, payment transaction ledger with PSP references, idempotent ERP export with ids, daily reconciliation reports and alerts.`,
`Report: Commerce total vs ERP billing vs PSP settlement per order.`,
`Who resolves mismatches?`,
`Recalculating historical orders with today's prices.`);
e(`Guest cart must survive login. Implications?`,
`Anonymous cart identified by GUID, merge strategy on login, recalculation with customer prices/promotions, conflict rules, session handling across devices.`,
`Guest adds 2 items, logs in, saved cart has 1 → merged and recalculated.`,
`Different prices after login?`,
`Dropping the guest cart.`);
e(`Order approval above a limit, different per branch.`,
`B2B unit per branch with threshold permissions, approver groups per unit, escalation up the hierarchy, budgets per cost center.`,
`Branch A limit 5k, branch B 10k.`,
`Delegation during vacation?`,
`Single global limit in code.`);
e(`A requirement conflicts with standard behaviour. What do you do?`,
`Understand the underlying need, look for configuration or extension points, estimate custom vs standard cost including upgrades, propose alternatives, document the decision and get sign-off.`,
`Custom checkout step → achieved via configuration of checkout flow instead of rewrite.`,
`When do you accept custom code?`,
`Saying yes and forking core code.`);
e(`How do you de-risk a vague requirement?`,
`Break into capabilities, write assumptions and questions, define acceptance criteria and NFRs, spike risky parts, deliver an MVP, iterate with feedback.`,
`'Personalisation' → first: segment-based homepage banner MVP.`,
`How do you estimate?`,
`Estimating the whole vague scope upfront.`);
e(`Order tracking page fed by courier updates.`,
`Webhook or queue from carriers, map events to consignment statuses, idempotent and out-of-order tolerant updates, notifications, timeline display, fallback polling.`,
`DHL webhook 'out for delivery' → consignment status + SMS.`,
`Multiple carriers?`,
`Overwriting newer status with older event.`);
e(`A new brand shares products but has its own prices and look.`,
`New BaseSite and theme/storefront config, possibly new BaseStore, shared product catalog, separate content catalog, separate price groups, separate Solr index if ranking differs.`,
`Brand B site uses same products, own price rows and CMS.`,
`Shared customers?`,
`Duplicating products for the new brand.`);
e(`We need GDPR compliance. What do you implement?`,
`Consent management, data export, erasure/anonymisation keeping legal records, retention jobs, access logging, PII-free logs, masking in lower environments, DPAs with vendors.`,
`Erasure request cascade CDC → Commerce → Emarsys.`,
`Backups?`,
`Deleting orders needed for tax law.`);

/* ---------- x8 Rare questions ---------- */
e(`Why can the same code behave differently in a cronjob and a web request?`,
`Different session context: user (restrictions), language, currency, base site, catalog versions. Jobs run with configured session user/language and often no catalog versions.`,
`Query returns Staged + Online duplicates in a job because no session catalog version filter applies.`,
`How do you set context in jobs?`,
`Assuming web defaults exist in jobs.`);
e(`How do search restrictions affect FlexibleSearch?`,
`They add WHERE conditions per type for restricted principals, changing results and performance; admin and disabled-restriction contexts bypass them.`,
`Customer sees only their unit's orders thanks to a restriction.`,
`How do you debug results?`,
`Testing as admin only.`);
e(`What is the risk of running code in an admin-bypass local view?`,
`Code can read/write data the user should not access; if results leak to the user it's a security hole; it hides permission bugs.`,
`Admin view used to load any order by code → IDOR vulnerability.`,
`How do you limit it?`,
`Wrapping whole controllers in admin context.`);
e(`What are stale model caches and how do you refresh?`,
`Models live in the session's model context; changes by other threads/nodes aren't visible until refresh or reload in a new session.`,
`Long-running job reads product price once and misses updates; call modelService.refresh(model).`,
`Refresh cost?`,
`Keeping models in static fields.`);
e(`How are concurrent updates detected?`,
`Optimistic locking via item version/modification timestamp; saving a stale model fails.`,
`Two jobs update the same order → second fails; retry with fresh data.`,
`Pessimistic alternatives?`,
`Swallowing the failure.`);
e(`What is a deployment in items.xml and why does it matter?`,
`Mapping of a type to its own table and typecode; without it data goes to a shared table, hurting performance and schema clarity.`,
`New root type without deployment → stored in genericitems.`,
`Subtypes deployment?`,
`Missing deployment for high-volume types.`);
e(`Common catalog-version pitfall in queries?`,
`Not filtering by catalog version returns both Staged and Online items (duplicates, wrong data) or picks staged data in storefront code.`,
`Order export picks Staged product description.`,
`Session catalog versions?`,
`Assuming code is unique without version.`);
e(`Why can promotions look stale on a saved cart?`,
`Promotion results belong to the last calculation; rules or prices may have changed since; recalculate on restore and before checkout.`,
`Saved cart shows expired promotion until recalculated.`,
`Customer communication?`,
`Honouring stale promotions at order time.`);
e(`How do you make a cronjob safe on several nodes?`,
`Pin to node groups, prevent concurrent runs, make work idempotent, use locks per batch, and handle aborts.`,
`Only one backgroundProcessing node picks the job.`,
`Distributed batch processing?`,
`Assuming one node.`);
e(`Why is ImpEx risky in production?`,
`It writes directly with no undo; wrong unique keys overwrite or create data; scripts can run code; large imports lock tables and invalidate caches.`,
`A typo in a REMOVE header deletes thousands of products.`,
`Safer alternatives?`,
`Running untested ImpEx in HAC on prod.`);
e(`What logging mistakes cause compliance issues?`,
`Logging tokens, passwords, card data, full request bodies with PII; long retention; debug logs in production.`,
`OCC request logging dumped addresses and emails.`,
`How do you mask?`,
`Turning on DEBUG for payment packages in prod.`);
e(`How do you handle rounding in pricing?`,
`BigDecimal with currency precision, consistent rounding mode and point (line vs total), store calculated values, test edge cases (discount distribution).`,
`3 items at 9.99 with 10% off → round per line vs total differs by 0.01.`,
`Tax rounding?`,
`Using double for money.`);
e(`What breaks most in upgrades?`,
`Copied core code, removed/deprecated APIs, third-party libraries, items.xml changes, behaviour changes in security/framework, custom UI on old frameworks.`,
`Jakarta migration breaks a javax-based library.`,
`How do you reduce risk?`,
`No automated regression tests.`);

/* ---------- Java ---------- */
e(`Why is String immutable?`,
`Safety: strings are shared via the pool, used as map keys, class names, file paths and security checks; immutability makes sharing safe, allows hash caching and thread safety.`,
`<code>String a = "x"; String b = a.toUpperCase();</code> a stays "x"; b is a new object.`,
`StringBuilder vs StringBuffer?; String pool and intern()?`,
`Concatenating in loops creating many objects.`);
e(`Abstract class vs interface?`,
`Abstract classes provide shared state, constructors and partial implementation with single inheritance; interfaces define capabilities/contracts, support multiple inheritance of type and default methods but no instance state.`,
`<code>interface PaymentMethod</code> implemented by Card and Wallet; <code>abstract class BasePayment</code> holds validation template.`,
`When would you use both?; Default method diamond problem?`,
`Using abstract classes to share utility code everywhere.`);
e(`What breaks if you override equals but not hashCode?`,
`Hash-based collections place equal objects in different buckets, so contains/get fail and duplicates appear in sets.`,
`Two Money(10,EUR) objects equal but HashSet stores both.`,
`What about records?`,
`hashCode using mutable fields.`);
e(`Checked vs unchecked exceptions?`,
`Checked exceptions must be declared/handled and suit recoverable external failures; unchecked (RuntimeException) represent programming or business-rule errors and don't clutter signatures.`,
`IOException when reading a file; IllegalArgumentException for bad input.`,
`Exception translation at boundaries?`,
`Catching Exception and swallowing it.`);
e(`How does HashMap handle collisions and resizing?`,
`Collisions chain within a bucket (list → tree at 8). Resize doubles capacity when size > 0.75 × capacity; entries split into same index or index + oldCapacity.`,
`Capacity 16, 13th insert triggers resize to 32.`,
`Why load factor 0.75?`,
`Ignoring initial capacity for large known sizes.`);
e(`ConcurrentHashMap vs Hashtable?`,
`ConcurrentHashMap uses CAS and fine-grained locks per bin with lock-free reads and good scalability; Hashtable locks the whole map on every method. CHM disallows null keys/values.`,
`Request counters with <code>chm.merge(key, 1, Integer::sum)</code>.`,
`Is compound check-then-act safe?`,
`Using get then put instead of compute/merge.`);
e(`When use LinkedList?`,
`Rarely: when you need frequent insert/remove via iterator in the middle; ArrayList and ArrayDeque are faster for most cases due to cache locality.`,
`ArrayDeque for queues; ArrayList for lists.`,
`Big-O vs real performance?`,
`Using LinkedList for random access.`);
e(`map vs flatMap?`,
`map transforms each element to one element; flatMap transforms each element to a stream and flattens the results.`,
`<code>orders.stream().flatMap(o -> o.entries().stream())</code> gives all entries.`,
`Optional.flatMap?`,
`Producing Stream<Stream<T>> with map.`);
e(`Why are streams lazy?`,
`Intermediate operations build a pipeline; elements flow only when a terminal operation pulls them, enabling short-circuiting (findFirst) and fusing operations into one pass.`,
`filter+map+findFirst stops after the first match.`,
`Side effects in peek?`,
`Expecting map to run without a terminal operation.`);
e(`What do virtual threads solve?`,
`They make blocking I/O cheap: millions of lightweight threads mapped onto few carrier threads, so thread-per-request code scales without async frameworks.`,
`Calling 3 slow APIs per request with virtual threads instead of a 200-thread pool.`,
`Pinning issues?`,
`Pooling virtual threads.`);
e(`volatile vs synchronized?`,
`volatile ensures visibility and ordering for single reads/writes but not atomic compound actions; synchronized gives mutual exclusion and visibility.`,
`volatile boolean stop flag; synchronized or AtomicInteger for counters.`,
`Double-checked locking?`,
`Using volatile for count++.`);
e(`Explain thread pool parameters.`,
`Core size, max size, queue (bounded/unbounded), keep-alive, thread factory, rejection policy. Tasks go to core threads, then queue, then extra threads up to max, then rejection.`,
`IO pool 32 core, 64 max, queue 500, CallerRunsPolicy.`,
`Sizing formula?`,
`Unbounded queue hiding overload until OOM.`);
e(`How do you detect a deadlock?`,
`Thread dump (jstack/jcmd) shows 'Found one Java-level deadlock' with locks held and waited for; APM or ThreadMXBean.findDeadlockedThreads programmatically.`,
`Two threads waiting on each other's account locks.`,
`Database deadlocks?`,
`Restarting without capturing dumps.`);
e(`Describe generational GC.`,
`Most objects die young: allocate in Eden, minor GCs copy survivors between survivor spaces, promote long-lived objects to old gen; old gen collected less often (mixed/major).`,
`Request objects die in Eden; caches live in old gen.`,
`G1 regions?`,
`Huge heaps without GC tuning.`);
e(`How do you find a memory leak?`,
`Observe heap growth after GCs, take heap dumps, analyse dominator tree and paths to GC roots in MAT, identify the growing structure, fix lifecycle or add bounds.`,
`Static map of sessions never cleaned.`,
`Leak vs high usage?`,
`Only increasing -Xmx.`);
e(`Name three patterns used in SAP Commerce.`,
`Strategy (place order, sourcing), Template method (AbstractJobPerformable), Observer (events), Facade (facades), Chain of responsibility (filters), Converter/Populator (DTO mapping), Proxy (transactions).`,
`CommercePlaceOrderStrategy replaced by AcmePlaceOrderStrategy.`,
`Which have you extended?`,
`Naming patterns without examples.`);
e(`Open/closed principle in practice?`,
`Extend behaviour by adding new classes/beans (strategies, populators, hooks) rather than modifying existing code.`,
`New shipping provider = new strategy bean.`,
`Over-engineering risk?`,
`Editing core classes for every change.`);
e(`What is the N+1 select problem?`,
`One query loads N parents, then N more queries load each child lazily, multiplying round-trips.`,
`Orders list then order.getEntries() per order.`,
`Fixes in JPA?`,
`Not noticing until production data volume.`);
e(`Why constructor injection?`,
`Dependencies are explicit and final, objects are always valid, easy to test without a container, circular dependencies fail fast.`,
`<code>OrderService(PriceService p, PaymentClient c)</code>.`,
`Field injection downsides?`,
`Optional dependencies via constructor overloads.`);

/* ---------- DSA ---------- */
e(`What is the complexity of nested loops over n and m?`,
`O(n·m) because the inner body runs m times for each of n iterations; sequential loops add (O(n+m)).`,
`Comparing every order (n) with every product (m).`,
`Triangular loops?`,
`Saying O(n²) when sizes differ.`);
e(`How do you choose an approach?`,
`Restate, small example, brute force, identify repeated work, map clues to patterns (sorted → two pointers/binary search; subarray → window/prefix; top-k → heap; dependencies → graph; optimal counts → DP), then code and test.`,
`'Longest substring without repeating' → window with last-seen map.`,
`What if no pattern fits?`,
`Coding before clarifying constraints.`);
e(`Longest substring without repeats?`,
`Sliding window: right pointer expands; if the char was seen inside the window, move left past its last index; track max length. O(n) time, O(alphabet) space.`,
`"abcabcbb" → windows abc, bca, cab, abc → max 3.`,
`Unicode handling?`,
`Moving left backwards when last index < left.`);
e(`Subarray sum equals k?`,
`Prefix sums: count of prefix sum (sum - k) seen so far gives subarrays ending here. HashMap with {0:1} initially. O(n).`,
`[1,1,1], k=2 → 2.`,
`Why sliding window fails with negatives?`,
`Forgetting the initial 0 count.`);
e(`Detect a cycle in a linked list?`,
`Floyd's slow/fast pointers: fast moves 2, slow 1; they meet iff there is a cycle; to find the start, reset one pointer to head and move both 1 step.`,
`1→2→3→4→2 cycle detected.`,
`Cycle length?`,
`Not checking fast.next for null.`);
e(`Design an LRU cache?`,
`HashMap key→node plus doubly linked list ordered by recency; get moves node to head; put inserts at head and evicts tail when full. O(1) operations.`,
`Capacity 2: put1, put2, get1, put3 → evicts 2.`,
`Thread safety?`,
`Singly linked list making removal O(n).`);
e(`Quick sort vs merge sort?`,
`Quick sort: in place, average O(n log n), worst O(n²), not stable. Merge sort: always O(n log n), stable, O(n) extra memory; good for linked lists and external sorting.`,
`Java uses dual-pivot quicksort for primitives, TimSort for objects.`,
`Randomised pivot?`,
`Claiming quicksort is always O(n log n).`);
e(`How do you do binary search on the answer?`,
`If feasibility is monotonic over a range (if x works, x+1 works), binary search the smallest feasible x with a check function.`,
`Koko eating bananas: min speed such that hours ≤ h.`,
`How to set bounds?`,
`Non-monotonic checks.`);
e(`Validate a BST?`,
`Recurse with (min, max) bounds per node, or in-order traversal must be strictly increasing. O(n).`,
`Tree 5(1, 4(3,6)) invalid because 3 < 5 in right subtree.`,
`Duplicates handling?`,
`Only comparing with direct children.`);
e(`When is a trie better than a hash set?`,
`For prefix queries, autocomplete, longest-prefix matching and shared prefix storage; hash sets only answer exact membership.`,
`Autocomplete 'lap' → laptop, lapdesk.`,
`Memory trade-off?`,
`Using trie for exact lookups only.`);
e(`Top-k frequent elements?`,
`Count with HashMap, keep a min-heap of size k by frequency (O(n log k)), or bucket sort by frequency (O(n)).`,
`[1,1,1,2,2,3], k=2 → [1,2].`,
`Streaming data?`,
`Sorting all counts (O(n log n)) without saying the trade-off.`);
e(`Running median?`,
`Max-heap for lower half, min-heap for upper half; keep sizes balanced; median from tops. O(log n) per insert.`,
`Stream 5,15,1,3 → medians 5, 10, 5, 4.`,
`Sliding window median?`,
`Unbalanced heaps.`);
e(`BFS vs DFS?`,
`BFS explores level by level with a queue — shortest paths in unweighted graphs; DFS goes deep with recursion/stack — components, cycle detection, topological order. Both O(V+E).`,
`Rotting oranges = multi-source BFS.`,
`Recursion depth risk?`,
`Using DFS for shortest path.`);
e(`Detect a cycle in a directed graph?`,
`DFS with colours (white/grey/black; grey→grey edge = cycle) or Kahn's algorithm (if not all nodes processed, cycle).`,
`Course schedule impossible when cycle exists.`,
`Undirected graphs?`,
`Using a single visited set for directed graphs.`);
e(`How do you recognise DP?`,
`Optimal substructure + overlapping subproblems: questions asking for count of ways, min/max cost, or feasibility over sequences/grids with choices at each step.`,
`Coin change: min coins for amount = 1 + min over coins.`,
`DP vs greedy?`,
`Forcing DP when greedy is provably optimal.`);
e(`Convert recursion to DP?`,
`Identify state parameters, add memo (top-down), then order states so dependencies are computed first (bottom-up table), then compress to rolling arrays.`,
`Fibonacci: recursion O(2^n) → memo O(n) → two variables O(1) space.`,
`Which direction to iterate?`,
`Wrong base cases.`);

/* ---------- Technologies ---------- */
e(`What does @Transactional do?`,
`Spring wraps the bean in a proxy that starts a transaction before the method and commits after, rolling back on RuntimeException by default; propagation and isolation configurable.`,
`placeOrder in one transaction; self-invocation bypasses the proxy.`,
`Checked exceptions rollback?`,
`Calling @Transactional methods from the same class.`);
e(`How does Boot auto-configuration work?`,
`Auto-configuration classes listed in metadata are applied conditionally (@ConditionalOnClass, OnMissingBean, OnProperty) based on the classpath and properties; user beans take precedence.`,
`Adding spring-boot-starter-data-jpa configures DataSource and EntityManager.`,
`How do you debug it?`,
`Fighting auto-config instead of defining your own bean.`);
e(`Why is my query not using the index?`,
`Function on column, leading wildcard, implicit type conversion, low selectivity, wrong composite column order, stale statistics, OR conditions.`,
`WHERE LOWER(email) = ? ignores email index.`,
`How to read EXPLAIN?`,
`Adding more indexes blindly.`);
e(`READ COMMITTED vs REPEATABLE READ?`,
`READ COMMITTED sees committed data per statement (non-repeatable reads possible); REPEATABLE READ keeps a consistent snapshot for the transaction.`,
`Report reading balances twice may differ under READ COMMITTED.`,
`Phantoms?`,
`Choosing SERIALIZABLE everywhere.`);
e(`401 vs 403?`,
`401: not authenticated or invalid token; 403: authenticated but not permitted.`,
`Expired token → 401; customer calling admin endpoint → 403.`,
`404 to hide resources?`,
`Returning 403 for missing tokens.`);
e(`How do you validate a JWT?`,
`Verify signature with issuer public key (JWKS), check exp/nbf, iss, aud, then authorize based on scopes/claims.`,
`Resource server validates RS256 token from authorization server.`,
`Revocation?`,
`Decoding without verifying signature.`);
e(`How do you customise Composable Storefront without forking?`,
`Configuration, CMS component mapping, outlets, custom modules and facades, overriding services via DI, theming.`,
`Replace product summary via outlet.`,
`Upgrade strategy?`,
`Copying library source into the app.`);
e(`Observable vs Promise?`,
`Observables are lazy, can emit multiple values, cancellable and composable with operators; Promises are eager, single value, not cancellable.`,
`Search box uses debounceTime + switchMap.`,
`Hot vs cold observables?`,
`Forgetting to unsubscribe.`);
e(`Readiness vs liveness probe?`,
`Readiness controls whether the pod receives traffic; liveness restarts the container if it is stuck. Startup probes protect slow-starting apps.`,
`SAP Commerce takes minutes to start → startup probe prevents premature restarts.`,
`What should readiness check?`,
`Liveness checks that depend on the database.`);
e(`What is OOMKilled?`,
`The container exceeded its memory limit and the kernel killed it; JVM heap + metaspace + threads + native memory must fit.`,
`-Xmx equals container limit → OOMKilled; use MaxRAMPercentage ~70-75%.`,
`How to diagnose?`,
`Setting heap equal to the limit.`);
e(`How do you get reliable order delivery to ERP?`,
`Outbox in the same transaction, at-least-once publishing, idempotent consumer, retries with back-off, DLQ, monitoring and reconciliation.`,
`Outbox row 'OrderPlaced' published by relay to Kafka/CPI.`,
`Exactly once?`,
`Dual write to DB and broker.`);
e(`What defines ordering in Kafka?`,
`Ordering is guaranteed only within a partition; the message key determines the partition, so use order id as key for per-order ordering.`,
`All events of order 123 go to the same partition.`,
`Rebalancing effects?`,
`Expecting global ordering across partitions.`);
e(`Rebase vs merge?`,
`Rebase replays your commits on top of the target for linear history (rewrites hashes); merge creates a merge commit preserving history. Don't rebase shared branches.`,
`git rebase origin/main before opening a PR.`,
`Interactive rebase?`,
`Force-pushing rebased shared branches.`);
e(`How do you undo a pushed commit?`,
`git revert <sha> creates a new commit undoing changes, safe for shared history.`,
`Revert a bad config change on main.`,
`Revert a merge commit?`,
`git reset --hard and force push on shared branches.`);
e(`Who is system of record for price?`,
`Decide per business: ERP for contract/condition pricing, Commerce for web-specific prices/promotions; document and avoid dual editing.`,
`B2B: S/4; B2C promos: Commerce.`,
`How do they sync?`,
`Both systems editing list prices.`);
e(`How does product data reach Commerce?`,
`From ERP/PIM via CPI/Integration API/hot folders into Staged, then approval, sync and indexing.`,
`See Flow atlas: Catalog ERP/PIM to storefront.`,
`Error handling?`,
`Importing directly into Online.`);
e(`Hybris is slow, what do you do first?`,
`Capture evidence: thread dumps, APM traces, DB metrics, cache stats, job activity, recent changes; then form hypotheses.`,
`3 dumps show threads waiting on DB pool → slow query found.`,
`Quick mitigations?`,
`Restarting first.`);
e(`How do you safely run a Groovy script in prod?`,
`Peer review, test on staging, run read-only (commit off) first, limit scope, log changes, keep an audit trail and rollback plan.`,
`Data fix for 20 orders reviewed and executed with commit on after dry run.`,
`Alternatives?`,
`Ad-hoc scripts by one person without review.`);
