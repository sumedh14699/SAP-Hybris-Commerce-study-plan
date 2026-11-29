/* Elaborated answers: e(question, howItWorks, example, followUps ';'-separated, commonMistake) */
window.ELAB = window.ELAB || {};
window.e = window.e || ((q, h, x, f, p) => { ELAB[q] = { h, x, f: f ? f.split(";").map(s => s.trim()).filter(Boolean) : [], p } });

/* ---------- m1 Architecture ---------- */
e(`Walk through an OCC request lifecycle`,
`Tomcat assigns a thread; platform filters activate the tenant and session; OCC filters resolve the base site from the URL (baseSiteMatchingFilter), then the user and cart; Spring Security validates the OAuth2 bearer token and roles. The DispatcherServlet routes to a controller, which calls a facade; the facade calls services, services call DAOs (FlexibleSearch) or ModelService. Models come back, converters and populators build Data DTOs, the DataMapper maps them to WsDTOs filtered by the <code>fields</code> parameter, and Jackson writes JSON.`,
`GET /occ/v2/electronics/products/1234?fields=DEFAULT → site 'electronics' set in session (catalogs, currency) → ProductsController → productFacade.getProductForCodeAndOptions → productService.getProductForCode(session catalog version) → ProductModel → productConverter (+ price/stock populators) → ProductWsDTO → JSON.`,
`Where does auth happen?; How is the catalog version decided?; Where could caching return the response early?; How would you add a field?`,
`Saying only 'controller calls facade'. Interviewers want the filters, session context, conversion and field mapping.`);
e(`Platform vs extension?`,
`The platform is the core runtime: type system, ModelService, persistence, cache, cronjobs, process/task engine, ImpEx, security and the build. Extensions are modules that add types (items.xml), beans (spring.xml), web apps and data on top. Even SAP's commerce features (commerceservices, b2bcommerce, backoffice) are extensions.`,
`Your 'acmecore' extension adds a WarrantyPlan type and DefaultWarrantyService; it requires 'commerceservices'. Removing it from localextensions.xml removes the type and beans from the build.`,
`How are extensions loaded?; Why never edit bin/platform?`,
`Treating SAP's own modules as the 'platform' and editing them.`);
e(`What happens at startup?`,
`After 'ant clean all' generated models and configs, Tomcat starts; the platform reads localextensions.xml, resolves extension dependency order, loads properties (layered), creates the global Spring application context from every extension's spring XML, then each web module creates a child web context. The type system metadata is loaded from the DB; caches, cluster messaging, cronjob/task engine start (if enabled for the node).`,
`A missing requires-extension makes your bean override load before the original, so the original wins: a classic 'my override is ignored' bug caused by startup ordering.`,
`What is the difference between global and web contexts?; What runs only on background nodes?`,
`Forgetting that the type system must be updated (update system) before new attributes can be used.`);
e(`A product page shows stale data. How do you debug it?`,
`Work outward from the data: check the DB value (HAC FlexibleSearch), then which catalog version the storefront reads (Online vs Staged — was sync run?), then caches: entity/query region on that node, Solr document (if PDP data comes from search), CDN/SSR cache, browser cache. Also check search restrictions and session language.`,
`Price updated in Staged only → never synced. Or: product synced, but PDP price comes from Solr and the update index hasn't run. Or: CDN caches the OCC GET for 10 minutes.`,
`How does cluster invalidation work?; How would you prevent it recurring?`,
`Clearing all caches in production as the first step: it hides the root cause and creates a load spike.`);
e(`How do tenants and node types work on CCv2?`,
`Each environment runs the master tenant with one database. The same build runs as several aspects (node types) — api, accstorefront, backoffice, backgroundProcessing — each a Kubernetes deployment with its own properties, web apps and replica count, sharing DB, Solr and media.`,
`backgroundProcessing has the task engine and cronjobs enabled; api has it disabled so checkout is never slowed by jobs.`,
`How do you scale for peak?; How are properties set per aspect?`,
`Assuming each aspect has its own database.`);
e(`What is an aspect on CCv2?`,
`An aspect is a named runtime role defined in manifest.json: it lists web apps (context paths) and properties. CCv2 runs each aspect as separate pods so they scale and fail independently while running identical code.`,
`"aspects": [{"name":"api","webapps":[{"name":"commercewebservices","contextPath":"/occ"}]}, {"name":"backgroundProcessing","properties":[{"key":"task.engine.loadonstartup","value":"true"}]}]`,
`Which aspects exist by default?; Why separate background processing?`,
`Running cronjobs on the api aspect.`);
e(`How do cluster nodes keep caches consistent?`,
`Each node keeps its own region caches. On save/remove, the node broadcasts an invalidation message with the PK/type to the cluster; other nodes evict those entries and reload on next access. Query cache entries for affected types are invalidated too.`,
`Node A updates a product price; node B evicts the cached PriceRow and next PDP request reloads it. A job updating 100k products floods invalidations and drops cache hit ratio on all nodes.`,
`What is an invalidation storm?; How do you schedule bulk writes?`,
`Expecting zero staleness: there is a small window between commit and invalidation on other nodes.`);
e(`Why can the same service return different data in a job and a request?`,
`Services read implicit context from the session: current user (and therefore search restrictions), language, currency, base site/store and session catalog versions. A web request gets these from filters; a cronjob runs with its own session (configured user/language) and usually no catalog versions.`,
`productService.getProductForCode("X") works on the storefront but throws UnknownIdentifierException in a job — pass the catalog version explicitly or set session catalog versions in the job.`,
`How do you run code as another user?; How do you set catalog versions in a job?`,
`Hard-coding admin context everywhere to 'make it work', which bypasses security.`);
e(`Where would you put logic that must run for every product save?`,
`A PrepareInterceptor (derive/normalise values) or ValidateInterceptor (reject bad data) registered for the type. Interceptors run inside ModelService.save for every channel: Backoffice, ImpEx, integrations, code.`,
`Normalise product code to upper case in a prepare interceptor; reject negative weight in a validate interceptor. Sending an email belongs in an after-commit event listener instead.`,
`What is the interceptor order?; What about bulk imports performance?`,
`Doing remote calls or heavy queries inside interceptors.`);
e(`What is the tenant in SAP Commerce?`,
`A tenant is an isolated set of data and configuration within one installation (own tables prefix/schema settings). Real projects use the 'master' tenant; 'junit' is used for integration tests. Multi-tenancy for multiple customers is rarely used.`,
`Running 'ant initialize -Dtenant=junit' prepares the test tenant without touching master data.`,
`How do tests use the junit tenant?`,
`Confusing tenant with base site (a site is a storefront inside one tenant).`);
e(`How does OCC resolve the base site?`,
`The URL contains {baseSiteId}. A filter looks up the BaseSite, sets it in the session together with its BaseStore, catalogs, default language and currency; invalid ids return an error. Later filters resolve user and cart.`,
`/occ/v2/powertools/... sets the powertools site, B2B store, and its catalogs; the same product code may exist in a different catalog for another site.`,
`How are language and currency set?; What if site id is wrong?`,
`Assuming one global catalog context for all OCC calls.`);
e(`Name three customisation mechanisms in order of preference.`,
`1) Configuration and data (properties, ImpEx, Backoffice settings). 2) Designed extension points: hooks, strategies, populators added via list/map merge directives. 3) Bean override via alias pointing to a subclass of the default. Copying core code is the last resort.`,
`Restrict max quantity: first check if configuration exists; else add a CommerceAddToCartMethodHook via listMergeDirective; only if impossible override DefaultCommerceAddToCartStrategy.`,
`Why is copy-paste bad for upgrades?; How do you test overrides?`,
`Jumping straight to overriding a service class.`);
e(`What is the role of the facade layer?`,
`Facades orchestrate several services for a use case and convert models to Data DTOs. They give controllers (storefront, OCC) a stable, channel-neutral API and keep persistence models away from views.`,
`CheckoutFacade.placeOrder() calls cart, checkout, payment and order services and returns OrderData; OCC and Accelerator both use it.`,
`Facade vs service?; Can facades be transactional?`,
`Putting business rules in facades instead of services, or returning models.`);
e(`Add a custom product field and show it in storefront`,
`Add the attribute to Product in items.xml, update system; add the field to ProductData in beans.xml; write a populator and add it to productConverter (or a configurable populator option); for OCC add it to ProductWsDTO and the field set levels; render it in the storefront component.`,
`warrantyEligible: items.xml → ant all → update → WarrantyProductPopulator → modifyPopulatorList on productConverter → ProductWsDTO.warrantyEligible in DEFAULT fields → Angular PDP component shows a badge.`,
`How do you index it in Solr for PLP?; How do you load it via ImpEx?`,
`Forgetting the field set mapping, so the field never appears in OCC JSON.`);

/* ---------- m2 Extensions ---------- */
e(`extensioninfo.xml vs localextensions.xml?`,
`extensioninfo.xml lives inside an extension and describes it: name, required extensions, core/web modules. localextensions.xml lives in config/ and lists which extensions are part of this installation. Dependencies listed in extensioninfo are loaded automatically if available.`,
`Adding <requires-extension name="b2bcommerce"/> to acmecore makes b2bcommerce load even if not listed locally (if present in bin).`,
`What is the build order?; What does lazy loading of dependencies mean?`,
`Listing an extension locally but forgetting to declare dependencies, causing bean ordering issues.`);
e(`ant all vs initialize vs update?`,
`ant all compiles and generates code. initialize drops and recreates the schema and imports essential and selected project data (destructive). update system applies type-system changes and optional data without deleting existing data.`,
`New attribute → ant all + update. Fresh dev setup → initialize. Never initialize production.`,
`What does update do with removed attributes?; How does CCv2 map these?`,
`Running initialize on a shared environment.`);
e(`What does extensioninfo.xml control besides dependencies?`,
`Whether the extension has a core module (generated models, manager class, package root), a web module (webroot context path, JSP compile), backoffice/hmc modules in older versions, and metadata like class prefixes.`,
`<webmodule webroot="/acmestore"/> exposes the storefront at that path.`,
`How does a web module get its Spring context?`,
`Changing webroot without updating CCv2 manifest web apps.`);
e(`How do you add a property that differs per environment on CCv2?`,
`Put a sane default in the extension's project.properties; set environment-specific values in Cloud Portal environment/service properties; aspect-specific values in manifest.json aspects; secrets only in Cloud Portal.`,
`acme.erp.baseurl default points to a mock; Cloud Portal for s1 sets the staging ERP URL; p1 sets production URL and secret.`,
`Order of precedence?; How do you read properties in code?`,
`Committing per-environment URLs and secrets to Git.`);
e(`What is HYBRIS_OPT_CONFIG_DIR used for?`,
`An environment variable pointing to a folder whose files named like '*-local.properties' are loaded after local.properties in alphabetical order, enabling layered configuration (e.g., 10-db, 20-solr, 90-developer).`,
`Developers keep 99-personal-local.properties for their own debug settings without touching the shared file.`,
`How is it used in containers?`,
`Unexpected overrides because file order wasn't considered.`);
e(`Essential data vs project data?`,
`Essential data is required for the system to function (languages, currencies, user groups, cronjob definitions) and is imported on init and on update when selected. Project data is optional sample or project content imported when the extension is selected in init/update.`,
`essentialdata-acme-jobs.impex creates the cleanup cronjob everywhere; projectdata-acme-sampleproducts.impex only on dev.`,
`How does @SystemSetup relate?`,
`Putting sample products in essential data, so they reach production.`);
e(`How do you run a data migration exactly once per environment?`,
`Use a tracked mechanism such as the patching framework (records executed patches in the DB) or a system setup step guarded by a flag; still make it idempotent so accidental reruns are harmless.`,
`Release 12 patch 'backfill warranty flag' runs once on s1 and once on p1 after deployment with data update.`,
`What if it fails half way?; Should migrations run during deployment?`,
`Using plain project data ImpEx that re-runs on every update and overwrites manual changes.`);
e(`What breaks if an extension is on disk but not in localextensions.xml?`,
`The platform ignores it unless another loaded extension requires it: no types, no beans, no web app. Code referencing its classes fails to compile or start.`,
`You add acmeintegration under bin/custom but forget to list it; the webhook beans never exist and nothing errors until someone calls them.`,
`How do you verify loaded extensions?`,
`Assuming everything under bin/custom is loaded.`);
e(`Why split core, facades and occ extensions?`,
`Separation of concerns and dependency direction: core (types, services) has no web dependencies; facades build DTOs for any channel; occ holds REST controllers. Teams can own parts, test separately, and reuse facades from several channels.`,
`A new mobile BFF reuses acmefacades without depending on the Accelerator storefront.`,
`What about integration extensions?; Circular dependency risks?`,
`One giant extension holding everything, which slows builds and couples teams.`);

/* ---------- m3 Type system ---------- */
e(`Why not plain JPA?`,
`The type system is metadata-driven and modifiable at runtime: localized and dynamic attributes, inheritance, relations, catalog awareness, enums, access rights and Backoffice/ImpEx/FlexibleSearch/Solr all rely on this metadata. JPA would require code for every generic tool.`,
`Adding an attribute in items.xml instantly makes it editable in Backoffice, importable in ImpEx and queryable in FlexibleSearch.`,
`What do you lose vs JPA?; How do models differ from entities?`,
`Answering 'because SAP built it that way' without the metadata argument.`);
e(`How are many-to-many relations stored?`,
`In a link table (LinkItem-style) holding source PK, target PK, optional sequence numbers for ordering and language for localized relations. The relation needs its own deployment table/typecode.`,
`Product2WarrantyRelation stored in 'prod2warranty'; FlexibleSearch joins via {Product2WarrantyRelation} with {source} and {target}.`,
`How do you query it?; Ordered relations cost?`,
`Using a collection attribute for M:N, which can't be queried or indexed.`);
e(`Interceptor types?`,
`InitDefaults (on create), Load (after loading), Prepare (before validation on save; modify data), Validate (reject invalid data), Remove (before delete). They run inside ModelService operations in that order and are registered via InterceptorMapping beans.`,
`Prepare: generate code; Validate: months > 0; Remove: block deleting a sold warranty plan.`,
`Can interceptors be ordered or replaced?; Do they run for ImpEx?`,
`Using a Load interceptor for heavy work (runs on every load).`);
e(`Add an attribute with no downtime?`,
`Add it as optional, deploy with update (rolling), make code tolerate nulls, backfill in batches with a job/patch, then enforce via validation in a later release. Never change types or make mandatory in the same release.`,
`warrantyEligible added in R10, backfilled by patch, required in Backoffice validation in R11.`,
`What about indexes on big tables?`,
`Adding a mandatory attribute with a default and updating millions of rows during deployment.`);
e(`Localized vs dynamic attribute?`,
`Localized stores one value per language in a separate localized table, read with a Locale. Dynamic is computed on access by a handler bean and is not persisted.`,
`name[en]/name[de] localized; 'displayLabel' dynamic = months + kind.`,
`Can you search on dynamic attributes?`,
`Using a dynamic attribute on a listing page that triggers DB calls per item.`);
e(`How do you model audit history?`,
`Use the platform's audit capabilities (generic audit enabled per type) or explicit history items written from services/after-commit events. Store who, when, old/new values; consider retention.`,
`Price change history for compliance: enable audit for PriceRow, plus a report job.`,
`Performance impact?; GDPR implications?`,
`Writing history rows from prepare interceptors with extra queries on every save.`);
e(`Why is deployment (table + typecode) important?`,
`Deployment gives the type its own table and unique typecode. Without it, items are stored in an inherited generic table, making it wide and slow, and complicating queries and indexes.`,
`<deployment table="warrantyplans" typecode="32010"/> for a new root type extending GenericItem.`,
`What range should custom typecodes use?`,
`Reusing a typecode, which breaks the type system update.`);
e(`Relation vs collection attribute?`,
`Relations store references via foreign key (1:N) or link table (M:N), queryable and indexable. Collection attributes serialise the PK list into one column: no joins, rewrites whole value on change, poor at scale.`,
`Category.products should be a relation (it is); a small fixed list of 3 tags could be a collection.`,
`When is a collection acceptable?`,
`Collections that grow to thousands of entries.`);
e(`What does partOf do?`,
`Marks the referenced items as owned by the parent: removing the parent removes them, and sync can deep-copy them.`,
`Product.galleryImages containers partOf product; deleting product removes its owned media containers.`,
`Risk of partOf on shared items?`,
`Marking shared items partOf and deleting data used elsewhere.`);
e(`How do you add an attribute to Product?`,
`Redeclare <itemtype code="Product" autocreate="false" generate="false"> in your items.xml with the new attribute; ant all generates the getter/setter into ProductModel; update system adds the column.`,
`See the 'warrantyEligible' example in the Type system deep dive.`,
`Subtype instead?`,
`Setting autocreate=true on an existing type, causing a build error.`);
e(`What is a dynamic attribute and its limitation?`,
`A computed attribute backed by a DynamicAttributeHandler bean; nothing is stored. Limitations: not usable in FlexibleSearch WHERE/ORDER, not automatically in Solr, computed each access.`,
`fullName = firstName + lastName; for search, index via a value provider instead.`,
`How to make it searchable?`,
`Querying the DB inside the handler for list pages.`);
e(`How are localized attributes stored?`,
`In a separate localized-properties table (suffix like 'lp') with item PK, language PK and the values; FlexibleSearch accesses with {name[en]}.`,
`SELECT {pk} FROM {Product} WHERE {name[de]} LIKE '%Kamera%' joins the lp table.`,
`Fallback languages?`,
`Querying localized fields without language, getting nulls.`);
e(`How does optimistic locking show up?`,
`Items carry a modification version/timestamp; saving a model loaded before someone else's update fails with a concurrency exception instead of silently overwriting.`,
`Two Backoffice users edit the same product; the second save fails and must reload.`,
`How do you handle it in code?`,
`Catching and ignoring the exception, losing updates.`);
e(`How do you enforce uniqueness under concurrency?`,
`Add a unique database index (items.xml indexes unique="true") in addition to service-layer unique modifiers, and handle the constraint violation gracefully.`,
`Idempotency key per payment attempt with a unique index prevents two concurrent inserts.`,
`Why isn't the unique modifier enough?`,
`Relying on 'check then insert' without a DB constraint.`);
e(`What happens to data when you remove an attribute from items.xml?`,
`The model getter disappears after build, but the column and data remain in the database; cleanup is manual and should be done after confirming nothing reads it.`,
`Drop the old column in a later maintenance release with a DB script.`,
`How do you rename safely?`,
`Assuming removal frees space automatically.`);
e(`Store warranty plans per product`,
`Create a catalog-aware WarrantyPlan type (code, name localized, months, kind, price), an M:N relation Product↔WarrantyPlan, ImpEx for data, Backoffice editor config, and a populator to expose plans on PDP; add a cart entry type or entry group to sell them.`,
`Customer adds a TV, then a 3-year plan as a linked cart entry; order export sends both lines.`,
`How do you price warranties?; How do you sync them?`,
`Storing warranty plans as a string list on Product.`);

/* ---------- m4 Spring ---------- */
e(`How do you override a core bean?`,
`Find the alias (e.g. 'cartService') and its default bean ('defaultCartService'); define your bean extending the default class and re-point the alias to it in your extension's spring XML. Your extension must load after the original (dependencies).`,
`<alias name="acmeCartService" alias="cartService"/><bean id="acmeCartService" class="...AcmeCartService" parent="defaultCartService"/>`,
`How do you verify?; Why use parent=?`,
`Overriding by id without considering aliases, or missing requires-extension.`);
e(`Interceptor vs event listener?`,
`Interceptors run synchronously inside a ModelService operation and transaction for a type; listeners react to published events, possibly after commit, asynchronously or cluster-wide.`,
`Validate order code in an interceptor; send order confirmation via a listener on OrderPlacedEvent.`,
`Which is safer for remote calls?`,
`Using interceptors for side effects like emails.`);
e(`How do you add a populator to an existing converter?`,
`Write a Populator<Source, Target>, declare it as a bean, and add it to the converter's populator list with modifyPopulatorList (or listMergeDirective on the populators property).`,
`<bean parent="modifyPopulatorList"><property name="list" ref="productConverter"/><property name="add" ref="warrantyProductPopulator"/></bean>`,
`What about configurable populators?`,
`Redefining the whole converter bean.`);
e(`What is a configurable populator?`,
`A populator that runs sub-populators per option (e.g. ProductOption.PRICE, STOCK, GALLERY), so callers request only needed data.`,
`PLP uses BASIC+PRICE; PDP adds GALLERY, STOCK, CLASSIFICATION — less work on listings.`,
`How do you register a new option?`,
`Adding expensive work to the base populator used everywhere.`);
e(`How do you safely react after an order is saved?`,
`Publish an event that is delivered after the transaction commits (transaction-aware) or start a business process after commit; the listener then performs side effects.`,
`OrderPlacedEvent → listener pushes message to Kafka; if the transaction rolled back, nothing is sent.`,
`What if the listener fails?`,
`Calling external systems inside the save transaction.`);
e(`Why avoid state in singleton beans?`,
`Singletons are shared by all threads; mutable instance fields hold data from one request visible to others, causing data leaks and race conditions.`,
`A 'currentCustomer' field set per request shows one customer's prices to another under load.`,
`What about caches in beans?`,
`Thinking it is safe because it works in local single-user testing.`);
e(`How do you find which implementation is active for a bean?`,
`In HAC Groovy console run spring.getBean('name').getClass(); check aliases and load order; check the extension's dependencies and logs for bean definition overriding.`,
`println spring.getBean("commerceCartService").getClass() prints your Acme class if override worked.`,
`How do you list beans of a type?`,
`Reading XML only, without verifying runtime.`);
e(`listMergeDirective vs redefining a list bean?`,
`listMergeDirective adds or removes elements from an existing list bean at startup without copying it; future SAP additions to the list still apply. Redefining copies a snapshot and silently drops future changes.`,
`Adding a place-order hook via merge keeps SAP's hooks intact after upgrades.`,
`Can you control position?`,
`Copying a SAP list into your bean file.`);

/* ---------- m5 FlexibleSearch & performance ---------- */
e(`Why is a FlexibleSearch slow?`,
`Missing indexes on filter/join columns, joins to localized tables, OR conditions, functions on columns, no paging, loading full models, search restriction joins, large IN lists, or a poor execution plan on the DB.`,
`Query by {name[en]} LIKE '%x%' scans the lp table; move text search to Solr.`,
`How do you see the SQL?`,
`Adding indexes blindly without checking the execution plan.`);
e(`What is an N+1 pattern here?`,
`One query loads N items, then code triggers one more query per item for related data (lazy loading, getters, service calls) — N+1 round trips.`,
`Looping orders and calling getEntries() then getProduct().getStockLevels() per entry.`,
`How do you detect it?`,
`Assuming caches always hide N+1.`);
e(`Cache layers?`,
`Session model context, entity region cache, query region cache, type system cache, DB buffer cache, plus Solr caches, SSR/CDN caches outside the platform.`,
`A PDP may hit CDN (HTML), OCC response, entity cache (product), and DB only on misses.`,
`Where is invalidation hardest?`,
`Ignoring CDN/SSR caches when debugging staleness.`);
e(`A listing page is slow. Your steps?`,
`Reproduce with real data, trace with APM, check whether data comes from Solr or DB, inspect populators for N+1 and remote calls, check Solr query time and facets, check field sets, then fix the top bottleneck and re-measure.`,
`PLP populator called stock per product; switched to indexed stock status → p95 3.2s → 0.8s.`,
`What metrics confirm the fix?`,
`Optimising code paths that are not in the trace.`);
e(`How do you process millions of items in a cronjob?`,
`Keyset paging by PK with value queries, fixed batch size, fresh session or model detach per batch, abort checks, idempotent processing, run on background nodes, and log progress.`,
`See 'Processing millions of rows safely' in the FlexibleSearch deep dive.`,
`How do you parallelise safely?`,
`Using one search() returning all models.`);
e(`How do you avoid N+1 in populators?`,
`Load related data in bulk (one query for all PKs), use value queries, cache lookups per request, or move list-page data into the Solr document.`,
`Price for 24 PLP products from indexed price fields instead of 24 price service calls.`,
`What about PDP?`,
`Hiding N+1 behind a cache that is invalidated constantly.`);
e(`Why is setStart with a large offset slow?`,
`Databases must scan and discard the skipped rows; cost grows with offset. Keyset pagination (WHERE pk > last ORDER BY pk) jumps directly.`,
`Page 5,000 with offset 500,000 takes seconds; keyset takes milliseconds.`,
`Downside of keyset?`,
`Using offset paging in batch jobs.`);
e(`When should you disable the query cache for a query?`,
`When parameters are almost always unique (timestamps), results are huge, or the underlying types change very often — caching only wastes memory and invalidation effort.`,
`'orders modified since now-5min' query in a sync job.`,
`How do you disable it?`,
`Disabling caching globally.`);
e(`How do search restrictions affect performance?`,
`They inject extra conditions or subqueries for restricted users, changing execution plans; performance may differ by user group.`,
`B2B restriction '{unit} IN (session units)' needs an index on unit.`,
`How do you test it?`,
`Testing only as admin, where restrictions are bypassed.`);
e(`How do you investigate a DB lock wait?`,
`Identify blocking and waiting sessions in the DB, match them to application threads via thread dumps and SQL, find long transactions (external calls inside, big batches), and fix ordering or transaction size.`,
`Stock update for a hot product blocked by a long-running import transaction.`,
`How do you prevent deadlocks?`,
`Increasing timeouts instead of shortening transactions.`);
e(`Why is FlexibleSearch not suitable for storefront listing pages?`,
`Listing needs full-text relevance, facets, sorting, typo tolerance and high QPS — Solr's inverted index is built for that; relational queries become slow and load the DB.`,
`Category page with 6 facets and 50k products: Solr returns in tens of ms.`,
`When is FlexibleSearch fine?`,
`Building custom PLPs on FlexibleSearch for 'simplicity'.`);
e(`How do you size the entity cache region?`,
`Estimate the hot set (frequently read items), set the region size, then load test and watch hit ratio, evictions and memory; adjust until evictions are low without risking heap.`,
`Raising entity region from 100k to 400k entries increased hit ratio from 82% to 96%.`,
`What eviction policy?`,
`Huge caches that cause long GC pauses.`);

/* ---------- m6 Catalog ---------- */
e(`Staged vs online catalog?`,
`Staged is the editable version; Online is read by the storefront. A sync job copies approved changes. This allows preview, approval and controlled publishing.`,
`Merchandiser fixes a typo in Staged; it goes live only after sync.`,
`How often should sync run?`,
`Editing Online directly.`);
e(`Base vs variant product?`,
`The base holds shared data and is usually not sellable; variants (style, size) are sellable SKUs with their own codes, prices and stock.`,
`Shirt (base) → Blue (style) → Blue M (size, sellable).`,
`Where do images go?`,
`Putting prices on base products.`);
e(`Category vs classification?`,
`Categories form navigation hierarchies; classification defines typed features (with units) used for filtering and comparison.`,
`Category 'TVs'; classification attribute 'screen size (inch)'.`,
`How are features stored?`,
`Creating categories for each attribute value.`);
e(`Why must custom catalog types be catalog-aware?`,
`So they belong to a catalog version, are synchronised, and uniqueness includes the version (same code in Staged and Online).`,
`WarrantyPlan with catalogItemType property and catalogVersion attribute.`,
`What custom-properties are needed?`,
`Unique key clash when syncing a non-catalog-aware type.`);
e(`What causes items to be missing in Online after sync?`,
`Not approved, not included in root types, references to items not yet synced, sync job errors, permissions, or the sync not run since the change.`,
`Products synced before their categories → category assignment missing in Online.`,
`How do you read sync logs?`,
`Rerunning full sync repeatedly without reading the log.`);
e(`How do you keep sync fast for big catalogs?`,
`Delta syncs on schedule, parallel workers, root types ordering, avoid touching unchanged items in imports, split sync jobs, run off-peak.`,
`Nightly 4-hour full sync replaced by 15-minute deltas of ~2k items.`,
`What breaks deltas?`,
`Import jobs that 'touch' every product daily.`);
e(`Where do variant prices and stock belong?`,
`On the sellable leaf variant, because that is what is added to the cart and shipped.`,
`Size M and L can have different stock.`,
`What about 'from' prices?`,
`Base product price rows that never apply.`);
e(`Category vs classification category?`,
`A classification class is a special category inside a classification system that carries attribute assignments; normal categories organise browsing.`,
`'ClassTVs' assigns screenSize, resolution to all products in it.`,
`Can a product be in both?`,
`Mixing classification classes into navigation trees.`);
e(`How would you integrate a PIM?`,
`Define attribute ownership, import into Staged via Integration API/CPI with idempotent upserts, map PIM categories/classification, trigger approval and sync, and index.`,
`Akeneo exports JSON → CPI maps → InboundProduct OData → Staged → sync every 15 min.`,
`How do you handle deletes?`,
`Letting both PIM and Backoffice edit the same attribute.`);
e(`How do you schedule a product to go live?`,
`Set onlineDate/offlineDate, approval status, and ensure sync and indexing run before the date; CMS content uses time restrictions.`,
`Launch at 09:00: product synced at 08:00 with onlineDate 09:00; Solr filter on online dates.`,
`How does Solr respect dates?`,
`Relying on someone to click sync at 9am.`);
e(`Same TV in 5 countries, different text and prices`,
`One product with localized attributes, price rows per currency or price group, country-specific stock via warehouses per store, optional country catalogs for assortment differences.`,
`DE/AT share German text but different VAT and prices.`,
`When do you need country catalogs?`,
`Duplicating the product per country.`);
e(`Marketing must approve products before they go live`,
`Use approval status plus a workflow in Backoffice; only approved products sync/are shown; restrict who can approve.`,
`New products default to 'check'; marketing approves; nightly sync publishes.`,
`How to notify approvers?`,
`Allowing editors to approve their own changes.`);

/* ---------- m7 Pricing ---------- */
e(`How is a price resolved?`,
`The price service collects matching PriceRows by product/product group, user/user group, currency, unit, minimum quantity and date range, then picks the most specific; scale prices apply by quantity; net/gross depends on the store.`,
`GOLD customer, qty 12 → user-group-specific scale row wins over list price.`,
`What if two rows match equally?`,
`Assuming 'lowest price wins' automatically.`);
e(`How does the promotion engine work?`,
`Business rules are created in Backoffice, compiled to Drools rules and published into a rule module; during cart calculation the cart is converted into facts (RAOs), rules fire, and actions produce promotion results and discounts.`,
`'10% off orders over 200 EUR for GOLD' fires when cart total ≥ 200 and user in GOLD.`,
`What needs to happen after creating a rule?`,
`Forgetting to publish rules.`);
e(`Vouchers vs coupons?`,
`Legacy vouchers are separate objects with restrictions; in the rule-based engine, coupons are codes used as rule conditions, single or generated multi-codes with redemption limits.`,
`'SAVE10' single-code coupon; 'BF-XXXX' generated codes for influencers.`,
`How do redemption limits work?`,
`Mixing legacy vouchers with new rule engine without a plan.`);
e(`Why rule-engine promotions over legacy?`,
`Business users can build and change rules without code; richer conditions/actions, priorities and stacking; better performance through compiled rules.`,
`Marketing launches a new promotion type from a template in minutes.`,
`When do you still need code?`,
`Building custom promotion code for something templates already support.`);
e(`What decides which price row wins?`,
`Specificity of match on product and user dimensions, plus currency, unit, quantity and date validity; ties are data problems.`,
`Product+user group beats product group+user group.`,
`How do you debug price selection?`,
`Leaving overlapping rows from multiple imports.`);
e(`What is a RAO?`,
`Rule Aware Object: a lightweight fact representation of cart, entries, user and other data inserted into the rule engine session.`,
`CartRAO with total and entries; UserRAO with groups.`,
`How do you add a custom fact?`,
`Trying to use models directly in rules.`);
e(`Why don't new promotion rules apply?`,
`Not published, wrong website/rule group, date range or priority issues, conditions not met, exclusive group conflict, or the cart not recalculated.`,
`Rule published to the wrong promotion group for the site.`,
`How do you test rules?`,
`Checking only the rule definition, not publication status.`);
e(`Stackable vs exclusive promotions?`,
`Stackable rules can combine; rules in an exclusive group allow only one (highest priority) to apply.`,
`Free shipping stacks with 10% off; three Black Friday tiers are exclusive.`,
`How is order determined?`,
`Unintended stacking giving 40% discounts.`);
e(`How are coupons modelled in the rule engine?`,
`A coupon condition in the rule; single code coupons or multi-code coupons with code generation configuration; redemption limits per customer/total.`,
`Generate 10,000 codes for a campaign, each single-use.`,
`How do you prevent coupon abuse?`,
`Unlimited redemptions by accident.`);
e(`How do you handle US sales tax?`,
`Integrate a tax engine (Avalara/Vertex) via a tax strategy at checkout with ship-to address, product tax codes and exemptions; store the breakdown; handle timeouts with estimated tax and later reconciliation.`,
`Checkout calls tax service once per address change, not per entry.`,
`What about tax on returns?`,
`Hard-coding rates per state.`);
e(`Gross vs net store?`,
`Gross stores show prices including VAT (typical EU B2C); net stores show prices excluding tax with tax added later (US, B2B). Affects calculation and display.`,
`EU B2C storefront net=false; US storefront net=true.`,
`How does rounding differ?`,
`Mixing net and gross price rows in one store.`);
e(`B2B contract price plus 10% off orders over a threshold`,
`Contract price via price rows for the unit's price group or ERP pricing; a cart-total threshold rule for 10% with lower priority so it applies on contract prices.`,
`Contract 80 EUR × 15 = 1200 EUR → 10% → 1080 EUR.`,
`Stack with other promos?`,
`Applying the threshold before contract prices are resolved.`);
e(`Black Friday with limited redemptions`,
`Rule with start/end dates, coupon with per-customer and total redemption limits, exclusive group for tiers, publish early, load test calculation.`,
`10,000 total redemptions, 1 per customer.`,
`What happens at the limit?`,
`Publishing rules at peak time.`);

/* ---------- m8 Cart & checkout ---------- */
e(`How do you prevent duplicate payments?`,
`Idempotency keys per payment attempt, store PSP references before calling, check for accepted authorizations before retrying, dedupe webhooks, unique DB constraints.`,
`Retry after timeout looks up the existing authorization by key instead of re-charging.`,
`What if PSP times out?`,
`Retrying blindly on timeout.`);
e(`Payment succeeds but order creation fails?`,
`Retry order placement idempotently; if impossible, void/refund the authorization; reconciliation job finds payments without orders; alert.`,
`DB deadlock during order save → retry once → success.`,
`How long do you keep orphan auths?`,
`Leaving authorizations hanging until expiry.`);
e(`What happens on cart calculation?`,
`Resolve prices, discounts, promotions (rule engine), taxes, delivery and payment costs, totals; hooks can add custom steps.`,
`Changing delivery mode triggers recalculation of delivery cost and totals.`,
`Where do external calls belong?`,
`Calling slow external services on every calculation.`);
e(`Describe an idempotent placeOrder.`,
`Lock the cart, check for an existing order from that cart/key, create order and reserve stock in one transaction, mark cart converted, start process after commit, return the same order on retries.`,
`Double click → second request finds existing order and returns it.`,
`How do you lock across nodes?`,
`Relying only on UI disabling the button.`);
e(`How do you secure payment callbacks?`,
`Verify signature/HMAC, check source, match transaction reference and amount, process idempotently, respond quickly and process asynchronously.`,
`Reject callbacks with invalid signature; duplicates ignored by entry state.`,
`Replay attacks?`,
`Trusting callback payload amounts without checks.`);
e(`When is the cart recalculated?`,
`After any modification (entries, quantities, address, delivery mode, coupons, user change) and before checkout steps relying on totals; saved carts on restore.`,
`Login merges carts → recalculation applies customer prices.`,
`Is recalculation costly?`,
`Showing totals from a stale calculation.`);
e(`How do you merge carts on login?`,
`A merging strategy combines the anonymous cart into the customer's cart, handling duplicates and quantity limits, then recalculates.`,
`Anonymous cart with 2 items + saved cart with 1 → merged 3 lines.`,
`What if products are unavailable?`,
`Losing the anonymous cart on login.`);
e(`Where do you block an item from being added to cart?`,
`In an add-to-cart hook or strategy (server-side), plus validation before checkout; UI checks are only convenience.`,
`Age-restricted product blocked for users without verification.`,
`How do you return errors?`,
`Blocking only in the frontend.`);
e(`Authorization vs capture?`,
`Authorization reserves funds; capture transfers money, usually at shipment; captures can be partial; authorizations expire.`,
`Capture per consignment shipped.`,
`What about backorders?`,
`Capturing at order time for physical goods by default.`);
e(`How do you keep PCI scope small?`,
`Use PSP-hosted fields/redirects/tokenisation so card data never reaches your servers; never log payment data.`,
`OPF hosted fields → token only in Commerce.`,
`What SAQ level results?`,
`Accepting card numbers in your own forms.`);
e(`How do you handle 3-D Secure?`,
`The PSP may require a challenge; the storefront performs the redirect/iframe, then resumes authorization with the result; handle abandonment and timeouts.`,
`EU card triggers challenge → success → order placed.`,
`How do you test it?`,
`Assuming authorization always completes synchronously.`);
e(`What must happen in the place-order transaction?`,
`Validate cart, create order (copy entries, prices, promotions), reserve stock, mark cart converted; side effects start after commit.`,
`Email and ERP export are triggered by events after commit.`,
`What is outside the transaction?`,
`Calling PSP or ERP inside the transaction.`);
e(`How do you detect orphan payments?`,
`Reconcile PSP transaction reports against orders daily; flag authorizations/captures without orders; void or refund.`,
`Report lists 3 authorizations without orders → automated void.`,
`Who owns reconciliation?`,
`Discovering orphans only through customer complaints.`);
e(`Card authorized, then stock runs out`,
`Validate/reserve stock before authorization where possible; if lost after, offer alternatives or cancel and void the authorization; notify customer.`,
`Flash sale: reservation at checkout start prevents this.`,
`Backorder option?`,
`Capturing money for items that can't ship.`);
e(`Abandoned carts`,
`Cleanup cronjob removes old anonymous carts; saved carts kept; marketing events (consented) trigger reminder journeys with restore links.`,
`Emarsys reminder after 2 hours with secure cart link.`,
`Privacy considerations?`,
`Keeping millions of stale carts that slow queries.`);
