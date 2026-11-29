/* Full lessons: roadmap r0 and ecosystem technologies t1..t9 */
(function () {
const {code,info,tip,warn,iv,table,ul,ol,flow,stack,seq,grid}=L;

LS.r0 = `
<h4>1. What an SAP Commerce (Hybris) developer actually needs</h4>
<p>The product itself is only about 40% of the job. Real projects combine the platform with a set of surrounding technologies. This map shows what to learn and where it lives in this app.</p>
${grid(["SAP Commerce core|Parts A–D, F (modules m1–m15, x1, x6)","Java 17 + OOP + concurrency|Part J (j1–j7)","DSA + problem solving|Part S and Part G (NeetCode 150)","Spring / Spring Boot|t1","SQL + DB tuning|t2","REST, OAuth2, JSON|t3","TypeScript + Angular (Spartacus)|t4","Docker, K8s, CI/CD, CCv2|t5 + m13","Kafka, microservices, integration|t6","Git, Maven, Ant, testing|t7","SAP landscape: S/4HANA, CPI, OMS|t8","Linux, Groovy, debugging, APM|t9"],3,"Skill map")}
<h4>2. Gap analysis: what the original plan was missing</h4>
${table(["Gap","Why it matters","Where it is now"],[["Full-text learning material","Checklists alone do not teach","Every module now has a full lesson with diagrams"],["Spring Boot and Spring internals","Hybris is Spring; integration services are often Spring Boot","t1"],["SQL and database tuning","Slow FlexibleSearch is slow SQL","t2"],["REST, HTTP, OAuth2, JWT","OCC, integrations, Composable Storefront","t3"],["TypeScript/Angular","Composable Storefront is Angular","t4"],["Docker/Kubernetes/CI","CCv2 is Kubernetes","t5"],["Kafka/messaging, microservices","Order/stock/price integration","t6"],["Git/Maven/Gradle/testing","Daily work, code review","t7"],["SAP S/4HANA, CPI, OMS, CDC, CPQ, Emarsys","Enterprise integration landscape","t8"],["Linux, Groovy, observability","Production debugging","t9"]])}
<h4>3. Suggested study order (about 6 months at 10–12 h/week)</h4>
${table(["Phase","Weeks","Focus"],[["1. Foundations","1–4","Java core (j1–j4), SQL (t2), HTTP/REST (t3), Git (t7); NeetCode arrays/hashing/two pointers"],["2. Platform core","5–10","m1–m5 (architecture, extensions, type system, Spring, FlexibleSearch), ImpEx, Spring (t1)"],["3. Commerce domain","11–16","m6–m10 (catalog, pricing, cart, order, B2B), process engine and cronjobs (x6)"],["4. Integration and front-end","17–20","m11–m12, OCC, OAuth2, Angular basics (t4), Kafka (t6), SAP landscape (t8)"],["5. Cloud and production","21–23","m13–m14, Docker/K8s (t5), tooling (t9), performance, security, testing"],["6. Interview","24+","m15 capstone, business scenarios (x7, x8), DSA mock rounds, STAR stories"]])}
<h4>4. Getting hands-on without licence problems</h4>
${ul(["SAP Commerce is licensed software. Your employer or SAP partner provides the download (SAP for Me / Software Center). Ask for a training system or a sandbox on CCv2.","Without it you can still: study SAP Help Portal and SAP Learning, read sample code on GitHub (e.g. Composable Storefront), build the same patterns in a small Spring Boot + Postgres project (catalog, cart, order, price), and practise ImpEx syntax on paper.","Set up locally: JDK 17, IntelliJ IDEA, Git, Docker Desktop, Node LTS for Angular, Postman, DBeaver, a Kafka container."])}
<h4>5. How to use this app</h4>
${ol(["Open a module and read the <b>Full lesson</b> top to bottom. Open the diagrams; redraw the key one by hand.","Tick off the task list as you cover each point; use ✏️ on a task to write your own note (images supported by paste or upload).","Answer the interview questions aloud before opening the answer.","Do the exercise; write a note with what you built and what broke.","Back up your data regularly with Backup (JSON)."])}
${tip("Depth beats breadth in interviews. For each module be able to explain the idea, show an example, name two failure modes and one trade-off.")}
`;

LS.t1 = `
<h4>1. Why Spring matters for Hybris</h4>
<p>SAP Commerce is built on the Spring Framework: beans, dependency injection, AOP, application contexts. Understanding plain Spring and Spring Boot makes you faster at overriding beans, debugging startup issues and building companion microservices.</p>
<h4>2. Core ideas</h4>
${table(["Concept","Explanation"],[["IoC / DI","The container creates objects and injects dependencies; you declare, not construct."],["Bean","Object managed by the container; scope singleton (default), prototype, request, session."],["ApplicationContext","Registry and factory for beans; supports events, resources, profiles."],["Configuration","XML (Hybris), Java <code>@Configuration</code> + <code>@Bean</code>, annotations <code>@Component/@Service/@Repository</code>."],["Injection","Constructor (preferred), setter, field (<code>@Autowired</code>/<code>@Resource</code>)."],["AOP","Cross-cutting concerns via proxies: transactions, security, logging."],["Profiles / properties","Environment-specific beans and values (<code>@Profile</code>, <code>@Value</code>)."]])}
${code(`
@Configuration
class AppConfig {
  @Bean PriceService priceService(PriceDao dao) { return new DefaultPriceService(dao); }
}

@Service
class OrderService {
  private final PriceService prices; private final PaymentClient payments;
  OrderService(PriceService prices, PaymentClient payments) { this.prices = prices; this.payments = payments; }
  @Transactional
  public Order place(Cart c) { ... }
}
`)}
<h4>3. Bean lifecycle</h4>
${flow(["Instantiate","Populate dependencies","Aware callbacks","BeanPostProcessor (before)","@PostConstruct / init-method","Ready (proxy applied)","@PreDestroy on shutdown"],4,"Singleton bean lifecycle")}
<ul><li><b>Proxies</b>: <code>@Transactional</code>, <code>@Cacheable</code> are implemented by proxies. Calling a proxied method from inside the same class (<b>self-invocation</b>) bypasses the proxy, so the annotation does nothing.</li>
<li><b>Circular dependencies</b>: avoid; constructor injection fails fast and exposes design problems.</li>
<li><b>Transaction propagation</b>: REQUIRED (default, join), REQUIRES_NEW (suspend and start new), NESTED, SUPPORTS... Rollback on RuntimeException by default, not on checked ones.</li></ul>
<h4>4. Spring MVC and REST</h4>
${code(`
@RestController @RequestMapping("/api/products")
class ProductController {
  private final ProductService svc;
  ProductController(ProductService svc) { this.svc = svc; }

  @GetMapping("/{code}")
  ProductDto get(@PathVariable String code) { return svc.find(code); }

  @PostMapping @ResponseStatus(HttpStatus.CREATED)
  ProductDto create(@Valid @RequestBody CreateProduct req) { return svc.create(req); }

  @ExceptionHandler(NotFound.class) @ResponseStatus(HttpStatus.NOT_FOUND)
  ErrorDto notFound(NotFound e) { return new ErrorDto(e.getMessage()); }
}
`)}
<p>Request flow: <b>DispatcherServlet → HandlerMapping → controller → HttpMessageConverter (JSON) → response</b>, with filters/interceptors around it. Hybris storefronts and OCC use the same Spring MVC.</p>
<h4>5. Spring Boot</h4>
<ul><li><b>Auto-configuration</b>: starters (<code>spring-boot-starter-web</code>, <code>-data-jpa</code>, <code>-security</code>, <code>-actuator</code>) configure beans by classpath and properties; override by defining your own bean.</li>
<li><b>application.yml</b>, profiles, <code>@ConfigurationProperties</code>, externalised config (env vars, config server).</li>
<li><b>Actuator</b>: health, metrics, info endpoints; Micrometer → Prometheus.</li>
<li><b>Spring Data JPA</b>: repository interfaces, derived queries, <code>@Query</code>, paging; watch N+1 and lazy loading.</li>
<li><b>Spring Security</b>: filter chain, authentication providers, method security, OAuth2 resource server (validate JWT).</li>
<li><b>Testing</b>: <code>@SpringBootTest</code>, slice tests (<code>@WebMvcTest</code>, <code>@DataJpaTest</code>), Testcontainers.</li></ul>
${code(`
@SpringBootApplication
public class StockServiceApp { public static void main(String[] a) { SpringApplication.run(StockServiceApp.class, a); } }

interface StockRepo extends JpaRepository<StockLevel, Long> { Optional<StockLevel> findBySkuAndWarehouse(String sku, String wh); }
`)}
<h4>6. Hybris-style Spring XML vs Boot</h4>
${table(["Aspect","SAP Commerce","Spring Boot"],[["Config","XML bean files per extension, aliases","Java config + auto-config"],["Overriding","Alias/ID override, load order","Bean override disabled by default; @ConditionalOnMissingBean, profiles"],["Startup","Platform boots contexts","Embedded Tomcat, fast"],["Persistence","ModelService, FlexibleSearch","JPA/Hibernate, SQL"],["Typical use","The commerce monolith","Side services: stock, pricing adapters, notification, integration"]])}
${iv("Explain DI and why constructor injection is preferred, proxy-based @Transactional and self-invocation, bean scopes, how auto-configuration decides, and the difference between @Component and @Bean.")}
`;

LS.t2 = `
<h4>1. Relational basics</h4>
<p>Tables, rows, columns, primary key, foreign key, constraints. Normalise to avoid redundancy (3NF), denormalise deliberately for read performance. Commerce stores items in tables created by the type system (e.g. <code>products</code>, <code>orders</code>, <code>orderentries</code>, localized in <code>*lp</code>).</p>
<h4>2. SQL you must write fluently</h4>
${code(`
SELECT c.name, COUNT(*) AS orders, SUM(o.total) AS revenue
FROM orders o JOIN customers c ON c.id = o.customer_id
WHERE o.created_at >= DATE '2025-01-01' AND o.status <> 'CANCELLED'
GROUP BY c.name HAVING SUM(o.total) > 1000
ORDER BY revenue DESC
LIMIT 10;

-- anti-join: customers with no orders
SELECT c.* FROM customers c LEFT JOIN orders o ON o.customer_id = c.id WHERE o.id IS NULL;
-- window function: latest order per customer
SELECT * FROM (SELECT o.*, ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY created_at DESC) rn FROM orders o) t WHERE rn = 1;
-- CTE
WITH paid AS (SELECT * FROM orders WHERE status='PAID') SELECT customer_id, SUM(total) FROM paid GROUP BY customer_id;
-- 2nd highest salary-style question
SELECT MAX(price) FROM products WHERE price < (SELECT MAX(price) FROM products);
`)}
${table(["Join","Result"],[["INNER","Rows matching in both"],["LEFT","All left rows, matches or NULL"],["RIGHT / FULL","Symmetric / all rows from both"],["CROSS","Cartesian product"],["SELF","Table joined to itself (hierarchies)"]])}
<ul><li>Order: FROM/JOIN → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT.</li>
<li><code>NULL</code> is unknown: use <code>IS NULL</code>, beware <code>NOT IN</code> with NULLs (use NOT EXISTS).</li>
<li>UNION removes duplicates, UNION ALL does not (faster).</li></ul>
<h4>3. Indexes</h4>
${stack(["Root page|keys + pointers","Branch pages|narrow the range","Leaf pages|sorted keys + row locations (linked for range scans)"],"B+tree index: lookup is O(log n) page reads")}
<ul><li>Index on columns used in <b>WHERE, JOIN, ORDER BY</b>. <b>Composite index</b> follows the <b>leftmost prefix</b> rule: (a,b,c) serves a; a,b; a,b,c, not b alone.</li>
<li><b>Covering index</b> contains all selected columns, avoiding table lookups. <b>Selectivity</b> matters: indexing a boolean rarely helps.</li>
<li>Indexes slow writes and use space. Functions on a column (<code>WHERE LOWER(email)=...</code>) defeat the index unless a functional index exists. Leading wildcard <code>LIKE '%x'</code> cannot use it.</li>
<li>Read <b>EXPLAIN / EXPLAIN ANALYZE</b>: scan type (seq vs index), join type, estimated vs actual rows, sort and temp usage.</li></ul>
<h4>4. Transactions and locking</h4>
${table(["Isolation","Prevents","Allows"],[["READ UNCOMMITTED","–","dirty, non-repeatable, phantom"],["READ COMMITTED (typical default)","dirty reads","non-repeatable, phantom"],["REPEATABLE READ","+ non-repeatable","phantom (MySQL InnoDB mostly prevents)"],["SERIALIZABLE","all","slowest, may abort"]])}
<ul><li><b>Deadlock</b>: two transactions wait for each other; DB kills one. Reduce by consistent access order, short transactions.</li>
<li><b>Optimistic locking</b> (version column) vs <b>pessimistic</b> (<code>SELECT … FOR UPDATE</code>).</li>
<li><b>MVCC</b> lets readers not block writers (PostgreSQL, InnoDB, Oracle).</li></ul>
<h4>5. Databases you will meet</h4>
${table(["DB","Notes for Commerce"],[["Azure SQL Database (SQL Server)","The managed database used by SAP Commerce Cloud on CCv2 (Azure); customers cannot access it directly — use HAC/FlexibleSearch, Dynatrace DB views"],["SAP HANA","Column store, in-memory; supported for on-premise installs; strong for analytics, different tuning (merge delta, partitioning)"],["MySQL / MariaDB","Common in older/self-hosted installs"],["PostgreSQL","Supported in recent versions"],["SQL Server / Oracle","Enterprise installs"],["Redis","Cache/session in side services"],["Solr / Elasticsearch","Search, inverted index"],["MongoDB / Cassandra","NoSQL for event/catalog-like side stores"]])}
<p><b>CAP/BASE</b>: under partition, choose consistency or availability; NoSQL often gives eventual consistency. Choose by access pattern, not fashion.</p>
${iv("Be ready to write joins/group-by/window queries live, explain why a query ignores an index, compare isolation levels, and describe how you'd find the slowest queries in production.")}
`;

LS.t3 = `
<h4>1. HTTP</h4>
${seq(["Client","DNS","Server (TLS)","App"],[[0,1,"resolve host"],[1,0,"IP",true],[0,2,"TCP + TLS handshake"],[0,2,"GET /api/orders/42  Authorization: Bearer ..."],[2,3,"route"],[3,0,"200 OK + JSON (via server)",true]],"One HTTP request")}
${table(["Method","Semantics","Idempotent","Safe"],[["GET","Read","yes","yes"],["POST","Create / action","no","no"],["PUT","Replace","yes","no"],["PATCH","Partial update","not guaranteed","no"],["DELETE","Remove","yes","no"]])}
${table(["Status","Meaning"],[["200 / 201 / 204","OK / Created / No content"],["301 / 302 / 304","Redirect / Found / Not modified (cache)"],["400 / 401 / 403 / 404 / 409 / 422 / 429","Bad request / not authenticated / forbidden / not found / conflict / unprocessable / rate limited"],["500 / 502 / 503 / 504","Server error / bad gateway / unavailable / gateway timeout"]])}
<ul><li>Headers: <code>Content-Type</code>, <code>Accept</code>, <code>Authorization</code>, <code>Cache-Control</code>, <code>ETag</code>/<code>If-None-Match</code>, <code>Idempotency-Key</code>, <code>X-Request-Id</code>.</li>
<li>HTTP/2 multiplexing, keep-alive, gzip; CDN caches GET; cookies: <code>HttpOnly</code>, <code>Secure</code>, <code>SameSite</code>.</li>
<li><b>CORS</b>: browser enforces same-origin; server sends <code>Access-Control-Allow-*</code> headers; preflight OPTIONS for non-simple requests.</li></ul>
<h4>2. REST design</h4>
${ul(["Resources as nouns: <code>/orders/42/entries</code>; verbs via HTTP methods.","Consistent errors: <code>{ \"errors\": [{ \"type\":\"ValidationError\",\"message\":\"...\" }] }</code>.","Pagination (<code>page,size</code> or cursor), filtering, sorting; version in path or header; HATEOAS optional.","Idempotency for POST payments/orders via idempotency key.","Contract first: OpenAPI/Swagger; consumer-driven contract tests.","GraphQL: client selects fields, one endpoint; OCC achieves a similar effect with <code>fields</code>."])}
<h4>3. JSON</h4>
${code(`
{ "code": "SKU-1001", "name": "Wireless Mouse",
  "price": { "currencyIso": "USD", "value": 19.99, "formattedValue": "$19.99" },
  "stock": { "stockLevelStatus": "inStock", "stockLevel": 120 } }
`)}
<h4>4. OAuth 2.0 and OpenID Connect</h4>
${table(["Grant","Use"],[["Authorization code + PKCE","Browser/mobile apps with user login (recommended)"],["Client credentials","Machine to machine, anonymous storefront token"],["Resource owner password","Legacy; first-party only (used by older Spartacus/OCC setups)"],["Refresh token","Get new access tokens without re-login"]])}
${seq(["User + app","Auth server","Resource server (API)"],[[0,1,"login + consent (auth code + PKCE)"],[1,0,"access token (short) + refresh",true],[0,2,"API call with Bearer token"],[2,1,"validate signature / introspect",true],[2,0,"200 data",true]],"OAuth2 resource access")}
<ul><li><b>Access token</b> short-lived (minutes); <b>refresh token</b> long-lived, stored securely, rotate. <b>Scopes</b> limit what a token can do.</li>
<li><b>JWT</b>: header.payload.signature (Base64URL); verify signature (<code>RS256</code> with public key), <code>exp</code>, <code>iss</code>, <code>aud</code>; never put secrets in it; cannot revoke easily (use short expiry or token introspection).</li>
<li><b>OIDC</b> adds an <b>ID token</b> and <code>/userinfo</code> on top of OAuth2 for authentication. SAP IAS/Okta/Azure AD as identity providers; SAML for older SSO.</li>
<li>Common vulnerabilities (OWASP): injection, broken auth/access control, XSS, CSRF, SSRF, insecure deserialisation, security misconfiguration. Always validate input, encode output, use parameterised queries, least privilege.</li></ul>
<h4>5. Tools</h4>
${code(`
curl -s -X POST "https://host/authorizationserver/oauth/token" -d "client_id=mobile&client_secret=..&grant_type=client_credentials"
curl -H "Authorization: Bearer $TOKEN" "https://host/occ/v2/electronics/products/123?fields=BASIC"
`)}
<p>Use Postman collections with environments, Swagger UI (OCC exposes it), browser DevTools Network tab, and a proxy like Charles or mitmproxy for mobile debugging.</p>
${iv("Explain the difference between 401 and 403, PUT vs PATCH, idempotency, how a JWT is validated, auth-code with PKCE versus password grant, and how you'd secure an OCC integration with a third party.")}
`;

LS.t4 = `
<h4>1. Why Angular and TypeScript</h4>
<p>SAP Commerce Cloud <b>Composable Storefront</b> (formerly Spartacus) is an Angular library set that talks to <b>OCC</b>. Customisation means TypeScript, Angular modules/components/services, RxJS, NgRx and SCSS. Learn the web basics first.</p>
<h4>2. Web basics</h4>
<ul><li><b>HTML</b>: semantic tags, forms, accessibility (aria, labels). <b>CSS</b>: box model, flexbox, grid, responsive media queries, specificity.</li>
<li><b>JavaScript</b>: <code>let/const</code>, arrow functions, closures, <code>this</code>, prototypes, modules, <b>event loop</b> (call stack, microtasks, macrotasks), Promises, <code>async/await</code>, destructuring, spread, array methods (map/filter/reduce).</li></ul>
${code(`
const total = cart.entries.filter(e => e.qty > 0).reduce((s, e) => s + e.qty * e.price, 0);
async function load(code) {
  const r = await fetch('/occ/v2/electronics/products/' + code);
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}
`)}
<h4>3. TypeScript</h4>
${code(`
interface Product { code: string; name: string; price?: { value: number; currencyIso: string } }
type Status = 'CREATED' | 'PAID' | 'SHIPPED';                   // union / literal types
function total<T extends { price: number }>(items: T[]): number { return items.reduce((s, i) => s + i.price, 0); }
const p: Product = { code: 'A', name: 'Mouse' };
const city = user?.address?.city ?? 'unknown';                 // optional chaining, nullish coalescing
`)}
<p>Static types, interfaces, generics, enums, union/intersection types, <code>readonly</code>, utility types (<code>Partial</code>, <code>Pick</code>, <code>Omit</code>), strict null checks.</p>
<h4>4. Angular architecture</h4>
${stack(["Module / standalone components|Compilation context and DI scope","Component|Template + class + styles; inputs/outputs","Service (Injectable)|Shared logic, HTTP calls, state","Router|Lazy-loaded routes, guards, resolvers","RxJS|Observables for async data flows","NgRx (optional)|Store, actions, reducers, effects"],"Angular building blocks")}
${code(`
@Component({ selector: 'app-product-card', template: \`<h3>{{ product.name }}</h3><button (click)="add.emit(product)">Add</button>\` })
export class ProductCardComponent { @Input() product!: Product; @Output() add = new EventEmitter<Product>(); }

@Injectable({ providedIn: 'root' })
export class ProductService {
  constructor(private http: HttpClient) {}
  get(code: string) { return this.http.get<Product>('/occ/v2/electronics/products/' + code); }
}
// template:  <app-product-card *ngFor="let p of products$ | async" [product]="p" (add)="onAdd($event)">
`)}
<ul><li><b>Change detection</b> (Default vs OnPush), unsubscribe from observables (async pipe), <code>switchMap/mergeMap/concatMap</code> semantics, <code>debounceTime</code> for search boxes, lazy loading modules, SSR for SEO.</li>
<li>Reactive forms, interceptors (auth tokens, error handling), guards, environment configs, unit tests (Jasmine/Karma or Jest), e2e (Cypress/Playwright).</li></ul>
<h4>5. Composable Storefront specifics</h4>
${table(["Concept","Meaning"],[["Libraries","@spartacus/core, storefront, cart, checkout, user, product, smartedit ... (check the compatibility matrix for Angular version)"],["CMS mapping","<code>cmsComponents</code> config maps a CMS typeCode to an Angular component"],["Outlets","Insert, replace or wrap parts of a template without forking"],["Config","<code>provideConfig</code>: backend base URL, base site, OCC endpoints, i18n"],["Facades","Services/facades wrapping NgRx state (CartFacade etc.)"],["Occ endpoints config","Override URL patterns and field sets per endpoint"],["SSR / prerender","Node.js server for SEO; cache pages, careful with browser-only APIs"],["Styling","SCSS, CSS variables, design tokens"]])}
${code(`
provideConfig(<CmsConfig>{ cmsComponents: { MyBannerComponent: { component: MyBannerComponent } } })
// Outlet:  <ng-template cxOutlet="ProductSummary" cxOutletPos="after"> ... </ng-template>
`)}
<p>Upgrade approach: stay close to standard, extend through config/outlets/facades, avoid copying whole components, update libraries with Angular schematics.</p>
${iv("Expect: explain Observable vs Promise, change detection, how you'd add a field returned by a custom OCC endpoint to the PDP, SSR trade-offs, and how you'd keep Composable Storefront upgradable.")}
`;

LS.t5 = `
<h4>1. Docker</h4>
${flow(["Dockerfile","docker build -> image","docker run -> container","Registry (push/pull)"],4,"Image to container")}
${code(`
FROM eclipse-temurin:17-jre
WORKDIR /app
COPY target/app.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java","-XX:MaxRAMPercentage=75","-jar","app.jar"]
`)}
${code(`
docker build -t shop/stock:1.0 .
docker run -d -p 8080:8080 --name stock -e SPRING_PROFILES_ACTIVE=dev shop/stock:1.0
docker ps; docker logs -f stock; docker exec -it stock sh; docker stop stock
docker compose up -d        # multi-container: app + postgres + kafka + solr
`)}
<ul><li>Layers cached by Dockerfile order (copy dependencies first). Multi-stage builds keep images small. Run as non-root. Volumes for data. Never bake secrets into images.</li>
<li>Containers share the host kernel (lighter than VMs); the JVM must be container-aware (heap as % of memory).</li></ul>
<h4>2. Kubernetes</h4>
${stack(["Cluster|control plane + worker nodes","Namespace|logical separation (dev, stage, prod)","Deployment|desired replicas, rolling update strategy","ReplicaSet / Pods|running containers","Service|stable virtual IP and load balancing","Ingress|HTTP routing, TLS, host/path rules","ConfigMap / Secret|configuration injected as env or files","PersistentVolume|stateful storage"],"Kubernetes objects")}
${code(`
apiVersion: apps/v1
kind: Deployment
metadata: { name: stock }
spec:
  replicas: 3
  selector: { matchLabels: { app: stock } }
  strategy: { type: RollingUpdate, rollingUpdate: { maxUnavailable: 0, maxSurge: 1 } }
  template:
    metadata: { labels: { app: stock } }
    spec:
      containers:
        - name: stock
          image: shop/stock:1.0
          ports: [{ containerPort: 8080 }]
          resources: { requests: { cpu: 250m, memory: 512Mi }, limits: { memory: 1Gi } }
          readinessProbe: { httpGet: { path: /actuator/health/readiness, port: 8080 } }
          livenessProbe:  { httpGet: { path: /actuator/health/liveness,  port: 8080 } }
`)}
${code(`
kubectl get pods -n prod
kubectl describe pod stock-abc    # events: why it won't start
kubectl logs -f stock-abc --previous
kubectl rollout status deploy/stock ; kubectl rollout undo deploy/stock
kubectl top pods ; kubectl exec -it stock-abc -- sh
`)}
<ul><li>Typical failures: <b>CrashLoopBackOff</b> (app exits), <b>ImagePullBackOff</b>, <b>OOMKilled</b> (limit too low), failing readiness probe (no traffic), pending (no capacity).</li>
<li>HPA scales on CPU/custom metrics. Commerce on CCv2: each aspect is its own scaled deployment. Stateful parts (DB, Solr) are managed by SAP.</li></ul>
<h4>3. CI/CD</h4>
${flow(["Commit / PR","Build + unit tests","Static analysis (Sonar), dependency scan","Package image/artifact","Deploy to dev","Integration + API tests","Approval","Deploy stage then prod","Smoke tests + monitoring"],5,"Pipeline stages")}
<ul><li>Tools: Jenkins, GitHub Actions, GitLab CI, Azure DevOps; CCv2 Cloud Portal build/deploy APIs.</li>
<li>Strategies: <b>rolling</b>, <b>blue/green</b>, <b>canary</b>; feature flags to separate deploy from release; DB migrations backwards compatible; automated rollback criteria.</li>
<li>Infrastructure as code: Terraform; config via Helm/Kustomize; secrets via vault/Key Vault.</li></ul>
${code(`
# GitHub Actions
name: build
on: [push]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-java@v4
        with: { distribution: temurin, java-version: 17 }
      - run: mvn -B verify
`)}
${iv("Be able to explain a rolling update, why readiness and liveness probes differ, what OOMKilled means, how you'd roll back, and how DB migrations fit in with zero-downtime deploys.")}
`;

LS.t6 = `
<h4>1. Monolith vs microservices</h4>
${table(["","Monolith (Commerce)","Microservices"],[["Deploy","One unit","Independent services"],["Data","Shared DB","DB per service"],["Scaling","Whole app (or aspects)","Per service"],["Complexity","Inside the code","In the network, ops, data consistency"],["Good for","Cohesive domain, small teams","Independent teams, different scaling needs"]])}
<p>SAP Commerce is a modular monolith plus <b>Commerce-composable services</b> around it: payment, search, content, stock, price services built as separate services reached via APIs/events. Know the trade-offs; do not split without a reason.</p>
<h4>2. Messaging and Kafka</h4>
${seq(["Producer (Commerce)","Kafka topic: orders","Consumer A (ERP adapter)","Consumer B (Email)"],[[0,1,"publish OrderPlaced"],[1,2,"deliver (group 1)"],[1,3,"deliver (group 2)"],[2,1,"commit offset",true]],"Publish/subscribe with consumer groups")}
<ul><li><b>Topic</b> split into <b>partitions</b> (ordering is per partition; key decides partition). <b>Consumer group</b>: each partition read by one consumer in the group; scale consumers up to partition count. <b>Offset</b>: consumer's position, committed to Kafka.</li>
<li><b>Delivery semantics</b>: at-most-once, <b>at-least-once</b> (default; duplicates possible → consumers must be idempotent), exactly-once (transactions, idempotent producer, inside Kafka).</li>
<li><b>Retention</b>: log is kept by time/size, enabling replay. <b>Compaction</b>: keep last value per key.</li>
<li><b>Dead-letter topic</b> for poison messages; retry topics with back-off; schema registry (Avro/JSON schema) for contracts.</li>
<li>Alternatives: RabbitMQ (queues, routing), SAP Event Mesh / Advanced Event Mesh, Azure Service Bus, JMS.</li></ul>
${code(`
@KafkaListener(topics = "order-events", groupId = "erp-adapter")
void on(OrderPlaced e) {
  if (processed.exists(e.eventId())) return;          // idempotency
  erp.send(e); processed.save(e.eventId());
}
`)}
<h4>3. Integration patterns</h4>
${table(["Pattern","Idea","Use"],[["Request/reply (sync)","Caller waits","Price check, tax"],["Fire and forget / event","Publish, do not wait","Order placed"],["Outbox","Write event in same DB transaction as data; relay publishes","Avoid dual-write inconsistency"],["Saga","Series of local transactions with compensation","Order → payment → stock → shipping"],["Idempotent consumer","Dedupe by key","At-least-once delivery"],["CDC (Debezium)","Stream DB changes","Search indexing, sync"],["API gateway","Single entry: auth, rate limit, routing","OCC fronting"],["Circuit breaker, retry, timeout, bulkhead","Resilience4j","Every outbound call"],["Anti-corruption layer","Translate foreign model to yours","ERP data mapping"]])}
${flow(["Order saved + outbox row (one transaction)","Relay/CDC reads outbox","Publish to Kafka","ERP / OMS consumers","Status event back","Update order"],3,"Outbox pattern with asynchronous ERP integration")}
<h4>4. Consistency and failure</h4>
<ul><li>No distributed transactions across services; embrace <b>eventual consistency</b> and compensations (refund, restock).</li>
<li>Design for <b>duplicates, out-of-order, late</b> messages: version numbers, state machines, idempotency keys.</li>
<li>Observability: correlation id across hops, distributed tracing (OpenTelemetry), lag metrics for consumers.</li></ul>
<h4>5. In SAP Commerce</h4>
${ul(["Kafka integration modules / <b>Integration API</b> and outbound sync send data to external targets.","<b>Data Hub</b> (legacy staging area) is replaced by Integration API, ImpEx, Kafka and SAP CPI patterns.","Order export to ERP/OMS via <code>sapordermgmt</code>/<code>sapmodel</code> style adapters or custom actions inside order process with retries.","Stock/price pushes from ERP via ImpEx hot folders or API."])}
${iv("Design: order placed must reach ERP exactly once effectively. Answer: outbox + at-least-once + idempotent receiver + monitoring + DLQ + reconciliation report.")}
`;

LS.t7 = `
<h4>1. Git</h4>
${flow(["Working dir","git add -> staging","git commit -> local repo","git push -> remote","PR / review / merge"],5)}
${code(`
git clone url; git checkout -b feature/ABC-123
git status; git diff; git add -p; git commit -m "ABC-123: validate warranty months"
git fetch; git rebase origin/main        # or: git merge origin/main
git push -u origin feature/ABC-123
git stash; git stash pop; git cherry-pick <sha>; git revert <sha>
git log --oneline --graph --decorate; git bisect start
git reset --soft HEAD~1                  # undo commit, keep changes
`)}
<ul><li><b>merge</b> keeps history with a merge commit; <b>rebase</b> rewrites your branch on top of the target for linear history (never rebase shared branches). <b>Squash merge</b> collapses a PR to one commit.</li>
<li>Branching: trunk-based with short branches, or gitflow (develop/release/hotfix). Small PRs, descriptive messages, no secrets, <code>.gitignore</code> for build output (<code>hybris/bin/platform</code> is not committed on CCv2; only custom code and config).</li>
<li>Resolve conflicts by understanding both changes; run tests after.</li></ul>
<h4>2. Build tools</h4>
${table(["Tool","Role","Key points"],[["Ant","SAP Commerce build (build.xml, extension macros)","<code>ant clean all</code>, <code>ant updatesystem</code>, <code>ant customize</code>"],["Maven","Dependency + lifecycle","<code>pom.xml</code>, <code>mvn clean verify</code>, scopes, BOM, <code>mvn dependency:tree</code>"],["Gradle","Flexible build","<code>build.gradle</code>, tasks, incremental builds, wrapper (<code>gradlew</code>)"],["npm / Angular CLI","Front-end build","<code>package.json</code>, lock file, <code>ng build</code>, <code>ng serve</code>"]])}
${code(`
<dependency>
  <groupId>org.springframework.boot</groupId><artifactId>spring-boot-starter-web</artifactId>
  <version>3.3.0</version>
</dependency>
`)}
<ul><li>Dependency hell: transitive conflicts, version ranges; pin versions; use a BOM; scan with OWASP Dependency-Check / Snyk.</li>
<li>SAP Commerce brings many third-party jars; custom extensions may place libs in <code>lib/</code> or use Maven integration (extension <code>external-dependencies.xml</code>).</li></ul>
<h4>3. Code quality and review</h4>
${ul(["Checkstyle/SonarQube rules, SpotBugs, formatter; fail the build on blocker issues.","Review checklist: correctness, edge cases, naming, tests, security (input validation, secrets), performance (queries in loops), upgrade safety (no core copy).","Definition of done: tests, docs/ImpEx, migration notes, feature flags, monitoring."])}
<h4>4. Testing strategy</h4>
${table(["Level","Examples","Share"],[["Unit","JUnit + Mockito","70%"],["Integration / component","ServicelayerTest, Testcontainers","20%"],["API / contract","REST Assured, Postman, Pact","7%"],["E2E / UI","Cypress, Playwright, Selenium","3%"]])}
<p>TDD cycle: red → green → refactor. Test doubles: dummy, stub, mock, spy, fake. Flaky tests: remove time/network/order dependence. Performance tests: JMeter/Gatling with realistic data and think time.</p>
${iv("Rebase vs merge, undoing a pushed commit (revert), how you review a PR, how you structure tests for a service with external dependencies.")}
`;

LS.t8 = `
<h4>1. The enterprise landscape around SAP Commerce</h4>
${grid(["SAP S/4HANA|ERP: master data, pricing, finance, delivery","SAP CPI / Integration Suite|iFlows, mapping, adapters","SAP Commerce Cloud|storefront, catalog, cart, order","SAP Order Management (OMS)|sourcing, ATP, fulfilment","SAP Customer Data Cloud|identity, consent, SSO","SAP Emarsys|marketing automation","SAP CPQ / Configure Price Quote|complex quotes","SAP Service Cloud|customer service","SAP Commerce Orchestration|composable services & events","SAP Cloud Identity Services|auth","SAP Business Technology Platform|extensions, Kyma/CAP","3rd party: PSP, tax, search, CDN|Adyen, Avalara, Algolia, Akamai"],3,"Typical systems integrated with Commerce")}
<h4>2. Who owns what</h4>
${table(["Data/Process","Typical system of record","Flow"],[["Material / product master","S/4HANA or PIM","ERP → Commerce (catalog sync)"],["Customer account","CDC / IAS or Commerce","Registration → CDC → Commerce"],["Price","S/4HANA conditions or Commerce","Replicate or call real time"],["Stock / ATP","ERP/OMS","Events or API to Commerce"],["Cart & checkout","Commerce","—"],["Order","Commerce until handed to ERP/OMS","Commerce → ERP/OMS; status back"],["Invoice & payment settlement","ERP / PSP","Back-office"],["Content","Commerce WCMS or headless CMS","—"]])}
<h4>3. Integration technologies</h4>
<ul><li><b>SAP Cloud Integration (CPI)</b>: iFlows with adapters (HTTP, SOAP, IDoc, OData, SFTP), mapping, content-based routing, error handling, monitoring.</li>
<li><b>IDoc</b> (SAP's EDI-like message format), <b>BAPI/RFC</b>, <b>OData</b> services, <b>SOAP</b>. Commerce's SAP integration packages (<i>sapcoreconfiguration</i>, <i>sapproductconfig</i>, <i>sapordermgmtb2bfacades</i>…) support these.</li>
<li><b>Integration Pack for SAP Commerce / Integration API</b>: define integration objects and expose OData-like endpoints for inbound/outbound data.</li>
<li><b>Hot folders</b> (CSV/ImpEx over SFTP/Azure Blob) for batch master data.</li>
<li><b>Webhooks / events</b> from PSP, carrier and OMS.</li></ul>
${flow(["S/4HANA product change","IDoc / event","CPI iFlow maps to Commerce format","Integration API / ImpEx import","Staged catalog","Approve + sync to Online","Solr index update"],4,"Product master data replication")}
<h4>4. Other relevant products and concepts</h4>
${table(["Term","Meaning"],[["Composable Storefront","Angular storefront on OCC"],["Commerce Cloud Public Cloud (CCv2)","SAP-managed Kubernetes hosting"],["Cloud Portal / Cloud CLI","Build, deploy, configure"],["Commerce Orchestration Services","Event-driven composition of services"],["Contentful, Adobe AEM, other headless CMS","Content integrations"],["PIM (Akeneo, Pimcore, SAP PIM)","Product information source"],["Search (Algolia, Solr, SAP Search & Recommendations)","Merchandising and search"],["CDN (Akamai, Cloudflare, Azure Front Door)","Edge cache, WAF"],["Observability (Dynatrace, Kibana, Grafana)","Monitoring and logs"]])}
<p>Also be aware of: <b>GDPR/consent</b>, <b>PCI DSS</b> (payments), <b>accessibility (WCAG)</b>, <b>multi-site/multi-currency/tax</b>, <b>SEO (SSR, sitemaps, canonical URLs, structured data)</b>.</p>
${iv("Prepare to draw the landscape for a retailer (ERP, CPI, Commerce, OMS, PSP, CDC, CDN) and say who owns each datum, how it flows, and what happens when each link is down.")}
`;

LS.t9 = `
<h4>1. Linux survival kit</h4>
${code(`
ls -lah; cd; pwd; cat file; less file; tail -f logs/tomcat/console.log; grep -rn "ERROR" logs/ | head
ps aux | grep java; top / htop; df -h; free -m; du -sh *; kill -3 <pid>   # SIGQUIT = thread dump to stdout
netstat -tulpn / ss -ltnp; curl -v url; ssh user@host; scp file host:/path; chmod 640 f; chown user f
find . -name "*.impex"; sed -i 's/a/b/' f; awk '{print $1}' f; sort | uniq -c | sort -nr | head
`)}
<h4>2. HAC and Groovy console</h4>
<p>The <b>Hybris Administration Console</b> (<code>/hac</code>) offers: FlexibleSearch and SQL console, ImpEx import, Groovy scripting (Console → Scripting Languages), type system, cache, cluster, logging levels, monitoring, platform update/initialize, cronjob overview. Groovy runs inside the platform, with Spring beans available.</p>
${code(`
// Groovy console (commit mode off by default: run read-only first!)
def svc = spring.getBean("productService")
def p = svc.getProductForCode("SKU-1001")
println p.name
// to persist: tick "Commit" checkbox, use modelService.save(p)
import de.hybris.platform.servicelayer.search.FlexibleSearchQuery
def r = spring.getBean("flexibleSearchService").search("SELECT {pk} FROM {Product} WHERE {code} LIKE 'SKU%'").result
println r.size()
`)}
${warn("Groovy and ImpEx on production can change real data instantly. Review scripts in code review, run with commit off first, and keep an audit trail.")}
<h4>3. Logging and debugging</h4>
<ul><li>Log config: log4j2 <code>log4j2.xml</code>; change levels at runtime in HAC. Useful loggers: <code>de.hybris.platform.servicelayer.interceptor</code>, <code>org.apache.http</code>, <code>de.hybris.platform.persistence</code> (SQL, with <code>db.log.sql=true</code> style properties in non-prod).</li>
<li><b>Remote debug</b>: <code>./hybrisserver.sh debug</code> (port 8000), IntelliJ remote JVM debug config; use conditional breakpoints.</li>
<li><b>Source code of platform</b>: attach sources/decompile (the platform jars are available) to learn why behaviour differs.</li></ul>
<h4>4. JVM and production tooling</h4>
${table(["Need","Tool"],[["Thread dump","jstack / jcmd Thread.print / kill -3"],["Heap dump + analysis","jcmd GC.heap_dump + Eclipse MAT"],["Live JVM view","VisualVM, JConsole, JMC + JFR (Flight Recorder)"],["Profiling","async-profiler (flame graphs), YourKit, JFR"],["APM and tracing","Dynatrace (CCv2), New Relic, OpenTelemetry"],["Logs","Kibana (CCv2), Splunk, ELK"],["Metrics/alerts","Prometheus + Grafana, Dynatrace"],["Network","curl, tcpdump, Wireshark, browser DevTools"],["DB","Slow query log, EXPLAIN, DBeaver"]])}
<h4>5. Incident method</h4>
${flow(["Detect (alert/customer)","Triage: scope, severity, recent change","Mitigate (rollback, scale, disable feature)","Diagnose with data (logs, dumps, metrics)","Fix + verify","Post-mortem: root cause, actions"],3,"Handling a production incident")}
${iv("Have 2 incident stories ready in STAR format with numbers: symptom, evidence you gathered (dumps, SQL, metrics), root cause, fix, prevention.")}
`;
})();
