/* Part N: latest platform & new integrations (n1..n10) */
(function () {
const {code,info,tip,warn,iv,table,ul,ol,flow,stack,seq,grid,plain,ex,deep,src}=L;
const VERIFY = info("This lesson summarises SAP Learning, SAP knowledge base, SAP product pages and partner sources available in Nov 2026. SAP Help Portal pages could not be machine-read, so confirm version-specific details in your release notes (Help Portal → SAP Commerce Cloud → Update Releases).");

LS.n1 = `
${VERIFY}
<h4>1. How SAP Commerce is released now</h4>
${plain("There is no 'next big version' anymore. 2211 is the long-lived platform generation; SAP ships cumulative update releases (2211.x and, for the new Java line, 2211-jdk21.x). New features usually arrive switched off, and you turn them on when ready.")}
${table(["Concept","Meaning for you"],[["Continuous innovation","Regular update releases inside 2211; stay current to stay supported"],["Feature toggles","New features shipped disabled by default; enable deliberately and test"],["Validity period","Each update release is supported for a limited time; plan upgrade cadence (quarterly is common)"],["Composable Storefront versioning","Numbered 2211.x to match Commerce core (since early 2024)"]])}
<h4>2. The 2211-jdk21 framework update</h4>
${stack(["Java|JDK 21 (SapMachine 21 runtime baseline)","Spring|Spring Framework 6 / Spring Security 6","Jakarta EE|javax.* → jakarta.* package rename","OAuth|Spring Authorization Server; extensions authorizationserver, resourceserver, oauth2commons replace oauth2","Grant types|Resource Owner Password + Implicit removed → Authorization Code (+PKCE)","Rule engine|Drools 8 → 10","Search|Solr 9.8 (9.5 removed from zip)","Composable Storefront|Angular 19, Node.js 22 (per SAP Learning)","SmartEdit|Angular 17 → 19"],"What changed in the jdk21 line")}
${warn("Timelines from SAP Learning: customers on the Aug-2025 JDK 17 update got validity extended from 6 to 12 months with security fixes until end of Q2 2026. A partner blog reports new JDK 17 builds being blocked after 31 Aug 2026. As of today (Nov 2026) you should assume the jdk21 line is mandatory — confirm with SAP.")}
<h4>3. Upgrade playbook (javax → jakarta, Spring 6)</h4>
${flow(["Inventory: custom extensions, libraries, javax imports, OAuth clients","Upgrade 3rd-party libs to Jakarta-compatible versions","Run SAP OpenRewrite recipes","Fix compile errors & removed APIs","Rework OAuth clients & storefront login (no ROPC)","Upgrade Composable Storefront (Angular 19/Node 22)","Reindex Solr 9.8, re-publish promotion rules (Drools 10)","Full regression + performance test","Deploy to staging, then production"],3,"Framework update project plan")}
${code(`
// Typical code changes
import javax.servlet.http.HttpServletRequest;      // before
import jakarta.servlet.http.HttpServletRequest;    // after
import javax.annotation.Resource;                  // before
import jakarta.annotation.Resource;                // after (check your libraries)
import javax.validation.constraints.NotNull;       // before
import jakarta.validation.constraints.NotNull;     // after
`)}
${table(["Known issue area (from SAP KBAs)","What to test"],[["POST requests returning 405","CSRF/token handling with Spring 6 / 6.2 on storefront forms and integrations"],["Backoffice SSO HTTP 500","SAML/SSO configuration after upgrade"],["Encoded URLs → bad request","URL encoding in product codes, SEO URLs, redirects"],["Platform-update pod failing deployment","Type system/data update steps on CCv2 deploy"]])}
${ex("Estimating the upgrade for a 40-extension project", `<ul><li>Week 1: inventory + automated rewrite + dependency upgrades (2 devs).</li><li>Weeks 2-3: compile fixes, OAuth rework, Backoffice/SmartEdit checks.</li><li>Weeks 3-5: Composable Storefront upgrade (Angular 17→19), login flow change.</li><li>Weeks 5-7: regression, performance, Solr reindex, promotion republish, staging soak.</li><li>Risks: unmaintained third-party libraries without Jakarta versions, custom security code, PSP SDKs.</li></ul>`)}
<h4>4. Other recent capabilities worth knowing</h4>
${ul(["OCC performance improvements for product details enabled by default (2211.28).","New REST endpoint for quotes and an OCC API for verification tokens (2211.32).","B2B: unit-level order history; PunchOut enhancements.","Optional platform extension <code>legacyehcache2cacheprovider</code> appeared in 2211-jdk21.19 (cache provider compatibility).","Accelerator (JSP) storefront is legacy; SAP guides customers toward Composable Storefront or headless frontends (a partner blog cites removal in 2028 — verify)."])}
${iv("'How do you keep a Commerce platform current?' — quarterly update cadence, automated regression suite, feature-toggle adoption plan, dependency hygiene, read KBAs/release notes per update, staging soak, and an upgrade owner on the team.")}
${src([["SAP Learning: Listing Important Technology Updates","https://learning.sap.com/courses/sap-commerce-cloud-business-user/showcasing-the-intelligent-selling-services-innovations-cloud-portal-enhancements-and-integration-streamlining_d83943e7-e9a4-4654-a8b6-493b1a77e9d2"],["Help Portal: Update Releases","https://help.sap.com/docs/SAP_COMMERCE_CLOUD_PUBLIC_CLOUD/75d4c3895cb346008545900bffe851ce/cba026d2b36c4ab18f89525df92cc815.html"],["Help Portal: Framework Update","https://help.sap.com/docs/SAP_COMMERCE_CLOUD_PUBLIC_CLOUD/251a1313585a498eb998c2f974f4f338/8f27d88c881f44988000788362909617.html"],["Akkodis JDK21 guide (partner)","https://www.akkodis.com/blog/articles/sap-commerce-cloud-jdk21-upgrade-guide"]])}
`;

LS.n2 = `
${VERIFY}
<h4>1. Composable commerce in the SAP world</h4>
${plain("Instead of putting every new feature inside the Commerce monolith, you build some features as separate small apps next to it (side-by-side) on SAP BTP, and connect them through APIs and events. Commerce stays the core for catalog, cart and order; the rest can evolve independently.")}
${grid(["SAP Commerce Cloud|core: catalog, cart, checkout, order","SAP BTP Kyma runtime|Kubernetes for side-by-side microservices/functions","SAP BTP Cloud Foundry / CAP|business apps with CAP (Node/Java)","SAP Integration Suite|CPI, API Management, Event Mesh/AEM","SAP Cloud Identity Services|IAS/IPS: SSO, user provisioning","SAP Build|low-code apps & process automation"],3,"Extension platform around Commerce")}
<h4>2. In-app vs side-by-side</h4>
${table(["Criterion","In-app (extension in Commerce)","Side-by-side (BTP/Kyma/microservice)"],[["Needs the cart/order transaction","Yes → in-app",""],["Independent release cadence","","Yes"],["Different scaling (e.g. AI inference, image processing)","","Yes"],["Heavy use of platform types/Backoffice","Yes",""],["Shared with other channels (POS, S/4)","","Yes"],["Team skills","Hybris Java","Node/Java/Go, cloud-native"]])}
<h4>3. Typical side-by-side patterns</h4>
${seq(["Commerce","Event broker (Event Mesh / Kafka)","Kyma service","External API"],[[0,1,"order.created event"],[1,2,"deliver"],[2,3,"e.g. loyalty, tax, fraud, analytics"],[2,0,"write back via OCC/Integration API (optional)",true]],"Event-driven extension")}
${ex("Gift-registry as a side-by-side app", `<ol><li>Kyma microservice owns registries (own DB).</li><li>Storefront calls it through API Management with the customer's token (validated against Commerce/IAS).</li><li>When a guest buys a registry item, Commerce publishes order events; the service marks items purchased.</li><li>Commerce remains unaware of registry internals; failure of the service hides the feature, not checkout.</li></ol>`)}
<h4>4. Identity across the landscape</h4>
${ul(["<b>Customers</b>: SAP Customer Data Cloud (CDC) or Commerce's own OAuth authorization server; social login, consent, progressive profiling.","<b>Employees</b>: SAP Cloud Identity Services (IAS) with corporate IdP federation for Backoffice/SmartEdit SSO.","<b>Service-to-service</b>: OAuth2 client credentials; BTP destinations; mTLS where available."])}
<h4>5. API management</h4>
<p>Put OCC and side-by-side APIs behind an API gateway (SAP API Management or CDN/WAF) for rate limiting, keys for partners, analytics and versioning. Keep OCC's own OAuth for user identity.</p>
${iv("'What would you move out of the monolith?' — candidates: recommendations/AI, image processing, loyalty, notifications, analytics, store locator; keep pricing/cart/checkout/order inside unless a central service (OPPS, OMSA) owns them.")}
`;

LS.n3 = `
${VERIFY}
<h4>1. Integration options at a glance</h4>
${table(["Option","Direction","Style","Best for"],[["OCC REST","Inbound (clients)","Sync","Storefronts, apps, partners"],["Integration API (inbound OData)","Inbound","Sync","Master data from ERP/PIM via CPI"],["Outbound sync","Outbound","Async (delta detection + cronjob)","Send changed items to CRM/ERP"],["Webhooks","Outbound","Async event-triggered","Notify external endpoint on item create/update/delete"],["Hot folders / Cloud Hot Folders","Inbound","Batch files","Large CSV/ImpEx loads"],["Events → Kafka / Event Mesh","Outbound","Async events","Event-driven landscapes"],["Custom REST/SOAP clients","Outbound","Sync","Price/tax/ATP lookups"]])}
<h4>2. Integration API concepts</h4>
${stack(["Integration Object|named contract, e.g. 'InboundProduct'","Integration Object Item|types included (Product, Catalog, CatalogVersion, Category...)","Integration Object Item Attribute|which attributes, unique keys, autocreate","Inbound|/odata2webservices/InboundProduct/Products (OData v2, POST upsert)","Outbound|ConsumedDestination + credentials + OutboundSync / Webhook","Monitoring|InboundRequest / OutboundRequest records with payloads & errors"],"Integration API building blocks (modelled in Backoffice 'Integration UI Tool')")}
${code(`
POST /odata2webservices/InboundProduct/Products
Content-Type: application/json
Authorization: Basic ... (integration user) or OAuth
{
  "code": "SKU-9001",
  "name": "Trail Shoe",
  "catalogVersion": { "version": "Staged", "catalog": { "id": "acmeProductCatalog" } },
  "supercategories": [ { "code": "running", "catalogVersion": { "version": "Staged", "catalog": { "id": "acmeProductCatalog" } } } ]
}
`)}
<p>Unique keys defined on the integration object decide whether the call creates or updates; nested items are resolved or created according to the 'autocreate' setting. The integration object is a <b>contract</b> — version it like an API.</p>
<h4>3. Outbound: outbound sync vs webhooks</h4>
${table(["","Outbound sync","Webhooks"],[["Trigger","Cronjob detects deltas via streams","Item event (create/update/delete) as it happens"],["Batching","Yes","Per event"],["Filtering","Stream config (type, where clause)","Optional filter logic per configuration"],["Use","Customer master to CRM every 5 min","Notify an event broker/endpoint immediately"],["Reliability","Retries; delta resumes","Retries; monitor OutboundRequests"]])}
<h4>4. SAP Integration Suite (CPI) with Commerce</h4>
${flow(["S/4HANA (IDoc / OData / event)","CPI iFlow: receive","Map (XSLT/Groovy/graphical)","Enrich & route (content-based)","Commerce Integration API (OData POST)","Error handling: retry, JMS queue, alert"],3,"Master data flow through CPI")}
${ul(["Use JMS queues in CPI for guaranteed delivery and retries; keep iFlows idempotent.","Pre-packaged integration content exists for S/4HANA ↔ Commerce scenarios on the SAP Business Accelerator Hub (api.sap.com); start there before building from scratch.","Monitor in CPI message monitoring and in Commerce InboundRequest records; correlate ids."])}
<h4>5. Event brokers</h4>
${table(["Broker","Notes"],[["SAP Integration Suite, Event Mesh capability","Starter/small-volume event-driven scenarios"],["SAP Integration Suite, advanced event mesh (AEM)","Distributed, multi-broker enterprise event mesh across SAP and non-SAP"],["Kafka (self/partner managed)","High-throughput streaming, replay"]])}
${ex("Customer address changed in Commerce must reach CRM and ERP", `<ol><li>Webhook (or outbound sync stream) on Address/Customer changes with an integration object 'OutboundCustomer'.</li><li>Destination = CPI endpoint (OAuth). CPI fans out to CRM and S/4 (BP update) and handles transformation.</li><li>Idempotency by customer uid + modified time; out-of-order updates ignored if older.</li><li>Errors visible in Commerce OutboundRequest and CPI monitor; alert on backlog.</li></ol>`)}
${iv("'Integration API vs custom OCC endpoint for ERP?' — Integration API for data-centric CRUD with monitoring and no code; custom endpoint when you need business logic/validation beyond upsert or very specific performance tuning.")}
`;

LS.n4 = `
${VERIFY}
<h4>1. SAP's order management offerings</h4>
${plain("Commerce takes the order; something has to decide where to ship from, check availability across stores and warehouses, and orchestrate fulfilment. SAP offers that as cloud services (Order Management foundation, and OMSA for sourcing and availability), which can serve web, stores and marketplaces together.")}
${table(["Offering","What it does","Notes"],[["SAP Commerce order management (warehousing)","Sourcing, allocation, consignments, warehouse tasks inside Commerce","Good for single-channel or mid-size"],["SAP Order Management for Sourcing and Availability (OMSA)","Real-time availability (ATP) and sourcing decisions as a service","BTP service instance + REST APIs for ATP/data ingestion (per SAP KBAs)"],["SAP Order Management foundation (OMF)","Omnichannel order orchestration: routing to fulfilment systems/nodes, fulfilment models","Direct communication with Commerce replaced an older integration package"],["S/4HANA sales & delivery","ERP-based fulfilment","Classic B2B"]])}
<h4>2. Reference flow</h4>
${seq(["Storefront","Commerce","OMSA","OMF","Warehouse/Store"],[[0,1,"PDP / cart availability"],[1,2,"availability for product+location"],[2,1,"ATP per node / date",true],[0,1,"place order"],[1,3,"order handed over"],[3,2,"sourcing decision"],[3,4,"fulfilment request"],[4,3,"shipped / picked up",true],[3,1,"status updates",true]],"Commerce with OMSA + OMF (conceptual)")}
<h4>3. Design topics</h4>
${ul(["<b>Availability data ingestion</b>: stock snapshots and deltas from ERP/WMS/POS into OMSA; freshness SLA.","<b>Caching</b>: don't call ATP for every PLP tile; use Solr stock status for lists, live ATP for PDP/cart.","<b>Reservation</b>: when to reserve (cart vs order) and how to release.","<b>Fulfilment models</b>: ship-from-DC, ship-from-store, click & collect, endless aisle, drop-ship.","<b>Status model</b>: map OMF statuses to customer-friendly order/consignment statuses; idempotent updates.","<b>Joule</b>: SAP announced Joule in Order Management Services for natural-language queries on orders (Jan 2026)."])}
${ex("Choosing between Commerce warehousing and OMF", `${table(["Factor","Commerce warehousing","OMF/OMSA"],[["Channels","Mostly web","Web + stores + marketplaces"],["Nodes","Tens","Hundreds/thousands"],["Store systems integration","Custom","Designed for omnichannel"],["Licensing/cost","Included in Commerce","Separate subscription"],["Team","Hybris devs","Cloud service config + integration"]])}`)}
${iv("'Buy online, pick up in store for 400 stores' — store stock feed frequency, safety stock, OMSA availability by store, reservation on order, store pick confirmation SLA with re-sourcing, customer notifications, inventory reconciliation.")}
${src([["SAP Order Management foundation","https://www.sap.com/cz/products/crm/order-management-system.html"],["SAP News: Order Management Services","https://news.sap.com/2026/01/loyalty-led-growth-sap-order-management-services/"],["SAP Learning: additional order management features","https://learning.sap.com/learning-journeys/expand-upon-technical-essentials-of-sap-commerce-cloud/identifying-additional-order-management-features_fa80706c-4f1f-428b-a14b-3f5bcd93deeb"]])}
`;

LS.n5 = `
${VERIFY}
<h4>1. Customer data stack</h4>
${grid(["SAP Customer Data Cloud (CDC, ex-Gigya)|identity, login, social, consent, profiles","SAP Customer Data Platform (CDP)|unify profiles & events, segments","SAP Emarsys|omnichannel marketing automation","SAP Commerce Cloud|accounts, carts, orders, behaviour","Intelligent Selling Services|recommendations & merchandising"],3,"Who holds what about the customer")}
<h4>2. CDC with Commerce</h4>
${seq(["Browser","CDC (screen-sets)","Composable Storefront","Commerce"],[[0,1,"login / register (CDC screen-set)"],[1,0,"CDC session + id token (JWT)",true],[2,3,"exchange CDC token for Commerce OAuth token"],[3,1,"validate token / fetch profile"],[3,2,"Commerce access token",true]],"CDC login integration (conceptual)")}
${ul(["Commerce side: Gigya/CDC extensions (e.g. a <code>gigyabackoffice</code> extension for configuring the CDC connection, field mapping and sessions).","Storefront side: <code>ng add @spartacus/cdc</code> for Composable Storefront.","CDC becomes the system of record for identity and consent; Commerce stores the customer for commerce data (addresses may be synced either way — decide ownership).","Consent changes in CDC must propagate to Commerce and marketing (Emarsys) quickly."])}
<h4>3. Emarsys with Commerce</h4>
${table(["Data flow","Purpose"],[["Product catalog feed (Commerce → Emarsys)","Recommendations in emails/web"],["Sales/order data (Commerce → Emarsys)","Purchase-based segments, predictive models"],["Contacts + consent (CDC/Commerce → Emarsys)","Addressable audience"],["Web behaviour tracking (storefront JS)","Browse/cart abandonment triggers"],["Order events (Commerce → Emarsys)","Transactional and post-purchase journeys (thank-you, shipping updates)"]])}
${ex("Cart abandonment journey", `<ol><li>Storefront tracking sends cart events (only for consented visitors).</li><li>Emarsys detects no purchase in 2 hours → email with cart items and recommendations.</li><li>Link opens a restore-cart URL (Commerce saved cart/cart guid with secure token).</li><li>Purchase event stops the journey.</li></ol>`)}
<h4>4. Privacy architecture</h4>
${ul(["One consent master (usually CDC); others subscribe to consent changes.","Right to be forgotten must cascade: CDC → Commerce (anonymise) → CDP/Emarsys → logs/analytics.","Data minimisation per system; DPA and region (EU data centres)."])}
${iv("'Who owns the customer profile?' — CDC for identity/consent/preferences, Commerce for commerce data (orders, carts, addresses for checkout), CDP for unified analytics profile; synchronise via events with clear ownership per attribute.")}
${src([["Spartacus docs: CDC integration","https://sap.github.io/spartacus-docs/cdc-integration/"],["Nagarro: Commerce + Emarsys","https://www.nagarro.com/en/blog/sap-commerce-sap-emarsys-integration"]])}
`;

LS.n6 = `
${VERIFY}
<h4>1. Payment options in the SAP Commerce world</h4>
${table(["Option","What it is","Typical use"],[["Open Payment Framework (OPF)","SAP Commerce Cloud payment framework connecting storefront and Commerce to many PSPs through connectors; storefront library <code>@spartacus/opf</code>","Composable Storefront customers wanting many payment methods quickly"],["SAP Digital Payments add-on","BTP SaaS: consumer apps (S/4HANA, Commerce, Subscription Billing) call standard APIs; card entry on add-on-hosted page, tokenised references returned","SAP-centric landscapes, S/4 settlement"],["Direct PSP integration","Custom extension using PSP SDK (Adyen, Stripe, Checkout.com...)","Special requirements, legacy Accelerator"]])}
<h4>2. OPF-style flow</h4>
${seq(["Customer","Composable Storefront (opf lib)","OPF","PSP","Commerce"],[[0,1,"choose payment method"],[1,2,"initiate payment session"],[2,3,"create session"],[3,1,"hosted fields / redirect / wallet",true],[0,3,"pay (3DS if needed)"],[3,2,"result + webhook",true],[2,4,"payment confirmed → place order"]],"Hosted/tokenised payment with OPF (conceptual)")}
${ul(["Partner news: Adyen and Checkout.com (March 2026) announced connectors to SAP's Open Payment Framework.","Keep PCI scope minimal (hosted fields/redirects): Commerce never sees PAN.","Webhooks are authoritative for async methods (bank transfers, BNPL); orders may be created pending payment."])}
<h4>3. Payment architecture decisions</h4>
${table(["Decision","Considerations"],[["Authorize at order, capture at shipment","Needed for physical goods; auth expiry (7-30 days) for backorders → re-auth strategy"],["Immediate capture","Digital goods, subscriptions"],["Order before or after payment?","Create order on payment success (simpler) vs pending orders (needed for async methods)"],["Refund ownership","Commerce (returns) vs ERP/finance; keep transaction ledger in sync"],["Reconciliation","Daily PSP settlement report vs Commerce/ERP; mismatches alert"]])}
${ex("Buy-now-pay-later with async confirmation", `Order created with status PAYMENT_PENDING and stock reserved; BNPL provider confirms by webhook within minutes; process engine wait step resumes on 'PaymentConfirmed' event; timeout after 30 minutes cancels order and releases stock.`)}
${iv("'How do you avoid double charging on retries?' — idempotency keys per payment attempt, PSP references stored before calling, webhook dedupe, reconcile before retry, and void on order failure.")}
${src([["SAP News: Commerce Cloud payment solution (2024)","https://news.sap.com/2024/03/sap-announces-new-commerce-cloud-payment-solution/"],["Checkout.com: SAP OPF","https://www.checkout.com/docs/payments/accept-payments/connect-to-integrated-partners/sap-open-payment-framework.md"],["SAP PRESS: Digital Payments add-on","https://blog.sap-press.com/what-is-the-sap-digital-payments-add-on"]])}
`;

LS.n7 = `
${VERIFY}
<h4>1. AI capabilities around SAP Commerce</h4>
${grid(["Intelligent Selling Services (ISS)|AI recommendations & merchandising carousels","SAP CX AI Toolkit|generative product descriptions, translation, attributes","Joule|SAP's AI copilot across business apps","Search & discovery|AI-enabled contextual search (SAP & partners)","Agent-ready APIs|exposing commerce to AI agents"],3,"AI building blocks")}
<h4>2. Intelligent Selling Services</h4>
${ul(["Successor of context-driven services/merchandising: recommendation types such as trending, related, complementary products.","Business setup: create a <b>product mix</b> → define a <b>strategy</b> (when/what to show) → place a merchandising <b>carousel</b> component → monitor performance dashboards.","Storefront: profile/tracking tag collects behaviour (consent-aware); carousels render via CMS components (Composable Storefront has a merchandising/CDS library).","Licensing per SAP pages has varied (e.g. included with a Joule base package in some regions) — verify."])}
${flow(["Behaviour tracking (consented)","Profile + catalog feed","Strategy (business rules + AI model)","Carousel component in CMS","Click/conversion analytics","Strategy tuning"],3,"Recommendation loop")}
<h4>3. CX AI Toolkit for product content</h4>
${ul(["Generate product descriptions from Commerce product attributes, existing texts and instructions; tone and length options; single or bulk.","Translate names/descriptions/attributes; generate attributes; summarise reviews (per SAP and partner descriptions).","Purchased as part of a Joule premium package via AI units (per SAP page) — confirm commercial terms.","Governance: AI output lands in Staged, human review/approval workflow, then sync. Keep prompts/templates versioned."])}
<h4>4. Designing for AI agents ('agent-ready commerce')</h4>
${table(["Principle","Concretely"],[["Structured, rich product data","Classification attributes complete, units, GTINs, structured descriptions"],["Machine-readable APIs","Well-documented OCC/OpenAPI, stable field sets, clear errors"],["Security for agents","Scoped OAuth clients, rate limits, human confirmation for payments"],["Structured data on pages","schema.org Product/Offer markup for search and AI crawlers"]])}
<h4>5. Building your own AI features responsibly</h4>
${ul(["Retrieval-augmented generation (RAG) over catalog/FAQ for shopping assistants: index product data (Solr/vector store), retrieve, then generate; always ground answers in retrieved data with prices/stock fetched live.","Never let an LLM decide prices, discounts or stock; it can only call your APIs.","Evaluate: answer accuracy, hallucination rate, latency, cost per conversation; log for audit; respect consent/PII."])}
${iv("'Product team wants an AI shopping assistant.' — scope, data readiness, RAG architecture, guardrails, API calls for live data, evaluation metrics, cost, privacy, phased rollout behind a feature flag.")}
${src([["SAP: ISS product recommendations","https://www.sap.com/products/crm/intelligent-selling-services-for-sap-commerce-cloud-product-recommendations.html"],["SAP Learning: ISS overview","https://learning.sap.com/learning-journeys/enabling-ai-based-personalized-product-recommendation-with-intelligent-selling-services-for-sap-commerce-cloud/overview-of-integration-and-implementation-of-intelligent-selling-services-for-sap-commerce-cloud-_bda8bb34-e4bb-4e2a-9448-aeae77e7bd08"],["SAP: CX AI Toolkit product descriptions","https://www.sap.com/uk/products/crm/cx-ai-toolkit-product-descriptions.html"],["SAP: Commerce AI","https://www.sap.com/products/crm/commerce-cloud/commerce-ai.html"]])}
`;

LS.n8 = `
${VERIFY}
<h4>1. When prices and products become complex</h4>
${plain("Some businesses don't sell fixed products at fixed prices: machines configured from options, subscriptions billed monthly, promotions that must be identical in stores and online. For those, specialised SAP services calculate prices and promotions, and Commerce calls them.")}
${table(["Need","SAP building block","Integration idea"],[["Same promotions in POS and online","Omnichannel Promotion Pricing Service (OPPS)","Commerce calls central pricing/promotion service during cart calculation (integration package — verify compatibility)"],["Configurable products (variant configuration)","SAP Variant Configuration and Pricing / SAP CPQ","Configuration UI in storefront, configuration saved on cart entry, pricing from service, order to S/4 with configuration"],["Recurring revenue","SAP Subscription Billing","Subscription products in Commerce; contract and billing in Subscription Billing"],["Complex quotes","Commerce quotes or SAP CPQ","Quote created in CPQ/Commerce; accepted quote converted to order"]])}
<h4>2. Calling external pricing safely</h4>
${seq(["Cart calculation","Pricing adapter","External service","Cache"],[[0,1,"price request (customer, items)"],[1,3,"lookup (customer, sku) key"],[1,2,"call with timeout 800 ms"],[2,1,"prices + promotions",true],[1,3,"store 15 min"],[1,0,"apply; on failure use list price + flag",true]],"External pricing adapter")}
${ul(["Batch requests (all cart lines in one call).","Persist the returned price breakdown on the cart/order entries for audit.","Show clear messaging if fallback prices are used; block checkout if business requires exact price."])}
<h4>3. Configurable products</h4>
${ex("Industrial pump configurator", `<ol><li>Product is a configurable KMAT-like material in S/4; configuration model available to the configuration service.</li><li>PDP opens the configurator; each change calls the service (characteristics, conflicts, price).</li><li>Add to cart stores the configuration id/snapshot on the entry.</li><li>Order replicates to S/4 with the configuration; production/BOM derived there.</li><li>Performance: debounce UI calls, cache knowledge base, handle session timeouts.</li></ol>`)}
${iv("'Why not model every option as a variant?' — combinatorial explosion (millions of variants), rules/constraints and pricing logic belong in a configuration engine.")}
`;

LS.n9 = `
${VERIFY}
<h4>1. Operating Commerce on CCv2</h4>
${stack(["CDN / WAF|edge caching, bot protection","Endpoints & IP filters|Cloud Portal","Aspects (pods)|api, accstorefront, backoffice, backgroundProcessing, js-storefront SSR","Managed services|database, Solr, blob storage, cloud hot folders","Observability|SAP CX Observability (Dynatrace), Cloud Logging System","Cloud Portal + APIs|builds, deployments, properties, backups, scheduled activities"],"Operational layers")}
<h4>2. Observability practice</h4>
${table(["Question","Where to look"],[["Which request is slow and why?","Dynatrace PurePaths/traces: DB time, external calls"],["What failed for order X?","Logs filtered by correlation id / order code"],["Is a node unhealthy?","Pod metrics, restarts, GC, thread pools"],["Is a job overlapping?","Cronjob history, job logs, background node CPU"],["Is integration backlog growing?","Outbound/Inbound request records, CPI monitor, process engine waits"]])}
<h4>3. Release and update cadence</h4>
${flow(["Read update release notes & KBAs","Bump commerceSuiteVersion in branch","Build + automated tests","Enable chosen feature toggles","Staging soak (1-2 weeks)","Production deploy (rolling)","Post-deploy monitoring"],4,"Quarterly update routine")}
<h4>4. Runbook examples</h4>
${ex("Search returns nothing after deployment", `Check Solr health and index status in Backoffice; full index might have failed due to a schema change (e.g. after Solr 9.8 upgrade); run full index on backgroundProcessing; as mitigation keep previous index (swap only on success); add zero-result-rate alert.`)}
${ex("Pods restarting with OOMKilled", `Compare heap settings vs container memory (leave room for metaspace/native); take heap dump before limit; look for large result sets in jobs or session bloat; fix and set alerts on memory trend.`)}
<h4>5. Data operations</h4>
${ul(["Backups/restore through Cloud Portal; test restore regularly.","Copying prod data to staging: mask PII; disable outbound integrations and emails in staging first.","Cloud Hot Folders: monitor processed/error folders; updated SDK libraries in 2025 (KBA 2817992)."])}
${src([["SAP Learning: Maintenance and Operations","https://learning.sap.com/courses/sap-commerce-cloud-developer/maintenance-and-operations"],["SAP Learning: Cloud Portal basics","https://learning.sap.com/courses/setting-up-and-deploying-sap-commerce-cloud/describing-basic-features-of-cloud-portal_bdba970b-e6d8-47ae-a363-53e08a263f4e"]])}
`;

LS.n10 = `
<h4>1. What changes when you become lead/architect</h4>
${table(["Developer","Lead","Architect"],[["Implements stories","Owns delivery of a team, code quality, estimates","Owns solution design across systems, NFRs, decisions"],["Knows APIs","Knows platform internals and trade-offs","Knows landscape, integration patterns, cost, risk"],["Fixes bugs","Runs incidents, mentors","Prevents classes of incidents by design"]])}
<h4>2. Architecture artefacts you should be able to produce</h4>
${ul(["C4 diagrams (context, container, component) of the commerce landscape.","System-of-record matrix (product, price, stock, customer, order, content).","Integration catalogue with SLAs, volumes, patterns, owners.","NFR catalogue with measurable targets.","ADRs for key choices; risk register; roadmap and phasing.","Capacity model and cost model (CCv2 sizing, CDN, third-party services)."])}
<h4>3. Discovery workshop agenda (2 days)</h4>
${ol(["Business goals, KPIs, channels, markets","Current landscape and pain points","Customer journeys (B2C/B2B) end-to-end","Catalog/product data and ownership","Pricing/promotions/tax","Checkout/payment/fraud","Order/fulfilment/returns","Integrations & data migration","NFRs, compliance, security","Organisation, team, timeline, budget"])}
<h4>4. Common architect trade-offs with suggested defaults</h4>
${table(["Trade-off","Default","Change when"],[["Composable Storefront vs custom headless","Composable Storefront","Strong React team + need for non-SAP CMS/edge rendering"],["Replicate vs real-time","Replicate for browse, real-time for transaction","Data volume tiny or freshness critical"],["In-app vs side-by-side","In-app","Independent scaling/release or cross-channel reuse"],["Commerce warehousing vs OMF","Commerce for single channel","Omnichannel with stores"],["CPI vs direct","CPI for SAP-to-SAP and mapping-heavy","Simple point-to-point with no mapping"],["Big-bang vs phased","Phased by market/capability","Hard dependency forces single cutover"]])}
<h4>5. Leading the team</h4>
${ul(["Definition of done includes tests, ImpEx/data, monitoring, documentation, upgrade impact.","Code review guidelines for Commerce: no core copy, layering, transactions, FlexibleSearch performance, security checks.","Knowledge sharing: architecture katas, brown-bag sessions on platform internals, pairing on incidents.","Make upgrades routine (owner + calendar)."])}
<h4>6. Sample architect interview questions with angles</h4>
${table(["Question","What they test"],[["Design a multi-brand, multi-country platform","Site/store/catalog topology, content governance, Solr, pricing"],["How do you secure OCC for partners?","OAuth design, scopes, gateway, monitoring"],["Our checkout fails 3% at peak — approach?","Observability, hypothesis-driven debugging, capacity, dependencies"],["Plan the 2211-jdk21 upgrade","Release strategy, risk, testing, OAuth/storefront impact"],["What would you build side-by-side?","Composable judgement, cost, team"],["How do you handle ERP downtime?","Async patterns, queues, UX degradation, reconciliation"]])}
${tip("Practise drawing: every answer should start with a box diagram and the system-of-record table. Interviewers remember the picture.")}
`;
})();
