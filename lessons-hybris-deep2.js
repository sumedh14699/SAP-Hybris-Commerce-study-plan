/* Architect-level deep dives appended to m6..m10 */
(function () {
const {code,info,tip,warn,iv,table,ul,ol,flow,stack,seq,grid,plain,ex,deep}=L;

LS.m6 += `
${deep("Architect deep dive · Catalog design, synchronisation & product data")}
${plain("A catalog is a folder of products; a catalog version is a copy of that folder. People edit the 'Staged' copy, and a sync job copies approved changes into the 'Online' copy the shop reads. Most catalog problems come from bad folder design (too many copies, or one copy shared by everything) and from slow or broken syncs.")}
<h4>A. Catalog-aware types</h4>
<p>Any custom type that should live in a catalog version (and be synced) must declare itself <b>catalog-aware</b>, otherwise sync ignores it and unique keys clash between Staged and Online.</p>
${code(`
<itemtype code="WarrantyPlan" extends="GenericItem" autocreate="true" generate="true">
  <deployment table="warrantyplans" typecode="32010"/>
  <custom-properties>
    <property name="catalogItemType"><value>java.lang.Boolean.TRUE</value></property>
    <property name="catalogVersionAttributeQualifier"><value>"catalogVersion"</value></property>
    <property name="uniqueKeyAttributeQualifier"><value>"code"</value></property>
  </custom-properties>
  <attributes>
    <attribute qualifier="catalogVersion" type="CatalogVersion"><modifiers optional="false" unique="true"/><persistence type="property"/></attribute>
    <attribute qualifier="code" type="java.lang.String"><modifiers optional="false" unique="true"/><persistence type="property"/></attribute>
  </attributes>
</itemtype>
`)}
<h4>B. How sync works</h4>
${flow(["Sync job (source Staged → target Online)","Find changed items since last sync (sync timestamps)","Copy attributes per descriptor rules","Resolve references to target versions","Create/update/remove in Online","Record ItemSyncTimestamp"],3)}
${table(["Sync setting","Meaning","Example"],[["rootTypes","Types the job starts from","Category, Product, Media, WarrantyPlan"],["Attribute descriptor: copy / partOf / untranslatable","Copy value; deep-copy owned children; keep target value","Product.galleryImages partOf; Product.stock not copied"],["syncPrincipals / syncLanguages","Who may run it; which languages","Only en, de for DE store"],["createNewItems / removeMissingItems","Allow inserts/deletes in target","Usually true"],["Workers / parallelism","Concurrent sync threads","Tune for big catalogs"]])}
${ex("Customers saw products without images for 20 minutes after sync", `<p>Cause: Media was not a root type and the media container sync ran later; products pointed to staged media missing in Online. Fix: include <code>Media</code>/<code>MediaContainer</code> as root types before products (order matters), or sync media in the same job; add a post-sync check job. Long term: delta sync every 15 minutes instead of one big nightly sync.</p>`)}
<h4>C. Catalog topology patterns</h4>
${table(["Pattern","Structure","Good for","Watch out"],[["Single catalog","One product catalog for all sites","One brand, few markets","Market differences handled by restrictions/Solr filters"],["Master + country catalogs","Master Staged → country Staged (sync with overrides) → Online","Country-specific assortment/text","Many syncs; ordering and conflicts"],["Brand catalogs","One per brand, shared content of components","Multi-brand groups","Shared products duplicated or referenced"],["Classification shared","One classification system for all product catalogs","Consistent facets/compare","Governance of attributes"],["Content catalog hierarchy (multi-country)","Global content → regional/country content","Global brand pages with local tweaks","Editor training"]])}
<h4>D. Classification in ImpEx</h4>
${code(`
$clAttrModifiers=system='ElectronicsClassification',version='1.0',translator=de.hybris.platform.catalog.jalo.classification.impex.ClassificationAttributeTranslator,lang=en
$feature1=@screenSize,123[$clAttrModifiers]      # "123" = classification class code
$feature2=@resolution,123[$clAttrModifiers]
INSERT_UPDATE Product;code[unique=true];$feature1;$feature2;$catalogVersion
;TV-55-4K;55;3840x2160;
`)}
<p>Classification attributes are stored as <code>ProductFeature</code> rows, not columns. Great for flexible, PIM-driven attributes; but reading many features per product in a loop is expensive. Index them in Solr for facets.</p>
<h4>E. Variants in practice</h4>
${code(`
# Base product (not sellable) + style variant (colour) + size variant (sellable)
INSERT_UPDATE Product;code[unique=true];name[lang=en];variantType(code);$catalogVersion;approvalStatus(code)
;SHIRT-1;Oxford shirt;ApparelStyleVariantProduct;;approved
INSERT_UPDATE ApparelStyleVariantProduct;code[unique=true];baseProduct(code,$catalogVersion);style[lang=en];variantType(code);$catalogVersion;approvalStatus(code)
;SHIRT-1-BLUE;SHIRT-1;Blue;ApparelSizeVariantProduct;;approved
INSERT_UPDATE ApparelSizeVariantProduct;code[unique=true];baseProduct(code,$catalogVersion);size[lang=en];$catalogVersion;approvalStatus(code)
;SHIRT-1-BLUE-M;SHIRT-1-BLUE;M;;approved
`)}
${tip("Price rows and stock belong on the sellable leaf (size). Content (images, text) belongs on the level where it varies (colour images on style, care text on base).")}
<h4>F. Media architecture</h4>
${ul(["<b>Media</b> rows store metadata; binaries go to a storage strategy (local disk, Azure Blob on CCv2, S3). Use <b>media folders</b> to separate (images, documents, secure invoices).","<b>MediaContainer</b> + <b>MediaFormat</b> + <b>conversion groups</b> produce thumbnails/zoom sizes; on CCv2 an image-processing service or a CDN image service can do resizing on the fly.","Serve public media through a CDN; secure media (invoices) via authenticated URLs, never public folders."])}
<h4>G. PIM and ERP feeding the catalog</h4>
${flow(["ERP: material, basic data","PIM: marketing text, images, attributes","Integration (CPI / Integration API / hot folder)","Staged catalog","Approval workflow","Sync to Online","Solr update index"],4,"Typical enterprise product flow")}
${ul(["Decide the <b>owner per attribute</b> (ERP owns weight, PIM owns description, Commerce owns SEO URLs) and never edit an owned attribute in Commerce manually.","Make imports idempotent and versioned (ignore older messages).","Import into Staged only; Online is changed only by sync."])}
${iv("Design question: '10 countries, 300k products, 30% local assortment, daily price changes.' — One master catalog with country assortment via Solr filters or country catalogs; prices as price rows per currency/price group (or indexed from ERP), delta sync, update indexing every few minutes, full index nightly, and capacity numbers for sync duration.")}
`;

LS.m7 += `
${deep("Architect deep dive · Pricing, taxes & the promotion engine")}
${plain("Price = the base number from a price row that best matches the customer and quantity. Then promotions take money off, vouchers/coupons take more off, taxes are added (or included), delivery costs are added. The art is to decide who owns each number (ERP or Commerce) and in which order rules apply.")}
<h4>A. Price row matching, step by step</h4>
${table(["Row","Product / group","User / group","Currency","Min qty","Price"],[["R1","SKU-1","(any)","EUR","1","100"],["R2","SKU-1","(any)","EUR","10","90"],["R3","SKU-1","Group GOLD","EUR","1","85"],["R4","Group BIKES","Group GOLD","EUR","1","88"]])}
${ex("Which price wins?", `<ul><li>Anonymous customer, qty 1 → R1 = 100.</li><li>Anonymous, qty 12 → R2 = 90 (scale price).</li><li>GOLD customer, qty 1 → candidates R1, R3, R4. Product-specific + user-group-specific R3 is more specific than product-group R4 → 85.</li><li>GOLD, qty 12 → R2 (90) and R3 (85) both match; the engine evaluates the most specific match first; if business wants the <i>lowest</i> price, make it explicit (data or custom strategy). Ambiguity is a data-governance bug.</li></ul>`)}
<ul><li>Price rows also have <b>date ranges</b> (start/end) for scheduled prices, <b>unit</b> and <b>net</b> flags.</li>
<li>For B2B with thousands of contract prices, consider real-time pricing from ERP (S/4HANA conditions) or a pricing service, with caching by (customer, product) and a fallback list price.</li>
<li>Index prices into Solr per currency and per user price group so listing pages never compute prices per product.</li></ul>
<h4>B. Gross vs net, rounding and taxes</h4>
${table(["Store setting","Display","Typical market"],[["Gross (net=false)","Prices include VAT","EU B2C"],["Net (net=true)","Prices exclude tax; tax added at checkout","US, B2B"]])}
${ul(["Rounding: decide line-level vs order-level rounding; currency <code>digits</code> drives rounding. Persist calculated values on the order so later recalculation cannot change historic orders.","US sales tax depends on ship-to address, product tax code and exemptions → external tax engine via a tax strategy, called at checkout with timeout and fallback (estimated tax message).","Store tax breakdown per entry (tax values) for invoices and returns."])}
<h4>C. Promotion engine internals</h4>
${flow(["Business user builds rule (conditions + actions) in Backoffice","Rule compiled to DRL (Drools rule language)","Published to a rules module (KIE module) per site","Cart calculation: CartModel → RAO facts","Drools fires matching rules","Actions → PromotionResult + discounts","Cart totals updated"],4,"From rule editor to discounted cart")}
${table(["Concept","Meaning","Example"],[["Rule template","Reusable starting point","'Percentage discount on cart'"],["Condition","Fact check (y_qualifying_products, y_cart_total, y_qualifying_categories, customer group)","Cart total ≥ 200 EUR and customer in GOLD"],["Action","Effect (order % discount, entry fixed price, free gift, free delivery)","10% off order"],["Priority","Higher fires first","Contract-related 500, campaign 100"],["Rule group (exclusive)","Only one rule of the group applies","Only one 'big sale' rule"],["Stackable flag","Can combine with others","Free shipping stacks with % off"],["Max allowed runs","How many times per cart","Buy 2 get 1, max 3 times"],["Coupon condition","Rule requires a coupon code","SAVE10, or generated multi-codes"]])}
${code(`
# Simplified illustration of a promotion source rule in ImpEx (real JSON has typed parameter definitions)
INSERT_UPDATE PromotionSourceRule;code[unique=true];name[lang=en];priority;maxAllowedRuns;stackable[default=false];website(Identifier)[default=electronicsPromoGrp];conditions;actions
;gold_10pct_over_200;"Gold 10% over 200";200;1;false;;"[{""definitionId"":""y_cart_total"",""parameters"":{""value"":{""type"":""Map(ItemType(Currency),java.math.BigDecimal)"",""value"":{""EUR"":200}},""operator"":{""type"":""Enum(de.hybris.platform.ruledefinitions.AmountOperator)"",""value"":""GREATER_THAN_OR_EQUAL""}},""children"":[]}]";"[{""definitionId"":""y_order_percentage_discount"",""parameters"":{""value"":{""type"":""java.math.BigDecimal"",""value"":10}}}]"
`)}
${tip("After importing rules you must <b>publish</b> them (Backoffice → Promotion rules → Publish) so the KIE module is rebuilt and deployed to nodes.")}
${ex("Black Friday design", `<ol><li>Exclusive rule group 'BF' with three tiered rules (10/15/20% by cart value), highest tier priority highest.</li><li>Free shipping rule stackable.</li><li>Coupon campaign 'BF-VIP' with generated codes, max 1 redemption per customer, total cap 10,000.</li><li>Pre-publish rules in staging, schedule start/end dates, load-test cart calculation (rule count affects calculation time).</li><li>Monitoring: coupon redemption rate, cart calculation latency, error rate.</li></ol>`)}
<h4>D. Custom conditions/actions</h4>
<p>When business needs a condition not provided (e.g. 'customer loyalty tier ≥ SILVER'), you add a RAO attribute (populated by a RAO populator/provider), a condition definition, a rule translator, and register it. That's significant work: first check whether customer groups or existing conditions can express it.</p>
<h4>E. Externalising pricing and promotions</h4>
${table(["Option","When","Integration"],[["Commerce price rows + promotion engine","Web-specific prices/promos, moderate volume","Native"],["S/4HANA pricing (synchronous)","B2B contract pricing, complex conditions","Synchronous order management / pricing call with caching"],["SAP Omnichannel Promotion Pricing Service (OPPS)","Same promotions in store POS and online","Commerce integration calls the central service; check the integration package/compatibility for your release"],["Variant configuration & pricing (configurable products)","Make-to-order/configure-price-quote","SAP Variant Configuration and Pricing service / CPQ"]])}
${iv("'How do you guarantee the price the customer saw is the price charged?' — calculate and persist at order placement, use the same calculation in cart and checkout, re-validate before payment authorisation, honour quote/contract prices, and store price breakdown on the order for audit.")}
`;

LS.m8 += `
${deep("Architect deep dive · Cart, checkout & payment engineering")}
${plain("The cart is a draft order that is recalculated after every change. Checkout fills in address, delivery and payment, then converts the cart into an order in one go. Payment is a separate conversation with a payment provider; you must survive that conversation failing at any point without losing money or orders.")}
<h4>A. Extension points in the cart</h4>
${table(["Hook / strategy","Fires","Example use"],[["CommerceAddToCartMethodHook (before/after)","Add to cart","Block restricted products, attach warranty entry"],["CommerceUpdateCartEntryHook","Quantity change","Enforce max quantity per customer"],["CommerceCartCalculationMethodHook","Before/after calculation","Add surcharge, call external tax"],["CommerceCartMergingStrategy","Login","Merge anonymous cart rules"],["CartValidationStrategy","Before checkout","Remove offline/out-of-stock products"],["CommercePlaceOrderMethodHook","before/after place order, before submit","Loyalty reservation, fraud flags"],["Entry groups (bundles)","Grouped entries","Phone + plan bundle"]])}
${code(`
public class MaxQtyAddToCartHook implements CommerceAddToCartMethodHook {
  @Override public void beforeAddToCart(CommerceCartParameter p) throws CommerceCartModificationException {
    if (p.getQuantity() > maxFor(p.getProduct()))
      throw new CommerceCartModificationException("Max quantity exceeded");
  }
  @Override public void afterAddToCart(CommerceCartParameter p, CommerceCartModification result) { }
}
`)}
<h4>B. Headless checkout with OCC (end to end)</h4>
${code(`
# 1 token (anonymous/client) then create cart
POST /occ/v2/electronics/users/anonymous/carts                         -> { "guid": "a1b2..." }
POST /occ/v2/electronics/users/anonymous/carts/a1b2.../entries          { "product": {"code":"SKU-1"}, "quantity": 1 }
# 2 guest checkout: attach email
PUT  /occ/v2/electronics/users/anonymous/carts/a1b2.../email?email=jo@example.com
# 3 address, delivery mode
POST /occ/v2/electronics/users/anonymous/carts/a1b2.../addresses/delivery   { ...address... }
PUT  /occ/v2/electronics/users/anonymous/carts/a1b2.../deliverymode?deliveryModeId=standard-gross
# 4 payment (tokenised by PSP/OPF; never raw card numbers)
# 5 place order
POST /occ/v2/electronics/users/anonymous/orders?cartId=a1b2...&termsChecked=true
`)}
<p>Exact endpoints and parameters depend on your release and payment integration; read them in your environment's Swagger UI.</p>
<h4>C. Delivery cost and modes</h4>
${ul(["<b>ZoneDeliveryMode</b> with <b>ZoneDeliveryModeValue</b> rows per zone (set of countries), currency and minimum order value → classic 'free over 50'.","Pickup (<b>PickUpDeliveryMode</b>) for click and collect with PointOfService.","External carrier rates: custom delivery cost strategy calling a carrier API with caching per address+cart hash."])}
<h4>D. Payment architecture</h4>
${seq(["Browser","Storefront","Commerce","PSP / OPF","Order process"],[[0,1,"enter card in PSP iframe"],[1,3,"tokenise (card never touches Commerce)"],[1,2,"place order with token/session"],[2,3,"authorize (idempotency key)"],[3,2,"AUTH ACCEPTED / REVIEW / 3DS needed",true],[2,4,"create order, start process"],[4,3,"capture on shipment",false],[3,2,"webhook: capture ok",true]],"Tokenised payment with later capture")}
${table(["State","Ledger entry (PaymentTransactionEntry)","Compensation if later step fails"],[["Authorized","AUTHORIZATION ACCEPTED","Void/cancel authorisation"],["Captured","CAPTURE ACCEPTED","Refund (follow-on)"],["Partially captured","CAPTURE for shipped part","Release remaining auth / refund"],["Review","AUTHORIZATION REVIEW","Hold order; fraud team decides"]])}
${ul(["<b>SCA/3-D Secure</b> (EU PSD2): authorisation may need a challenge redirect; the storefront must handle the round-trip and resume.","<b>Webhooks</b> from PSP are the source of truth for async results; process them idempotently by PSP reference.","Prefer PSP-hosted fields to keep PCI scope at SAQ-A level.","SAP options: <b>Open Payment Framework (OPF)</b> with PSP connectors and the <code>@spartacus/opf</code> storefront library, or the <b>SAP Digital Payments add-on</b> on BTP. See Part N."])}
<h4>E. The place-order transaction</h4>
${flow(["Lock cart (prevent double submit)","Validate cart (stock, prices, promotions recalculated)","Check payment authorisation present","Create OrderModel from cart (clone entries, prices, promotion results)","Reserve stock","Remove cart / mark converted","Publish event → start order process (after commit)","Return order code"],4)}
${ex("Double-click creates two orders", `<p>Two requests hit two nodes at the same time with the same cart. Fixes in layers: UI disables the button; OCC request carries an idempotency key; server-side cart lock (DB row lock or a 'placing' flag with optimistic version check); lookup 'order for cart guid' before creating; unique index on order 'source cart' attribute as last line of defence.</p>`)}
<h4>F. Abandoned and saved carts</h4>
${ul(["Cart removal cronjob with different ages for anonymous (days) vs registered (weeks).","Saved carts (B2B/B2C) are not removed; restore re-validates prices/stock.","Abandoned-cart marketing: publish cart events to a marketing system (e.g. Emarsys) — respect consent."])}
${iv("Whiteboard: 'Design checkout for 2,000 orders/minute with an external PSP and ERP.' Cover idempotency, async ERP export, PSP webhooks, stock reservation strategy (soft reservation at checkout, hard on order), timeouts, scaling the api aspect, DB write hot spots (order code generator, stock rows) and monitoring.")}
`;

LS.m9 += `
${deep("Architect deep dive · Order management, fulfilment & returns")}
${plain("After 'Place order' the real work starts: decide where to ship from, take the money, tell the warehouse, track the parcel, and handle cancellations and returns. This is a long-running workflow, so it lives in the process engine (persisted steps), and often in a separate order management system.")}
<h4>A. Three ways to run order management</h4>
${table(["Option","Where sourcing/fulfilment runs","Choose when"],[["Commerce order management (warehousing extensions)","Inside SAP Commerce: sourcing, allocation, consignments, pick/pack/ship, returns","Mid-size retailer, warehouse users in Backoffice"],["SAP S/4HANA (asynchronous order management)","Order replicated to S/4 (e.g. IDoc/API); S/4 handles delivery, billing; status back","ERP-centric companies, B2B"],["SAP Order Management foundation / OMSA","Cloud services for sourcing & availability and order orchestration","Omnichannel with stores, many nodes, ship-from-store"],["Synchronous order management (S/4 cart)","Cart and pricing live in S/4 in real time","Heavy B2B pricing/ATP from ERP; latency trade-off"]])}
<h4>B. A typical fulfilment process definition</h4>
${code(`
<process name="order-process" start="checkOrder" processClass="de.hybris.platform.orderprocessing.model.OrderProcessModel">
  <action id="checkOrder" bean="checkOrderAction">
    <transition name="OK" to="checkAuthorizeOrderPayment"/><transition name="NOK" to="error"/></action>
  <action id="checkAuthorizeOrderPayment" bean="checkAuthorizeOrderPaymentAction">
    <transition name="OK" to="fraudCheck"/><transition name="NOK" to="authorizationFailedNotification"/></action>
  <action id="fraudCheck" bean="fraudCheckOrderInternalAction">
    <transition name="OK" to="sendOrderPlacedNotification"/><transition name="POTENTIAL" to="manualOrderCheckCSA"/>
    <transition name="FRAUD" to="notifyCustomer"/></action>
  <action id="sendOrderPlacedNotification" bean="sendOrderPlacedNotificationAction">
    <transition name="OK" to="sourceOrder"/></action>
  <action id="sourceOrder" bean="sourceOrderAction">
    <transition name="OK" to="waitForConsignments"/></action>
  <wait id="waitForConsignments" then="takePayment" prependProcessCode="false">
    <event>\${process.code}_ConsignmentsCompleted</event></wait>
  <action id="takePayment" bean="takePaymentAction">
    <transition name="OK" to="success"/><transition name="NOK" to="paymentFailed"/></action>
  <end id="success" state="SUCCEEDED">Order completed</end>
  ...
</process>
`)}
<p>(Simplified; real SAP process files have more steps such as geocoding, sub-processes per consignment, and customer-service review.) Each action is a Spring bean; each <code>wait</code> pauses until an event with the matching name is triggered (e.g. by a warehouse update or a payment webhook).</p>
<h4>C. Sourcing and allocation (warehousing)</h4>
${flow(["Order entries","Location filters (warehouse in delivery country, has stock, POS for pickup)","Sourcing strategies/heuristics (distance, priority, fewest splits)","Sourcing result","Allocation → consignments + stock reservation","Warehouse tasks: pick, pack, ship (ASN)"],3)}
${ex("Ship-from-store with fallback", `<ul><li>Filters: warehouses of type store within 50 km with enough ATP; DC as fallback.</li><li>Strategy: prefer single consignment; if impossible, minimise number of consignments; then distance.</li><li>Store staff confirm pick within SLA (wait step with timeout); on timeout re-source to DC.</li><li>Customer sees two parcels if split; notification per consignment.</li></ul>`)}
<h4>D. Inventory model</h4>
${table(["Field / concept","Meaning"],[["available","Physical stock reported by warehouse/ERP"],["reserved","Allocated to open orders"],["ATP","available − reserved (± safety stock, ± future receipts)"],["overSelling","Allowed negative quantity (pre-orders)"],["inStockStatus","forceInStock / forceOutOfStock / notSpecified"],["Stock level per warehouse","Aggregated per base store for display"]])}
${warn("Hot rows: a best-seller's stock row updated by every order becomes a lock contention point at peak. Mitigate with short transactions, reservation in batches, or soft reservations with periodic reconciliation, and buffer stock for flash sales.")}
<h4>E. Cancellations, returns and refunds</h4>
${table(["Scenario","Flow"],[["Full cancel before allocation","Cancel order, release stock, void auth"],["Partial cancel after consignment created","Cancel consignment entries (warehouse confirms), recalculate, partial refund or reduce capture"],["Return (RMA)","Return request → approval → return label → goods received → inspection → refund + restock (or write-off)"],["Refund to original payment","Follow-on refund on capture transaction; store credit alternative"],["Exchange","Return + new order (often zero-value) linked to the original"]])}
<h4>F. Integration with S/4HANA (asynchronous)</h4>
${seq(["Commerce","Middleware (CPI)","S/4HANA","Carrier"],[[0,1,"order created (event / IDoc ORDERS)"],[1,2,"sales order"],[2,1,"order confirmation + delivery + billing",true],[1,0,"status update (idempotent)",true],[2,3,"shipment"],[3,1,"tracking events",true],[1,0,"consignment shipped + tracking",true]],"Order replication and status feedback")}
${ul(["Commerce keeps an <b>export status</b> on the order (NOTEXPORTED/EXPORTED/FAILED) with retries.","Status updates must handle out-of-order messages (state machine: never move from SHIPPED back to PROCESSING).","Customer-facing order history may be read from S/4 (B2B) or from Commerce's replicated status."])}
${iv("'Order is stuck.' Investigation path: Backoffice business process view (current action, task, error), process log, failed action exception, retries; check wait events never triggered (integration down); fix data; restart action via Backoffice/Groovy; add alert on processes waiting longer than SLA.")}
`;

LS.m10 += `
${deep("Architect deep dive · B2B commerce at enterprise scale")}
${plain("In B2B, the buyer is a company. Many employees order on its behalf, with spending limits, approvals, negotiated prices and invoices. You model the company tree, who can do what, and the money rules, and you usually connect deeply to the ERP that already knows the customer.")}
<h4>A. Organisation model in ImpEx</h4>
${code(`
INSERT_UPDATE B2BUnit;uid[unique=true];name;locName[lang=en];groups(uid);reportingOrganization(uid)
;ACME-HQ;ACME Holding;ACME Holding;;ACME-HQ
;ACME-DE;ACME Germany;ACME Germany;ACME-HQ;ACME-HQ
INSERT_UPDATE B2BCustomer;uid[unique=true];name;email;groups(uid);defaultB2BUnit(uid)
;anna@acme.de;Anna Buyer;anna@acme.de;ACME-DE,b2bcustomergroup;ACME-DE
;max@acme.de;Max Manager;max@acme.de;ACME-DE,b2bapprovergroup;ACME-DE
INSERT_UPDATE B2BOrderThresholdPermission;code[unique=true];unit(uid);threshold;currency(isocode)
;ACME-DE-5K;ACME-DE;5000;EUR
`)}
${grid(["ACME-HQ|admin, budgets, global approver","ACME-DE|buyers, approver Max, cost center CC-DE","ACME-FR|buyers, approver Lea, cost center CC-FR"],3,"Unit hierarchy: approvals escalate upwards")}
<h4>B. Permission evaluation and approval</h4>
${flow(["Buyer places order","Evaluate permissions (customer + groups + units)","All pass → order continues","Any fail → PENDING_APPROVAL","Approval workflow task to approvers of unit (escalate to parent if none)","Approve → order process continues / Reject → order rejected"],3)}
${table(["Permission type","Example"],[["Order threshold","Max 5,000 EUR per order"],["Order threshold per timespan","Max 20,000 EUR per month"],["Budget exceeded","Cost center budget for Q1 exhausted"]])}
<h4>C. B2B checkout specifics</h4>
${ul(["Payment type <b>ACCOUNT</b> (invoice, PO number, cost center) vs <b>CARD</b>.","Delivery addresses from unit, not personal address book.","Quick order / CSV import / reorder; large carts (500+ lines) → cart calculation performance matters.","Scheduled replenishment orders (cart → order on a schedule).","Unit-level order history so managers see the unit's orders (newer 2211 capability)."])}
<h4>D. Quotes</h4>
${flow(["Buyer draft","Buyer submitted","Seller request / draft","Seller submitted (offer)","Buyer accepts → order","Expired / cancelled"],3,"Quote lifecycle (QuoteState values are named similarly in 2211)")}
<p>Quote prices override normal pricing; discounts and validity dates must be locked and re-validated at order conversion. Approval for seller-side discounts above a threshold uses the seller approval process.</p>
<h4>E. Procurement integration (PunchOut)</h4>
${seq(["Buyer in Ariba/Coupa","Commerce (PunchOut)","Buyer's ERP"],[[0,1,"PunchOut setup request (cXML)"],[1,0,"start URL + session",true],[0,1,"shop, build cart"],[1,0,"PunchOut order message (cart returned)",true],[0,2,"approval + PO in buyer system"],[2,1,"purchase order (cXML OrderRequest)"]],"cXML PunchOut flow")}
<h4>F. ERP-centric B2B architecture</h4>
${table(["Need","Typical design"],[["Customer master","B2B units/customers replicated from S/4 business partners"],["Contract pricing","Real-time S/4 pricing call with cache, or replicated condition records into price rows"],["Availability","ATP check against S/4 / OMSA for requested date"],["Credit limit","Check in S/4 at checkout; block or ask approval"],["Invoices, account balance","Read-through from S/4 (document display)"],["Orders","Replicated to S/4 as sales orders; status back"]])}
${ex("Customer-specific catalogs", `<p>Requirement: each company sees only its contracted assortment. Options: (1) user-group-based search restrictions + Solr filter on an indexed 'allowed groups' field; (2) separate product catalogs per segment; (3) runtime filter from ERP list (slow). Recommended: indexed visibility field per customer segment (not per customer) to keep the index small, plus a server-side check in add-to-cart.</p>`)}
${iv("'Design B2B for a manufacturer with 5,000 dealers on S/4HANA.' Cover: org replication, login/SSO, contract price strategy, ATP, credit check, order replication, invoices, approval workflow, PunchOut for large dealers, and a phased rollout.")}
`;
})();
