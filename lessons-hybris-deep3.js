/* Architect-level deep dives appended to m11..m15, x1, x6 */
(function () {
const {code,info,tip,warn,iv,table,ul,ol,flow,stack,seq,grid,plain,ex,deep}=L;

LS.m11 += `
${deep("Architect deep dive · OCC APIs, security & headless architecture")}
${plain("OCC is the front door for every app that is not Backoffice. Each request must prove who it is (OAuth token), say which shop it belongs to (base site), and ask only for the fields it needs. Good API design here decides how fast your storefront is and how safe your data is.")}
<h4>A. Building an OCC extension the modern way</h4>
${code(`
ant extgen -Dinput.template=yocc -Dinput.name=acmeocc -Dinput.package=com.acme.occ

@Controller
@RequestMapping(value = "/{baseSiteId}/users/{userId}/loyalty")
@ApiVersion("v2")                                   // plugs into /occ/v2 of commercewebservices
@Tag(name = "Loyalty")
public class LoyaltyController {
  @Resource private LoyaltyFacade loyaltyFacade;
  @Resource private DataMapper dataMapper;

  @Secured({ "ROLE_CUSTOMERGROUP", "ROLE_CUSTOMERMANAGERGROUP" })
  @GetMapping @ResponseBody
  public LoyaltyAccountWsDTO get(@PathVariable String userId,
                                 @RequestParam(defaultValue = FieldSetLevelHelper.DEFAULT_LEVEL) String fields) {
    return dataMapper.map(loyaltyFacade.getAccount(), LoyaltyAccountWsDTO.class, fields);
  }
}
`)}
${code(`
<!-- acmeocc-beans.xml : WsDTO -->
<bean class="com.acme.occ.dto.LoyaltyAccountWsDTO">
  <property name="balance" type="Integer"/><property name="tier" type="String"/>
</bean>
<!-- acmeocc-web-spring.xml : field set levels -->
<bean parent="fieldSetLevelMapping">
  <property name="dtoClass" value="com.acme.occ.dto.LoyaltyAccountWsDTO"/>
  <property name="levelMapping"><map>
    <entry key="BASIC" value="balance"/><entry key="DEFAULT" value="balance,tier"/><entry key="FULL" value="balance,tier"/>
  </map></property>
</bean>
`)}
<p>The <code>userMatchingFilter</code> resolves <code>current</code>/<code>anonymous</code>/ids and enforces that a customer can only access their own <code>userId</code>; customer-service agents (ASM) act on behalf via special roles. Always re-check ownership of carts/orders in the facade too (defence in depth).</p>
<h4>B. OAuth after the 2211-jdk21 framework update</h4>
${table(["Area","Before","2211-jdk21 line (per SAP Learning)"],[["Library","Spring Security OAuth (end of life)","Spring Authorization Server / Spring Security OAuth 2.0"],["Extensions","oauth2","authorizationserver, resourceserver, oauth2commons"],["Grant types","client_credentials, password (ROPC), implicit, auth code","Password (ROPC) and implicit removed → use Authorization Code (with PKCE for public clients); client_credentials for machine clients"],["Impact","Storefront login posted credentials to token endpoint","Login flow changes in storefront/mobile apps; integration clients revalidated"]])}
${code(`
INSERT_UPDATE OAuthClientDetails;clientId[unique=true];resourceIds;scope;authorizedGrantTypes;authorities;clientSecret;registeredRedirectUri
;mobile_app;hybris;basic,openid;authorization_code,refresh_token;ROLE_CLIENT;;https://app.acme.com/callback
;erp_integration;hybris;extended;client_credentials;ROLE_TRUSTED_CLIENT;<secret from vault>;
`)}
${warn("Exact client configuration fields can differ between releases (the new authorization server). Treat this as a shape, and confirm against your version's OAuth documentation.")}
<h4>C. API design rules for Commerce</h4>
${ul(["<b>Field sets</b> per use case: PLP needs code, name, price, image; PDP needs more. Smaller payloads = faster SSR and better CDN cache hit.","<b>Cacheability</b>: anonymous GETs (product, category, CMS pages) can be cached at CDN with short TTL; never cache user-specific responses publicly.","<b>Versioning</b>: additive changes in v2; breaking changes → new endpoint/version, deprecate with telemetry.","<b>Errors</b>: consistent error DTOs; never expose stack traces.","<b>Rate limiting / bot protection</b> at CDN/WAF; login and voucher endpoints especially.","<b>CORS</b>: allow only storefront origins (<code>corsfilter.*</code> properties)."])}
<h4>D. Headless architecture with SSR</h4>
${flow(["Browser","CDN (cache HTML + static + anonymous OCC)","SSR Node server (Composable Storefront / Next.js)","OCC api aspect","Commerce services + Solr"],5,"Request path for a headless storefront")}
${table(["Concern","Approach"],[["SEO","SSR or prerender for PLP/PDP/content; canonical URLs; sitemaps from Commerce"],["Performance","CDN caching, SSR timeouts with fallback to CSR, lazy-loaded modules, image CDN"],["Personalisation","Keep HTML cacheable; personalise client-side after load"],["Preview/SmartEdit","Composable Storefront supports SmartEdit; third-party frontends need extra integration work"],["Ownership","Front-end team releases independently; API contracts tested"]])}
<h4>E. Integration resilience in code</h4>
${code(`
// Resilience4j-style wrapper around an ERP availability call
CircuitBreaker cb = CircuitBreaker.ofDefaults("erpAtp");
Retry retry = Retry.of("erpAtp", RetryConfig.custom().maxAttempts(2).waitDuration(Duration.ofMillis(200)).build());
Supplier<Atp> call = Retry.decorateSupplier(retry, CircuitBreaker.decorateSupplier(cb, () -> erpClient.atp(sku, qty)));
Atp atp = Try.ofSupplier(call).recover(ex -> Atp.fromCachedStock(sku)).get();   // fallback to cached stock
`)}
${ex("Designing an integration contract with a marketplace", `<ol><li>Separate OAuth client with only the scopes needed (catalog read, order create).</li><li>Dedicated endpoints/field sets; throttling at gateway; IP allow-list.</li><li>Orders from marketplace carry an external id → idempotent create.</li><li>Status/stock pushed via webhooks or events, not polled every second.</li><li>Contract tests run in CI; sandbox environment for the partner.</li></ol>`)}
${iv("'Why is our OCC API slow on PDP?' — FULL field set, populators pulling stock/price from ERP, no CDN caching for anonymous calls, N+1 in populators, SSR calling several endpoints sequentially. Fix list with expected impact.")}
`;

LS.m12 += `
${deep("Architect deep dive · Backoffice, WCMS, SmartEdit & personalisation")}
${plain("Backoffice is the staff app; SmartEdit is the marketing team's page editor. Developers build the building blocks (types, components, editors); business users assemble them. Good design here means business can work without tickets to IT.")}
<h4>A. Backoffice customisation ladder</h4>
${table(["Need","Mechanism","Effort"],[["Show/hide/reorder fields","cockpit-config editor-area/list-view","XML"],["Different view per role","<code>principal=</code> on context","XML"],["Custom search","advanced-search context","XML"],["Button doing work","Custom action (Java + definition)","Small extension"],["Guided creation","Wizard (ConfigurableFlow)","XML + handlers"],["Completely new screen","Custom widget (definition.xml, .zul, controller)","Larger"],["Approval","Workflow templates","Data + config"]])}
${code(`
<!-- Role-specific editor: catalog managers see pricing tab, editors do not -->
<context type="Product" component="editor-area" principal="catalogmanagergroup" merge-by="principal">
  <editorArea:editorArea><editorArea:tab name="tab.acme.pricing" position="2">
    <editorArea:section name="sec.prices"><editorArea:attribute qualifier="europe1Prices"/></editorArea:section>
  </editorArea:tab></editorArea:editorArea>
</context>
`)}
${code(`
// A Backoffice action
public class RecalculateLoyaltyAction implements CockpitAction<CustomerModel, Object> {
  @Resource private LoyaltyService loyaltyService;
  @Override public ActionResult<Object> perform(ActionContext<CustomerModel> ctx) {
    loyaltyService.recalculate(ctx.getData());
    return new ActionResult<>(ActionResult.SUCCESS);
  }
  @Override public boolean canPerform(ActionContext<CustomerModel> ctx) { return ctx.getData() != null; }
}
`)}
<h4>B. CMS model in detail</h4>
${stack(["CMSSite|URL patterns, default language, start page, content catalogs","ContentCatalog (Staged / Online)|pages, slots, components, navigation nodes","PageTemplate|layout + allowed slot names (ContentSlotName with valid component types)","AbstractPage (ContentPage, ProductPage, CategoryPage)|pages bound to templates; product/category pages resolved by restrictions","ContentSlot|ordered list of components; shared on template or page-specific","AbstractCMSComponent|Banner, Paragraph, ProductCarousel, Flex, custom","Restrictions|time, user group, catalog/category, product, combined (AND/OR)"],"WCMS building blocks")}
${ex("Category-specific landing page", `<p>Create a CategoryPage with a <code>CMSCategoryRestriction</code> for category 'cameras'. When the storefront resolves the page for that category, the restricted page wins over the default category page. Add a <code>CMSTimeRestriction</code> to a banner for a campaign window. All edits in Staged, then synchronise the content catalog (or use page-level sync from SmartEdit).</p>`)}
<h4>C. Personalisation</h4>
${ul(["<b>Segments</b>: groups of customers (from rules, CDP/CDC data, ISS profiles).","<b>Customisations</b> with <b>variations</b>: per segment, swap components or actions (e.g. different hero banner, promotion).","<b>Triggers</b>: segment/expression rules decide which variation applies.","Keep HTML cacheable: personalised slots can be fetched client-side; mind CDN caching for anonymous users."])}
<h4>D. Multi-site content governance</h4>
${table(["Question","Recommendation"],[["Global vs local content?","Content catalog hierarchy: global catalog shared, local catalogs override/extend"],["Who publishes?","Workflow with approval for regulated content; sync rights per role"],["Component sprawl?","Small library of flexible components with design system; avoid one-off components"],["Composable Storefront?","Map CMS typeCodes to Angular components; keep CMS structure stable as an API contract"]])}
<h4>E. CX AI Toolkit in Backoffice (newer)</h4>
<p>SAP's CX AI Toolkit (Joule-powered) adds generative features in the business tools, e.g. product description generation from attributes with tone/length options, bulk mode, translation. It is licensed separately (Joule/AI units per SAP pages) — check availability for your contract. Architecturally: generated text should go to Staged, pass approval, then sync, like any other content.</p>
${iv("'Marketing complains Backoffice is too complex.' — role-based editor configs, saved searches, wizards for common tasks, workflow inbox, fewer fields per role, training; measure task time before/after.")}
`;

LS.m13 += `
${deep("Architect deep dive · CCv2 build, deploy & environment strategy")}
${plain("In SAP Commerce Cloud you don't manage servers. You hand SAP a Git repository with a manifest describing your build; SAP builds container images and runs them in Kubernetes in your environments. Your job is to make builds reproducible, deployments safe, and configuration correct per environment.")}
<h4>A. Repository layout for CCv2</h4>
${code(`
repo/
  core-customize/
    manifest.json                 <- build + aspects + properties
    hybris/bin/custom/...         <- your extensions
    hybris/config/localextensions.xml, local-*.properties
    solr/server/solr/configsets/default/conf/...   <- Solr customisation (if any)
  js-storefront/
    manifest.json                 <- composable storefront apps (name, path, SSR)
    acmestore/                    <- Angular app
`)}
${code(`
// js-storefront/manifest.json (shape)
{ "applications": [ { "name": "acmestore", "path": "acmestore", "ssr": { "enabled": true, "path": "dist/acmestore/server/main.js" }, "csr": { "webroot": "dist/acmestore/browser/" } } ],
  "nodeVersion": "22" }
`)}
${tip("Node and Angular versions must match what the composable storefront release supports (SAP Learning states Angular 19 + Node.js 22 for current updates). Check before upgrading.")}
<h4>B. Environments and promotion</h4>
${flow(["Feature branch build (dev)","Merge → build on develop","Deploy d1 (dev) with data update","Automated API/UI tests","Deploy s1 (staging) with prod-like data","UAT + performance test","Deploy p1 (production) in window","Smoke test + monitoring"],4)}
${table(["Deployment option","Use"],[["Rolling update","Default for prod; requires backward-compatible type changes"],["Recreate","When incompatible changes need all old pods stopped (downtime)"],["Data migration: none","Code-only changes"],["Data migration: update (migrate data)","Type system changes, essential/project data"],["Initialize","Only for fresh dev environments — wipes data"]])}
<h4>C. Cloud Portal capabilities you should know</h4>
${grid(["Builds|from branch/tag, logs","Deployments|mode, data migration, history","Endpoints|URLs per aspect, IP filter sets, redirects","Certificates|custom domains TLS","Service properties|per environment & service","Hot folders|cloud blob upload paths","Backups / restore|database & media","Monitoring|Dynatrace (CX Observability), logs (CLS)","Scheduled activities|e.g. maintenance tasks"],3,"Cloud Portal areas (names may vary by release)")}
<h4>D. Configuration strategy</h4>
${table(["Kind","Where"],[["Same everywhere","Extension project.properties"],["Differs per aspect","manifest.json aspects[].properties"],["Differs per environment","Cloud Portal service/environment properties"],["Secrets","Cloud Portal (never in Git)"],["Feature flags","Properties or data-driven toggles with defaults off"]])}
<h4>E. Zero-downtime rules (rolling update)</h4>
${ol(["Old and new code run against the same database during rollout → schema changes must work for both.","Add attributes first (optional), deploy code that uses them later.","Never rename/remove in the same release as introducing replacement.","Make ImpEx in update idempotent; long migrations as background jobs, not in the deployment.","Sessions: design for pods restarting (stateless storefront/SSR, sticky sessions only where needed)."])}
${ex("Release with a new mandatory attribute and new Solr property", `<p>Release N: add optional attribute + value provider + Solr indexed property; deploy with 'migrate data'; full index runs after deploy (scheduled). Release N+1: switch storefront to use the new field; validation makes it required for new products. Rollback of N+1 is code-only and safe.</p>`)}
<h4>F. Local development parity</h4>
${ul(["Same SAP version zip locally as in manifest (<code>commerceSuiteVersion</code>).","Same localextensions.xml; HSQLDB or local DB container; local Solr via the shipped solr server.","Run the composable storefront locally against a dev environment's OCC (CORS configured)."])}
${iv("'Production deployment failed half way.' — CCv2 rolling update keeps old pods if new ones are unhealthy; check build/deploy logs, readiness of new pods, platform-update logs (type system migration), rollback by redeploying previous build (data changes must be backward compatible).")}
`;

LS.m14 += `
${deep("Architect deep dive · Security, performance, observability & operations")}
${plain("Production readiness means: only the right people can do things (security), the shop stays fast at peak (performance), you can see what's happening (observability), and you can fix things quickly when they break (operations). Architects design these in from day one.")}
<h4>A. Security architecture checklist</h4>
${table(["Layer","Controls"],[["Edge","WAF, bot management, rate limits, TLS, IP allow-lists for HAC/Backoffice"],["Identity","OAuth2 (Authorization Code + PKCE for apps), SSO via SAP Cloud Identity / CDC for customers, MFA for staff"],["Application","Input validation, output encoding, CSRF (note Spring 6 CSRF handling changes after the framework update), least-privilege roles, ownership checks on every user resource"],["Data","Encrypted attributes for sensitive fields, PII minimisation, retention & deletion, consent"],["Ops","Secrets in Cloud Portal, no PII/secrets in logs, audit of Backoffice/HAC actions, dependency patching"]])}
${ex("POST requests return 405 after upgrading to the JDK 21 line", `<p>SAP knowledge base articles describe POST calls failing after the Spring 6 upgrade, linked to changed CSRF token handling. Lesson for architects: framework updates change security defaults; regression-test every form and every integration POST, and read the KBAs for your target release before go-live.</p>`)}
<h4>B. GDPR and data privacy features</h4>
${ul(["Consent templates and consents per customer; integrate with CDC if used.","Personal data export (customer data report) and erasure/anonymisation while keeping orders for legal retention.","Data retention framework: rules/jobs to delete or anonymise data after retention periods (carts, logs, inactive customers).","Never copy production PII to lower environments without masking."])}
<h4>C. Performance: capacity planning worked example</h4>
${ex("Peak sale sizing", `${table(["Input","Value"],[["Peak visitors/hour","300,000"],["Pages per visit","8"],["Requests to OCC per page (after CDN)","~4"],["Cache hit at CDN","60%"],["Origin OCC requests/sec","300,000 × 8 × 4 × 0.4 / 3600 ≈ 1,070 rps"],["Measured capacity per api pod (load test)","~120 rps at p95 &lt; 400 ms"],["Pods needed","1,070 / 120 ≈ 9 → plan 12 for headroom"],["Orders/min at 3% conversion","300,000 × 0.03 / 60 = 150 orders/min"]])}<p>Then validate the DB (order writes, stock rows), Solr QPS, PSP and ERP limits — the slowest dependency defines real capacity.</p>`)}
<h4>D. Observability stack on CCv2</h4>
${table(["Signal","Tool","What to watch"],[["Traces/APM","SAP CX Observability (Dynatrace)","Slow transactions, DB calls per request, external call latency"],["Logs","Cloud Logging System (Kibana/OpenSearch style UI)","Errors by type, correlation ids, integration failures"],["Metrics","Dynatrace / Cloud Portal","CPU, memory, GC, pod restarts, response times"],["Business","Custom dashboards","Orders/min, payment failures, cart abandonment, search zero-results"]])}
${code(`
// Correlation id filter: every log line and outbound call carries the same id
public class CorrelationIdFilter extends OncePerRequestFilter {
  protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain) throws IOException, ServletException {
    String id = Optional.ofNullable(req.getHeader("X-Request-Id")).orElse(UUID.randomUUID().toString());
    MDC.put("correlationId", id); res.setHeader("X-Request-Id", id);
    try { chain.doFilter(req, res); } finally { MDC.remove("correlationId"); }
  }
}
`)}
<h4>E. Runbooks and SLOs</h4>
${table(["SLO","Target","Alert"],[["Checkout success rate","≥ 98% of attempts","&lt; 95% for 5 min"],["PDP p95 latency","&lt; 800 ms","&gt; 1.5 s for 10 min"],["Order export to ERP","95% within 5 min","Backlog &gt; 500 or age &gt; 30 min"],["Search zero-result rate","&lt; 5%","&gt; 10% (index broken?)"]])}
${ul(["Each alert has an owner and a runbook: symptoms, dashboards, first checks, mitigation (scale, disable feature flag, pause job, rollback), escalation.","Run game days: kill a pod during checkout, block ERP, slow Solr — verify the system degrades gracefully."])}
<h4>F. Testing strategy for a Commerce programme</h4>
${table(["Layer","Tools","Owner"],[["Unit","JUnit/Mockito (@UnitTest)","Developers, every PR"],["Integration","ServicelayerTest, ImpEx fixtures","Developers, nightly"],["API contract","REST Assured/Postman, OpenAPI diff","API team, PR"],["E2E","Cypress/Playwright on storefront","QA, nightly + pre-release"],["Performance","JMeter/Gatling with prod-like data","Perf team, each major release"],["Security","DAST/SAST, dependency scan, pen test","Security, quarterly + major release"],["Upgrade regression","Automated suite + business checklists","Whole team, every update release"]])}
${iv("Senior answer to 'How do you keep a Commerce platform healthy?': SLOs + dashboards + alerts with runbooks, capacity tests before peaks, continuous update releases with automated regression, security patch cadence, and post-mortems that produce backlog items.")}
`;

LS.m15 += `
${deep("Architect deep dive · Solution architecture practice")}
${plain("An architect turns business goals into a design that teams can build and run: which systems do what, how data flows, what happens when things fail, how fast and safe it must be, and what it costs. You write it down, defend it, and keep it current.")}
<h4>A. Solution architecture document (template)</h4>
${ol(["Context & goals (business KPIs, scope, out of scope)","Stakeholders & constraints (budget, dates, compliance, existing contracts)","Capability map (what the business needs)","System landscape (C4 level 1-2) and system-of-record table","Key flows with sequence diagrams (browse, search, checkout, order, returns, B2B approval)","Data model highlights (new types, catalogs, ownership)","Integration catalogue (interface, pattern, volume, SLA, error handling)","Non-functional requirements (performance, availability, security, privacy, accessibility, SEO)","Deployment & environments (CCv2, CDN, regions)","Risks, assumptions, decisions (ADRs)","Roadmap & phasing; team topology"])}
<h4>B. NFR table with real numbers</h4>
${table(["NFR","Example target"],[["Availability","99.9% storefront monthly; checkout 99.95%"],["Latency","PLP p95 &lt; 1 s; add-to-cart p95 &lt; 500 ms"],["Throughput","1,000 OCC rps; 200 orders/min peak"],["Data freshness","Price change visible ≤ 15 min; stock ≤ 5 min"],["RPO / RTO","15 min / 2 h"],["Security","OWASP ASVS L2, PCI SAQ-A scope"],["Accessibility","WCAG 2.1 AA"],["Scalability","2× Black Friday peak without code change"]])}
<h4>C. Architecture Decision Record example</h4>
${code(`
ADR-007: Real-time vs replicated B2B pricing
Status: Accepted (2026-03-02)
Context: 4,000 customers, 120k products, contract prices in S/4 conditions, change daily.
Decision: Replicate list prices + price groups into Commerce for browse (Solr); call S/4 pricing
          synchronously for cart/checkout with 800 ms timeout, cache per (customer, product) 15 min.
Consequences: + fast browse, exact checkout prices; - S/4 load at peak (mitigate with cache),
          - price difference browse vs cart possible (show "your price in cart" message).
Alternatives: full real-time (too slow on PLP); full replication (millions of rows, sync lag).
`)}
<h4>D. Reference architectures</h4>
${table(["Scenario","Key building blocks"],[["Global B2C fashion","Composable Storefront + SSR + CDN, multi-site, Solr per site, ISS recommendations, OPF payments, CDC identity, Emarsys marketing, OMSA ship-from-store"],["B2B manufacturer","S/4HANA integration (customers, pricing, ATP, orders, invoices), B2B units/approvals, PunchOut, CPQ for configurables, SAP Cloud Identity SSO"],["B2B2C / marketplace","Seller onboarding, offers, split orders, commissions (marketplace partner solution), PIM"],["Retail omnichannel","OPPS for store+online promotions, click & collect, endless aisle, order management services"]])}
<h4>E. Migration: on-premise to CCv2 / Accelerator to Composable</h4>
${flow(["Assess: version gap, custom code, integrations, data volume","Upgrade to supported release first","Remove deprecated extensions / Jalo usage","Externalise config & secrets","Rebuild integrations to cloud patterns (no file shares; hot folders/APIs)","Data migration rehearsal (sizes, timings)","Performance test on CCv2","Cutover plan (freeze, delta sync, DNS, rollback)"],4,"Migration phases")}
<h4>F. Estimation and risk</h4>
${ul(["Estimate by capability with complexity (S/M/L) and integration count; add 20-30% for unknown integrations.","Top risks: ERP readiness, data quality, payment certification, performance at peak, upgrade drift, team skills.","Spike the riskiest integration in sprint 1."])}
<h4>G. Architect interview drills (answer in 5 minutes each)</h4>
${ol(["Design omnichannel inventory with buy-online-pickup-in-store for 400 stores.","Migrate a 2019 on-prem Commerce with 60 custom extensions to CCv2 2211-jdk21.","Integrate S/4HANA, CDC, Emarsys and OPF payments: draw flows and system of record.","Peak readiness plan for a 10× flash sale.","Split a monolith: what would you move to BTP/Kyma and why?","Multi-region compliance (EU data residency) for a global brand."])}
`;

LS.x1 += `
${deep("Architect deep dive · Search (Solr & adaptive search) and data loading")}
${plain("Search is a separate copy of your product data, reshaped for fast lookups. Indexing builds that copy; queries read only the copy. The copy is always slightly behind the database, so you design how fresh it must be and how to keep it consistent.")}
<h4>A. Solr in current releases</h4>
<p>Per SAP Learning's technology update, Solr was updated to <b>9.8</b> and Solr 9.5 is no longer in the Commerce zip. Upgrades between Solr major versions can require config set changes (schema, solrconfig) and a full reindex. On CCv2, Solr is managed; you ship customisations in <code>solr/server/solr/configsets</code>.</p>
<h4>B. Index configuration example</h4>
${code(`
INSERT_UPDATE SolrIndexedProperty;solrIndexedType(identifier)[unique=true];name[unique=true];type(code);multiValue;facet;facetType(code);sortableType(code);fieldValueProvider;priority;ftsPhraseQuery;ftsPhraseQueryBoost
;$solrIndexedType;warrantyEligible;boolean;false;true;Refine;;;
;$solrIndexedType;energyClass;string;false;true;MultiSelectOr;;;
;$solrIndexedType;name;text;false;false;;;;100;true;90
`)}
${code(`
public class LoyaltyTierVisibilityProvider extends AbstractPropertyFieldValueProvider implements FieldValueProvider {
  @Override
  public Collection<FieldValue> getFieldValues(IndexConfig cfg, IndexedProperty prop, Object model) {
    ProductModel p = (ProductModel) model;
    return fieldNameProvider.getFieldNames(prop, null).stream()
        .map(f -> new FieldValue(f, visibleTiers(p))).collect(Collectors.toList());   // no DB calls per product ideally
  }
}
`)}
<h4>C. Adaptive search (merchandising)</h4>
${ul(["Search profiles per category/site/user segment with <b>boost rules</b> (e.g. boost brand X), <b>promoted items</b>, <b>excluded items</b>, facet ordering.","Business users manage them in Backoffice; previews before publishing.","Combine with ISS merchandising carousels for recommendations (Part N)."])}
<h4>D. Indexing strategy</h4>
${table(["Operation","Trigger","Notes"],[["Full","Nightly / after big imports","Builds new index and swaps; can take long for big catalogs"],["Update","Every few minutes","Indexer query selects items changed since last index time"],["Delete","After product removal/offline","Keep stale docs out"],["Partial update","For volatile fields (stock, price)","Update only some fields where supported"]])}
${ex("Price changed but search shows old price for an hour", `Update index query only looked at <code>Product.modifiedtime</code>, but price rows changed (PriceRow modifiedtime). Fix: indexer query joins price rows changed since last run, or the ERP price import touches the product, or prices are served live in PLP via a lightweight API.`)}
<h4>E. ImpEx power features</h4>
${code(`
# Update every matching row (batch mode) - e.g. disable all products of a brand
UPDATE Product[batchmode=true];brand(code)[unique=true];approvalStatus(code)
;ACME-OLD;unapproved

# Media import from files packaged in a zip or URL
INSERT_UPDATE Media;code[unique=true];mime;$catalogVersion;@media[translator=de.hybris.platform.impex.jalo.media.MediaDataTranslator]
;img-tv-55;image/jpeg;;file:images/tv55.jpg

# Conditional / scripting (use sparingly)
#% impex.enableCodeExecution(true);
`)}
${ul(["Import big files with distributed ImpEx (parallel processing across nodes) where available.","Keep ImpEx idempotent; version files by release; review unique keys (they decide create vs update).","For integrations prefer Integration API or hot folders over ad-hoc ImpEx."])}
${iv("'Search is slow at peak.' — Solr QPS and CPU, cache warmup after full index swap, heavy facets (many unique values), wildcard queries, too many boosts, missing filter caching, OCC calling search with FULL fields.")}
`;

LS.x6 += `
${deep("Architect deep dive · Background processing, events, cluster & hot folders")}
${plain("Anything that should not make the customer wait — imports, emails, exports, cleanups, order steps — runs in the background. The platform gives you three tools: cronjobs (scheduled bulk work), the process engine (step-by-step workflows per item), and events (react when something happens). The trick is choosing the right one and making it safe to retry.")}
<h4>A. Choosing the mechanism</h4>
${table(["Need","Use","Example"],[["Do X every night for many items","CronJob","Expire loyalty points, cart cleanup, feed export"],["Multi-step workflow per item with waits","Process engine","Order fulfilment, return approval, B2B approval"],["React to something immediately","Event + listener (async if heavy)","Send to Kafka after order placed"],["Process incoming files","Hot folder (Spring Integration)","Price CSV from ERP"],["Send data out on change","Outbound sync / webhooks (Integration API)","Customer changes to CRM"]])}
<h4>B. Robust cronjob template</h4>
${code(`
public class ExpirePointsJob extends AbstractJobPerformable<CronJobModel> {
  @Override public boolean isAbortable() { return true; }
  @Override public PerformResult perform(CronJobModel cj) {
    int processed = 0;
    for (List<PK> page : pager.pagesOfExpiredTransactions(1000)) {
      if (clearAbortRequestedIfNeeded(cj)) return new PerformResult(CronJobResult.ERROR, CronJobStatus.ABORTED);
      try { expireService.expire(page); processed += page.size(); }          // idempotent per transaction code
      catch (Exception e) { LOG.error("page failed, continuing", e); }           // isolate failures
    }
    LOG.info("expired {}", processed);
    return new PerformResult(CronJobResult.SUCCESS, CronJobStatus.FINISHED);
  }
}
`)}
${code(`
INSERT_UPDATE CronJob;code[unique=true];job(code);nodeGroup;sessionUser(uid);sessionLanguage(isocode);logToDatabase;logLevelDatabase(code)
;expirePointsCronJob;expirePointsJob;backgroundProcessing;admin;en;true;WARN
`)}
<h4>C. Process engine reliability</h4>
${ul(["Actions can be retried (<code>RetryLaterException</code> with delay) for transient failures such as ERP down.","Keep actions short and idempotent; long waits are <code>wait</code> nodes, not sleeping threads.","Monitor processes stuck in WAITING beyond SLA; build a Backoffice view/report.","Version process definitions carefully: running instances follow the definition they started with (plan migrations)."])}
${code(`
public class ExportOrderAction extends AbstractSimpleDecisionAction<OrderProcessModel> {
  @Override public Transition executeAction(OrderProcessModel p) throws RetryLaterException {
    try { erpExporter.export(p.getOrder()); return Transition.OK; }            // exporter is idempotent (order code)
    catch (ErpUnavailableException e) {
      RetryLaterException r = new RetryLaterException("ERP down"); r.setDelay(60_000); throw r;
    }
  }
}
`)}
<h4>D. Events across the cluster</h4>
${table(["Event style","Behaviour","Use"],[["Synchronous (default)","Listener runs in publisher thread","Fast in-memory reactions"],["Async (cluster-aware / async listener config)","Delivered via cluster messaging/queues","Heavy work, other nodes"],["TransactionAwareEvent","Published after commit","Never act on data that might roll back"]])}
<h4>E. Search restrictions & session views</h4>
${code(`
INSERT_UPDATE SearchRestriction;code[unique=true];name[lang=en];principal(uid);restrictedType(code);active;generate;query
;b2b_unit_orders;Unit orders only;b2bcustomergroup;Order;true;true;"{unit} IN (?session.branch)"
`)}
${code(`
// Run a block as admin without restrictions (keep tiny and audited)
sessionService.executeInLocalView(new SessionExecutionBody() {
  @Override public Object execute() {
    searchRestrictionService.disableSearchRestrictions();
    return orderDao.findByCode(code);
  }
}, userService.getAdminUser());
`)}
<h4>F. Hot folders and cloud hot folders</h4>
${flow(["File arrives (SFTP / Azure Blob on CCv2)","Channel by file-name pattern","Header setup (catalog, site)","Converter: CSV → ImpEx","ImpEx import","Archive / error folder"],3,"Hot folder pipeline (Spring Integration)")}
<p>On CCv2, <b>Cloud Hot Folders</b> read from blob storage. SAP published updated cloud hot folder extensions (newer Azure SDK) in 2025 with a deadline before the old SDK is removed — check KBA 2817992 for your version.</p>
${iv("'Your nightly import overlaps with the morning peak.' — split into delta imports, move to backgroundProcessing nodes, batch commits, avoid invalidating storefront caches with mass touches, monitor duration trend, alert before overlap.")}
`;
})();
