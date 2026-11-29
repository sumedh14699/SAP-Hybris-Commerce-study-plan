/* Full lessons: SAP Commerce (Hybris) modules m1..m15, x1, x6 */
(function () {
const {code,info,tip,warn,iv,table,ul,ol,flow,stack,seq,grid}=L;

LS.m1 = `
<h4>1. What SAP Commerce is</h4>
<p>SAP Commerce (formerly <b>Hybris</b>, now sold as <b>SAP Commerce Cloud</b>) is a Java e-commerce suite for B2C, B2B and B2B2C. Hybris was a Swiss company founded in 1997; SAP acquired it in 2013. The product is a <b>Java application on Spring and Apache Tomcat</b>, backed by a relational database (SAP HANA, MySQL, SQL Server, Oracle or PostgreSQL), with Apache Solr for search. In SAP's cloud it runs on Kubernetes as <b>CCv2</b> (Commerce Cloud in the Public Cloud).</p>
<p>It is not a ready-made shop. It is a <b>platform plus accelerators</b>: you get the type system, product, catalog, price, cart, order, promotion, CMS and B2B building blocks, and you customise them with extensions.</p>
${stack(["Channels|Web, mobile app, marketplace, kiosk","Storefront|Composable Storefront (Angular), Accelerator (JSP)","API layer|OCC REST (commercewebservices), OAuth2","Facades + DTOs|commercefacades, populators/converters","Services + DAOs|commerceservices, core services, FlexibleSearch","Platform core|Type system, ModelService, cache, cronjobs, process engine","Data stores|Relational DB, Solr, media storage"],"Layered view of SAP Commerce. A request travels down; data and DTOs travel up.")}
<h4>2. Repository layout you will see on day one</h4>
${code(`
hybris/
  bin/platform/         <- the platform core (ant, tomcat, tools)
  bin/modules/          <- SAP-delivered extensions (commerce services, b2b, backoffice, ...)
  bin/custom/           <- YOUR extensions (e.g. mystore, mystorefront, mycore)
  config/               <- localextensions.xml, local.properties (per-environment config)
  data/  log/  temp/    <- runtime: media, logs, generated files
`)}
<h4>3. Startup sequence</h4>
${flow(["ant clean all: build, generate models/beans","Platform boots Tomcat","Reads localextensions.xml","Resolves extension dependencies","Creates global Spring context","Creates per-webapp child contexts","Loads type system from DB","Cronjobs, Solr, HAC ready"],4,"What happens between ./hybrisserver.sh and 'Server startup'")}
<ul><li><b>Global (core) application context</b> holds beans from every extension's <code>*-spring.xml</code>, so services and DAOs are shared.</li>
<li><b>Web application contexts</b> (storefront, occ, backoffice, hac) are children and see parent beans, not the reverse.</li>
<li>The <b>tenant</b> concept: one master tenant normally; every environment runs one tenant. Cluster nodes are several JVMs on the same DB, kept consistent by cluster events (cache invalidation).</li></ul>
<h4>4. Layering rules (the most asked architecture question)</h4>
${table(["Layer","Typical classes","Rule"],[["Controller","OCC/MVC controllers","Thin. Validate, call a facade, return DTO/JSON."],["Facade","DefaultProductFacade","Returns <b>Data</b> objects (DTOs), never models. Uses converters."],["Service","DefaultProductService","Business logic, works with <b>Models</b>, transaction boundaries."],["DAO","DefaultProductDao","Only data access, FlexibleSearch or ModelService; no business logic."],["Model","ProductModel","Generated from items.xml; do not hand-edit."]])}
<h4>5. Trace one request: GET product through OCC</h4>
${seq(["Client","Servlet filters","OCC controller","Facade","Service/DAO","DB"],[[0,1,"GET /occ/v2/site/products/123"],[1,1+1,"OAuth2 token valid?"],[2,3,"getProductForCodeAndOptions"],[3,4,"getProductForCode"],[4,5,"FlexibleSearch SQL"],[5,4,"rows -> ProductModel",true],[4,3,"ProductModel",true],[3,2,"converter->ProductData",true],[2,0,"mapper builds JSON by 'fields'",true]],"Request lifecycle of an OCC call")}
${iv("Never answer 'controller calls facade'. Name where auth happens (filter chain / Spring Security), how the base site is resolved, which converter and populators build the DTO, and where caches (query/entity/Solr) can serve the answer.")}
<h4>6. Jalo vs Service layer</h4>
<p>The old persistence layer was <b>Jalo</b> (JaloSession, Item classes). The modern <b>Service Layer</b> uses <b>Models</b> and <b>ModelService</b>. Jalo still exists inside the platform but new code must use the service layer: better performance, interceptors and validation, easier tests.</p>
`;

LS.m2 = `
<h4>1. What is an extension?</h4>
<p>An extension is a folder with a standard structure: types (<code>*-items.xml</code>), Spring config (<code>*-spring.xml</code>), Java source (<code>src</code>), tests, web modules (<code>web/</code>) and resources. The platform loads it only if listed in <code>localextensions.xml</code> and resolvable through <code>extensioninfo.xml</code>.</p>
${code(`
myextension/
  extensioninfo.xml            <- name, dependencies, web modules
  project.properties           <- default properties for this extension
  resources/
    myextension-items.xml      <- type system
    myextension-spring.xml     <- beans
    myextension-beans.xml      <- DTO (Data) definitions
    myextension-backoffice-config.xml (optional)
    impex/essentialdata-*.impex, projectdata-*.impex
  src/ testsrc/ web/
`)}
<h4>2. The key files</h4>
${code(`
<!-- extensioninfo.xml -->
<extensioninfo>
  <extension abstractclassprefix="Generated" classprefix="Mycore"
             name="mycore" version="1.0">
    <requires-extension name="commerceservices"/>
    <coremodule generated="true" manager="de.example.core.jalo.MycoreManager"
                packageroot="de.example.core"/>
    <webmodule jspcompile="false" webroot="/mystore"/>
  </extension>
</extensioninfo>
`)}
${code(`
<!-- config/localextensions.xml -->
<hybrisconfig>
  <extensions>
    <path dir="\${HYBRIS_BIN_DIR}"/>
    <extension name="mycore"/>
    <extension name="mystorefront"/>
  </extensions>
</hybrisconfig>
`)}
<ul><li><b>extensioninfo.xml</b>: this extension and what it requires (compile order and Spring context order).</li>
<li><b>localextensions.xml</b>: which extensions are part of <i>this build</i>. Missing here means ignored even if present on disk.</li>
<li><b>project.properties</b> (extension defaults) vs <b>local.properties</b> (environment overrides; wins). On CCv2 properties come from manifest.json per aspect.</li></ul>
<h4>3. Ant build commands</h4>
${table(["Command","What it does"],[["ant clean all","Clean, compile every extension, generate models and beans, prepare servers"],["ant customize","Copy template/config into the config folder"],["ant server","Start Tomcat in the foreground"],["ant initialize","DROP and recreate the schema and essential/project data. Destroys data."],["ant updatesystem","Apply type-system changes and selected project data without wiping"],["ant unittests / integrationtests","Run tests tagged @UnitTest / @IntegrationTest"],["ant extgen","Generate a new extension from a template (yempty, ycommercewebservices ...)"]])}
${warn("<b>initialize</b> wipes the database. On shared or production-like environments use <b>update</b>. CCv2 chooses by deployment data-migration mode.")}
<h4>4. AddOns and templates</h4>
<p>An <b>AddOn</b> (e.g. <code>smarteditaddon</code>, custom <code>mystoreaddon</code>) injects JSPs, tags, JS and Spring config into a storefront at build time without forking it. Installed with <code>ant addoninstall -Daddonnames="..." -DaddonStorefrontExtensionName=...</code>. Composable Storefront does not use AddOns; it uses Angular libraries.</p>
<h4>5. Core vs custom, and dependency discipline</h4>
<ul><li>Never edit anything under <code>bin/modules</code> or <code>bin/platform</code>. Override beans, extend classes, or add attributes through your own extension.</li>
<li>Avoid circular dependencies: <code>core</code> &lt;- <code>facades</code> &lt;- <code>storefront/occ</code>. Keep a thin <code>mycore</code>, a <code>myfacades</code>, <code>mystorefront</code> split.</li>
<li>A custom extension must list <code>requires-extension</code> for everything it uses; otherwise the build order or Spring context order breaks at runtime.</li></ul>
${iv("'Where do you override platform behaviour and why not in the SAP module?' Answer: custom extension plus bean override; upgrades replace bin/modules.")}
`;

LS.m3 = `
<h4>1. Why a custom type system?</h4>
<p>SAP Commerce does not use JPA entities. It has its own <b>runtime type system</b>: types are defined in <code>items.xml</code>, stored as metadata in the database, and generate Java <b>models</b>. This lets Backoffice, ImpEx, FlexibleSearch and Solr work on any type without writing code: localised attributes, dynamic attributes, inheritance and relations are first-class.</p>
${flow(["Edit *-items.xml","ant clean all (models generated)","update running system","Tables + type metadata created","Use ModelService / DAO / ImpEx"],5,"From XML to usable type")}
<h4>2. items.xml essentials</h4>
${code(`
<enumtypes>
  <enumtype code="WarrantyKind" dynamic="false">
    <value code="STANDARD"/><value code="EXTENDED"/>
  </enumtype>
</enumtypes>

<itemtypes>
  <itemtype code="WarrantyPlan" extends="GenericItem" autocreate="true" generate="true">
    <deployment table="warrantyplans" typecode="32010"/>
    <attributes>
      <attribute qualifier="code" type="java.lang.String">
        <persistence type="property"/>
        <modifiers unique="true" optional="false"/>
      </attribute>
      <attribute qualifier="name" type="localized:java.lang.String">
        <persistence type="property"/>
      </attribute>
      <attribute qualifier="kind" type="WarrantyKind">
        <persistence type="property"/>
      </attribute>
      <attribute qualifier="months" type="java.lang.Integer">
        <persistence type="property"/>
        <defaultvalue>Integer.valueOf(12)</defaultvalue>
      </attribute>
      <attribute qualifier="displayLabel" type="java.lang.String">
        <persistence type="dynamic" attributeHandler="warrantyLabelHandler"/>
        <modifiers write="false"/>
      </attribute>
    </attributes>
  </itemtype>
</itemtypes>
`)}
<ul><li><b>Atomic types</b>: Java classes (String, Integer, Date). <b>Collection types</b>: typed lists/sets. <b>Enumeration types</b>: <code>dynamic=true</code> means values can be added at runtime.</li>
<li><b>deployment</b> gives the type its own table and a <b>typecode</b> (custom 10000-32767). Without it the type is stored in the generic table, which hurts performance.</li>
<li><b>persistence type</b>: <code>property</code> (column), <code>dynamic</code> (computed by an attribute handler bean, not stored), <code>cmp</code>/<code>jalo</code> (legacy).</li>
<li><b>localized:</b> stores one value per language in a separate <code>*lp</code> table.</li>
<li><b>modifiers</b>: <code>optional</code>, <code>unique</code>, <code>read/write</code>, <code>search</code>, <code>initial</code>, <code>partof</code>, <code>encrypted</code>.</li></ul>
<h4>3. Relations</h4>
${code(`
<!-- One supplier supplies many products -->
<relation code="Supplier2ProductRelation" localized="false">
  <sourceElement type="Supplier" qualifier="supplier" cardinality="one"/>
  <targetElement type="Product" qualifier="suppliedProducts" cardinality="many"/>
</relation>

<!-- Many to many needs its own link table -->
<relation code="Product2WarrantyRelation" localized="false">
  <deployment table="prod2warranty" typecode="32011"/>
  <sourceElement type="Product" qualifier="products" cardinality="many"/>
  <targetElement type="WarrantyPlan" qualifier="warranties" cardinality="many"/>
</relation>
`)}
<p>Rule: the <b>qualifier of an element becomes the attribute on the opposite type</b>. In the first relation <code>Product</code> gets <code>supplier</code> and <code>Supplier</code> gets <code>suppliedProducts</code>. One-to-many stores a foreign key on the "many" side; many-to-many uses a link item (<code>LinkItem</code>) with source, target and sequence.</p>
<h4>4. Using the generated model</h4>
${code(`
@Resource private ModelService modelService;
@Resource private FlexibleSearchService flexibleSearchService;

WarrantyPlanModel plan = modelService.create(WarrantyPlanModel.class);
plan.setCode("W-12");
plan.setMonths(12);
modelService.save(plan);          // runs interceptors, then SQL
modelService.refresh(plan);       // reload from DB / drop stale values
modelService.remove(plan);
`)}
<h4>5. Interceptor lifecycle</h4>
${table(["Interceptor","When","Use for"],[["InitDefaultsInterceptor","modelService.create / initDefaults","Set defaults on new models"],["LoadInterceptor","After loading from DB","Rarely; derive transient values"],["PrepareInterceptor","Before save validation","Change/derive fields (normalise code, set timestamps)"],["ValidateInterceptor","After prepare, before SQL","Throw InterceptorException on bad data"],["RemoveInterceptor","Before delete","Block or cascade deletes"]])}
${code(`
public class WarrantyValidateInterceptor implements ValidateInterceptor<WarrantyPlanModel> {
  @Override
  public void onValidate(WarrantyPlanModel m, InterceptorContext ctx) throws InterceptorException {
    if (m.getMonths() != null && m.getMonths() <= 0)
      throw new InterceptorException("months must be positive", this);
  }
}
`)}
${code(`
<bean id="warrantyValidateInterceptor" class="de.example.core.interceptor.WarrantyValidateInterceptor"/>
<bean id="warrantyValidateMapping" class="de.hybris.platform.servicelayer.interceptor.impl.InterceptorMapping">
  <property name="interceptor" ref="warrantyValidateInterceptor"/>
  <property name="typeCode" value="WarrantyPlan"/>
</bean>
`)}
<h4>6. Type system updates</h4>
<p>New types/attributes: <code>ant updatesystem</code> (or HAC Update with "Update running system"). Removing attributes is not automatic; columns remain. Changing an attribute type or making it non-optional needs a data migration. Add fields as optional first, backfill, then tighten.</p>
${iv("Why not JPA? Because Backoffice, ImpEx, FlexibleSearch, Solr indexing, localisation and runtime extension all depend on the type metadata. What do you lose? Standard JPA tooling and some transparent lazy-loading control.")}
`;

LS.m4 = `
<h4>1. Spring inside the platform</h4>
<p>Each extension contributes <code>&lt;ext&gt;-spring.xml</code> to the <b>global application context</b>; web modules add <code>&lt;ext&gt;-web-spring.xml</code> to a <b>child context</b>. Beans in the web context can use global beans but not the other way round. This is why a controller can inject a facade but a service cannot inject a controller.</p>
${stack(["Global application context|services, DAOs, facades, converters, populators","Web context: storefront|controllers, interceptors, view resolvers","Web context: occ (commercewebservices)|REST controllers, mappers, security","Web context: backoffice|widgets, cockpit configs"],"Context hierarchy: children see parent beans")}
<h4>2. Overriding a bean the right way</h4>
${code(`
<!-- mycore-spring.xml : replace platform behaviour -->
<alias name="myProductService" alias="productService"/>
<bean id="myProductService" class="de.example.core.service.MyProductService"
      parent="defaultProductService"/>
`)}
<p>Standard beans are usually registered as <code>defaultXxx</code> with an <code>&lt;alias&gt;</code> such as <code>productService</code>. You re-point the alias to your bean, optionally extending the default class and using <code>parent=</code> to inherit property injection. The <b>last loaded definition wins</b>, so your extension must come after the original in <code>extensioninfo.xml</code> dependencies and <code>localextensions.xml</code>.</p>
<h4>3. Bean scopes and thread safety</h4>
<ul><li>Default scope is <b>singleton</b>; one instance for all threads. Services must be <b>stateless</b>; keep request-specific state in locals, parameters or the session.</li>
<li><code>scope="tenant"</code> is the platform default for many beans (singleton per tenant). <code>prototype</code> creates a new instance each time (converters/populators sometimes).</li>
<li>Session beans: <code>sessionService</code> or Spring <code>scope="session"</code> with a scoped proxy.</li></ul>
<h4>4. Strategy and customisation hooks</h4>
<p>SAP builds behaviours as <b>strategies</b>: interfaces (<code>CommerceAddToCartStrategy</code>, <code>CommercePlaceOrderStrategy</code>) with a default implementation behind an alias. Customise by replacing the strategy, not the service. Some services run a <b>list of hooks</b> (<code>commerceAddToCartMethodHooks</code>) that you can append to via <code>merge="true"</code> list merging:</p>
${code(`
<bean id="myAddToCartHook" class="de.example.core.hook.MyAddToCartHook"/>
<bean depends-on="commerceAddToCartMethodHooks" parent="listMergeDirective">
  <property name="add" ref="myAddToCartHook"/>
</bean>
`)}
<h4>5. Interceptors vs event listeners vs hooks</h4>
${table(["Mechanism","Runs","Use for"],[["Interceptor (ModelService)","Synchronously inside save/remove, same transaction","Validate or derive data on a model"],["Event listener","On EventService publishEvent; sync by default, async/cluster optional","Side effects: email, audit, integration trigger"],["Method hook","Inside a specific service method","Extend a known flow (add to cart, place order)"],["Strategy","Replaces a behaviour","Different algorithm, same contract"],["Process engine action","Persisted, retryable workflow step","Long-running order/return flows"]])}
<h4>6. Transactions</h4>
<p>Transactions are managed by the platform's <code>Transaction</code> API or <code>@Transactional</code>-style proxies (<code>txManager</code>). ModelService saves join the current transaction. An <code>ImpEx</code> import or cronjob runs its own. If you call external systems inside a transaction, remember the DB lock is held while you wait.</p>
${tip("Prefer composition: register a new bean that wraps the default service rather than copy-pasting 300 lines of core code.")}
`;

LS.m5 = `
<h4>1. FlexibleSearch</h4>
<p>FlexibleSearch is SQL with the type system on top. You query <b>types and attributes</b> in curly braces; the platform translates it to SQL for the current database, adding language, catalog and restriction joins.</p>
${code(`
SELECT {p:pk} FROM {Product AS p JOIN CatalogVersion AS cv ON {p:catalogVersion}={cv:pk}}
WHERE {p:code} = ?code AND {cv:version} = 'Online'
ORDER BY {p:name[en]} ASC

-- localized attribute: {p:name[en]}   subselect: {{ SELECT ... }}
-- typed result: LEFT JOIN, UNION, GROUP BY and aggregates work as in SQL
`)}
${code(`
FlexibleSearchQuery q = new FlexibleSearchQuery(
   "SELECT {pk} FROM {Product} WHERE {code} = ?code");
q.addQueryParameter("code", "123");
q.setCount(50); q.setStart(0);                        // paging
q.setResultClassList(Collections.singletonList(String.class)); // value query
SearchResult<ProductModel> r = flexibleSearchService.search(q);
`)}
<ul><li><b>Value queries</b> (<code>setResultClassList</code>) fetch only needed columns instead of whole models: much cheaper.</li>
<li><b>Search restrictions</b> (per type, per principal) append WHERE conditions automatically; they apply to FlexibleSearch, not to ImpEx admin imports. A query that is fast for admin can be slow for restricted users.</li>
<li>Always <b>page</b> and <b>filter on indexed columns</b>. Add indexes in items.xml: <code>&lt;indexes&gt;&lt;index name="codeIdx"&gt;&lt;key attribute="code"/&gt;&lt;/index&gt;&lt;/indexes&gt;</code> inside a deployment type.</li></ul>
<h4>2. Reading the generated SQL</h4>
<p>In HAC → Console → FlexibleSearch, run the query and tick "show SQL". Run it against the database with EXPLAIN. Look for full table scans, joins on localized tables (<code>*lp</code>), and OR conditions that defeat indexes.</p>
<h4>3. Caching layers</h4>
${stack(["Session / model context|ModelService models for this request (refresh to reload)","Entity region cache|ItemModel data by PK (regioncache.entityregion)","Query cache region|results of FlexibleSearch by query+params","Type system cache|metadata","Database buffer cache|DB level"],"Caches stacked from nearest to farthest")}
<ul><li>Region caches have <b>size and eviction policy</b> (LRU/LFU/FIFO); stats are in HAC → Monitoring → Cache.</li>
<li>A write invalidates entity and related query cache entries; in a cluster, <b>invalidation events</b> travel to other nodes (slight delay possible).</li></ul>
<h4>4. Classic performance problems</h4>
${table(["Symptom","Typical cause","Fix"],[["Slow list page","N+1: loop loads related items one by one","Single query, join, or fetch values; batch in populators"],["OutOfMemory in a job","search() loads all models","Page by PK, clear session between batches, value queries"],["Slow after adding restriction","Restriction adds joins to every query","Index the restricted columns, review restriction logic"],["Deadlocks/lock waits","Long transactions, external calls inside them","Shrink transactions, move calls out, consistent update order"],["Connection pool exhausted","Long queries, leaks, too many threads","Tune db.pool.maxActive, kill slow SQL, thread dumps"]])}
<h4>5. Transactions and isolation</h4>
<p>Default isolation is the database default (often READ COMMITTED). Know the anomalies: dirty read, non-repeatable read, phantom read, lost update. Commerce adds optimistic checking through a modified timestamp (<code>hjmpTS</code>) so stale saves fail rather than overwrite.</p>
${iv("Walk through optimising a slow query: reproduce with real parameters, get SQL, EXPLAIN, check indexes, check restrictions and localisation joins, switch to value query, add paging, measure again.")}
`;

LS.m6 = `
<h4>1. Catalog model</h4>
<p>Products are not floating free. Every product belongs to exactly one <b>CatalogVersion</b> of a <b>Catalog</b>. Typical setup: <code>electronicsProductCatalog</code> with versions <b>Staged</b> (editing) and <b>Online</b> (live); a separate <b>content catalog</b> for CMS pages; optional <b>classification system</b> for typed attributes.</p>
${flow(["Edit in Staged","Approve (workflow or status)","CatalogVersionSyncJob","Online (customer sees)"],4,"Staged to Online synchronisation")}
<h4>2. Products and variants</h4>
<ul><li><b>Product</b>: code, name, description, price rows, categories, media, stock.</li>
<li><b>Base product + VariantProduct</b>: base holds shared data; each variant (size/colour) is the sellable SKU with its own code, price and stock. Variant types (<code>ApparelStyleVariantProduct</code>, <code>ApparelSizeVariantProduct</code>) are subtypes of <code>VariantProduct</code>; <code>VariantType</code> and <code>VariantCategory</code> describe the axes.</li>
<li><b>Category</b>: navigation tree (supercategories/subcategories); a product can sit in many categories. <b>Classification</b>: <code>ClassificationSystem → ClassificationClass → ClassAttributeAssignment</code> hold typed features (weight in kg, screen size in inches) with units; used for facets and comparison.</li>
<li><b>Media</b>: <code>Media</code>, <code>MediaContainer</code>, <code>MediaFormat</code>; conversions produce thumbnails.</li></ul>
${code(`
INSERT_UPDATE Product;code[unique=true];name[lang=en];catalogVersion(catalog(id),version)[unique=true];unit(code);approvalStatus(code)
;SKU-1001;"Wireless Mouse";electronicsProductCatalog:Staged;pieces;approved
`)}
<h4>3. Synchronisation in depth</h4>
<p>A <code>SyncJob</code> (<code>CatalogVersionSyncJob</code>) links source and target versions and carries <b>attribute descriptors</b> that say which attributes are copied, whether they are <i>partOf</i> (deep copied), and how references are resolved. Typical issues: product synced before its category; media missing; <code>ProductReference</code> pointing to unsynced product; sync run takes hours on big catalogs (use incremental sync and parallelism).</p>
<h4>4. Multi-country catalogs</h4>
<p>Use a shared base product catalog and, if needed, <b>country catalogs</b> that sync from the base. Price rows per currency; localised attributes for languages; <b>BaseStore</b> per market defines currencies, languages, delivery countries and warehouses.</p>
<h4>5. Approval and visibility</h4>
<p><code>ArticleApprovalStatus</code> (check, approved, unapproved). Only approved products are shown on the storefront by default (<code>productApprovalStatus</code> in Solr indexer and search restriction). Combine with <code>onlineDate</code> and <code>offlineDate</code> for scheduled availability.</p>
${iv("'Same TV in five countries with different prices and text': one base product, localised name/description, price rows by currency, stock per warehouse, country-specific classification or restrictions via Solr query/catalog selection.")}
`;

LS.m7 = `
<h4>1. How the final price is calculated</h4>
${flow(["Price row lookup (net/gross)","Discount rows","Promotions (rule engine)","Vouchers/coupons","Taxes","Delivery cost + payment cost","Total"],4,"Order of calculation in CalculationService (conceptual)")}
<h4>2. Price rows</h4>
<p>The <code>europe1</code> extension provides <b>PriceRow</b>: product or product price group, user or user price group, currency, unit, <b>min quantity</b>, validity dates, net/gross flag. The most specific matching row wins; if two match equally, behaviour depends on the configured ordering and unit, so keep data clean. <b>UserPriceGroup</b> and <b>ProductPriceGroup</b> enable segment pricing (VIP, B2B contract). Prices can also come from ERP in real time through a custom <code>PriceService</code> / <code>PriceFactory</code>.</p>
${code(`
INSERT_UPDATE PriceRow;product(code,catalogVersion(catalog(id),version))[unique=true];currency(isocode)[unique=true];price;unit(code);minqtd[unique=true];net;ug(code)[unique=true]
;SKU-1001:electronicsProductCatalog:Online;USD;19.99;pieces;1;false;
;SKU-1001:electronicsProductCatalog:Online;USD;17.49;pieces;50;false;
`)}
<h4>3. Taxes and discounts</h4>
<p><code>TaxRow</code> and <code>Tax</code> (VAT, sales tax) per product tax group and user tax group; <code>DiscountRow</code> for classic percent/absolute discounts. For US sales tax or complex VAT, integrate an external engine (Avalara, Vertex, SAP tax) behind a <code>CalculationService</code> / tax strategy.</p>
<h4>4. Promotion engine (rule based)</h4>
<p>Modern promotions are <b>data-driven rules</b> created in Backoffice (<code>PromotionSourceRule</code>), compiled into <b>Drools</b> rules (<code>ruleengine</code>, <code>droolsruleengineservices</code>) and published to a KIE module. At cart calculation the cart is converted to a <b>RAO</b> (Rule Aware Object: <code>CartRAO</code>, <code>OrderEntryRAO</code>), rules fire, and actions (discount, free gift, free shipping) are converted back into <b>PromotionResult</b> entries.</p>
${stack(["Backoffice rule editor|conditions + actions, priority, stackable flag","Rule compilation|PromotionSourceRule -> DroolsRule -> KIE module","Cart calculation|CartModel -> CartRAO","Rule firing|actions produce RAO changes","Result|PromotionResult, discount values on cart"],"Rule-based promotion pipeline")}
<ul><li><b>Priority</b>: higher priority fires first. <b>Stackable</b>: rule may combine with others. Exclusive rules stop later rules.</li>
<li><b>Coupons</b> are conditions inside rules (single code or generated codes with redemption limits). Legacy <b>vouchers</b> are separate objects with restrictions.</li>
<li>Rule changes require <b>publish</b> (compile + deploy to KIE) before they affect carts; a cached cart needs recalculation.</li></ul>
${iv("Worked example: contract price $80 for B2B unit, 10% off orders over $1,000, coupon SAVE5 for $5 off. State priorities so contract price is resolved first, cart threshold rule second, coupon last, and discuss whether they stack.")}
`;

LS.m8 = `
<h4>1. Checkout in one picture</h4>
${seq(["Customer","Storefront / OCC","CartFacade","CheckoutFacade","Payment provider","Order process"],[[0,1,"add to cart"],[1,2,"addToCart + calculate"],[0,1,"address, delivery, payment"],[1,3,"set delivery/payment info"],[3,4,"authorize",false],[4,3,"auth ok (txn entry)",true],[3,3+1,"placeOrder (idempotent)"],[4,5,"start order process",false]],"Simplified checkout")}
<h4>2. Cart lifecycle</h4>
<ul><li><b>Session cart</b>: <code>CartService.getSessionCart()</code>; anonymous carts get a GUID and are merged into the customer cart on login (<code>CommerceCartMergingStrategy</code>).</li>
<li><b>Add to cart</b> goes through <code>CommerceCartService.addToCart(CommerceCartParameter)</code>: validation hooks, stock check (<code>CommerceCartService</code> strategies), entry merge, then <b>calculate</b>.</li>
<li><b>Calculation</b> = prices + discounts + promotions + taxes + delivery/payment costs. Calculate again after every change; stale carts show wrong totals.</li>
<li>Abandoned carts are cleaned by cronjobs (<code>cartRemovalJob</code>) using age thresholds.</li></ul>
<h4>3. Delivery, payment and the payment model</h4>
<p>A cart holds <code>deliveryMode</code> (standard, premium), <code>deliveryAddress</code>, <code>paymentMode</code>, <code>paymentInfo</code>. Payments are recorded in <b>PaymentTransaction</b> with <b>PaymentTransactionEntry</b> rows per operation (AUTHORIZATION, CAPTURE, REFUND_FOLLOW_ON, CANCEL, REFUND_STANDALONE). The state is the ledger: never lose these rows.</p>
${flow(["Cart (payment info)","Authorize (hold funds)","Place order","Capture (take money, often at shipment)","Refund / void if needed"],5)}
<h4>4. PCI and hosted payment</h4>
<p>Card data must never touch your servers: use a <b>hosted payment page</b> or <b>Secure Fields/iframe</b> from a PSP (Adyen, Stripe, CyberSource, SAP Payment). The PSP posts a signed callback; verify signature, match the transaction, ignore duplicates, and update the transaction entry.</p>
<h4>5. placeOrder must be idempotent</h4>
${code(`
public OrderData placeOrder() throws InvalidCartException {
  CartModel cart = cartService.getSessionCart();
  synchronized (lockFor(cart.getCode())) {          // or DB lock / cart lock flag
    OrderModel existing = orderDao.findByCart(cart);  // retry after timeout
    if (existing != null) return orderConverter.convert(existing);
    // validate stock + payment AUTHORIZATION entry accepted
    OrderModel order = commerceCheckoutService.placeOrder(params).getOrder();
    return orderConverter.convert(order);
  }
}
`)}
${table(["Failure","Handling"],[["Payment authorised, order creation fails","Retry idempotently; else void the authorisation; reconciliation job finds orphans"],["Duplicate click or network retry","Cart lock + existing-order lookup, unique order code"],["Stock gone between cart and place","Validate and reserve before authorise; offer alternatives; void if lost"],["PSP callback arrives twice","Idempotent callback keyed by transaction/entry code"],["ERP/OMS down","Persist order, send asynchronously with retry; do not block the customer"]])}
${iv("'Describe what happens after the customer clicks Place Order' is a favourite. Cover: validation, order creation in one transaction, cart removal, event/process start, payment capture timing, confirmation email, ERP/OMS send, and each failure's compensation.")}
`;

LS.m9 = `
<h4>1. From order to delivery</h4>
${flow(["Order placed","Order process starts","Fraud / payment checks","Sourcing: choose warehouses","Consignment per warehouse","Pick, pack, ship","Delivered","Return / refund"],4,"Order management lifecycle")}
<h4>2. Key types</h4>
${table(["Type","Meaning"],[["OrderModel / OrderEntryModel","The customer's contract; entries are product x quantity x price"],["ConsignmentModel / ConsignmentEntryModel","A shipment from one warehouse (or pickup in store)"],["WarehouseModel","Fulfilment node with stock levels"],["StockLevelModel","Available, reserved, overselling, in-stock status per product/warehouse"],["PointOfServiceModel","Store for click and collect and store stock"],["ReturnRequestModel","RMA with return entries, refund amount, status"],["OrderStatus / ConsignmentStatus","State enums; transitions are driven by the process"]])}
<h4>3. Stock, ATP and reservation</h4>
<p><b>Available-to-promise</b> = stock level minus reservations. At place order the platform <b>reserves</b> stock (<code>CommerceStockService</code>); cancellation or failed payment <b>releases</b> it. Overselling is controlled by <code>inStockStatus</code>, <code>forceInStock</code> and <code>overSelling</code>. With an external OMS, Commerce keeps a cached view and sends order events; the OMS owns sourcing and shipment.</p>
<h4>4. Sourcing and splitting</h4>
<p>A <b>sourcing strategy</b> (<code>ordermanagementservices</code> / <code>sourcing</code>) scores warehouses by distance, stock and cost. If no single warehouse can fulfil the order, entries are split across consignments. Partial availability can be backordered; each consignment has its own process and status.</p>
<h4>5. Order process in the process engine</h4>
<p>Orders, consignments and returns are driven by XML-defined processes (see the process engine lesson). Typical steps: check order, reserve, send to ERP, wait for payment capture, split, wait for warehouse events, send notification. Because process state is stored in the database, a node restart does not lose progress.</p>
<h4>6. Cancel and return</h4>
<ul><li><b>Cancel before shipment</b>: cancel entries, release stock, void authorisation or refund capture.</li>
<li><b>Partial cancel/return</b>: new cancellation/return record, recalculate, partial refund, restock if returned goods are sellable.</li>
<li><b>Refund must mirror payment</b>: reverse through the original payment transaction (follow-on refund) unless standalone refunds are allowed.</li></ul>
${iv("One order, two warehouses, one backordered: two consignments; the second waits (backorder) while the first ships; customer sees partial shipment; order becomes COMPLETED only when all consignments are done.")}
`;

LS.m10 = `
<h4>1. B2B vs B2C</h4>
<p>B2B is about <b>organisations</b>: many buyers act for one company with budgets, approvals, negotiated prices, bulk orders and invoices. The model in <code>b2bcommerce</code>:</p>
${grid(["B2BUnit|company / department hierarchy","B2BCustomer|buyer, belongs to unit","B2BCostCenter|where cost is booked","B2BBudget|spending limit per cost center","B2BPermission|order threshold, budget exceeded, timespan","B2BUserGroup|admin, approver, manager, customer"],3,"Core B2B entities")}
<h4>2. Approval workflow</h4>
${flow(["Buyer places order","Check permissions of unit hierarchy","Over threshold / budget?","Approver task in workflow","Approved: continue order process","Rejected: order cancelled"],3,"B2B order approval")}
<ul><li>Permissions attach to customers or groups; <code>B2BOrderThresholdPermission</code> compares order total with a limit. An order failing a permission goes to <b>PENDING_APPROVAL</b> and an approval workflow action is created for approvers of the unit (or parent unit).</li>
<li>Budgets track spending per cost centre over time; exceeding triggers approval or rejection.</li></ul>
<h4>3. Other B2B features</h4>
<ul><li><b>Contract prices</b>: PriceRow bound to B2BUnit/UserPriceGroup; or real-time ERP price lookup.</li>
<li><b>Quotes</b>: buyer requests, seller offers with expiration; quote process with negotiation states.</li>
<li><b>Replenishment</b>: scheduled recurring orders (<code>CartToOrderCronJob</code>, trigger).</li>
<li><b>Quick order, CSV upload, saved carts/shared lists</b>; account summary, invoices.</li>
<li><b>Punchout / cXML</b> and ERP-owned catalogs for procurement tools.</li></ul>
${iv("Design: orders above 10k need manager approval, branch-specific limits. Answer with unit hierarchy, threshold permission per unit, approver group at each level, budget on cost centre, escalation when approver is absent.")}
`;

LS.m11 = `
<h4>1. OCC (Omni-Commerce Connect)</h4>
<p>OCC is the REST API of SAP Commerce (<code>commercewebservices</code> extension, path <code>/occ/v2/{baseSiteId}/...</code>). All headless storefronts (Composable Storefront, mobile apps, marketplaces) use it. Main controls:</p>
<ul><li><b>fields</b> parameter: <code>BASIC</code>, <code>DEFAULT</code>, <code>FULL</code> or a custom list <code>fields=code,name,price(formattedValue)</code>. Smaller field sets mean faster responses and less caching waste.</li>
<li><b>Pagination</b>: <code>currentPage</code>, <code>pageSize</code>, <code>sort</code>. <b>Errors</b> use a consistent JSON <code>errors</code> array with <code>type</code>, <code>message</code>, <code>reason</code>.</li>
<li><b>users/current</b> is the logged-in user; <b>anonymous</b> works for carts with a GUID.</li></ul>
<h4>2. OAuth2 and security</h4>
${seq(["Client app","Authorization server","OCC API","Commerce service"],[[0,1,"POST /authorizationserver/oauth/token (grant)"],[1,0,"access_token (+refresh)",true],[0,2,"GET /users/current/carts  Bearer token"],[2,2+1,"@PreAuthorize roles + user in path"],[3,2,"data",true],[2,0,"JSON limited by fields",true]],"OAuth2 token flow")}
<ul><li>Grants used: <b>client_credentials</b> (guest/anonymous, trusted clients), <b>password</b> (customer login in headless storefront), refresh token.</li>
<li>OAuth clients (<code>OAuthClientDetails</code>) have scopes and authorities; keep scopes minimal and secrets in secure properties.</li>
<li>Method-level checks: <code>@Secured({"ROLE_CUSTOMERGROUP",...})</code>. Always verify the <b>userId in the path matches</b> the token user.</li></ul>
<h4>3. Extending OCC safely</h4>
<ol><li>Define a DTO in <code>*-beans.xml</code> (WsDTO) and a populator on the facade converter.</li>
<li>Add the field to the <b>field set mapping</b> (<code>fieldSetLevelMapping</code> for BASIC/DEFAULT/FULL) so it's returned.</li>
<li>Expose a new controller method or controller class; register in <code>*-web-spring.xml</code>; version the API path when behaviour changes.</li></ol>
${code(`
@Controller @RequestMapping("/{baseSiteId}/warranties")
public class WarrantyController {
  @Resource private WarrantyFacade warrantyFacade;
  @Resource private DataMapper dataMapper;

  @GetMapping("/{code}") @ResponseBody
  @Secured({"ROLE_CLIENT","ROLE_CUSTOMERGROUP"})
  public WarrantyWsDTO get(@PathVariable String code,
                           @RequestParam(defaultValue = "DEFAULT") String fields) {
    return dataMapper.map(warrantyFacade.get(code), WarrantyWsDTO.class, fields);
  }
}
`)}
<h4>4. Storefront options</h4>
${table(["Option","Style","Notes"],[["Accelerator (JSP)","Server-rendered, tightly coupled","Legacy, customised via AddOns, fast to start, hard to upgrade"],["Composable Storefront (Spartacus)","Angular SPA on OCC, SSR possible","Upgrade through npm libraries, customise with outlets, CMS mapping, custom modules"],["Custom headless (React/Vue/Next)","Any framework on OCC","You own SEO, caching, CMS rendering; SmartEdit integration is extra work"],["Mobile/marketplace","Native clients","Separate OAuth clients and scopes, throttling"]])}
<h4>5. Integration patterns</h4>
<ul><li><b>Synchronous REST</b> for reads needing the latest data (stock, price); wrap with timeouts, retries with back-off, and a <b>circuit breaker</b> (Resilience4j).</li>
<li><b>Asynchronous</b> for orders, status updates: persist locally, send via queue/Kafka or outbound sync, retry, dead-letter, alert.</li>
<li><b>Webhooks/events</b> inbound: verify signature, idempotency key, respond fast, process later.</li></ul>
${iv("'ERP is down during order sync': order is accepted and stored; integration status PENDING; retry with exponential back-off; dead-letter + alert; reconciliation; the customer is never blocked.")}
`;

LS.m12 = `
<h4>1. Backoffice (the admin UI)</h4>
<p>Backoffice is a web application (ZK-based, widget framework) for catalog managers, CSR agents and admins. It is <b>configured by XML</b> (<code>*-backoffice-config.xml</code>) merged by context, and extended by widgets, editors, actions and wizards.</p>
${code(`
<context type="WarrantyPlan" component="editor-area">
  <editorArea:editorArea>
    <editorArea:tab name="tab.warranty">
      <editorArea:section name="sec.general">
        <editorArea:attribute qualifier="code"/>
        <editorArea:attribute qualifier="name"/>
        <editorArea:attribute qualifier="months"/>
      </editorArea:section>
    </editorArea:tab>
  </editorArea:editorArea>
</context>
<context type="WarrantyPlan" component="listview">
  <list-view:list-view>
    <list-view:column qualifier="code"/><list-view:column qualifier="months"/>
  </list-view:list-view>
</context>
`)}
<ul><li><b>Explorer tree</b>, <b>list view</b>, <b>editor area</b> (tabs, sections, attributes), <b>advanced search</b>, <b>wizards</b> (create item), <b>actions</b> (buttons with Java <code>CockpitAction</code>), <b>widgets</b> wired by sockets in <code>*-backoffice-widgets.xml</code>.</li>
<li>Roles and permissions: Backoffice shows only what a user's <b>user group access rights</b> and <code>backoffice*role</code> allow; type permissions are also enforced at ModelService level.</li>
<li>Reload config in development via <b>Backoffice → Application Orchestrator / F4 (hot reload)</b> or by resetting the cockpit configuration.</li></ul>
<h4>2. WCMS and SmartEdit</h4>
${stack(["Content catalog|Staged / Online versions of the CMS content","CMSSite + Page templates|ContentPage, PageTemplate, ContentSlotName","ContentSlot|Named area on a page or template","CMSComponent|Banner, Paragraph, ProductCarousel, custom types","SmartEdit|Visual WYSIWYG editing + sync to Online"],"Content hierarchy")}
<ul><li><b>Page</b> = template + slots; slots live on the page or are shared on the template. <b>Components</b> are typed items; the storefront renders each with a JSP/renderer or Angular component mapped by <code>typeCode</code>.</li>
<li><b>Restrictions</b> (time, user group, catalog) decide who sees a component. <b>Personalisation</b> and <b>A/B testing</b> use CMS rules and customisation variations.</li>
<li>SmartEdit = Angular overlay; storefront must include the smartedit addon (Accelerator) or SmartEdit library integration (Composable). Editing happens in Staged; <b>sync</b> publishes to Online.</li></ul>
<h4>3. Custom CMS component (checklist)</h4>
${ol(["Define type in items.xml extending <code>SimpleCMSComponent</code> with attributes","ImpEx: type structure for the CMS (<code>CMSFlexComponent</code> or <code>CMSComponentType</code> entries, slot allowances)","Frontend: JSP controller + tag, or Angular component and CMS mapping","Backoffice/SmartEdit: editor configuration, localisation of labels","Sync content catalog"])}
<h4>4. Workflows in Backoffice</h4>
<p>The <b>workflow engine</b> (<code>workflow</code> extension): <code>WorkflowTemplate</code> with actions (automated or human tasks), decisions and attached items. Used for product approval, content approval and B2B approval. Different from the process engine, which is for background order/return processes.</p>
${iv("Marketing needs a campaign banner next week with no developer: component type exists, slot allowed, content added in SmartEdit in Staged, time restriction for dates, sync to Online.")}
`;

LS.m13 = `
<h4>1. SAP Commerce Cloud on the public cloud (CCv2)</h4>
<p>CCv2 runs your code on <b>Kubernetes on Azure</b>, managed by SAP. You interact through the <b>Cloud Portal</b> and <b>CLI/APIs</b>, not by shipping servers. The unit of work is: <b>source repo → build → deployment → environment</b>.</p>
${flow(["Git repo (core-customize)","Build (compile, tests, image)","Deploy to environment","Dev / Stage / Prod","Logs, metrics, Dynatrace, Kibana"],5,"CCv2 pipeline")}
<h4>2. manifest.json</h4>
${code(`
{
  "commerceSuiteVersion": "2211",
  "useCloudExtensionPack": true,
  "extensions": ["mycore", "myfacades", "mystorefront", "backoffice", "commercewebservices"],
  "properties": [{"key": "my.global.flag", "value": "true"}],
  "storefrontAddons": [],
  "aspects": [
    { "name": "backoffice", "properties": [], "webapps": [
      {"name": "hac", "contextPath": "/hac"}, {"name": "backoffice", "contextPath": "/backoffice"} ] },
    { "name": "api", "properties": [], "webapps": [
      {"name": "commercewebservices", "contextPath": "/occ"} ] },
    { "name": "backgroundProcessing", "properties": [], "webapps": [{"name": "hac", "contextPath": "/hac"}] }
  ],
  "useConfig": {
    "properties": [{"location": "/config/local.properties", "aspect": "api"}],
    "extensions": {"location": "hybris/config/localextensions.xml"}
  }
}
`)}
<ul><li><b>Aspects</b> are separately scaled node types: <code>accstorefront</code>, <code>api</code>, <code>backgroundProcessing</code> (cronjobs, processes), <code>backoffice</code>, <code>admin</code>. Same codebase, different properties and web apps, so heavy jobs do not slow customers.</li>
<li><b>Environments</b>: dev, staging, production, each with its own database, Solr, media storage (Azure Blob), hot folders (cloud hot folder), and persistent volume.</li>
<li><b>Deployment modes</b>: <i>rolling update</i> (no downtime, requires backward compatible DB changes), <i>recreate</i>. <b>Data migration</b>: none, update, or initialize.</li>
<li>Config precedence: manifest properties → environment properties (Cloud Portal) → secrets. Never commit secrets.</li></ul>
<h4>3. Docker and Kubernetes you must know</h4>
${table(["Concept","What it is"],[["Image / container","Packaged app + runtime; immutable"],["Pod","Smallest deployable unit; one or more containers"],["Deployment","Declares desired pod count and rollout strategy"],["Service / Ingress","Stable network name, load balancing, HTTP routing and TLS"],["HPA","Scales pods by CPU/other metric"],["ConfigMap / Secret","Config and sensitive config"],["Probes","Liveness (restart), readiness (take traffic)"]])}
<p>See the Docker/Kubernetes ecosystem lesson for commands and YAML.</p>
<h4>4. CI/CD and release strategy</h4>
<ul><li>Branch per feature, PR with unit tests and Sonar, CCv2 build on main, deploy to dev, automated API tests, stage with prod-like data, then production in an agreed window.</li>
<li>DB changes must be <b>backwards compatible</b> for rolling updates (add before use, remove later).</li>
<li>Smoke test after deploy: homepage, search, add to cart, checkout (test PSP), backoffice login, cronjobs list.</li></ul>
`;

LS.m14 = `
<h4>1. Security checklist</h4>
${ul(["Change default passwords (<code>admin/nimda</code>); restrict <b>HAC</b> and Backoffice to VPN/IP allow-list; disable unused web modules in production.","OAuth scopes minimal; separate clients for web, mobile, integrations; rotate secrets.","Input validation, output encoding (XSS), CSRF on storefront forms, strict CORS, rate limiting at the gateway/WAF.","Use <b>secure properties</b> for credentials; no secrets in git or logs; mask PII in logs.","Search restrictions and user rights for data separation; avoid admin-bypass in request code.","GDPR: consent, export, delete/anonymise customer, retention jobs."])}
<h4>2. Performance toolbox</h4>
${table(["Problem area","Tools / actions"],[["Slow requests","Server logs with timing, APM (Dynatrace), HAC Monitoring, FlexibleSearch SQL logging"],["CPU/threads","<code>jstack</code> thread dumps x3, 10 s apart; look for BLOCKED/WAITING patterns, hot loops"],["Memory","<code>jmap -dump</code> heap dump, Eclipse MAT dominator tree; check caches, sessions, large result lists"],["GC","GC logs, G1 tuning, heap sizing; avoid huge young objects"],["Database","Slow query log, EXPLAIN, indexes, connection pool metrics"],["Cache","Hit ratios per region in HAC, eviction counts, cluster invalidation traffic"],["Cronjobs","JobLog, cronjob history, long-running jobs overlapping"]])}
<h4>3. Resilience patterns</h4>
<ul><li><b>Timeouts</b> everywhere (HTTP client, DB, ERP). <b>Retry</b> only idempotent calls with exponential back-off and jitter. <b>Circuit breaker</b> to stop hammering a failing system. <b>Bulkhead</b> separate thread pools per integration. <b>Fallback</b> cached or degraded data.</li>
<li>Async decoupling: queues/Kafka between Commerce and ERP/OMS; dead-letter queues and replay tooling.</li></ul>
<h4>4. Monitoring and alerting</h4>
<p>Logs (Kibana in CCv2), metrics (cache hit rate, GC, JVM threads, DB pool, cronjob failures, process backlog, API latency/5xx), traces, synthetic checks (checkout), alerts with owners and runbooks.</p>
<h4>5. Testing</h4>
${table(["Level","Tool","Notes"],[["Unit","JUnit 4/5 + Mockito, <code>@UnitTest</code>","No platform; mock services; fast"],["Integration","<code>ServicelayerTest</code>, <code>@IntegrationTest</code>","Boots platform with test DB; slower"],["API","Postman/REST Assured, contract tests","OCC contracts and versioning"],["UI","Cypress/Playwright","Composable Storefront"],["Performance","JMeter/Gatling","Realistic data volume"]])}
<h4>6. Upgrades</h4>
<p>Read release notes and the <b>compatibility matrix</b>; upgrade in a branch; fix compile errors from removed APIs; diff <code>items.xml</code> and Spring overrides; run full regression; rehearse the data update on a production copy. The more you copy core code, the harder upgrades are.</p>
${iv("Production slowdown with high CPU: three thread dumps → hot thread; DB slow query log; cache hit rate drop after deploy; cronjob overlap; GC pauses. Give a ranked checklist and the fix you'd verify.")}
`;

LS.m15 = `
<h4>1. End-to-end enterprise flow</h4>
${flow(["ERP: products, prices, stock","Integration (CPI / Kafka / ImpEx)","Commerce catalog + sync Staged to Online","Solr index","Storefront browse + search","Cart + promotions","Checkout + payment","Order + order process","OMS / ERP fulfilment","Shipment + customer notification"],5,"Capstone lifecycle")}
<h4>2. Documenting each hop</h4>
${table(["Hop","Data","API","Failure mode","Mitigation"],[["ERP → Commerce","Products, prices, stock","IDoc/REST/files, ImpEx, Data Hub, Integration API","Late/duplicate/out-of-order messages","Idempotent upserts, versioning, DLQ"],["Commerce → Solr","Index documents","Solr update API","Index stale, node down","Update indexing, full reindex job, health checks"],["Storefront → OCC","JSON","OCC REST","Timeouts, auth expiry","Caching, refresh token, retries (idempotent)"],["Checkout → PSP","Payment tokens/auth","Hosted fields, REST","PSP timeout, duplicates","Idempotency key, void/reconcile"],["Order → OMS/ERP","Order message","Queue/REST","ERP down","Persist, async, retry, alert"],["OMS → Commerce","Status, tracking","Events/webhooks","Out-of-order events","Version/state machine, idempotent updates"]])}
<h4>3. Design principles to state aloud</h4>
${ul(["Single <b>system of record</b> per datum (price in ERP or Commerce, not both).","Never block the customer on a slow back-end; accept, persist, process asynchronously.","Idempotency on every message and API.","Observability: correlation id from storefront to ERP.","Peak traffic: CDN, page cache, scale api aspect, protect back-ends with queues and rate limits.","Compensation (saga) rather than distributed transactions."])}
<h4>4. Mock interview structure (45 min)</h4>
${ol(["Clarify requirements and scale (5 min)","Draw boxes and data flow (10)","Deep dive on two risky areas, e.g. checkout and ERP sync (15)","Failure scenarios and recovery (10)","Trade-offs, alternatives, estimate (5)"])}
`;

LS.x1 = `
<h4>1. ImpEx</h4>
<p>ImpEx is the CSV-like text format for importing, updating and removing items. It is used for initial data, projects' data loads, migrations and tests.</p>
${code(`
# macros
$catalog=electronicsProductCatalog
$version=Staged
$cv=catalogVersion(catalog(id[default=$catalog]),version[default=$version])[unique=true,default=$catalog:$version]

INSERT_UPDATE Category;code[unique=true];name[lang=en];$cv
;laptops;Laptops;
INSERT_UPDATE Product;code[unique=true];name[lang=en];unit(code)[default=pieces];$cv;supercategories(code,$cv)
;SKU-2001;"Laptop X1";;;laptops
REMOVE Product;code[unique=true];$cv
;OLD-SKU;
`)}
${table(["Mode","Meaning"],[["INSERT","Always creates; fails if unique key exists"],["UPDATE","Only updates existing"],["INSERT_UPDATE","Upsert by unique columns (most used)"],["REMOVE","Deletes matching items"]])}
<ul><li><b>Header</b>: type + columns; <code>[unique=true]</code> defines the key; <code>(code)</code> after an attribute means "resolve the referenced item by its code"; <code>[lang=en]</code> for localised values; <code>[default=...]</code>, <code>[translator=...]</code>, <code>[allownull=true]</code>, <code>[forceWrite=true]</code>.</li>
<li><b>Macros</b> <code>$name=...</code>; <b>BeanShell/Groovy</b> lines with <code>#%</code> (use sparingly).</li>
<li><b>Where</b>: HAC → Console → ImpEx import, Backoffice, <code>ImportService</code> in code, project data on <code>initialize/update</code> (<code>essentialdata-*.impex</code>, <code>projectdata-*.impex</code>), hot folder CSV flows.</li>
<li>Production safety: run on staging first, small batches, keep ImpEx in version control, avoid REMOVE without a WHERE-equivalent key, remember there's no rollback.</li></ul>
<h4>2. Solr search in Commerce</h4>
${flow(["Indexed type + properties (Solr config)","Value providers read product data","Index job (full / update)","Solr core/collection","Search query builder + facets","Search results converted to ProductData"],3,"Search pipeline")}
<ul><li><b>Config model</b>: <code>SolrFacetSearchConfig</code>, <code>SolrIndexedType</code>, <code>SolrIndexedProperty</code> (type, facet, sortable, boost), <code>SolrValueRange</code>, <code>SolrSort</code>. Configured via ImpEx.</li>
<li><b>Value providers</b> (Spring beans implementing <code>FieldValueProvider</code>) compute the document fields (price per user group, stock status, category paths).</li>
<li><b>Full index</b> builds a new index and swaps (zero-downtime); <b>update index</b> handles changed products via query; <b>delete</b> removes. Cronjobs trigger them; schedule full nightly and updates every few minutes.</li>
<li><b>Query side</b>: free-text with boosts, facets, filter queries, pagination, spell-check, autocomplete, <b>search restrictions</b> not applied (use filters).</li>
<li>Production: <b>SolrCloud</b> or managed Solr in CCv2; separate index per site/language if needed; watch index size and commit latency.</li></ul>
${iv("'Search shows an out-of-stock or unapproved product.' Check indexed approval status, update-index frequency, value provider for stock, and filter queries.")}
`;

LS.x6 = `
<h4>1. Process engine</h4>
<p>The <b>process engine</b> (<code>processing</code> extension) runs persisted, stateful workflows (order, consignment, return, email). A <code>BusinessProcessModel</code> stores state; a <code>TaskModel</code> is scheduled for each step; a task runner (on <code>backgroundProcessing</code> nodes) executes the next action.</p>
${code(`
<process xmlns="http://www.hybris.de/xsd/processdefinition" name="warrantyProcess"
         start="validate" processClass="de.example.core.model.WarrantyProcessModel">
  <action id="validate" bean="validateWarrantyAction">
    <transition name="OK" to="notify"/>
    <transition name="NOK" to="error"/>
  </action>
  <action id="notify" bean="sendWarrantyMailAction">
    <transition name="OK" to="waitForActivation"/>
  </action>
  <wait id="waitForActivation" then="done" prependProcessCode="true">
    <event>WarrantyActivatedEvent</event>
  </wait>
  <end id="error" state="ERROR">Invalid</end>
  <end id="done" state="SUCCEEDED">Done</end>
</process>
`)}
${code(`
public class ValidateWarrantyAction extends AbstractSimpleDecisionAction<WarrantyProcessModel> {
  @Override
  public Transition executeAction(WarrantyProcessModel p) {
    return isValid(p.getWarranty()) ? Transition.OK : Transition.NOK;
  }
}
// start: businessProcessService.startProcess(businessProcessService.createProcess("w-"+code, "warrantyProcess"));
// resume wait: businessProcessService.triggerEvent("w-"+code+"_WarrantyActivatedEvent");
`)}
<ul><li>Survives restarts; failed tasks retry; stuck processes show in Backoffice (<b>BusinessProcess</b> list, state ERROR/FAILED).</li>
<li>Actions must be <b>idempotent</b> as they may re-run.</li></ul>
<h4>2. CronJobs</h4>
${code(`
public class CleanupJob extends AbstractJobPerformable<CronJobModel> {
  @Override
  public PerformResult perform(CronJobModel cronJob) {
    // do work in batches; check isAbortRequested() / clearAbortRequestedIfNeeded(cronJob)
    return new PerformResult(CronJobResult.SUCCESS, CronJobStatus.FINISHED);
  }
}
`)}
${code(`
INSERT_UPDATE ServicelayerJob;code[unique=true];springId
;cleanupJob;cleanupJob
INSERT_UPDATE CronJob;code[unique=true];job(code);singleExecutable;sessionLanguage(isocode)
;cleanupCronJob;cleanupJob;false;en
INSERT_UPDATE Trigger;cronJob(code)[unique=true];cronExpression
;cleanupCronJob;0 0 2 * * ?
`)}
<ul><li><b>Job</b> = logic, <b>CronJob</b> = one configured run, <b>Trigger</b> = schedule. Pin to a node group in clusters; guard against overlapping runs.</li></ul>
<h4>3. Events</h4>
${code(`
public class WarrantyActivatedEvent extends AbstractEvent implements ClusterAwareEvent {
  public boolean publish(int sourceNodeId, int targetNodeId) { return true; }
}
public class AuditListener extends AbstractEventListener<WarrantyActivatedEvent> {
  protected void onEvent(WarrantyActivatedEvent e) { /* send mail, push to Kafka */ }
}
// eventService.publishEvent(new WarrantyActivatedEvent());
`)}
<p>Synchronous by default; <b>TransactionAwareEvent</b> delays until commit; <b>ClusterAwareEvent</b> controls which nodes receive it.</p>
<h4>4. Caching, restrictions and other internals</h4>
${table(["Topic","Key points"],[["Cache regions","entity/query/typesystem regions, eviction policy, size in properties, cluster invalidation"],["Search restrictions","Per type/principal WHERE clauses; <code>disableSearchRestrictions</code> in <code>executeInLocalView</code>"],["Session","JaloSession: user, currency, language, catalog versions; jobs have their own session"],["Hot folders","Spring Integration pipeline: file arrives → header → ImpEx converter → import"],["Media storage","Local, S3, Azure Blob via <code>MediaStorageStrategy</code>; folder qualifiers"],["Populator/converter","Converter creates target, populators fill fields; reusable, ordered"],["Validation","JSR-303 constraints on models; localised messages"],["Layering","platformservices → commerceservices → facades → web"],["Remote debug","<code>./hybrisserver.sh debug</code> then attach IDE on 8000"],["HAC","FlexibleSearch, ImpEx, Groovy console, cache, cluster, log levels, type system"]])}
${iv("Process engine vs cronjob: per-item stateful workflow with waits and retries versus scheduled bulk work. Choose the process engine when you must resume after external events.")}
`;
})();
