/* Lessons for existing modules x2,x3,x4,x5,x7,x8 and DSA problem lists d1..d6 */
(function () {
const {code,info,tip,warn,iv,table,ul,ol,flow,stack,seq,grid}=L;

LS.x2 = `
<p>This module is the checklist companion to <b>Part J · Java course</b>. Read the full notes there:</p>
${table(["Topic","Where"],[["Language, OOP, exceptions, generics","Java 1 (j1)"],["Collections and HashMap internals","Java 2 (j2)"],["Streams, lambdas, modern Java 9-21","Java 3 (j3)"],["Concurrency","Java 4 (j4)"],["JVM, memory, GC, dumps","Java 5 (j5)"],["Patterns and SOLID","Java 6 (j6)"],["JDBC, testing, logging","Java 7 (j7)"]])}
<p>Use this module to track the <b>Hybris-flavoured</b> Java questions: memory leaks in cronjobs, thread dumps from a stuck node, ConcurrentHashMap in caches, immutable DTOs.</p>
${tip("A good weekly rhythm: 2 days notes, 2 days code, 1 day mock questions, 1 day review.")}
`;

LS.x3 = `
<p>This is the practice tracker for the <b>DSA course (Part S)</b>, which has the theory and Java code, and for the <b>NeetCode 150 lists (Part G)</b>.</p>
${flow(["Learn the pattern (Part S)","Solve easy problems","Solve mediums, 25-35 min each","Re-solve from memory after 3 days","Mock interview"],5,"Practice loop")}
${table(["Stage","Goal"],[["Weeks 1-4","40 problems: arrays, hashing, pointers, windows, stack, binary search"],["Weeks 5-8","40 problems: linked list, trees, heap, graphs"],["Weeks 9-12","40+ problems: backtracking, DP, intervals; timed mixed sets"]])}
<ul><li>Write the pattern name next to each solved problem in your task note.</li><li>If stuck after 20 minutes, read only the hint, then retry; read the solution last and re-implement without looking.</li><li>Spaced repetition: revisit failures after 1, 3 and 7 days.</li></ul>
`;

LS.x4 = `
<h4>1. What interviews at 5+ years test</h4>
${table(["Area","What they look for"],[["Platform depth","type system, ModelService, FlexibleSearch, process engine, caching, cluster behaviour"],["Domain","pricing, promotions, checkout, order management, B2B"],["Architecture","integration, failure handling, headless, CCv2"],["Engineering","Java, Spring, SQL, testing, code review, DSA"],["Ownership","incidents, trade-offs, mentoring, estimates"]])}
<h4>2. STAR stories (prepare five)</h4>
${table(["Letter","Write down"],[["Situation","System, scale, team, constraint"],["Task","Your responsibility, success criteria"],["Action","What <b>you</b> did, decisions and alternatives, tools"],["Result","Numbers: latency, errors, revenue, time saved; follow-up prevention"]])}
${ul(["A performance problem you diagnosed (query, cache, GC).","A production incident you led.","An integration or checkout failure scenario you designed for.","A disagreement or trade-off you resolved.","A thing you mentored someone on or improved in process."])}
<h4>3. Two-minute architecture pitch</h4>
${ol(["Business context and scale (traffic, catalog size, markets).","System diagram: storefront, OCC, Commerce aspects, Solr, DB, ERP, OMS, PSP.","Data flows: catalog in, orders out, stock/price sync.","Biggest risk and how you handled it.","What you would improve next."])}
<h4>4. Resume tips</h4>
<ul><li>Lead with outcomes ("cut PLP latency from 2.4s to 0.9s by ...") not duties.</li><li>List technologies you can discuss in depth, grouped (Commerce, Java/Spring, Data, Cloud, Frontend).</li><li>Add one paragraph per major project: scope, your role, stack, result.</li></ul>
<h4>5. Compensation conversation</h4>
<p>Know your market range, anchor with the value you deliver (ownership, on-call, architecture), compare total compensation, and negotiate after the offer. Show design depth and production judgement.</p>
${iv("When asked 'Why are you looking?', answer with growth in design ownership and scope, not only pay.")}
`;

LS.x5 = `
<h4>How to turn a business sentence into a design</h4>
${flow(["Clarify who/what/volume","Entities and ownership","Flow (happy path)","Failure cases","Trade-offs and estimate"],5)}
${table(["Drill","Key design points"],[["Multi-country, multi-currency","BaseSite per brand/country, BaseStore for commerce config, catalogs (shared base + country), price groups per currency, tax per store, localised content"],["Customer-specific pricing from ERP","User price groups or real-time ERP price call; cache with TTL; fallback price; show 'price on request'"],["Loyalty points","Points ledger type, earn on order completion event, redeem as payment mode or discount rule, idempotent postings, expiry job"],["Click and collect","PointOfService per store, per-store stock, pickup delivery mode, consignment to store, notification, SLA timers"],["Subscriptions / replenishment","Schedule type, cart-to-order cronjob, payment token reuse, skip/cancel, price lock policy"],["Marketplace with third-party sellers","Seller org, product-seller offers, split order per seller, commission, payouts, return policy per seller"],["Guest checkout and GDPR deletion","Anonymous user, consent, anonymise vs delete, keep order integrity, retention job"],["Order cancellation after capture","Cancel/refund flow, partial, restock, payment reversal, status events"],["Tax via external service","Tax strategy bean, timeout + fallback, store breakdown on order, audit"]])}
<p>For each drill, write a note with: <b>requirement, entities, flow, failure cases, trade-offs</b>. Practise answering aloud in 2 minutes.</p>
`;

LS.x7 = `
<h4>Method</h4>
${flow(["Ask clarifying questions","Name entities + extension points","Describe the flow","List failure cases","State trade-offs and estimate"],5,"Two-minute scenario answer")}
${ul(["<b>Clarify</b>: users, volumes, source of truth, deadlines, compliance, existing systems.","<b>Model</b>: which existing types and APIs to use; what to add in items.xml; what to configure.","<b>Flow</b>: sequence from user action to final state.","<b>Failures</b>: timeouts, duplicates, partial success, rollbacks, data conflicts.","<b>Trade-offs</b>: build vs configure, sync vs async, consistency vs availability, cost vs flexibility.","<b>Estimate</b>: phases and risks."])}
<p>Work through the scenario answers on the right (Q&amp;A below). Pick five, draw a diagram for each, and tell them as a story using the method above.</p>
${iv("Never jump to code. Show you can reduce ambiguity first.")}
`;

LS.x8 = `
<p>These questions separate people who use the platform from people who understand it. Read each answer, then find the matching code in a real project.</p>
${table(["Topic","One-line truth"],[["Session context","Jobs and requests have different sessions: user, language, currency, catalog versions differ."],["Search restrictions","Silently append conditions to FlexibleSearch; performance and results vary by user."],["Model refresh","Models are snapshots in the session; refresh to see others' changes."],["Optimistic concurrency","Stale save fails on modifiedtime; design retries."],["Deployments","Each type needs its own table with a typecode or it shares a slow generic table."],["Catalog version pitfalls","Queries without a version return staged and online duplicates."],["Promotion freshness","Results are tied to the last calculation."],["Cronjob safety","Node groups, no overlap, idempotent, batch."],["ImpEx risks","No rollback; unique keys decide what is overwritten."],["Upgrades","Most breakage comes from copied core code and deprecated APIs."]])}
${tip("Reproduce three of them locally: it turns trivia into understanding.")}
`;

const dsaNote = (n, s) => `<p>${s}</p>${table(["Habit","Detail"],[["Before coding","Say the brute force and its complexity"],["While coding","Name variables by role (left, right, window)"],["After coding","Run two examples and one edge case by hand"],["Record","Pattern, time and space, what tripped you up"]])}<p>Theory and Java templates for this set are in <b>DSA course ${n}</b>.</p>`;
LS.d1 = dsaNote("Part S: s2 (arrays, hashing, pointers, windows)", "Attack by pattern: hash for lookup, two pointers for sorted/symmetric, sliding window for subarrays/substrings.");
LS.d2 = dsaNote("Part S: s3 and s4 (lists, stacks, queues, binary search)", "Stack for matching and monotonic problems, binary search for sorted/monotonic spaces, linked list for pointer manipulation.");
LS.d3 = dsaNote("Part S: s5 and s6 (trees, tries, heaps)", "Trees are recursion exercises: decide whether information flows down or up. Heaps appear whenever you hear top-k or k-way merge.");
LS.d4 = dsaNote("Part S: s7 and s8 (graphs, backtracking)", "Backtracking is choose-explore-undo; graphs are BFS/DFS/topological sort/union-find/Dijkstra, chosen by the question.");
LS.d5 = dsaNote("Part S: s8 (dynamic programming) and s6 (greedy)", "Write the state in words first. Then recurrence, base cases, order, and finally space optimisation.");
LS.d6 = dsaNote("Part S: s6 (intervals) and s8 (bits)", "Intervals: sort then sweep. Matrix: simulate layers or in-place tricks. Bits: XOR and n&(n-1).");
})();
