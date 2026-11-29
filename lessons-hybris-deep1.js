/* Architect-level deep dives appended to m1..m5 */
(function () {
const {code,info,tip,warn,iv,table,ul,ol,flow,stack,seq,grid,plain,ex,deep}=L;

LS.m1 += `
${deep("Architect deep dive · Architecture & internals")}
${plain("Think of SAP Commerce as a big Java web application made of plug-in folders (extensions). One shared database holds everything, one shared set of Spring beans holds all the logic, and several web apps (storefront, API, Backoffice, HAC) are just different doors into the same house. Many copies of the app (nodes) run side by side on the same database and tell each other when cached data changes.")}
<h4>A. The runtime: tenant, cluster, nodes, aspects</h4>
${stack(["Load balancer / CDN|routes by host and path (storefront, /occ, /backoffice, /hac)","Node 1 (api aspect)|Tomcat + platform + webapps: commercewebservices","Node 2 (accstorefront aspect)|storefront webapp (Accelerator) if used","Node 3 (backoffice aspect)|Backoffice, HAC","Node 4 (backgroundProcessing)|cronjobs, task engine, process engine, hot folders","Shared|one DB schema, Solr cluster, media storage (blob), cluster messaging"],"One logical system, many specialised nodes")}
<ul>
<li><b>Tenant</b>: an isolated set of data and configuration. Practically always the single <code>master</code> tenant (plus <code>junit</code> tenant for tests).</li>
<li><b>Cluster</b>: every node has a <code>cluster.id</code>. When node 1 saves a product, it broadcasts an <b>invalidation message</b> so other nodes drop the cached copy. On CCv2 this is configured for you; on-premise you configure cluster broadcast (JGroups).</li>
<li><b>Node groups</b>: <code>cluster.node.groups=backgroundProcessing,integration</code> lets you pin cronjobs and process tasks to specific nodes. On CCv2 the <b>aspect</b> decides which node group a pod belongs to.</li>
<li><b>Task engine</b>: a polling scheduler that executes <code>TaskModel</code> rows (used by the process engine and cronjob triggers). Disable it on customer-facing nodes so heavy jobs never slow checkout.</li></ul>
${ex("Why did a cronjob run on the storefront node and slow checkout?", `<p>Symptom: CPU spikes on api pods at 02:00. Root cause: the CronJob had no <code>nodeGroup</code>, and the task engine was enabled on every aspect, so any node could pick the job. Fix: set <code>nodeGroup=backgroundProcessing</code> on the CronJob (ImpEx), keep the task engine disabled on api/storefront aspects via aspect properties in manifest.json, and add an alert when jobs run outside the expected group.</p>`)}
<h4>B. The request pipeline in detail</h4>
<p>Every web request passes a <b>filter chain</b> before reaching a controller. The filters prepare the <b>session context</b> that all services rely on.</p>
${flow(["Tomcat thread","Platform filters: tenant activation, session, request logging","Site resolution (storefront: CMSSite URL patterns; OCC: baseSiteMatchingFilter)","User / cart resolution (OCC: userMatchingFilter, cartMatchingFilter)","Spring Security: OAuth2 token or login session","Locale: language + currency into session","Controller → facade → service","View/JSON rendering, response"],4,"What happens before your controller code runs")}
<ul>
<li>The <b>session</b> (<code>SessionService</code>, historically <code>JaloSession</code>) holds the current user, language, currency, base site, base store and <b>session catalog versions</b>. Services read these implicitly: <code>productService.getProductForCode(code)</code> searches only in the session catalog versions.</li>
<li>That is why the same call returns different results in a cronjob (no storefront session, catalog versions not set) and in a web request.</li></ul>
${ex("Product found in storefront but 'UnknownIdentifierException' in a cronjob", code(`
// Wrong: relies on session catalog versions that a cronjob does not have
ProductModel p = productService.getProductForCode("SKU-1001");

// Right: be explicit
CatalogVersionModel online = catalogVersionService.getCatalogVersion("electronicsProductCatalog", "Online");
ProductModel p = productService.getProductForCode(online, "SKU-1001");

// Or set the session context deliberately inside the job
catalogVersionService.setSessionCatalogVersion("electronicsProductCatalog", "Online");
`))}
<h4>C. Layer responsibilities with examples</h4>
${table(["Layer","Good example","Smell"],[["Controller","Validate request, call <code>warrantyFacade.addWarranty(entry, code)</code>, map DTO","FlexibleSearch in a controller; business rules in JSP/Angular"],["Facade","Orchestrate several services, convert models to <code>WarrantyData</code>","Returning <code>ProductModel</code> to a controller (leaks persistence, lazy loading in views)"],["Service","<code>DefaultWarrantyService.attach(entry, plan)</code> validates eligibility, saves","Calling HTTP endpoints inside a DB transaction"],["DAO","<code>findPlansForProduct(product)</code> one query, paged","Loops calling <code>modelService.get</code> per PK (N+1)"],["Strategy / hook","<code>WarrantyEligibilityStrategy</code> swappable per site","Giant <code>if (site == ...)</code> chains"]])}
<h4>D. Recommended custom extension layout for a large programme</h4>
${grid(["mycore|types, services, DAOs, strategies","myfacades|DTOs, populators, facades","myocc|OCC controllers (yocc template)","mybackoffice|cockpit config, widgets","myintegration-erp|ERP adapters, Integration API objects","myinitialdata|essential + sample data, ImpEx","mystorefront|Accelerator only (legacy)","mytest|test utilities, fixtures","myfulfilmentprocess|process XML + actions"],3,"Split by responsibility; dependencies flow one way")}
${ul(["Dependencies always point downward: occ → facades → core. Integration extensions depend on core, never the reverse (use events or interfaces).","One extension per external system keeps blast radius small and lets you disable an integration by removing one line.","Keep <b>data</b> (ImpEx) separate from <b>code</b> so you can reload data without redeploying logic."])}
<h4>E. Architect decisions you must be able to defend</h4>
${table(["Decision","Option A","Option B","How to choose"],[["Storefront","Composable Storefront (Angular, SAP-supported)","Third-party headless (Next.js/Alokai)","Team skills, SEO/SSR needs, CMS/SmartEdit dependence, upgrade ownership"],["Logic placement","Inside Commerce (extension)","Side-by-side on BTP/Kyma or microservice","Needs transaction with cart/order? keep inside. Independent scaling/release? move out"],["Data ownership","Commerce masters (e.g. content, promotions)","ERP/PIM masters (product, price, stock)","One system of record per datum; replicate the rest"],["Sync vs async","Real-time call (price/stock)","Replicated data / events","Freshness requirement vs latency and coupling"]])}
<h4>F. Anti-patterns that fail architect interviews</h4>
${ul(["Copying core classes into custom extensions to change one line (upgrade nightmare). Use bean aliases, strategies, hooks, populators.","Business logic in Groovy scripts or ImpEx BeanShell in production.","Using FlexibleSearch for storefront listing pages instead of Solr.","Calling ERP synchronously in add-to-cart without a timeout or fallback.","Running heavy jobs on customer-facing nodes.","Storing secrets in <code>local.properties</code> committed to Git."])}
${iv("'Explain SAP Commerce architecture in 3 minutes' — Layers (web → facade → service → DAO → type system), deployment (aspects/nodes sharing DB, Solr, blob, cluster invalidation), extension model (customise via beans/strategies/hooks), integration boundaries (OCC in, Integration API/events out), and one trade-off you made in a project.")}
`;

LS.m2 += `
${deep("Architect deep dive · Extensions, build, configuration & data")}
${plain("An extension is a Lego brick with a label (extensioninfo.xml) saying which other bricks it needs. localextensions.xml is the list of bricks you put on the table. Ant reads both, builds them in the right order, and generates Java classes from your XML. Properties are layered: defaults from SAP, then your extension, then your environment.")}
<h4>A. Generating extensions</h4>
${code(`
cd hybris/bin/platform && . ./setantenv.sh
ant extgen -Dinput.template=yempty -Dinput.name=mycore -Dinput.package=com.acme.core
ant extgen -Dinput.template=yocc   -Dinput.name=myocc  -Dinput.package=com.acme.occ   # OCC extension
ant extgen -Dinput.template=ybackoffice -Dinput.name=mybackoffice -Dinput.package=com.acme.backoffice
ant modulegen -Dinput.module=accelerator -Dinput.name=acme -Dinput.package=com.acme      # whole accelerator module set
`)}
<p>After generating, add the extension to <code>localextensions.xml</code>, run <code>ant clean all</code>, then update the system. Templates like <code>yocc</code> give you a ready structure that plugs into the standard OCC web app.</p>
<h4>B. Dependency graph example</h4>
${flow(["platform + commerceservices","acmecore","acmefacades","acmeocc / acmebackoffice","acmeinitialdata"],5,"requires-extension arrows point the other way: each depends on the one before")}
${warn("A missing <code>requires-extension</code> may still compile by luck (build order) but fail at runtime because Spring loads contexts in dependency order and your bean override is loaded <i>before</i> the bean it overrides.")}
<h4>C. Property layering and overrides</h4>
${stack(["platform project.properties|SAP defaults","extension project.properties|your extension defaults","config/local.properties|environment-specific values","HYBRIS_OPT_CONFIG_DIR/*-local.properties|extra files, loaded in name order (10-db, 20-solr...)","CCv2 manifest + Cloud Portal service properties|per environment and aspect"],"Later layers win")}
${code(`
# config/local.properties (local developer)
db.url=jdbc:hsqldb:file:...
acme.erp.baseurl=https://erp-mock.local
acme.erp.timeout.ms=2000
# Reading it in code
int timeout = configurationService.getConfiguration().getInt("acme.erp.timeout.ms", 2000);
`)}
${tip("Give every custom property a prefix (acme.*), a default in your extension's project.properties, and document it. Architects own the configuration catalogue.")}
<h4>D. Build callbacks</h4>
${code(`
<!-- acmecore/buildcallbacks.xml -->
<project name="acmecore_buildcallbacks">
  <macrodef name="acmecore_before_build">
    <sequential><echo message="Generating API client from OpenAPI spec"/></sequential>
  </macrodef>
  <macrodef name="acmecore_after_clean"><sequential/></macrodef>
</project>
`)}
<h4>E. Essential data, project data, system setup and patches</h4>
${table(["Mechanism","Runs","Use for"],[["<code>resources/impex/essentialdata*.impex</code>","On initialize and on update when 'essential data' is ticked","Mandatory reference data: languages, currencies, user groups, cronjobs"],["<code>resources/impex/projectdata*.impex</code>","When the extension is selected in update/initialize","Project/sample data"],["<code>@SystemSetup</code> class","On init/update for the extension","Programmatic setup, parameter-driven imports"],["Patching framework (<code>patches</code>)","Once per patch, tracked in DB","Release-by-release data migrations (run exactly once per environment)"]])}
${code(`
@SystemSetup(extension = "acmecore")
public class AcmeCoreSystemSetup extends AbstractSystemSetup {
  @SystemSetup(type = SystemSetup.Type.ESSENTIAL, process = SystemSetup.Process.ALL)
  public void createEssentialData(SystemSetupContext ctx) {
    importImpexFile(ctx, "/acmecore/import/essential/warranty-kinds.impex");
  }
  @Override public List<SystemSetupParameter> getInitializationOptions() { return List.of(); }
}
`)}
${ex("Release 4 needs to backfill a new attribute for 2 million products", `<ol><li>Release 4 deploy adds the attribute as optional (type system update).</li><li>A patch (run once) or a batch cronjob fills it in pages of 1,000 PKs with a fresh session per page.</li><li>Release 5 makes the attribute mandatory in validation (not in items.xml) once data is complete.</li><li>Every step is idempotent so a re-run does no harm.</li></ol>`)}
<h4>F. Build performance and hygiene for big teams</h4>
${ul(["Remove unused SAP extensions from localextensions.xml: faster build, smaller attack surface, quicker startup.","Run unit tests (<code>ant unittests -Dtestclasses.extensions=acmecore</code>) in every PR; integration tests nightly.","Use the same <code>localextensions.xml</code> locally and on CCv2 (manifest <code>useConfig.extensions</code>) to avoid 'works on my machine'.","Pin the SAP version in manifest.json; upgrade deliberately (see the 2211-jdk21 lesson in Part N)."])}
${iv("'How do you organise 15 developers in one Commerce codebase?' Answer with extension boundaries per domain, ownership per extension, dependency rules enforced in review, shared configuration catalogue, release-based data patches and CI that runs unit tests per extension.")}
`;

LS.m3 += `
${deep("Architect deep dive · Type system & persistence")}
${plain("items.xml is your database design written in SAP's language. You describe things (types), their fields (attributes) and how they connect (relations). SAP turns it into tables and Java classes. Good type design is the single most important factor for long-term performance and upgradeability.")}
<h4>A. Extending vs creating types</h4>
${code(`
<!-- 1) Add an attribute to an existing SAP type: no new table, no generate of a new class -->
<itemtype code="Product" autocreate="false" generate="false">
  <attributes>
    <attribute qualifier="warrantyEligible" type="java.lang.Boolean">
      <persistence type="property"/>
      <defaultvalue>Boolean.FALSE</defaultvalue>
    </attribute>
  </attributes>
</itemtype>

<!-- 2) Subtype: new behaviour/fields for some products only -->
<itemtype code="ElectronicsProduct" extends="Product" autocreate="true" generate="true">
  <attributes>
    <attribute qualifier="energyClass" type="EnergyClass"><persistence type="property"/></attribute>
  </attributes>
</itemtype>
`)}
${table(["Choice","When","Cost"],[["Attribute on existing type","Field applies to all instances","Wider table; fine for a few columns"],["Subtype (extends)","Only some instances need it; behaviour differs","Same table as parent (unless own deployment); type checks in queries"],["New type + relation","Separate lifecycle or 1:N data (e.g. warranty plans)","Joins; but clean and scalable"]])}
<h4>B. Collection, map and relation types</h4>
${code(`
<collectiontypes>
  <collectiontype code="StringList" elementtype="java.lang.String" autocreate="true" type="list"/>
</collectiontypes>
<maptypes>
  <maptype code="Language2StringMap" argumenttype="Language" returntype="java.lang.String" autocreate="true"/>
</maptypes>
`)}
${warn("Collection attributes (<code>StringList</code>, list of item references) are stored as a serialised PK string in one column: no index, no join, rewrite on each change. Use <b>relations</b> for anything that grows or that you query.")}
<h4>C. Column types, indexes and unique keys</h4>
${code(`
<itemtype code="LoyaltyTransaction" extends="GenericItem" autocreate="true" generate="true">
  <deployment table="loyaltytx" typecode="32020"/>
  <attributes>
    <attribute qualifier="code" type="java.lang.String"><persistence type="property"/><modifiers unique="true" optional="false" initial="true"/></attribute>
    <attribute qualifier="customer" type="Customer"><persistence type="property"/><modifiers optional="false"/></attribute>
    <attribute qualifier="points" type="int"><persistence type="property"/></attribute>
    <attribute qualifier="note" type="java.lang.String">
      <persistence type="property"><columntype><value>HYBRIS.LONG_STRING</value></columntype></persistence>
    </attribute>
  </attributes>
  <indexes>
    <index name="loyaltyCodeIdx" unique="true"><key attribute="code"/></index>
    <index name="loyaltyCustIdx"><key attribute="customer"/></index>
  </indexes>
</itemtype>
`)}
<p><code>unique="true"</code> on an attribute is enforced by the <b>service layer</b> (validation), not necessarily by the database. Add a <b>unique index</b> when you need a hard guarantee under concurrency (e.g. idempotency keys).</p>
<h4>D. Dynamic attributes</h4>
${code(`
public class WarrantyLabelHandler implements DynamicAttributeHandler<String, WarrantyPlanModel> {
  @Override public String get(WarrantyPlanModel m) { return m.getMonths() + " months " + m.getKind(); }
  @Override public void set(WarrantyPlanModel m, String v) { throw new UnsupportedOperationException(); }
}
// spring: <bean id="warrantyLabelHandler" class="com.acme.core.attr.WarrantyLabelHandler"/>
`)}
${warn("Dynamic attributes are computed on every access and cannot be used in FlexibleSearch WHERE clauses or Solr without a value provider. Never call the database inside a handler that a list page uses.")}
<h4>E. Model lifecycle, dirty tracking and saving</h4>
${flow(["create / load","modify setters (dirty attributes tracked)","save → Prepare → Validate interceptors","SQL INSERT/UPDATE (only dirty columns)","cache invalidation + events"],5)}
${code(`
ProductModel p = productService.getProductForCode(cv, "SKU-1");
p.setName("New name", Locale.ENGLISH);          // localized setter
p.setWarrantyEligible(true);
modelService.save(p);                           // one UPDATE of changed columns

modelService.saveAll(listOfModels);             // batch save, one transaction
modelService.isModified(p); modelService.isNew(p);
modelService.detach(p);                         // remove from model context (big batch jobs)
`)}
<h4>F. Interceptors: more real examples</h4>
${code(`
// Prepare: generate a business code once
public class LoyaltyCodePrepareInterceptor implements PrepareInterceptor<LoyaltyTransactionModel> {
  private KeyGenerator loyaltyCodeGenerator;
  public void onPrepare(LoyaltyTransactionModel m, InterceptorContext ctx) {
    if (ctx.isNew(m) && m.getCode() == null) m.setCode(loyaltyCodeGenerator.generate().toString());
  }
}
// Remove: forbid deleting a plan that is sold
public class WarrantyRemoveInterceptor implements RemoveInterceptor<WarrantyPlanModel> {
  public void onRemove(WarrantyPlanModel m, InterceptorContext ctx) throws InterceptorException {
    if (warrantyDao.countSold(m) > 0) throw new InterceptorException("Plan in use", this);
  }
}
// ctx.isModified(m, WarrantyPlanModel.MONTHS) tells which attribute changed
`)}
${ul(["Interceptors run for <b>every</b> save of that type, including ImpEx and Backoffice. Keep them fast and side-effect free.","Do not send emails or call remote systems from interceptors; publish an event (after commit) instead.","Order between several interceptors is controlled by <code>order</code> and <code>replacedInterceptors</code> on the mapping."])}
<h4>G. Validation framework and audit</h4>
<p>Besides interceptors, the <b>validation</b> extension supports declarative constraints (NotNull, Size, Pattern, custom) managed as data (Backoffice), with severity and localised messages. The <b>Generic Audit</b> records attribute changes per type when enabled by properties (e.g. <code>audit.product.enabled=true</code>-style switches); great for compliance but adds write cost.</p>
<h4>H. Type design case study: loyalty points</h4>
${ex("Design the data model for a loyalty programme", `${table(["Type","Key attributes","Notes"],[["LoyaltyAccount","customer (1:1), tier, balance (cached)","Balance is a cache; ledger is the truth"],["LoyaltyTransaction","code (unique index), account, points (+/−), type EARN/REDEEM/EXPIRE/ADJUST, order, createdAt","Append-only ledger; idempotency via unique code = orderCode+type"],["LoyaltyTier","code, threshold, multiplier","Configurable by business"],["Relation Account → Transactions","one-to-many","Query by account with paging, never load the full collection"]])}<p>Earn: order-completed event → create EARN transaction (idempotent) → update cached balance in the same transaction. Redeem: during checkout as a payment mode or a promotion action; reverse on cancellation with a compensating transaction. Expiry: nightly job in pages.</p>`)}
<h4>I. Type-system change safety matrix</h4>
${table(["Change","Safe with update?","How"],[["Add optional attribute / new type","Yes","Update running system"],["Add index","Yes (can be slow on big tables)","Create in maintenance window or with DB tooling"],["Make attribute mandatory","Data first","Backfill, then validation constraint"],["Change attribute Java type","No","New attribute + migration + switch + remove old later"],["Rename attribute","No","Treat as add + migrate + remove"],["Remove type/attribute","Partly","Remove code usage; columns stay until manual cleanup"],["Change deployment table","No","Plan migration; avoid"]])}
${iv("A favourite senior question: 'How would you change a String attribute to an enum on a live system with zero downtime?' — add new enum attribute, dual-write in an interceptor or service, backfill with a batch job, switch reads (Solr, facades), stop writing old field, remove later release.")}
`;

LS.m4 += `
${deep("Architect deep dive · Spring in practice")}
${plain("Spring is the 'phone book' of the platform: every service is registered under a name, and anyone who needs it asks for that name. Customising SAP Commerce mostly means putting your own entry in the phone book under the same name, or adding your helper to an existing list.")}
<h4>A. The populator/converter pipeline end to end</h4>
${flow(["items.xml attribute","beans.xml DTO field","Populator copies model → DTO","Register populator on converter","OCC WsDTO field + field set","JSON in response"],3,"Adding a field all the way to the API")}
${code(`
<!-- acmefacades-beans.xml -->
<bean class="de.hybris.platform.commercefacades.product.data.ProductData">
  <property name="warrantyEligible" type="Boolean"/>
</bean>

// Populator
public class WarrantyProductPopulator implements Populator<ProductModel, ProductData> {
  @Override public void populate(ProductModel s, ProductData t) { t.setWarrantyEligible(s.getWarrantyEligible()); }
}

<!-- acmefacades-spring.xml : add to the existing converter's populator list -->
<bean id="warrantyProductPopulator" class="com.acme.facades.populators.WarrantyProductPopulator"/>
<bean parent="modifyPopulatorList">
  <property name="list" ref="productConverter"/>
  <property name="add" ref="warrantyProductPopulator"/>
</bean>
`)}
<p>For product details the platform uses <b>configurable populators</b> keyed by <code>ProductOption</code> (BASIC, PRICE, STOCK, GALLERY...), so you can add a populator only when a specific option is requested and avoid extra work on listing pages.</p>
<h4>B. List and map merge directives</h4>
${code(`
<!-- add a hook to an SAP list without redefining it -->
<bean depends-on="commercePlaceOrderMethodHooks" parent="listMergeDirective">
  <property name="add" ref="acmeLoyaltyPlaceOrderHook"/>
  <property name="afterBeanNames"><list value-type="java.lang.String"><value>defaultSomeHook</value></list></property>
</bean>
<!-- add an entry to an SAP map -->
<bean depends-on="someStrategyMap" parent="mapMergeDirective">
  <property name="key" value="LOYALTY"/><property name="value" ref="acmeLoyaltyStrategy"/>
</bean>
`)}
<h4>C. Overriding: four techniques, ordered by preference</h4>
${table(["#","Technique","Example","Risk"],[["1","Configuration / data","Change a property, ImpEx, Backoffice setting","Lowest"],["2","Add to list/map (hooks, populators, strategies)","listMergeDirective","Low"],["3","Replace an alias with a subclass","<code>&lt;alias name=\"acmeCartService\" alias=\"cartService\"/&gt;</code> + extends Default","Medium: watch upgrades of the parent class"],["4","Copy and modify core code","—","High: avoid"]])}
<h4>D. Transactions in the platform</h4>
${code(`
// Programmatic transaction
Transaction tx = Transaction.current();
tx.execute(new TransactionBody() {
  @Override public Object execute() {
    modelService.save(order); modelService.save(ledgerEntry); return null;
  }
});

// After-commit side effects: publish a TransactionAwareEvent or register a listener
eventService.publishEvent(new OrderPointsEarnedEvent(order));   // listener sends email after commit
`)}
${warn("Never call a remote API inside a transaction block: locks stay open while you wait, and a rollback cannot undo the remote call. Pattern: save state → commit → call remote → record outcome.")}
<h4>E. Bean scope pitfalls</h4>
${ex("The 'random customer sees another customer's data' bug", code(`
@Component
public class BadPriceService {
  private CustomerModel currentCustomer;          // BUG: singleton field shared by all threads
  public PriceData price(ProductModel p) { currentCustomer = userService.getCurrentUser(); ... }
}
// Fix: no request state in fields. Read the user from userService inside the method.
`))}
<h4>F. Debugging Spring problems</h4>
${table(["Symptom","Likely cause","Check"],[["My override is ignored","Load order / missing requires-extension / wrong alias","HAC Groovy: <code>spring.getBean('cartService').getClass()</code>"],["NoSuchBeanDefinitionException in web module","Bean defined in another web context","Move to global <code>*-spring.xml</code>"],["Circular reference at startup","Constructor injection cycle","Break with an interface/event; rethink responsibilities"],["@Transactional does nothing","Self-invocation or bean not proxied","Call through another bean; check proxy"]])}
${code(`
// HAC → Console → Scripting (Groovy), read-only
println spring.getBean("cartService").getClass()
println spring.getBeanNamesForType(de.hybris.platform.commerceservices.order.CommerceCartService).toList()
`)}
${iv("'How do you make a customisation upgrade-safe?' — data/config first, then hooks/populators/strategies, then alias override extending the default class with minimal surface; never copy core code; cover with tests so upgrades reveal behaviour changes.")}
`;

LS.m5 += `
${deep("Architect deep dive · FlexibleSearch, caching & performance engineering")}
${plain("FlexibleSearch is SQL that speaks in SAP type names. Most performance problems are not 'SAP is slow' — they are too many queries, queries without indexes, or loading whole objects when you needed one number. Caches help, but only if you don't constantly invalidate them.")}
<h4>A. FlexibleSearch cookbook</h4>
${code(`
-- 1. Products of a category (relation link table)
SELECT {p:pk} FROM {Product AS p
  JOIN CategoryProductRelation AS rel ON {rel:target} = {p:pk}
  JOIN Category AS c ON {rel:source} = {c:pk}}
WHERE {c:code} = ?categoryCode AND {p:catalogVersion} = ?catalogVersion

-- 2. Orders of the last 7 days per status (value query, no models)
SELECT {s:code}, COUNT({o:pk}) FROM {Order AS o JOIN OrderStatus AS s ON {o:status} = {s:pk}}
WHERE {o:date} >= ?since GROUP BY {s:code}

-- 3. Customers without orders (subquery)
SELECT {c:pk} FROM {Customer AS c}
WHERE NOT EXISTS ({{ SELECT {o:pk} FROM {Order AS o} WHERE {o:user} = {c:pk} }})

-- 4. Only this exact type, not subtypes (note the '!')
SELECT {pk} FROM {Product!}

-- 5. Localized name in a given language
SELECT {pk}, {name[de]} FROM {Product} WHERE {name[de]} LIKE ?q
`)}
${code(`
// Value query in Java: list of [statusCode, count]
FlexibleSearchQuery q = new FlexibleSearchQuery(SQL_ORDERS_PER_STATUS, Map.of("since", sevenDaysAgo));
q.setResultClassList(List.of(String.class, Long.class));
List<List<Object>> rows = flexibleSearchService.<List<Object>>search(q).getResult();

// Paging with total count
q.setNeedTotal(true); q.setStart(0); q.setCount(100);
SearchResult<OrderModel> page = flexibleSearchService.search(q);
int total = page.getTotalCount();
`)}
<h4>B. Processing millions of rows safely</h4>
${code(`
// Keyset pagination by PK: stable and fast
PK last = PK.NULL_PK; List<PK> batch;
do {
  FlexibleSearchQuery q = new FlexibleSearchQuery(
     "SELECT {pk} FROM {Product} WHERE {pk} > ?last AND {catalogVersion} = ?cv ORDER BY {pk}");
  q.addQueryParameter("last", last); q.addQueryParameter("cv", staged);
  q.setCount(1000); q.setResultClassList(List.of(PK.class));
  batch = flexibleSearchService.<PK>search(q).getResult();
  sessionService.executeInLocalView(new SessionExecutionBody() {   // fresh session per batch
    @Override public void executeWithoutResult() { batch.forEach(pk -> process(modelService.get(pk))); }
  });
  if (!batch.isEmpty()) last = batch.get(batch.size() - 1);
  if (clearAbortRequestedIfNeeded(cronJob)) return;                   // honour abort
} while (batch.size() == 1000);
`)}
<p>Why: <code>setStart(n)</code> with large offsets makes the database scan and skip rows; PK keyset paging stays fast. A fresh session per batch stops the model context from holding millions of objects.</p>
<h4>C. How caching really works</h4>
${seq(["Node A","Entity cache A","Database","Node B cache"],[[0,1,"get product (miss)"],[1,2,"SELECT"],[2,1,"row",true],[0,2,"save product (UPDATE)"],[0,3,"cluster invalidation message"],[3,3,"drop stale entry",false]],"Read-through cache with cluster invalidation")}
${table(["Region","Holds","Typical tuning"],[["Entity region","Item attribute data by PK","Size to hold the hot product/category set; watch evictions"],["Query region","FlexibleSearch results by query+params","Useless for queries with unique params (timestamps); invalidated when any involved type changes"],["Type system region","Type metadata","Rarely tuned"]])}
${code(`
regioncache.entityregion.size=500000
regioncache.entityregion.evictionpolicy=LRU
regioncache.querycacheregion.size=50000
`)}
${warn("Writing to a type invalidates query cache entries for that type. A job that touches products every minute can wipe the query cache for all storefront nodes. Schedule bulk writes off-peak and in batches.")}
<h4>D. Performance engineering method (architect version)</h4>
${flow(["Define NFRs (p95 latency, throughput, peak orders/min)","Workload model (browse:search:cart:checkout ratio)","Realistic data volume","Load test (JMeter/Gatling)","Measure: APM traces, DB, GC, cache","Fix top bottleneck","Re-test, record baseline"],4,"Repeat until NFRs are met")}
${ex("PLP takes 3.2 s at p95", `<ol><li>Dynatrace trace: 70% time in a populator calling <code>getStockLevel</code> per product (24 products × 3 warehouses = 72 queries).</li><li>Fix: listing pages only need stock <i>status</i> from the Solr document; remove the STOCK option from the PLP converter; PDP keeps live stock.</li><li>Second finding: price populator calling ERP. Fix: prices indexed in Solr per price group; ERP call only in cart.</li><li>Result: p95 0.8 s. Add a performance test to CI for the PLP endpoint.</li></ol>`)}
<h4>E. Database-level checks</h4>
${ul(["Find slow SQL (Dynatrace DB view, HANA SQL plan cache, MySQL slow log) and map it back to FlexibleSearch via the generated SQL.","Indexes for foreign keys used in joins (e.g. <code>orderentries.p_order</code>), for frequent filters (status, date, code).","On CCv2 the database is a managed Azure SQL Database you cannot query directly — use HAC FlexibleSearch and Dynatrace database views. On-premise SAP HANA's column store makes scans cheaper but many small lookups and very wide SELECTs still hurt; avoid <code>SELECT *</code>-style model loads in loops.","Connection pool: <code>db.pool.maxActive</code> sized to threads; an exhausted pool shows as threads WAITING in <code>getConnection</code>."])}
${iv("Senior question: 'Your cache hit rate dropped from 95% to 60% after a release.' — check new jobs writing frequently (invalidation storm), queries with non-repeatable parameters (now(), random), increased catalog size vs region size, and a new type being loaded per request without cache.")}
`;
})();
