/* Practice part: Flow atlas (f1) and Scenario lab (f2) */
(function () {
const {code,info,tip,warn,iv,table,ul,ol,flow,stack,seq,grid,plain,ex,deep}=L;
let n = 0;
const F = (title, diagram, why, fail) => '<h4>' + (++n) + '. ' + title + '</h4>' + diagram + '<p><b>Key points:</b> ' + why + '</p>' + (fail ? '<p><b>Where it breaks:</b> ' + fail + '</p>' : '');

LS.f1 = `
${plain("Interviewers love 'draw the flow'. Each diagram here is one you should be able to redraw on a whiteboard in under two minutes, naming every system, the data passed, and the step that most often fails.")}
${tip("Practice routine: cover the diagram, draw it on paper, then compare. Say aloud the failure point and the fix.")}
${F("Storefront page request (headless, SSR)", seq(["Browser","CDN","SSR server","OCC (api)","Solr / DB"],[[0,1,"GET /c/laptops"],[1,0,"cached HTML? (hit → done)",true],[1,2,"miss → render"],[2,3,"CMS page + product search"],[3,4,"Solr query, CMS from DB/cache"],[4,3,"results",true],[3,2,"JSON (fields=...)",true],[2,1,"HTML (cache with TTL)",true],[1,0,"HTML",true]]), "CDN absorbs most anonymous traffic; SSR calls OCC with small field sets; the browser hydrates and continues as a SPA.", "SSR timeouts when OCC is slow → fall back to client-side rendering; cache stampede after deploy → stagger cache purge.")}
${F("Customer login with Authorization Code + PKCE", seq(["Browser app","Authorization server","OCC API"],[[0,0+1,"redirect /authorize (code_challenge)"],[1,0,"login page → user authenticates",true],[1,0,"redirect back with code",true],[0,1,"POST /token (code + code_verifier)"],[1,0,"access + refresh token",true],[0,2,"API call Bearer token"],[2,0,"user data",true]]), "Required direction after the jdk21 framework update removed password and implicit grants. PKCE protects public clients (SPA, mobile) from code interception.", "Wrong redirect URI registration, clock skew on token validation, refresh token storage in insecure places.")}
${F("Add to cart", flow(["OCC POST entries","CartFacade","CommerceCartService.addToCart","Before-add hooks (rules, limits)","Stock check","Merge or new entry","Calculate cart (prices, promos, tax)","After-add hooks","Return modification status"],3), "Every change ends with a full recalculation; hooks are the upgrade-safe extension points.", "Slow external price/tax calls inside calculation; hot cart rows when many tabs update the same cart.")}
${F("Cart calculation with promotions", flow(["Cart changed","Resolve price rows per entry","Apply discount rows","Build RAO facts (CartRAO, entries, user groups)","Drools fires published rules","Apply actions (discounts, gifts)","Taxes + delivery cost","Totals saved"],4), "Promotion rules only affect carts after they are published to the rule engine module.", "Unpublished rules, large rule sets slowing calculation, stale results on saved carts until recalculated.")}
${F("Place order (B2C)", seq(["Storefront","Checkout facade","Payment (PSP/OPF)","Commerce DB","Process engine"],[[0,1,"place order (idempotency key)"],[1,1+2,"validate cart, lock"],[1,2,"authorize / confirm payment"],[2,1,"accepted",true],[1,3,"create order, reserve stock (one tx)"],[1,4,"start order process (after commit)"],[1,0,"order code",true]]), "One transaction creates the order; side effects start after commit.", "Payment ok but order creation fails → void/reconcile; duplicate submits → lock + lookup by cart.")}
${F("Order fulfilment process", flow(["checkOrder","check payment authorization","fraud check","order placed email","source order","wait for consignments","capture payment","order completed"],4), "Each box is a persisted action; waits resume on events from warehouses or integrations.", "Process stuck in wait because the integration never sends the event → SLA alert + manual trigger.")}
${F("Capture on shipment and refund on return", seq(["Warehouse/ERP","Commerce","PSP","Customer"],[[0,1,"consignment shipped"],[1,2,"capture shipped amount"],[2,1,"capture accepted",true],[1,3,"shipping email + tracking"],[3,1,"return request"],[1,2,"refund (follow-on)"],[2,1,"refund ok",true],[1,3,"refund confirmation"]]), "Capture per consignment allows partial shipments; refunds follow the original capture.", "Authorisation expired for backorders → re-authorise or capture in advance by policy.")}
${F("Catalog: ERP/PIM to live storefront", flow(["S/4 material change","CPI iFlow (map, route)","Integration API → Staged","Approval (workflow)","Catalog sync → Online","Solr update index","CDN purge (if needed)","Visible to customers"],4), "Online is changed only by sync; search reflects data only after indexing.", "Unapproved items not synced; references to unsynced media/categories; update-index query missing changed price rows.")}
${F("Solr indexing (full vs update)", flow(["Cronjob triggers indexer","Indexer query selects items","Value providers build documents","Batch send to Solr","Commit / swap index (full)","Queries hit new data"],3), "Full index builds a new index and swaps; update index processes changed items only.", "Long full index overlapping peak; value providers doing DB calls per product; schema change after Solr upgrade.")}
${F("Product search request", seq(["Storefront","OCC search","Search service","Solr"],[[0,1,"GET products/search?query=tv:relevance:brand:acme"],[1,2,"build search query (facets, sorts, filters)"],[2,3,"Solr query with boosts/filters"],[3,2,"docs + facets",true],[2,1,"convert to ProductData list",true],[1,0,"JSON page",true]]), "Search results come from Solr documents, not the DB: prices/stock shown must be indexed or fetched separately.", "Zero results after failed index; facets with too many values; boosts producing odd ranking.")}
${F("Cache invalidation across nodes", seq(["Node A","Database","Cluster messaging","Node B","Node C"],[[0,1,"UPDATE product"],[0,2,"invalidate PK"],[2,3,"drop cached entry"],[2,4,"drop cached entry"],[3,1,"next read → reload",true]]), "Read-through caches per node, kept consistent by invalidation messages.", "Mass updates cause invalidation storms; brief stale reads possible.")}
${F("B2B order approval", flow(["Buyer places order","Evaluate permissions","Within limits → continue","Exceeded → PENDING_APPROVAL","Workflow task for approver (escalate up hierarchy)","Approve → order process / Reject → cancelled"],3), "Permissions live on units and customers; approvers are found up the unit tree.", "No approver configured → orders stuck; budget periods misconfigured.")}
${F("Quote to order", flow(["Buyer creates quote from cart","Submit to seller","Seller adjusts prices/discounts","Seller approval if discount > threshold","Offer to buyer (expiry)","Buyer accepts","Order with locked quote prices"],4), "Quote prices override normal pricing until expiry.", "Expired quotes still checkoutable; price recalculation overriding quote values.")}
${F("Order replication to S/4HANA (asynchronous)", seq(["Commerce","CPI","S/4HANA","Commerce (status)"],[[0,1,"order event / IDoc ORDERS"],[1,2,"create sales order"],[2,1,"confirmation (order no.)",true],[1,3,"export status OK + ERP id"],[2,1,"delivery / billing events",true],[1,3,"consignment & invoice status"]]), "Commerce stores an export status and retries; status updates must be idempotent and order-tolerant.", "Mapping errors (unit, tax code), duplicate orders on retry without idempotency.")}
${F("Click and collect (BOPIS)", flow(["PDP shows store availability","Customer picks store","Order with pickup delivery mode","Allocate to store warehouse","Store picks (SLA timer)","Ready-for-pickup notification","Customer collects","Capture payment"],4), "Store stock freshness and pick SLA are the critical design points.", "Store has no stock in reality → re-source or cancel; customer never collects → auto-cancel + refund.")}
${F("Return and refund (RMA)", flow(["Customer requests return","Eligibility (window, condition)","Return label","Goods received","Inspection","Refund (payment / store credit)","Restock or write-off"],4), "Refund follows original payment; restock only sellable goods.", "Refund before receipt fraud; partial refunds with promotions (re-allocate discount).")}
${F("Inbound integration via Integration API", seq(["Source (ERP/CPI)","Commerce OData endpoint","Integration services","DB + monitoring"],[[0,1,"POST /odata2webservices/InboundProduct/Products"],[1,2,"resolve items by unique keys"],[2,3,"create/update models (interceptors run)"],[2,3,"InboundRequest record (success/error)"],[1,0,"201/200 or error payload",true]]), "Contract defined by the integration object; monitoring built in.", "Missing referenced items (category not yet created), validation errors, very large payloads.")}
${F("Outbound webhook", seq(["Commerce save","Webhook service","Destination (CPI/endpoint)","Monitoring"],[[0,1,"item saved event (filter applies)"],[1,2,"POST payload from integration object (OAuth)"],[2,1,"2xx / error",true],[1,3,"OutboundRequest log + retry"]]), "Near-real-time push of changes without custom code.", "Endpoint down → retries/backlog; event storms from bulk imports.")}
${F("Hot folder import", flow(["File lands in blob/folder","Channel by file name","Header (catalog, site, sequence)","CSV → ImpEx conversion","ImpEx import","Archive or error folder + alert"],3), "Good for large batch files from legacy systems.", "Partial files picked up too early (use temp names), wrong sequence ordering, silent errors.")}
${F("CCv2 build and deployment", flow(["Push to Git","Cloud Portal build (compile, tests, images)","Choose deployment: mode + data migration","Platform update (type system)","Rolling update of pods per aspect","Health checks pass","Old pods removed","Smoke tests"],4), "Rolling updates need backward-compatible data changes.", "Platform-update failures, incompatible schema changes, missing environment properties.")}
${F("CDC login with Commerce", seq(["Browser","CDC screen-set","Storefront","Commerce"],[[0,1,"login/register"],[1,0,"CDC session + id token",true],[2,3,"exchange token"],[3,1,"verify / fetch profile"],[3,2,"Commerce OAuth token",true]]), "CDC owns identity and consent; Commerce owns commerce data.", "Profile field mapping mismatches; consent not propagated.")}
${F("Cronjob lifecycle", flow(["Trigger fires (cron expression)","Task engine on node group picks it","JobPerformable.perform()","Batches + abort checks","PerformResult (status/result)","Job logs + alert on failure"],3), "Node groups keep heavy jobs away from customer traffic.", "Overlapping runs, no abort handling, jobs running on storefront nodes.")}
`;

/* ------- Scenario lab ------- */
const S = (title, req, ask, design, diagram, fails, trade) =>
  '<details class="scn"><summary><b>' + title + '</b><span class="mu"> — ' + req + '</span></summary>' +
  '<div class="scn-b"><p><b>1. Clarifying questions</b></p>' + L.ul(ask) +
  '<p><b>2. Design</b></p>' + L.ul(design) + diagram +
  '<p><b>3. Failure cases & handling</b></p>' + L.ul(fails) +
  '<p><b>4. Trade-offs</b></p><p>' + trade + '</p></div></details>';

LS.f2 = `
${plain("Each scenario is a realistic client requirement. Open it only after you have answered it aloud yourself using the 4 steps: clarify → design (with a diagram) → failures → trade-offs. Aim for 5–7 minutes per scenario.")}
${S("Flash sale at midnight","1,000 units of a hot product, 50× normal traffic",
 ["Exact stock count and source of truth?","Per-customer limit?","Payment method mix (async methods)?","Bots and fairness expectations?"],
 ["Pre-warm caches and scale api pods; CDN caches PDP HTML with short TTL","Virtual waiting room at CDN for fairness","Stock reservation at add-to-checkout with 10-minute expiry, atomic decrement on a dedicated stock row","Per-customer limit in add-to-cart hook; bot protection at WAF","Promotion pre-published and time-boxed"],
 flow(["Waiting room","PDP (cached)","Add to cart + limit check","Reserve stock (TTL)","Pay","Order","Release unpaid reservations"],4),
 ["Oversell → atomic conditional update (qty >= n)","Reservation leak → expiry job","PSP slow → queue order placement, show pending"],
 "Reserving early prevents overselling but can lock stock in abandoned carts; short TTL balances it.")}
${S("Real-time ERP prices for B2B","Prices must match S/4 contract conditions exactly",
 ["How many customers/products? How often do prices change?","Is 'from' price acceptable on listing pages?","S/4 capacity and latency?"],
 ["Replicate list prices for browse/search","Real-time S/4 pricing for cart/checkout (batched per cart) with 800 ms timeout","Cache per (customer, product) 15 min; invalidate on condition change events","Persist price breakdown on order"],
 seq(["PLP","Commerce","Cache","S/4 pricing"],[[0,1,"list prices (indexed)"],[1,2,"cart: lookup"],[1,3,"miss: batch price call"],[3,1,"net prices",true],[1,2,"store"]]),
 ["S/4 down → list price + 'price confirmed later' or block checkout per business rule","Price differs browse vs cart → clear messaging"],
 "Exactness vs speed: real-time only where it matters (cart/checkout).")}
${S("Six countries, one platform","Different languages, currencies, tax, assortments",
 ["Shared brand or different brands?","Who maintains content per country?","Legal/tax differences, data residency?"],
 ["One product catalog + localised attributes; assortment via Solr filters or country catalogs","BaseSite + BaseStore per country (currency, tax, delivery, warehouses)","Content catalog hierarchy: global → country","Price rows per currency/price group"],
 grid(["Global product catalog|shared products","Global content catalog|brand pages","Country content catalogs|local campaigns","BaseStore per country|currency, tax, warehouses","Solr index per site|language analysers","Price groups|per country/segment"],3),
 ["Translation gaps → fallback language","Sync ordering between catalogs"],
 "Country catalogs give flexibility but multiply sync jobs and governance effort.")}
${S("Buy online, return in store","Returns of online orders at any of 200 stores",
 ["POS system and integration options?","Refund method rules?","Restock into store or ship back to DC?"],
 ["Store POS looks up the online order via API (OCC or integration)","Create ReturnRequest in Commerce, refund via original payment","Stock adjustment for the store warehouse","Customer notification"],
 seq(["Customer","Store POS","Commerce","PSP"],[[0,1,"bring item + order no."],[1,2,"lookup order, create return"],[2,3,"refund"],[3,2,"ok",true],[2,1,"return confirmed",true]]),
 ["Order not found offline → queue and sync later","Duplicate return attempts → lock per order entry"],
 "Commerce as return master keeps one ledger; POS-led returns need reconciliation.")}
${S("Subscriptions for consumables","Customers subscribe to coffee every 4 weeks",
 ["Price lock or current price?","Skip/pause/cancel rules?","Payment token storage via PSP?"],
 ["Subscription type (customer, products, schedule, next date, payment token ref)","Scheduled job creates orders from subscription carts (replenishment style)","PSP stored credentials (merchant-initiated transactions)","Emails before each shipment; self-service changes"],
 flow(["Schedule due","Create cart from subscription","Validate stock/price","Charge stored token","Order + fulfilment","Notify + set next date"],3),
 ["Card expired → dunning emails, retries","Product discontinued → substitute or notify"],
 "Native replenishment vs SAP Subscription Billing: billing complexity decides.")}
${S("Marketplace with third-party sellers","Add 300 sellers to the existing storefront",
 ["Who handles fulfilment and payments to sellers?","Commission model?","Seller product onboarding?"],
 ["Marketplace partner solution or custom: Seller org, offers (product × seller × price × stock)","Split order per seller → consignments","Payments with split-payout PSP","Seller portal for orders/returns"],
 flow(["Seller uploads offers","Offers indexed with product","Customer buys from 2 sellers","Order split per seller","Sellers fulfil","Payout minus commission"],3),
 ["Seller does not ship → SLA, cancel + refund","Disputes → workflow"],
 "Build vs buy: marketplace platforms add speed but another integration.")}
${S("GDPR erasure request","Customer asks to delete all data",
 ["Legal retention requirements for invoices/orders?","Which systems hold PII?"],
 ["Identity in CDC deleted; Commerce customer anonymised (orders kept with pseudonymised data)","Cascade via events to CDP, Emarsys, CRM","Purge logs/backups per retention policy; audit trail of the request"],
 flow(["Request verified","CDC delete","Commerce anonymise","Event to marketing/CRM","Confirm each system","Close request with audit"],3),
 ["One system fails → retry and track per-system status","Data in lower environments → masking policy"],
 "Delete vs anonymise: legal retention vs privacy; document per data category.")}
${S("ERP outage on Black Friday","S/4 unavailable for 3 hours at peak",
 ["Which calls are synchronous today (price, ATP, credit)?","Can orders be accepted without ERP confirmation?"],
 ["Orders persisted and queued for export (retry, back-off)","ATP from cached/indexed stock with safety buffer","Pricing from replicated data","Circuit breakers to fail fast; banner for delayed confirmations"],
 seq(["Checkout","Commerce","Queue","S/4"],[[0,1,"place order"],[1,2,"enqueue export"],[2,3,"retry (down)"],[2,3,"retry later (up)"],[3,1,"confirmations",true]]),
 ["Queue grows → monitoring, capacity","Oversell risk → buffer stock, cancel policy"],
 "Accepting orders keeps revenue but risks oversell; buffers and customer communication mitigate.")}
${S("Personalised homepage without killing cache","Marketing wants segment-specific heroes",
 ["How many segments?","Is SEO content affected?"],
 ["Cache the anonymous page at CDN","Load personalised slots client-side after identifying the segment","Use personalisation customisations/variations or ISS strategies"],
 flow(["CDN cached shell","Browser identifies segment","Fetch personalised slot JSON","Render hero"],4),
 ["Flicker → skeleton placeholders","Segment service slow → default content"],
 "Server-side personalisation breaks CDN caching; edge personalisation is an alternative.")}
${S("Search relevance complaints","'I search red dress and see socks'",
 ["Which queries? Any analytics on zero-result and click-through?","Languages?"],
 ["Analyse search logs; synonyms/stopwords; field boosts (name > category > description)","Adaptive search profiles per category; promoted items","A/B test changes"],
 flow(["Collect query analytics","Identify bad queries","Tune synonyms/boosts/profiles","Test in staging","A/B test","Monitor CTR & zero results"],3),
 ["Changes hurt other queries → regression query set"],
 "Rule tuning vs external AI search: cost vs relevance gains.")}
${S("Migrate Accelerator to Composable Storefront","Old JSP storefront, 40 custom pages",
 ["SEO critical pages? URL structure must stay?","Custom JSP logic that is business logic?"],
 ["Inventory pages/components; move business logic to facades/OCC","Map CMS components to Angular; SSR enabled","Redirect map for changed URLs","Phased go-live per site or section"],
 flow(["Inventory","Extract logic to OCC","Build Angular components","SSR + SEO checks","Parallel run","Cutover + redirects"],3),
 ["SEO drop → keep URLs, canonical, sitemaps","Missing OCC endpoints → build early"],
 "Big-bang is simpler technically, phased is safer for revenue.")}
${S("Million-product catalog import","Daily full feed of 1.2M products from PIM",
 ["Is a delta feed possible?","How fast must changes appear?"],
 ["Move to delta feeds (only changed items)","Parallel import on background nodes, batches, no unnecessary touches","Sync and update index only changed items"],
 flow(["Delta feed","Parallel import (batches)","Delta sync","Update index","Report"],5),
 ["Feed partially fails → per-batch retry, error report","Invalidation storms → off-peak scheduling"],
 "Full feed is simple but expensive; deltas need change tracking at the source.")}
${S("B2B punchout for a key customer","Customer uses Ariba",
 ["cXML or OCI? Level 1 or level 2?","Who approves in the buyer system?"],
 ["Punchout setup endpoint, session creation, cart return as cXML","Purchase order inbound creates the Commerce order","Contract prices for that unit"],
 seq(["Ariba","Commerce","Buyer ERP"],[[0,1,"setup request"],[1,0,"start URL",true],[0,1,"shop"],[1,0,"cart back",true],[0,2,"approval"],[2,1,"PO → order"]]),
 ["PO differs from cart → validate and flag"],
 "Punchout adds integration effort but locks in large customers.")}
${S("Multi-region performance","Customers in EU and APAC, one CCv2 region",
 ["Where is data allowed to live?","Latency targets?"],
 ["CDN with edge caching for both regions","SSR close to users if possible; API calls minimised","Consider separate regional deployment if data residency requires"],
 flow(["APAC user","Edge CDN","Origin EU","Responses cached at edge"],4),
 ["Uncacheable personalised calls → small field sets, parallel calls"],
 "Second region = more cost and data sync complexity.")}
${S("Fraud spike on gift cards","Chargebacks rising",
 ["Which payment methods? Velocity patterns?"],
 ["Fraud check action in order process (score from provider)","Velocity limits per account/card/IP","3DS enforcement for risky orders","Manual review queue"],
 flow(["Order","Fraud score","Low → continue","Medium → manual review","High → cancel + refund"],5),
 ["False positives → review SLA"],
 "Friction vs fraud loss: tune thresholds with data.")}
${S("Price change must be live in 5 minutes","Business changes 50k prices at once",
 ["Prices in Commerce or ERP? Are they indexed in Solr?"],
 ["Import price rows in batches on background nodes","Update index with a price-aware indexer query or partial updates","Avoid touching products unnecessarily"],
 flow(["Price import","Batch commits","Update index (price fields)","CDN TTL expiry","Live"],5),
 ["Index lag → monitor index age"],
 "Real-time price API for PLP removes index lag but costs latency.")}
`;
})();
