/* Elaborated answers part 2: m9..m15, n*, f*, x1, x5, x6 */
/* ---------- m9 Orders ---------- */
e(`Order vs consignment?`,
`The order is the customer contract (entries, prices, payment). Consignments are shipments created by sourcing: each groups entries (or partial quantities) from one warehouse or store and has its own status and process.`,
`Order with TV + cable → consignment A (TV from DC), consignment B (cable from store).`,
`When is the order complete?; How do partial shipments show to customers?`,
`Treating order status and shipment status as the same thing.`);
e(`How are order processes defined?`,
`In process definition XML: actions (Spring beans returning transitions), wait nodes (resume on events), notify nodes and end states. Processes and tasks are persisted, so they survive restarts and can retry.`,
`order-process: checkOrder → fraudCheck → sourceOrder → wait for consignments → takePayment → end.`,
`How do you change a running process definition?`,
`Doing long blocking work inside an action instead of a wait.`);
e(`What is ATP?`,
`Available-to-promise: quantity that can still be promised = stock on hand − reservations (− safety stock, + planned receipts depending on the system). It drives availability messages and sourcing.`,
`Stock 100, reserved 30, safety 10 → ATP 60.`,
`Where is ATP computed (Commerce, OMSA, S/4)?`,
`Showing raw stock instead of ATP, causing oversell.`);
e(`OMS vs Commerce order management?`,
`Commerce order management (warehousing) runs sourcing and fulfilment inside Commerce; an external OMS (SAP OMF/OMSA or S/4) owns orchestration across channels and nodes, with Commerce sending orders and receiving status.`,
`Retailer with 400 stores and marketplace uses OMF; single-DC webshop uses Commerce warehousing.`,
`What data must be synced?`,
`Running sourcing in both systems.`);
e(`Partial cancel after capture?`,
`Cancel the entry quantity (if not shipped), recalculate totals, refund the captured difference as a follow-on refund, release stock, update consignment.`,
`Customer cancels 1 of 3 shirts after capture → 20 EUR refund.`,
`What if already shipped?`,
`Refunding the full order amount.`);
e(`What is a consignment?`,
`A shipment unit from one location (warehouse or POS) containing consignment entries; it has its own status, process, tracking and possibly capture.`,
`Click & collect creates a consignment to the store POS.`,
`How are consignments created?`,
`Assuming one consignment per order.`);
e(`How does the process engine resume after a restart?`,
`Process state and pending tasks are stored in the DB; when nodes start, the task engine polls and continues pending tasks; waits remain until their events are triggered.`,
`Pod restart during fulfilment → next task picked by another background node.`,
`What about actions half-done?`,
`Non-idempotent actions that double-execute after restart.`);
e(`How do you retry an action when ERP is down?`,
`Throw RetryLaterException with a delay (and limited attempts), keep the action idempotent, alert after N failures.`,
`Export order action retries every minute for 30 minutes, then moves to an error state and alerts.`,
`Retry vs queue?`,
`Infinite immediate retries hammering ERP.`);
e(`How is stock reserved?`,
`On order placement the stock service increases reserved quantity on stock levels of the allocated warehouses; cancellation releases it; shipment decreases available.`,
`Reserve 2 units at WH1 → available 10, reserved 2.`,
`Soft vs hard reservation?`,
`Reserving at add-to-cart for all customers (stock locked by abandoned carts).`);
e(`Partial cancellation after capture?`,
`Same as partial cancel: adjust entries, recalculate, follow-on refund for captured amount, release stock, notify customer and ERP.`,
`See 'Partial cancel after capture?'.`,
`How are promotions reallocated?`,
`Ignoring promotion re-evaluation (e.g., threshold no longer met).`);
e(`How do you avoid hot stock rows at peak?`,
`Keep stock updates short, reserve in small transactions, consider soft reservations with periodic reconciliation, buffer stock for flash items, avoid updating stock rows in long transactions.`,
`Flash product: dedicated reservation counter with atomic conditional update.`,
`How do you detect it?`,
`Holding row locks while calling payment.`);
e(`Synchronous vs asynchronous order management with S/4?`,
`Synchronous: cart and pricing/ATP are computed in S/4 in real time (exact, slower, coupled). Asynchronous: Commerce calculates and places orders, then replicates them to S/4 (fast, decoupled, eventual consistency).`,
`B2B with complex conditions may choose synchronous; B2C chooses asynchronous.`,
`Impact on availability of S/4?`,
`Choosing synchronous without S/4 capacity planning.`);
e(`Items from two warehouses, one backordered`,
`Sourcing creates two consignments; the available one ships; the backordered one waits for stock; customer notified; payment captured per consignment.`,
`Consignment B waits 10 days, then ships; order completed after B.`,
`Authorization expiry?`,
`Holding the whole order until all items are available.`);
e(`Return after delivery`,
`Return request with reason and items, approval, label, receipt and inspection, refund via original payment, restock if sellable, update ERP.`,
`Customer returns shoes → refund 80 EUR → stock +1 at DC.`,
`Exchanges?`,
`Refunding before goods are received for high-risk items.`);

/* ---------- m10 B2B ---------- */
e(`B2B data model?`,
`B2BUnit (company hierarchy), B2BCustomer (buyer), user groups (admin, approver, manager, customer), cost centers, budgets, permissions, approval processes; plus contract prices and quotes.`,
`ACME-HQ → ACME-DE (buyers, approver) with CC-DE budget 50k/quarter.`,
`How is it replicated from S/4?`,
`Modelling companies as normal B2C customers.`);
e(`How is order approval enforced?`,
`At order placement permissions are evaluated; failures put the order into pending approval and start an approval workflow for approvers; approval resumes the order process, rejection cancels.`,
`Order of 7k EUR with 5k threshold → manager approves.`,
`Escalation?`,
`No approver configured, leaving orders stuck.`);
e(`How are approvers found?`,
`From users in the approver group assigned to the buyer's unit, walking up the unit hierarchy if none are defined at that level.`,
`ACME-DE has no approver → ACME-HQ approver gets the task.`,
`Multiple approvers?`,
`Hard-coding approver emails.`);
e(`What is a B2B cost center?`,
`An accounting object belonging to a unit, used to allocate orders and track budgets.`,
`Buyer selects CC-DE-MARKETING at checkout.`,
`Budget period handling?`,
`Ignoring cost center in ERP replication.`);
e(`How do you show unit-wide order history?`,
`Enable unit-level order history and assign permissions so managers see orders of their unit (and sub-units).`,
`Manager views all orders of ACME-DE.`,
`Data access restrictions?`,
`Exposing other units' orders via a missing restriction.`);
e(`How do you implement contract pricing?`,
`Replicate contract conditions into price rows for unit price groups, or call ERP pricing in real time with caching; persist the final price on orders.`,
`ADR: list prices replicated, cart prices real-time from S/4.`,
`Freshness vs performance?`,
`Real-time ERP calls on listing pages.`);
e(`What is PunchOut?`,
`A procurement integration (cXML/OCI) where the buyer's system opens the shop in a session, the buyer builds a cart, the cart is returned to the procurement system for approval, and a purchase order is sent back to create the order.`,
`Ariba punchout for a large customer.`,
`Level 1 vs level 2?`,
`Treating punchout carts as orders before PO arrives.`);
e(`How do quotes interact with pricing?`,
`Quote prices/discounts negotiated by sellers override normal pricing until expiry; at order conversion they are locked; seller approval for large discounts.`,
`Quote with 12% discount valid 30 days.`,
`What if catalog price changes?`,
`Recalculating quote orders with list prices.`);
e(`Orders over 10k need manager approval`,
`Order threshold permission (10k) on the unit, approver group, approval workflow, notifications and escalation; budgets for cumulative limits.`,
`Order 12k → pending → approver approves via Backoffice/storefront.`,
`Different limits per branch?`,
`Using a promotion rule or custom code instead of permissions.`);

/* ---------- m11 OCC ---------- */
e(`How is OCC secured?`,
`OAuth2 tokens (authorization code with PKCE for apps after jdk21 line, client credentials for trusted machine clients), roles via @Secured, user matching (path user = token user), scopes, HTTPS, CORS, rate limiting at the edge.`,
`Customer token cannot access /users/other@x.com/carts.`,
`How are clients configured?`,
`Using one shared OAuth client for all apps and partners.`);
e(`Spartacus vs Accelerator?`,
`Composable Storefront (Spartacus) is a decoupled Angular app on OCC, upgraded via libraries, with SSR. Accelerator is JSP server-side, tightly coupled, customised by AddOns, and legacy.`,
`New projects choose Composable Storefront or a headless framework.`,
`Migration path?`,
`Assuming feature parity without checking.`);
e(`How do you extend OCC?`,
`Create an OCC extension (yocc template) with controllers, WsDTOs, field set mappings and facades; or extend existing DTOs via beans.xml and populators.`,
`/loyalty endpoint in acmeocc.`,
`Versioning?`,
`Editing commercewebservices directly.`);
e(`How do you version OCC APIs?`,
`Keep v2 backward compatible with additive changes; introduce new endpoints/versions for breaking changes, deprecate with communication and usage telemetry, use contract tests.`,
`Rename field → add new field, deprecate old, remove next major.`,
`How do you know who uses old fields?`,
`Breaking mobile apps that update slowly.`);
e(`How do you protect OCC from abuse?`,
`WAF and bot management, rate limits per client/IP, minimal OAuth scopes, input validation, captcha on sensitive endpoints, caching to absorb reads, monitoring anomalies.`,
`Login and voucher endpoints rate-limited to stop brute force.`,
`How do you detect scraping?`,
`Relying solely on OAuth for protection.`);
e(`Why SSR with Spartacus?`,
`Search engines and social previews get full HTML; faster first contentful paint on slow devices; then hydration turns it into a SPA.`,
`PDP SSR HTML cached at CDN for anonymous users.`,
`SSR vs prerendering?`,
`Rendering personalised content server-side and caching it publicly.`);
e(`How do you add an endpoint to OCC without modifying commercewebservices?`,
`Generate an OCC extension (yocc), annotate controllers with the API version so they plug into /occ/v2, define WsDTOs and field mappings in your extension.`,
`@ApiVersion("v2") LoyaltyController in acmeocc.`,
`How do you document it?`,
`Copying commercewebservices into custom code.`);
e(`What protects one customer from reading another's cart?`,
`OAuth token identifies the user; userMatchingFilter ensures path userId matches (or 'current'); cart lookups are scoped to the user; facades double-check ownership.`,
`Request with someone else's cart GUID returns 'cart not found'.`,
`Anonymous carts?`,
`Endpoints that accept cart ids without user scoping.`);
e(`How do field sets improve performance?`,
`Mapping only requested fields reduces populator work, payload size and serialisation time, and makes caching more effective.`,
`PLP uses BASIC fields → 3 KB per product instead of 25 KB.`,
`How do you define custom levels?`,
`Using FULL everywhere.`);
e(`Which OAuth flow for a mobile app after the jdk21 update?`,
`Authorization Code with PKCE (public client, no secret) plus refresh tokens; password/implicit grants are removed.`,
`App opens system browser for login, receives code, exchanges with verifier.`,
`Where to store refresh tokens?`,
`Embedding client secrets in the app.`);
e(`How do you version OCC changes?`,
`Same as API versioning: additive by default, new versions for breaking changes, deprecation policy and telemetry, documentation and contract tests.`,
`See 'How do you version OCC APIs?'.`,
`Who approves breaking changes?`,
`No deprecation period for partners.`);
e(`How do you cache OCC responses?`,
`Set Cache-Control for anonymous, non-personalised GETs (product, category, CMS) and cache at CDN with short TTLs and purge; never cache user-specific responses publicly; vary on language/currency.`,
`PDP JSON cached 5 minutes per language/currency.`,
`How do you purge?`,
`Caching cart or user endpoints.`);
e(`What is the risk of SSR?`,
`Additional Node servers to scale and monitor, memory leaks, timeouts, cache complexity, browser-only APIs breaking server rendering.`,
`SSR pod OOM due to an unbounded in-memory cache.`,
`Fallback strategy?`,
`No SSR timeout, making pages hang.`);
e(`Mobile app and marketplace share product data`,
`Separate OAuth clients and scopes per consumer, tailored field sets, gateway rate limits, caching, contract tests and monitoring per client.`,
`Marketplace gets read-only catalog scope; app gets customer scopes.`,
`Webhooks for updates?`,
`One client with all permissions.`);
e(`ERP is down during order sync`,
`Accept and persist orders; export asynchronously with retries/back-off; dead-letter and alert; reconciliation; inform customers if confirmations are delayed.`,
`3-hour outage → queue of 4k orders drains after recovery.`,
`What about stock?`,
`Blocking checkout on ERP availability.`);

/* ---------- m12 Backoffice/CMS ---------- */
e(`How do you customise Backoffice?`,
`Through cockpit-config XML contexts (editor areas, list views, search), custom actions/editors/widgets, wizards, and role-based configurations.`,
`Add a 'Warranty' tab to Product editor for catalog managers.`,
`How do you reload config?`,
`Building custom widgets for things configuration can do.`);
e(`What does SmartEdit need?`,
`CMS types (pages, templates, slots, components) with editor config, a storefront integrated with SmartEdit, content catalog versions and sync permissions.`,
`Composable Storefront with SmartEdit library integration.`,
`Custom component editing?`,
`Components without editor definitions.`);
e(`How do you show different Backoffice fields per role?`,
`Define cockpit-config contexts with principal set to the user group (merge by principal) so each role sees its own editor area or list view.`,
`Pricing tab only for catalogmanagergroup.`,
`Permissions vs UI hiding?`,
`Hiding fields in UI but not restricting access rights.`);
e(`Backoffice workflow vs process engine?`,
`Workflows coordinate human tasks (approve, review) with work items in Backoffice; the process engine runs automated, persisted background processes such as order fulfilment.`,
`Product approval = workflow; order fulfilment = process.`,
`Can they interact?`,
`Using workflows for automated integrations.`);
e(`How does a CMS restriction work?`,
`Restrictions attached to pages/components are evaluated at render time; the component/page is shown only if they pass (time, user group, category, product, catalog, combined).`,
`Banner visible only 20-27 Nov for GOLD customers.`,
`Caching implications?`,
`Restrictions on cached HTML for anonymous users.`);
e(`How do you map a CMS component in Composable Storefront?`,
`Provide cmsComponents config mapping the CMS typeCode to an Angular component; the component receives data via CmsComponentData.`,
`AcmeBannerComponent typeCode → AcmeBannerComponent Angular class.`,
`Lazy loading components?`,
`Forgetting to register the mapping, so nothing renders.`);
e(`How do you personalise without breaking caching?`,
`Cache the anonymous page and fetch personalised slots client-side, or use edge personalisation; keep personalised responses private.`,
`Hero banner loaded via JS per segment.`,
`SEO impact?`,
`Personalising server-side and caching publicly.`);
e(`How do you govern AI-generated content?`,
`Write to Staged, human review/approval workflow, then sync; keep templates/prompts versioned; measure quality; label sensitive content.`,
`AI descriptions for 5k products reviewed in batches.`,
`Liability?`,
`Publishing AI output straight to Online.`);
e(`Marketing wants a campaign banner without developers`,
`Use an existing banner component type and slot, edit in SmartEdit (Staged), add a time restriction, approve and sync.`,
`Banner scheduled for Black Friday week.`,
`What do developers provide?`,
`Building a new component type for each campaign.`);

/* ---------- m13 CCv2 ---------- */
e(`How does CCv2 deploy?`,
`From Git: Cloud Portal builds core-customize (and js-storefront) into images; you deploy a build to an environment choosing deployment mode and data migration; pods roll out per aspect.`,
`Build 2026.11.19 → deploy to s1 with 'migrate data' and rolling update.`,
`How do you automate?`,
`Deploying untested builds directly to production.`);
e(`What is in manifest.json?`,
`commerceSuiteVersion, extensions, extension packs, storefront add-ons, global and aspect properties, aspects with web apps, tests to run, and config locations.`,
`See the manifest example in m13.`,
`How do you enable tests in build?`,
`Different extension lists locally and in manifest.`);
e(`Rolling update vs recreate?`,
`Rolling replaces pods gradually (no downtime) but old and new code share the DB; recreate stops all old pods first (downtime) for incompatible changes.`,
`Normal releases rolling; major data restructure with recreate in a window.`,
`How do you make changes backward compatible?`,
`Breaking schema changes with rolling updates.`);
e(`When do you choose 'initialize' on CCv2?`,
`Only for new or disposable non-production environments; it wipes the database.`,
`Fresh d1 environment for a new project.`,
`How do you seed data otherwise?`,
`Initializing staging with UAT data in it.`);
e(`Where do secrets go on CCv2?`,
`In Cloud Portal properties (secured), never in Git; rotate regularly; restrict who can view.`,
`ERP client secret per environment in Cloud Portal.`,
`How do apps read them?`,
`Secrets in local.properties committed to the repo.`);
e(`How do you deploy Composable Storefront on CCv2?`,
`Put the Angular app in js-storefront with its manifest (apps, SSR settings, node version); Cloud Portal builds it with the core and deploys the JS storefront aspect.`,
`acmestore with SSR enabled.`,
`How do you configure the backend URL?`,
`Node version mismatch with storefront requirements.`);
e(`How do you roll back a bad deployment?`,
`Redeploy the previous build; it works only if data changes were backward compatible; otherwise restore DB backup (data loss risk).`,
`New build broke checkout → previous build redeployed in 15 minutes.`,
`How do you rehearse rollback?`,
`Releases that make the previous build incompatible.`);

/* ---------- m14 Ops ---------- */
e(`Debug a production slowdown?`,
`Confirm scope (all pages or some), check recent changes, APM traces for slow components, DB and Solr health, cache hit ratios, GC/CPU, thread dumps, external dependency latency, background jobs.`,
`Slowdown at 2am traced to a catalog sync invalidating caches.`,
`Mitigation before root cause?`,
`Restarting nodes repeatedly without data.`);
e(`Hardening checklist?`,
`Restrict HAC/Backoffice, strong credentials and SSO, minimal OAuth scopes, secure properties, WAF, dependency patching, logging hygiene, data retention, pen tests.`,
`HAC reachable only via VPN IP filter.`,
`Who audits it?`,
`Default passwords on any environment.`);
e(`Out-of-memory in production: investigate how?`,
`Get a heap dump (auto on OOM), analyse dominator tree in MAT, find the retaining path (sessions, caches, large lists in jobs), fix and add limits/monitoring.`,
`Job loaded 2M models into memory → paged processing.`,
`Metaspace vs heap?`,
`Increasing heap size without finding the leak.`);
e(`What do you monitor?`,
`Golden signals (latency, traffic, errors, saturation), JVM (GC, heap, threads), DB pool, cache hit ratio, Solr, cronjobs, process backlog, integration queues, business KPIs (orders/min, payment failure rate).`,
`Alert when payment failures > 5% for 5 minutes.`,
`Business vs technical alerts?`,
`Only monitoring CPU and memory.`);
e(`How do you size for a peak?`,
`Workload model → CDN offload → origin requests/sec → divide by per-pod capacity from load tests + headroom; check DB, Solr, PSP and ERP limits.`,
`See the capacity worked example in m14.`,
`When do you load test?`,
`Sizing pods but ignoring the database.`);
e(`What is an SLO?`,
`A target for a service level indicator over a period, such as 99.9% availability or p95 latency < 800 ms; error budgets guide release pace.`,
`Checkout success ≥ 98% weekly.`,
`SLO vs SLA?`,
`SLOs nobody measures.`);
e(`How do you trace a request across systems?`,
`Generate/propagate a correlation id header, put it into MDC for logs, pass to outbound calls, and use APM distributed tracing.`,
`X-Request-Id visible in storefront, OCC, CPI and ERP logs.`,
`Privacy of ids?`,
`New ids per hop, breaking correlation.`);
e(`What's the first thing to capture in a high-CPU incident?`,
`Several thread dumps a few seconds apart (and APM snapshot), then compare which stacks stay hot.`,
`Regex backtracking in a validation populator found in all dumps.`,
`Tools on CCv2?`,
`Restarting before capturing evidence.`);
e(`What security changes came with Spring 6?`,
`Spring Security 6 defaults and APIs changed (e.g., CSRF handling, configuration style), and OAuth moved to Spring Authorization Server; SAP KBAs report POST/CSRF issues after the upgrade.`,
`Storefront form POST returned 405 until CSRF token handling was adapted.`,
`How do you test it?`,
`Assuming security behaviour is unchanged after framework upgrades.`);
e(`How do you protect HAC in production?`,
`IP allow-listing/VPN, strong admin credentials or SSO, minimal users, disable risky features where possible, audit usage, and restrict scripting.`,
`HAC endpoint behind IP filter set in Cloud Portal.`,
`Should HAC be in production at all?`,
`Exposing HAC publicly.`);

/* ---------- m15 Architecture ---------- */
e(`Design checkout to survive failures`,
`Idempotent steps, persisted state, payment ledger, retries with back-off, timeouts and circuit breakers, async exports, reconciliation jobs, graceful UX messages.`,
`PSP timeout → status check by idempotency key → continue or retry.`,
`What do you monitor?`,
`Assuming every dependency is always up.`);
e(`Design for peak sale traffic?`,
`CDN and caching, scale api aspect and SSR, pre-warm caches, Solr capacity, queue order exports, protect ERP, waiting room, load test, freeze changes, war room.`,
`Black Friday plan with 2× capacity headroom.`,
`What do you turn off at peak?`,
`Running catalog syncs during the sale.`);
e(`What is a system of record?`,
`The authoritative owner of a data element; other systems hold copies or caches and must not edit it independently.`,
`ERP owns material master; Commerce owns carts.`,
`How do you document it?`,
`Two systems editing the same attribute.`);
e(`How do you handle distributed consistency without 2PC?`,
`Sagas with compensating actions, outbox pattern for reliable events, idempotent consumers, reconciliation jobs and clear ownership.`,
`Payment captured but shipment failed → refund compensation.`,
`Choreography vs orchestration?`,
`Expecting atomic updates across systems.`);
e(`What should an ADR contain?`,
`Title, status, date, context, decision, consequences (positive and negative), alternatives considered.`,
`ADR-007 pricing example in m15.`,
`Who reviews ADRs?`,
`Writing ADRs after the fact with no alternatives.`);
e(`How do you phase a large Commerce programme?`,
`MVP for one market/brand with core capabilities, early integration spikes, then additional markets/features; parallel data migration rehearsals; hypercare after each go-live.`,
`Phase 1 DE B2C; phase 2 B2B; phase 3 other countries.`,
`How do you prioritise?`,
`Big-bang go-live with all markets.`);
e(`What NFRs matter most for e-commerce?`,
`Availability, latency at peak, scalability, security and PCI, privacy, SEO, accessibility, data freshness, observability, recoverability.`,
`PLP p95 < 1 s at 2× Black Friday traffic.`,
`How do you verify NFRs?`,
`NFRs without numbers.`);

/* ---------- Part N, P ---------- */
e(`What changed in the 2211-jdk21 line?`,
`Java 21 runtime and Spring 6 (Jakarta namespaces), OAuth rebuilt on Spring Authorization Server with new extensions (authorizationserver, resourceserver, oauth2commons), password and implicit grants removed, Drools 10, Solr 9.8, Angular 19 for storefront/SmartEdit.`,
`Custom servlet filter must change javax.servlet to jakarta.servlet.`,
`What tooling helps?; What's the test plan?`,
`Treating it as a routine patch upgrade.`);
e(`Why do feature toggles matter?`,
`They let SAP ship new features dark in update releases so customers upgrade safely and enable features deliberately after testing; you can do the same for your own features.`,
`Enable a new OCC optimisation in staging first, then production.`,
`Who owns toggle cleanup?`,
`Enabling all new toggles blindly.`);
e(`Biggest upgrade risks?`,
`Third-party libraries without Jakarta support, custom security/OAuth code, storefront login flow, CSRF behaviour, Solr schema changes, rule republishing, Backoffice SSO, performance regressions.`,
`PSP SDK still on javax.servlet → needs vendor upgrade.`,
`How do you mitigate?`,
`Discovering library incompatibility late.`);
e(`In-app or side-by-side?`,
`In-app when tightly coupled to cart/order transactions or platform features; side-by-side when independent scaling, release cadence or cross-channel reuse matter.`,
`Loyalty points earned on order completion → side-by-side service subscribed to events.`,
`Operational cost?`,
`Moving cart logic out of Commerce.`);
e(`How do side-by-side apps learn about orders?`,
`Commerce publishes events (webhooks/Kafka/Event Mesh); services subscribe; they call back via OCC/Integration API when needed.`,
`OrderPlaced → Event Mesh → Kyma loyalty service.`,
`Ordering guarantees?`,
`Polling Commerce every second.`);
e(`Webhook vs outbound sync?`,
`Webhook pushes per item event immediately; outbound sync detects deltas and sends in batches on a schedule.`,
`Customer email change → webhook; nightly product feed → outbound sync.`,
`Retry behaviour?`,
`Webhooks for massive bulk changes.`);
e(`How does Integration API decide create vs update?`,
`By the unique attributes defined on integration object items; if a match exists it updates, otherwise creates (when allowed).`,
`Product unique by code + catalogVersion.`,
`Nested items?`,
`Missing catalog version in keys causing duplicates.`);
e(`Where should availability come from on PLP?`,
`From the search index (stock status) to keep listing fast; live ATP only for PDP/cart/checkout.`,
`PLP shows 'in stock' from Solr; PDP shows exact store availability from OMSA.`,
`Freshness SLA?`,
`Calling ATP for every tile.`);
e(`Commerce warehousing or OMF?`,
`Warehousing for web-centric, fewer nodes; OMF/OMSA for omnichannel with stores, marketplaces and complex routing.`,
`400-store retailer → OMF.`,
`Cost/licensing?`,
`Choosing OMF for a single-DC webshop.`);
e(`Who is the consent master?`,
`Usually SAP Customer Data Cloud; other systems subscribe to consent changes and enforce them.`,
`Marketing consent revoked in CDC → Emarsys stops emails within minutes.`,
`Audit trail?`,
`Consent stored separately in each system.`);
e(`OPF vs Digital Payments add-on?`,
`OPF connects Commerce and storefront to many PSPs through connectors; Digital Payments add-on is a BTP service used by several SAP apps with tokenised card handling.`,
`Composable storefront with Adyen via OPF.`,
`Which suits S/4 settlement?`,
`Building a custom PSP integration when a connector exists.`);
e(`How should AI-generated product text be governed?`,
`Generate into Staged, review/approve, then sync; keep prompts/templates versioned; monitor quality and complaints.`,
`AI text approved by content team weekly.`,
`Legal review?`,
`Auto-publishing AI text.`);
e(`Why use a configuration engine instead of variants?`,
`Configurable products have huge option combinations and constraints; a configuration engine evaluates rules and pricing on the fly instead of millions of variants.`,
`Pump with 12 options → 1M combinations.`,
`Performance of configurator?`,
`Generating variants for every combination.`);
e(`First steps when checkout errors spike?`,
`Check dashboards by endpoint/error type, traces of failures, recent deployments/config changes, PSP/ERP status; mitigate via rollback/feature flag/scale; communicate.`,
`Errors after deploy → rollback in 10 minutes.`,
`Post-mortem?`,
`Debugging silently without incident communication.`);
e(`What goes into an ADR?`,
`Context, decision, consequences, alternatives, status and date.`,
`See ADR-007.`,
`Where stored?`,
`ADRs without alternatives.`);
e(`Draw add-to-cart from memory and name the extension points.`,
`OCC → CartFacade → CommerceCartService → add-to-cart strategy with before hooks → stock checks → entry merge → calculation (with calculation hooks) → after hooks → modification result.`,
`Max quantity rule in before hook; warranty attach in after hook.`,
`Where are promotions applied?`,
`Putting rules in the controller.`);
e(`What are the four steps for any scenario?`,
`Clarify requirements and constraints, design with a diagram, list failure cases with handling, explain trade-offs (and estimate if asked).`,
`Flash sale scenario in Scenario lab.`,
`How long per step?`,
`Starting with the design before asking questions.`);

/* ---------- x1, x5, x6 ---------- */
e(`Full vs update Solr index?`,
`Full indexing rebuilds the whole index (often into a new core and swaps) — slow but clean. Update indexing selects items changed since the last run via an indexer query and updates documents — fast and frequent.`,
`Full nightly at 02:00; update every 5 minutes.`,
`What if the update query misses changes?`,
`Running full index during peak.`);
e(`ImpEx upsert?`,
`INSERT_UPDATE creates or updates items identified by unique columns; references resolved via (attribute) syntax; macros reduce repetition.`,
`INSERT_UPDATE Product;code[unique=true];$catalogVersion;name[lang=en]`,
`What about removal?`,
`Wrong unique columns creating duplicates.`);
e(`What does INSERT_UPDATE use to find existing items?`,
`The header columns marked [unique=true] combined.`,
`code + catalogVersion for products.`,
`Missing unique key?`,
`Using only code for catalog-aware items.`);
e(`How do you reference a product in a catalog version in ImpEx?`,
`Use nested reference syntax: product(code,catalogVersion(catalog(id),version)) with values like SKU:catalog:Staged.`,
`;SKU-1:electronicsProductCatalog:Online;`,
`Macros to simplify?`,
`Forgetting the version and hitting wrong items.`);
e(`What is batch mode in ImpEx?`,
`UPDATE with [batchmode=true] updates all items matching the unique columns instead of expecting exactly one.`,
`Unapprove all products of an old brand in one line.`,
`Risk?`,
`Accidental mass updates.`);
e(`What is a value provider?`,
`A Spring bean that produces field values for Solr documents from models (e.g., price per currency, stock status, category paths).`,
`Visibility tiers provider for B2B catalogs.`,
`Performance?`,
`DB-heavy providers slowing indexing.`);
e(`How do you merchandise search results without code?`,
`Adaptive search profiles: boost rules, promoted/excluded items, facet configuration per category or segment, managed in Backoffice.`,
`Boost brand ACME in 'laptops' category.`,
`How do you test?`,
`Hard-coding boosts in Solr config.`);
e(`Why might Solr need a full reindex after an upgrade?`,
`Schema/config changes and index format changes between versions (e.g., moving to Solr 9.8) require rebuilding documents.`,
`After upgrade, full index on background nodes before traffic.`,
`Downtime?`,
`Upgrading without planning reindex time.`);
e(`BaseSite vs BaseStore?`,
`BaseSite is a website (URL, CMS, theme, channel); BaseStore holds commerce configuration (currencies, languages, delivery countries, payment, warehouses, catalogs). Several sites can share a store.`,
`acme-de and acme-at sites sharing the EU store.`,
`Where are price groups set?`,
`One site per store by default without reason.`);
e(`Click and collect`,
`PointOfService per store with its warehouse stock, pickup delivery mode, consignment to store, pick SLA, ready notification, collection and capture.`,
`See BOPIS flow in the Flow atlas.`,
`Stock accuracy?`,
`Showing DC stock as store stock.`);
e(`How does the process engine survive restarts?`,
`State and tasks persist in DB; the task engine resumes; actions must be idempotent.`,
`See m9 answers.`,
`Stuck processes?`,
`Long in-memory steps.`);
e(`Sync vs async events?`,
`Synchronous listeners run in the publisher's thread (and transaction context); async/cluster-aware events are delivered via queues/cluster messaging, possibly to other nodes.`,
`Audit log sync; Kafka push async after commit.`,
`Error handling?`,
`Heavy work in sync listeners.`);
e(`Why avoid Jalo?`,
`Jalo is the legacy persistence layer; the service layer offers models, interceptors, validation, testability and better performance; Jalo may be removed in future.`,
`Replace JaloSession usage with SessionService.`,
`Jalo in old extensions?`,
`New code on Jalo classes.`);
e(`Process engine vs cronjob?`,
`Process engine for per-entity workflows with waits and retries; cronjob for scheduled bulk work.`,
`Return approval = process; nightly cleanup = cronjob.`,
`Can a cronjob start processes?`,
`Cronjobs polling for order state changes.`);
e(`How do you stop a long cronjob gracefully?`,
`Make it abortable and check abort requests between batches; persist progress so it can resume.`,
`Abort from Backoffice stops after current batch.`,
`Resume strategy?`,
`Ignoring abort requests.`);
e(`Where should cronjobs run?`,
`On background processing nodes via node groups, not on customer-facing aspects.`,
`nodeGroup=backgroundProcessing in ImpEx.`,
`Multiple background nodes?`,
`Running jobs everywhere.`);
e(`How do you prevent overlapping cronjob runs?`,
`Check running status/locks before start, make triggers spaced enough, use single-node groups, and keep work idempotent.`,
`Job skipped if the previous run is still RUNNING.`,
`Distributed locks?`,
`Triggers every minute for 10-minute jobs.`);
e(`What is a TransactionAwareEvent?`,
`An event delivered only after the surrounding transaction commits (or discarded on rollback).`,
`OrderPlaced published inside placeOrder transaction, delivered after commit.`,
`Async delivery?`,
`Acting on uncommitted data.`);
e(`How do you design a hot folder flow safely?`,
`Write files with temp names and rename when complete, channel by pattern, validate headers, convert to ImpEx, import in batches, archive and error folders, alerts.`,
`prices_20261119.csv processed after .tmp rename.`,
`Ordering of files?`,
`Picking up half-written files.`);
