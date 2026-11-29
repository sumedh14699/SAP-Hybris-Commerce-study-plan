/* Part K: Cloud, Docker & Kubernetes (k1..k6) + modules, Q&A, elaborations */
(function () {
const {code,info,tip,warn,iv,table,ul,ol,flow,stack,seq,grid,net,steps,plain,ex,deep,src}=L;

LS.k1 = `
${plain("'The cloud' is renting computers, storage and ready-made services from a provider by the hour instead of buying servers. The provider runs the buildings and hardware; you decide how much of the software stack you still manage yourself.")}
<h4>1. Service models and shared responsibility</h4>
${stack(["SaaS|provider runs everything; you configure (e.g. SAP Emarsys, CDC)","PaaS|you deploy code; provider runs OS, runtime, scaling (e.g. SAP Commerce Cloud CCv2, BTP)","Containers / Kubernetes|you own images + manifests; provider runs the cluster (AKS, EKS, GKE, Kyma)","IaaS|you own VMs, OS patching, middleware (e.g. Azure VMs, EC2)","On-premise|you own everything incl. hardware"],"Higher = less to manage, less control")}
${table(["Layer","IaaS","PaaS (CCv2)","SaaS"],[["Data & access control","You","You","You"],["Application code","You","You","Provider"],["Runtime, scaling, patching","You","Provider","Provider"],["OS, network, hardware","Provider (hardware) / You (OS)","Provider","Provider"]])}
<h4>2. Global infrastructure</h4>
${grid(["Region|a geographic area (e.g. West Europe)","Availability zone|separate data centre in a region","Edge location|CDN point of presence near users","Multi-AZ|survive a data-centre failure","Multi-region|survive a region outage / data residency","Paired region|DR target"],3,"Where things run")}
<h4>3. Core building blocks</h4>
${table(["Area","Concepts","Commerce relevance"],[["Compute","VMs, containers, serverless functions, autoscaling groups","CCv2 pods on AKS; side services on Kyma/serverless"],["Networking","VNet/VPC, subnets, security groups/NSG, NAT, private endpoints, peering, VPN","IP allow-lists for HAC, private integration to ERP"],["Load balancing","L4 vs L7, health checks, TLS termination","Endpoints per aspect"],["DNS & CDN","DNS records, TTL, CDN caching, WAF, bot protection","Storefront performance and security"],["Storage","Block (disks), file (shares), object (blob/S3), archive tiers","Media in Azure Blob, hot folders"],["Databases","Managed SQL, NoSQL, caches (Redis)","Azure SQL behind CCv2"],["Identity","Users, roles, service principals/managed identities, least privilege","Who can deploy, read logs"],["Messaging","Queues, topics, event streaming","Order events, integration"]])}
<h4>4. A typical cloud web architecture</h4>
${net({"Users":[60,40],"DNS":[200,40],"CDN + WAF":[350,40],"Load balancer":[510,40],"App pods (zone 1)":[420,130],"App pods (zone 2)":[610,130],"Managed DB (zone-redundant)":[510,220],"Object storage":[260,220],"Cache (Redis)":[760,220]},[["Users","DNS"],["DNS","CDN + WAF"],["CDN + WAF","Load balancer"],["Load balancer","App pods (zone 1)"],["Load balancer","App pods (zone 2)"],["App pods (zone 1)","Managed DB (zone-redundant)"],["App pods (zone 2)","Managed DB (zone-redundant)"],["App pods (zone 1)","Object storage"],["App pods (zone 2)","Cache (Redis)"]],"Edge → load balancer → stateless app across zones → managed data services")}
<h4>5. Scaling, availability and recovery</h4>
${ul(["<b>Vertical</b> scaling = bigger machine; <b>horizontal</b> = more instances (needs stateless apps).","<b>Autoscaling</b> on CPU, memory, request rate or queue length; scale out fast, in slowly.","<b>High availability</b>: no single points of failure; health checks; multi-AZ.","<b>Disaster recovery</b>: RPO (data you may lose) and RTO (time to recover); backups, replicas, runbooks, restore tests.","<b>Cost</b>: right-size, autoscale, reserved capacity, storage tiers, turn off non-prod at night (FinOps)."])}
${ex("Explaining CCv2 in cloud terms", `SAP Commerce Cloud (public cloud) is a <b>PaaS</b> on <b>Microsoft Azure</b>: your build becomes container images running on <b>Azure Kubernetes Service</b>, data in a managed <b>Azure SQL Database</b> that only SAP accesses directly, media in <b>Azure Blob storage</b> served via CDN, managed Solr, plus Dynatrace and central logging. You own code, configuration and data; SAP owns infrastructure, patching and scaling mechanics.`)}
${iv("'What changes for developers moving from on-premise to CCv2?' — no server access, config via manifest/Cloud Portal, immutable builds, logs via central logging, no direct DB access, hot folders via blob, rolling deployments needing backward-compatible changes.")}
${src([["Microsoft: SAP on Azure SQL Database","https://www.microsoft.com/customers/story/27382-sap-azure-sql-database"],["SAP Commerce Cloud technical & functional specifications","https://assets.cdn.sap.com/agreements/product-policy/css/service-specifications/sap-commerce-cloud-technical-and-functional-specifications-english-v10-2024.pdf"]])}
`;

LS.k2 = `
${plain("A container packages your app with everything it needs (runtime, libraries, config defaults) into an image. Any machine with a container runtime runs it the same way. Unlike a virtual machine, containers share the host's kernel, so they start in seconds and are small.")}
<h4>1. Containers vs virtual machines</h4>
${stack(["App A | App B | App C|your code","Libraries per container|isolated dependencies","Container runtime (containerd / Docker)|creates namespaces + cgroups","Host OS kernel (shared)|one kernel for all containers","Hardware / VM|"],"Containers isolate processes with Linux namespaces (what you see) and cgroups (what you may use)")}
<h4>2. Images and layers</h4>
${flow(["FROM base image","COPY dependencies (cached layer)","RUN build","COPY app","Image (layers, read-only)","Container = image + writable layer"],3,"Each Dockerfile instruction creates a cached layer")}
${code(`
# Multi-stage build for a Spring Boot side service (Java 21)
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /src
COPY pom.xml .
RUN mvn -q dependency:go-offline          # cached unless pom.xml changes
COPY src ./src
RUN mvn -q package -DskipTests

FROM eclipse-temurin:21-jre-alpine
RUN addgroup -S app && adduser -S app -G app
USER app                                  # never run as root
WORKDIR /app
COPY --from=build /src/target/stock-service.jar app.jar
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75 -XX:+ExitOnOutOfMemoryError"
EXPOSE 8080
HEALTHCHECK CMD wget -qO- http://localhost:8080/actuator/health || exit 1
ENTRYPOINT ["java","-jar","app.jar"]
`)}
${table(["Best practice","Why"],[["Multi-stage builds","Build tools stay out of the runtime image (smaller, safer)"],["Order instructions from least to most changing","Better layer cache, faster builds"],[".dockerignore (target/, .git, node_modules)","Smaller build context, no secrets leaked"],["Pin base image versions (or digests)","Reproducible builds"],["Non-root user, minimal base (alpine/distroless)","Smaller attack surface"],["One process per container","Clear lifecycle, logging, scaling"],["Config via env vars, secrets via secret stores","Same image for every environment"],["Scan images (Trivy, Grype)","Known CVEs before deploy"]])}
<h4>3. Everyday commands</h4>
${code(`
docker build -t acme/stock:1.4.0 .
docker images ; docker history acme/stock:1.4.0          # layers and sizes
docker run -d --name stock -p 8080:8080 -e SPRING_PROFILES_ACTIVE=dev acme/stock:1.4.0
docker ps ; docker logs -f stock ; docker exec -it stock sh
docker inspect stock ; docker stats                       # config, live CPU/memory
docker stop stock && docker rm stock
docker tag acme/stock:1.4.0 registry.example.com/acme/stock:1.4.0 && docker push registry.example.com/acme/stock:1.4.0
docker system prune                                       # clean up (careful)
`)}
<h4>4. Networking and storage</h4>
${net({"Host :8080":[90,40],"bridge network 'shop'":[330,40],"stock (8080)":[220,130],"postgres (5432)":[440,130],"volume: pgdata":[440,215]},[["Host :8080","bridge network 'shop'","-p 8080:8080"],["bridge network 'shop'","stock (8080)"],["bridge network 'shop'","postgres (5432)"],["stock (8080)","postgres (5432)","jdbc:postgresql://postgres:5432"],["postgres (5432)","volume: pgdata","persists data"]],"Containers on a user-defined network reach each other by name; volumes keep data")}
${ul(["<b>Port mapping</b> host:container exposes a container port to your machine.","<b>User-defined bridge networks</b> give DNS by container name.","<b>Volumes</b> (managed by Docker) for databases; <b>bind mounts</b> for local source code; containers themselves are disposable."])}
<h4>5. Docker Compose for local integration testing</h4>
${code(`
services:
  postgres:
    image: postgres:16
    environment: { POSTGRES_PASSWORD: dev, POSTGRES_DB: stock }
    volumes: [ "pgdata:/var/lib/postgresql/data" ]
  kafka:
    image: apache/kafka:3.7.0
    ports: [ "9092:9092" ]
  erp-mock:
    image: wiremock/wiremock:3.5.4
    volumes: [ "./mocks:/home/wiremock" ]     # canned ERP responses
  stock:
    build: .
    depends_on: [ postgres, kafka ]
    environment:
      SPRING_DATASOURCE_URL: jdbc:postgresql://postgres:5432/stock
      KAFKA_BOOTSTRAP: kafka:9092
      ERP_BASEURL: http://erp-mock:8080
    ports: [ "8080:8080" ]
volumes: { pgdata: {} }
`)}
${code(`
docker compose up -d --build ; docker compose logs -f stock ; docker compose down -v
`)}
<h4>6. Java in containers</h4>
${ul(["Modern JVMs are container-aware: heap defaults follow the container memory limit. Set <code>-XX:MaxRAMPercentage</code> (≈70–75%) rather than a fixed -Xmx so metaspace, threads and native memory fit.","CPU limits affect GC and thread pool sizing (availableProcessors).","Exit on OOM so the orchestrator restarts a clean container; capture heap dumps to a volume when debugging.","Startup time matters for scaling: consider CDS/AppCDS or smaller dependency sets."])}
<h4>7. Debugging a container</h4>
${table(["Symptom","Check"],[["Exits immediately","<code>docker logs</code>, entrypoint, missing env var"],["Can't reach DB","Same network? use service name, not localhost"],["Slow build","Layer order, .dockerignore, cache"],["Huge image","Multi-stage, slimmer base, remove build tools"],["Killed (137)","Memory limit exceeded → heap vs limit"]])}
${iv("'Why is localhost wrong inside a container?' — each container has its own network namespace; localhost is the container itself. Use the service name on a shared network.")}
`;

LS.k3 = `
${plain("Kubernetes is a robot operations team: you describe what you want (3 copies of my app, this much memory, reachable on this URL) and it keeps reality matching that description — restarting crashed containers, moving them off broken machines, and rolling out new versions gradually.")}
<h4>1. Architecture</h4>
${net({"kubectl / CI":[90,40],"API server":[300,40],"etcd (state)":[520,40],"Scheduler":[230,120],"Controller manager":[420,120],"Node 1: kubelet + runtime":[200,215],"Node 2: kubelet + runtime":[450,215]},[["kubectl / CI","API server","apply YAML"],["API server","etcd (state)"],["Scheduler","API server","watch"],["Controller manager","API server","reconcile"],["API server","Node 1: kubelet + runtime"],["API server","Node 2: kubelet + runtime"]],"Control plane stores desired state; controllers reconcile; kubelets run pods")}
<h4>2. Core objects</h4>
${table(["Object","Purpose","Example"],[["Pod","One or more containers sharing network/storage","stock container + log sidecar"],["Deployment → ReplicaSet","Stateless apps, rolling updates","3 replicas of stock-service"],["StatefulSet","Stable identity + storage","Kafka, Solr, databases"],["DaemonSet","One pod per node","Log/monitoring agents"],["Job / CronJob","Run to completion / on schedule","Nightly export"],["Service","Stable virtual IP/DNS, load balancing","stock.shop.svc.cluster.local"],["Ingress / Gateway","HTTP routing, TLS","api.acme.com/stock → stock service"],["ConfigMap / Secret","Configuration / sensitive data","ERP URL / client secret"],["PVC / StorageClass","Persistent volumes","Kafka data disks"],["HPA","Autoscale replicas","CPU > 70% → scale to 10"],["PodDisruptionBudget","Keep minimum replicas during maintenance","minAvailable: 2"],["NetworkPolicy","Pod-level firewall","Only api pods may reach db"],["ServiceAccount + RBAC","Identity and permissions","CI may deploy only to 'shop'"]])}
<h4>3. Traffic path</h4>
${flow(["Client","Ingress controller (TLS, routing)","Service (ClusterIP)","kube-proxy / dataplane load balancing","Ready pods only"],5)}
<h4>4. A production-grade Deployment</h4>
${code(`
apiVersion: apps/v1
kind: Deployment
metadata: { name: stock, namespace: shop, labels: { app: stock } }
spec:
  replicas: 3
  selector: { matchLabels: { app: stock } }
  strategy: { type: RollingUpdate, rollingUpdate: { maxSurge: 1, maxUnavailable: 0 } }
  template:
    metadata: { labels: { app: stock } }
    spec:
      serviceAccountName: stock
      containers:
        - name: stock
          image: registry.example.com/acme/stock:1.4.0
          ports: [ { containerPort: 8080 } ]
          envFrom: [ { configMapRef: { name: stock-config } }, { secretRef: { name: stock-secrets } } ]
          resources:
            requests: { cpu: "250m", memory: "768Mi" }
            limits:   { memory: "1Gi" }
          startupProbe:   { httpGet: { path: /actuator/health/liveness,  port: 8080 }, failureThreshold: 30, periodSeconds: 5 }
          readinessProbe: { httpGet: { path: /actuator/health/readiness, port: 8080 }, periodSeconds: 5 }
          livenessProbe:  { httpGet: { path: /actuator/health/liveness,  port: 8080 }, periodSeconds: 10 }
---
apiVersion: v1
kind: Service
metadata: { name: stock, namespace: shop }
spec: { selector: { app: stock }, ports: [ { port: 80, targetPort: 8080 } ] }
---
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata: { name: stock, namespace: shop }
spec:
  scaleTargetRef: { apiVersion: apps/v1, kind: Deployment, name: stock }
  minReplicas: 3
  maxReplicas: 12
  metrics: [ { type: Resource, resource: { name: cpu, target: { type: Utilization, averageUtilization: 70 } } } ]
`)}
<h4>5. Rolling update step by step</h4>
${steps([{a:["v1","v1","v1"],note:"3 ready pods on v1"},{a:["v1","v1","v1","v2"],hi:[3],note:"maxSurge 1: start one v2 pod"},{a:["v1","v1","v2"],hi:[2],note:"v2 ready → terminate one v1"},{a:["v1","v2","v2"],hi:[1,2],note:"repeat"},{a:["v2","v2","v2"],hi:[0,1,2],note:"done; rollback = kubectl rollout undo"}],"Zero downtime when readiness probes are correct")}
<h4>6. Scheduling and resources</h4>
${ul(["<b>Requests</b> reserve capacity for scheduling; <b>limits</b> cap usage. Memory over limit → OOMKilled; CPU over limit → throttled.","QoS classes: Guaranteed (requests = limits), Burstable, BestEffort (evicted first).","Affinity/anti-affinity spreads replicas across nodes/zones; taints/tolerations reserve nodes.","Graceful shutdown: handle SIGTERM, preStop hook, terminationGracePeriodSeconds so in-flight requests finish."])}
<h4>7. Troubleshooting cheat sheet</h4>
${table(["Status","Meaning","First commands"],[["Pending","No node fits (resources, affinity, PVC)","kubectl describe pod → Events"],["ImagePullBackOff","Wrong image/tag or registry auth","describe pod; check imagePullSecrets"],["CrashLoopBackOff","Container keeps exiting","kubectl logs --previous"],["OOMKilled","Memory limit exceeded","describe pod (Last State), heap settings"],["Running but 0 traffic","Readiness failing / selector mismatch","describe pod; kubectl get endpoints"],["503 at ingress","No ready endpoints / wrong path","ingress rules, service ports"]])}
${code(`
kubectl get pods -n shop -o wide
kubectl describe pod stock-7d9f -n shop
kubectl logs stock-7d9f -n shop --previous
kubectl get events -n shop --sort-by=.lastTimestamp
kubectl rollout status deploy/stock -n shop ; kubectl rollout undo deploy/stock -n shop
kubectl port-forward svc/stock 8080:80 -n shop
kubectl top pods -n shop
`)}
<h4>8. Packaging and delivery</h4>
${ul(["<b>Helm</b>: templated charts with values per environment.","<b>Kustomize</b>: overlays (base + dev/prod patches) without templates.","<b>GitOps</b> (Argo CD, Flux): the cluster pulls desired state from Git; drift is corrected automatically.","<b>Operators</b>: controllers that manage complex software (databases, Kafka) using custom resources.","<b>Service mesh</b> (Istio — used inside SAP BTP Kyma): mTLS, retries, traffic splitting, telemetry."])}
${iv("Explain end to end what happens on 'kubectl apply' of a new image tag: API server stores the spec, deployment controller creates a new ReplicaSet, scheduler places pods, kubelet pulls and starts containers, readiness gates traffic, old pods drain on SIGTERM.")}
`;

LS.k4 = `
${plain("The three big clouds sell almost the same building blocks under different names. Learn the concept once, then map the names. SAP Commerce Cloud runs on Azure; SAP BTP runs on several hyperscalers.")}
<h4>1. Service name map</h4>
${table(["Concept","Microsoft Azure","AWS","Google Cloud"],[["Virtual machines","Virtual Machines","EC2","Compute Engine"],["Managed Kubernetes","AKS","EKS","GKE"],["Serverless functions","Azure Functions","Lambda","Cloud Run functions"],["Containers without cluster","Container Apps","Fargate / App Runner","Cloud Run"],["Object storage","Blob Storage","S3","Cloud Storage"],["Managed SQL","Azure SQL Database","RDS / Aurora","Cloud SQL / AlloyDB"],["Cache","Azure Cache for Redis","ElastiCache","Memorystore"],["Queue","Service Bus / Storage Queues","SQS","Pub/Sub"],["Event streaming","Event Hubs (Kafka API)","MSK / Kinesis","Pub/Sub / Managed Kafka"],["CDN + WAF","Front Door","CloudFront + WAF","Cloud CDN + Cloud Armor"],["DNS","Azure DNS","Route 53","Cloud DNS"],["Secrets","Key Vault","Secrets Manager","Secret Manager"],["Identity","Entra ID, managed identities","IAM roles","IAM, service accounts"],["Monitoring","Azure Monitor / App Insights","CloudWatch","Cloud Monitoring"],["Container registry","ACR","ECR","Artifact Registry"],["IaC native","Bicep/ARM","CloudFormation/CDK","Deployment Manager"]])}
<h4>2. Where SAP commerce pieces run</h4>
${net({"SAP Commerce Cloud (CCv2)":[170,40],"Azure AKS pods":[100,130],"Azure SQL DB":[300,130],"Azure Blob (media, hot folders)":[160,215],"SAP BTP (multi-cloud)":[560,40],"Kyma (managed K8s + Istio)":[480,130],"Integration Suite / Event Mesh":[680,130],"Your services":[560,215]},[["SAP Commerce Cloud (CCv2)","Azure AKS pods"],["SAP Commerce Cloud (CCv2)","Azure SQL DB"],["Azure AKS pods","Azure Blob (media, hot folders)"],["SAP BTP (multi-cloud)","Kyma (managed K8s + Istio)"],["SAP BTP (multi-cloud)","Integration Suite / Event Mesh"],["Kyma (managed K8s + Istio)","Your services"],["Azure AKS pods","Integration Suite / Event Mesh","events / APIs"]],"Commerce on Azure; extensions and integration on SAP BTP")}
<h4>3. Choosing services for a side-by-side extension</h4>
${table(["Need","Option on BTP","Option on a hyperscaler"],[["Small event-driven function","Kyma serverless function","Azure Functions / Lambda"],["Long-running API service","Kyma deployment / Cloud Foundry app","Container Apps / AKS / Cloud Run"],["Integration with mapping","Cloud Integration (CPI)","Logic Apps / Step Functions (non-SAP)"],["Events","Event Mesh / Advanced Event Mesh","Event Hubs / SNS+SQS / Pub/Sub"],["Identity","SAP Cloud Identity Services","Entra ID / Cognito"]])}
${ex("Store locator service", `Requirement: store search by geo radius for web and app. Design: container on Kyma (or Azure Container Apps), store data replicated from Commerce PointOfService via events, geo index in a managed database with spatial support, API exposed through API management with caching at CDN, called from the storefront client-side. Commerce remains master for stores; failure only hides the locator.`)}
${iv("'Have you worked with Azure?' as a Commerce developer — explain CCv2's Azure foundation (AKS, Azure SQL, Blob, CDN), hot folders on blob, IP filtering on endpoints, Dynatrace monitoring, and how you would build an extension on BTP or Azure.")}
`;

LS.k5 = `
${plain("Cloud-native means building systems that expect failure and change: many small stateless instances, automated delivery, configuration outside the code, and enough telemetry to understand behaviour in production.")}
<h4>1. The twelve-factor checklist (condensed)</h4>
${table(["Factor","Meaning","Commerce example"],[["Codebase","One repo per app, many deploys","core-customize + js-storefront"],["Dependencies","Declared and isolated","manifest, package-lock"],["Config","In the environment","Cloud Portal properties"],["Backing services","Attached resources","DB, Solr, Kafka via URLs/credentials"],["Build, release, run","Separated stages","CCv2 build → deploy"],["Processes","Stateless, share-nothing","Sessions not tied to one pod"],["Port binding","Self-contained services","Spring Boot side services"],["Concurrency","Scale out by process type","Aspects / HPA"],["Disposability","Fast start, graceful stop","SIGTERM handling"],["Dev/prod parity","Keep environments similar","Same version locally"],["Logs","Event streams to stdout","Central logging"],["Admin processes","One-off tasks as code","Patches, reviewed Groovy"]])}
<h4>2. Infrastructure as code</h4>
${code(`
# Terraform: a resource group, storage account and container registry for side services (Azure)
resource "azurerm_resource_group" "shop" {
  name     = "rg-acme-shop-prod"
  location = "westeurope"
}
resource "azurerm_storage_account" "media" {
  name                     = "acmeshopmedia"
  resource_group_name      = azurerm_resource_group.shop.name
  location                 = azurerm_resource_group.shop.location
  account_tier             = "Standard"
  account_replication_type = "ZRS"          # zone-redundant
}
resource "azurerm_container_registry" "acr" {
  name                = "acmeshopacr"
  resource_group_name = azurerm_resource_group.shop.name
  location            = azurerm_resource_group.shop.location
  sku                 = "Standard"
}
# terraform init → plan (review diff) → apply ; state stored remotely with locking
`)}
<h4>3. Delivery pipeline with GitOps</h4>
${flow(["Commit + PR review","CI: test, scan, build image","Push image (immutable tag/digest)","Update manifests repo (image tag)","Argo CD syncs cluster","Progressive rollout (canary)","Auto-rollback on SLO breach"],4)}
<h4>4. Observability with OpenTelemetry</h4>
${net({"Service A (OTel SDK)":[110,40],"Service B (OTel SDK)":[110,130],"OTel Collector":[340,85],"Traces backend":[560,30],"Metrics (Prometheus)":[560,85],"Logs store":[560,140],"Dashboards + alerts":[760,85]},[["Service A (OTel SDK)","OTel Collector"],["Service B (OTel SDK)","OTel Collector"],["OTel Collector","Traces backend"],["OTel Collector","Metrics (Prometheus)"],["OTel Collector","Logs store"],["Traces backend","Dashboards + alerts"],["Metrics (Prometheus)","Dashboards + alerts"],["Logs store","Dashboards + alerts"]],"Vendor-neutral telemetry pipeline (CCv2 itself uses Dynatrace and central logging)")}
<h4>5. Reliability engineering</h4>
${ul(["<b>SLI/SLO/error budget</b>: measure user-visible reliability; spend the budget on releases, freeze when exhausted.","<b>Resilience patterns</b>: timeouts, retries with jitter, circuit breakers, bulkheads, rate limiting, load shedding.","<b>Chaos engineering</b>: inject pod kills, latency, dependency failures in staging; verify graceful degradation.","<b>Incident management</b>: on-call, runbooks, blameless post-mortems."])}
<h4>6. Cloud security essentials</h4>
${ul(["Least privilege IAM, short-lived credentials, managed identities instead of keys.","Private networking to databases; public only via WAF/CDN.","Secrets in vaults; rotation; no secrets in images or Git.","Supply chain: SBOM, image signing, dependency and image scanning, admission policies.","Encryption at rest and in transit; audit logs."])}
<h4>7. FinOps basics</h4>
${table(["Lever","Example"],[["Right-sizing","Requests based on real usage, not guesses"],["Autoscaling","Scale in at night"],["Commitments","Reserved instances/savings plans for steady load"],["Storage tiers","Move old media/logs to cool/archive"],["Non-prod schedules","Stop dev clusters outside office hours"],["Tagging","Cost per team/service visible"]])}
${iv("'How do you make a service production-ready on Kubernetes?' — probes, resources, HPA, PDB, graceful shutdown, config/secrets, structured logs, metrics/traces, alerts with runbooks, security context, image scanning, rollout strategy and rollback.")}
`;

LS.k6 = `
${plain("You don't containerise SAP Commerce yourself on CCv2 — SAP's build pipeline does it. But understanding containers explains how CCv2 behaves, and you will use Docker daily for everything around Commerce: databases, Solr, Kafka, mocks, side services and the storefront.")}
<h4>1. How CCv2 uses containers</h4>
${flow(["Your Git repo (core-customize, js-storefront)","Cloud Portal build","Images per aspect (same code, different config)","Deployment to AKS namespace per environment","Pods: api, accstorefront, backoffice, backgroundProcessing, jsapps","Managed: Azure SQL, Solr, blob, CDN, logging, Dynatrace"],3,"From commit to running pods")}
${table(["You control","SAP controls"],[["Code, extensions, manifest.json, properties","Base images, JVM/Tomcat runtime, cluster, nodes"],["Number of aspects and their web apps","Scaling mechanics, patching, backups infrastructure"],["Deployment timing and data migration mode","Database (Azure SQL) operations, Solr hosting"],["Endpoints, IP filters, certificates (Cloud Portal)","Network, load balancers, CDN integration"],["Hot-folder files, media","Blob storage"]])}
<h4>2. Local development stack with Docker</h4>
${code(`
# docker-compose.yml — supporting services next to a locally running SAP Commerce
services:
  mssql:                      # match CCv2's SQL Server family for dev parity (or use the DB your project standardises on)
    image: mcr.microsoft.com/mssql/server:2022-latest
    environment: { ACCEPT_EULA: "Y", MSSQL_SA_PASSWORD: "Dev!Passw0rd" }
    ports: [ "1433:1433" ]
  kafka:
    image: apache/kafka:3.7.0
    ports: [ "9092:9092" ]
  erp-mock:
    image: wiremock/wiremock:3.5.4
    ports: [ "8089:8080" ]
    volumes: [ "./mocks/erp:/home/wiremock" ]
  mailhog:                    # catch outgoing emails locally
    image: mailhog/mailhog:v1.0.1
    ports: [ "8025:8025", "1025:1025" ]
`)}
${code(`
# local.properties (point Commerce to the containers; use your project's documented DB settings)
acme.erp.baseurl=http://localhost:8089
mail.smtp.server=localhost
mail.smtp.port=1025
`)}
${tip("Solr ships with the Commerce zip and is started by the platform locally; keep it there unless your project standardises a container. Check your project's supported DB list for the exact JDBC driver and URL.")}
<h4>3. Composable Storefront in a container</h4>
${code(`
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build:ssr

FROM node:22-alpine
WORKDIR /app
COPY --from=build /app/dist ./dist
COPY --from=build /app/node_modules ./node_modules
ENV PORT=4000 NODE_ENV=production
USER node
EXPOSE 4000
CMD ["node","dist/acmestore/server/main.js"]
`)}
<p>Useful for local SSR testing and for hosting outside CCv2; on CCv2 the js-storefront build handles this for you.</p>
<h4>4. Side-by-side service on Kyma (shape)</h4>
${net({"Commerce (CCv2)":[100,40],"Event Mesh":[300,40],"Kyma: loyalty-service (Deployment)":[300,130],"Kyma API exposure (Istio gateway)":[560,130],"Storefront":[560,40],"Managed DB":[300,215]},[["Commerce (CCv2)","Event Mesh","order events"],["Event Mesh","Kyma: loyalty-service (Deployment)"],["Kyma: loyalty-service (Deployment)","Managed DB"],["Storefront","Kyma API exposure (Istio gateway)","GET /points"],["Kyma API exposure (Istio gateway)","Kyma: loyalty-service (Deployment)"]],"Event-driven extension deployed as containers on Kyma")}
<h4>5. Containerising tests and tools</h4>
${ul(["Testcontainers in JUnit to start Postgres/Kafka for integration tests of side services.","Run Newman (Postman CLI), k6 or Gatling in containers inside CI for API and load tests against staging.","Ephemeral preview environments for the storefront per pull request."])}
<h4>6. Interview-ready comparison</h4>
${table(["Topic","On-premise Commerce","CCv2","Side service on Kubernetes"],[["Packaging","Zip + ant on servers","Images built by SAP pipeline","Your Dockerfile"],["Scaling","Add servers manually","Aspect replicas","HPA"],["Config","local.properties on disk","Manifest + Cloud Portal","ConfigMaps/Secrets"],["Logs","Files on servers","Central logging","stdout → collector"],["Deploy","Ant targets, restarts","Rolling/recreate in portal","kubectl/GitOps"]])}
${iv("'Can you run SAP Commerce in Docker?' — technically yes (community images exist for local use), but CCv2 builds and runs images for you; locally teams typically run Commerce natively and containerise dependencies, mocks and the storefront.")}
`;
})();

/* ---- module definitions + Q&A ---- */
window.EXTRA_K_NAME = "Part K · Cloud, Docker & Kubernetes";
window.EXTRA_K = [
  {id:"k1",p:"K",n:"Cloud fundamentals (IaaS/PaaS, networking, storage, HA)",w:"Week 20",t:"Service models and shared responsibility|Regions, availability zones, edge|Compute, networking, load balancing, DNS, CDN|Storage types and managed databases|Identity and least privilege|Scaling, HA, DR (RPO/RTO)|Cost and FinOps basics|EXERCISE: Explain CCv2 in cloud terms in 2 minutes"},
  {id:"k2",p:"K",n:"Docker in depth",w:"Week 20",t:"Containers vs VMs, namespaces and cgroups|Images, layers and caching|Multi-stage Dockerfile best practices|Everyday commands|Networking, volumes, bind mounts|Docker Compose for local stacks|JVM in containers|Debugging containers|EXERCISE: Containerise a Spring Boot service with Postgres via Compose"},
  {id:"k3",p:"K",n:"Kubernetes in depth",w:"Week 20",t:"Control plane and nodes|Pods, Deployments, StatefulSets, Jobs|Services, Ingress, ConfigMaps, Secrets|Requests, limits, QoS, scheduling|Probes and rolling updates|HPA, PDB, NetworkPolicy, RBAC|Troubleshooting statuses|Helm, Kustomize, GitOps, operators, service mesh|EXERCISE: Deploy the service to kind/minikube with probes, HPA and rollback"},
  {id:"k4",p:"K",n:"Azure, AWS, GCP & SAP BTP mapping",w:"Week 21",t:"Service name map across clouds|CCv2 on Azure: AKS, Azure SQL, Blob, CDN|SAP BTP: Kyma, Cloud Foundry, Integration Suite, Event Mesh|Choosing services for side-by-side extensions|EXERCISE: Design a store-locator side service"},
  {id:"k5",p:"K",n:"Cloud-native, DevOps & SRE",w:"Week 21",t:"Twelve-factor app|Infrastructure as code with Terraform|GitOps delivery and progressive rollout|OpenTelemetry observability|SLOs, error budgets, chaos engineering|Cloud security and supply chain|FinOps levers|EXERCISE: Write a production-readiness checklist for a service"},
  {id:"k6",p:"K",n:"Containers & cloud for SAP Commerce projects",w:"Week 21",t:"How CCv2 builds and runs containers|What you control vs what SAP controls|Local Docker stack for dependencies and mocks|Composable Storefront SSR container|Side-by-side service on Kyma|Testcontainers and containerised test tools|EXERCISE: Build a docker-compose stack for local Commerce integration testing"}
];
window.QA_K = {
  k1:["IaaS vs PaaS vs SaaS?::IaaS gives you VMs to manage; PaaS runs your code on a managed platform; SaaS is a finished application you configure.","What is an availability zone?::A physically separate data centre within a region; spreading instances across zones survives a data-centre failure.","RPO vs RTO?::RPO is how much data you can afford to lose; RTO is how quickly you must recover.","Where does CCv2 run?::On Microsoft Azure: AKS for compute, Azure SQL Database, Blob storage for media, with SAP-managed Solr, CDN, logging and Dynatrace.","Vertical vs horizontal scaling?::Vertical adds resources to one machine; horizontal adds instances and requires stateless design."],
  k2:["Container vs virtual machine?::Containers share the host kernel and isolate processes with namespaces and cgroups; VMs virtualise hardware with their own OS.","Why multi-stage builds?::Build tools stay in the builder stage; the runtime image is smaller and has fewer vulnerabilities.","Why is localhost wrong between containers?::Each container has its own network namespace; use the service name on a shared network.","Volume vs bind mount?::Volumes are managed by Docker for persistent data; bind mounts map a host path, mainly for development.","How should a JVM be configured in a container?::Use container-aware settings like MaxRAMPercentage so heap plus native memory fit the limit, and exit on OOM.","Why order Dockerfile instructions carefully?::Layers are cached; put rarely changing steps (dependencies) before frequently changing ones (source)."],
  k3:["What does the scheduler do?::Chooses a node for each new pod based on requests, affinity, taints and available capacity.","Deployment vs StatefulSet?::Deployments manage interchangeable stateless pods; StatefulSets give stable names and storage per pod.","Requests vs limits?::Requests reserve capacity for scheduling; limits cap usage — memory over limit kills the container, CPU is throttled.","What is CrashLoopBackOff?::The container keeps crashing and Kubernetes backs off restarts; read logs of the previous container.","How do Services find pods?::By label selectors; only ready pods are added to the endpoints.","What is a PodDisruptionBudget?::A rule that keeps a minimum number of pods available during voluntary disruptions like node upgrades."],
  k4:["Azure equivalent of S3 and EKS?::Blob Storage and AKS.","Where do SAP BTP Kyma workloads run?::On a managed Kubernetes runtime (with Istio) provided by SAP BTP on a hyperscaler.","When would you choose serverless functions?::For small event-driven tasks with spiky load and no long-running state."],
  k5:["What is GitOps?::The desired cluster state lives in Git; an agent (Argo CD/Flux) pulls and applies it and corrects drift.","What is an error budget?::The allowed unreliability under an SLO; when spent, releases slow down in favour of reliability work.","Why OpenTelemetry?::Vendor-neutral instrumentation for traces, metrics and logs, exported to any backend.","Why infrastructure as code?::Repeatable, reviewable, versioned environments with plans showing changes before applying."],
  k6:["Do you build Docker images for SAP Commerce on CCv2?::No, SAP's build pipeline creates the images from your repository; you control code, manifest and configuration.","What do teams run in Docker locally around Commerce?::Databases, Kafka, mock ERP/PSP services, mail catchers, side services and the storefront SSR.","How do you test a side service with real dependencies?::Testcontainers or docker compose in CI with Postgres/Kafka and mocked external APIs."]
};

/* ---- elaborations for cloud questions ---- */
e(`IaaS vs PaaS vs SaaS?`,`The split is about who manages which layer: IaaS (you manage OS and up), PaaS (you manage code and data), SaaS (you manage configuration and data). Responsibility for security follows the same split.`,`Azure VMs = IaaS; SAP Commerce Cloud CCv2 = PaaS-like managed platform; Emarsys = SaaS.`,`Where is Kubernetes on this scale?; What does shared responsibility mean for patching?`,`Assuming the provider secures your application code.`);
e(`What is an availability zone?`,`A region contains several zones with independent power, cooling and network; deploying across zones protects against a single data-centre failure with low latency between zones.`,`3 api pods spread over 3 zones; zone-redundant database.`,`Zone vs region failure?`,`Putting all replicas in one zone.`);
e(`RPO vs RTO?`,`RPO is the maximum acceptable data loss measured in time (backup/replication frequency); RTO is the maximum acceptable downtime to restore service.`,`RPO 15 min via continuous backups; RTO 2 h via scripted restore.`,`How do you test DR?`,`Never testing restores.`);
e(`Where does CCv2 run?`,`SAP Commerce Cloud's public cloud runs on Microsoft Azure: workloads on AKS, data in Azure SQL Database (access only by SAP), media and hot folders in Blob storage, plus SAP-managed Solr, CDN, central logging and Dynatrace.`,`You see logs in the Cloud Portal logging tool and DB performance in Dynatrace, not via SQL clients.`,`What can't you do on CCv2?`,`Planning direct database access for integrations.`);
e(`Vertical vs horizontal scaling?`,`Vertical scaling upgrades the machine (limits, downtime); horizontal adds instances behind a load balancer (needs stateless apps, sticky data externalised).`,`Scaling api aspect from 3 to 8 pods for a sale.`,`What blocks horizontal scaling?`,`In-memory sessions or local files.`);
e(`Container vs virtual machine?`,`Containers are isolated processes on a shared kernel (fast start, small); VMs run full guest OSes on a hypervisor (stronger isolation, heavier).`,`10 containers start in seconds on one VM.`,`Security differences?`,`Calling a container a 'lightweight VM' without explaining kernel sharing.`);
e(`Why multi-stage builds?`,`The first stage compiles with full tooling; the final stage copies only the artefact onto a slim runtime image, reducing size and attack surface.`,`Maven + JDK in builder (800 MB) → JRE alpine runtime (180 MB).`,`Distroless images?`,`Shipping compilers and package managers to production.`);
e(`Why is localhost wrong between containers?`,`Each container has its own network namespace, so localhost points to itself; Compose/Kubernetes provide DNS names for other services.`,`jdbc:postgresql://postgres:5432 instead of localhost.`,`Host networking?`,`Hard-coding localhost in config.`);
e(`Volume vs bind mount?`,`Volumes live in Docker's storage area and survive container removal; bind mounts map a host directory (great for source code, risky for portability).`,`pgdata volume for Postgres; ./mocks bind mount for WireMock files.`,`Kubernetes equivalent?`,`Storing DB data in the container layer.`);
e(`How should a JVM be configured in a container?`,`JVMs read cgroup limits; set MaxRAMPercentage (≈70-75%) so heap plus metaspace, threads and native buffers fit; consider CPU limits for GC threads; exit on OOM for clean restarts.`,`1 GiB limit → ~750 MiB heap.`,`What causes exit code 137?`,`-Xmx equal to the container limit.`);
e(`Why order Dockerfile instructions carefully?`,`Docker reuses cached layers until an instruction or its inputs change; putting dependency download before source copy means code changes don't re-download dependencies.`,`COPY pom.xml + go-offline before COPY src.`,`What invalidates cache?`,`COPY . . as the first step.`);
e(`What does the scheduler do?`,`It filters nodes that can run the pod (resources, taints, affinity, volumes) and scores them to pick the best, then binds the pod to that node.`,`Pod pending because requests exceed any node's free memory.`,`Anti-affinity use?`,`Not setting requests, leading to overcommitted nodes.`);
e(`Deployment vs StatefulSet?`,`Deployments treat pods as interchangeable (random names, shared config); StatefulSets give ordered, stable identities and per-pod persistent volumes.`,`stock-service Deployment; Kafka StatefulSet.`,`Headless services?`,`Running databases as Deployments.`);
e(`Requests vs limits?`,`Requests determine scheduling and guaranteed share; limits enforce caps. Memory limit breach → OOMKilled; CPU limit → throttling and latency.`,`requests 250m/768Mi, limit memory 1Gi.`,`QoS classes?`,`No requests (BestEffort) for critical services.`);
e(`What is CrashLoopBackOff?`,`The container exits repeatedly; Kubernetes restarts it with growing back-off delays. Causes: config errors, missing secrets, failing migrations, liveness too aggressive.`,`kubectl logs --previous shows 'Could not resolve ERP_BASEURL'.`,`Difference to OOMKilled?`,`Deleting pods repeatedly instead of reading logs.`);
e(`How do Services find pods?`,`A Service selects pods by labels; the endpoints list contains only ready pod IPs; kube-proxy/dataplane load-balances across them.`,`Selector app=stock matches pods labelled app=stock.`,`Why 0 endpoints?`,`Label typo between Deployment and Service.`);
e(`What is a PodDisruptionBudget?`,`It limits voluntary evictions (node drains, upgrades) so a minimum number of replicas stay available.`,`minAvailable: 2 for a 3-replica API.`,`Does it protect from crashes?`,`Setting minAvailable equal to replicas, blocking node maintenance.`);
e(`Azure equivalent of S3 and EKS?`,`Azure Blob Storage is object storage like S3; AKS is managed Kubernetes like EKS.`,`CCv2 media lives in Azure Blob.`,`GCP equivalents?`,`Mixing up file shares and object storage.`);
e(`Where do SAP BTP Kyma workloads run?`,`Kyma is SAP BTP's managed Kubernetes runtime with Istio and serverless functions, operated by SAP on a hyperscaler.`,`Loyalty microservice deployed on Kyma.`,`Kyma vs Cloud Foundry?`,`Assuming Kyma runs inside the CCv2 cluster.`);
e(`When would you choose serverless functions?`,`Short, event-driven, spiky workloads without long-running state; pay per execution; mind cold starts and execution limits.`,`Resize an image when uploaded to blob storage.`,`Cold start mitigation?`,`Serverless for latency-critical checkout paths.`);
e(`What is GitOps?`,`Git holds declarative desired state; an in-cluster agent continuously reconciles the cluster to Git, so changes go through PRs and drift is corrected.`,`Bump image tag in manifests repo → Argo CD deploys.`,`Secrets in GitOps?`,`Manual kubectl changes in production.`);
e(`What is an error budget?`,`1 − SLO over a window (e.g. 0.1% for 99.9%); while budget remains you ship; when spent, focus on reliability.`,`99.9% monthly → ~43 minutes of downtime budget.`,`Who decides the SLO?`,`SLOs set at 100%.`);
e(`Why OpenTelemetry?`,`One standard SDK/collector for traces, metrics and logs with context propagation, exportable to many backends, avoiding vendor lock-in.`,`Side service traces linked to CPI and Commerce calls by trace id.`,`Sampling?`,`Instrumenting only logs.`);
e(`Why infrastructure as code?`,`Environments become reproducible and reviewable; plans show changes before apply; drift is detectable; disaster recovery is faster.`,`terraform plan in PR shows storage account change.`,`State management?`,`Click-ops in the portal for production.`);
e(`Do you build Docker images for SAP Commerce on CCv2?`,`No: CCv2's build service compiles your repository and produces images per aspect; you influence them through manifest, extensions and properties.`,`Changing manifest aspects changes which web apps each pod runs.`,`Can you add OS packages?`,`Trying to ship a custom Dockerfile to CCv2.`);
e(`What do teams run in Docker locally around Commerce?`,`Dependencies and test doubles: databases, Kafka, WireMock for ERP/PSP, MailHog, side services, the SSR storefront.`,`docker compose up gives a full integration test environment in minutes.`,`Dev/prod parity?`,`Pointing local dev at shared production-like systems.`);
e(`How do you test a side service with real dependencies?`,`Use Testcontainers to start real Postgres/Kafka in tests, mock external HTTP APIs, run in CI with Docker available.`,`@Testcontainers PostgreSQLContainer in a JUnit 5 test.`,`Test speed?`,`Using in-memory substitutes that behave differently from production.`);
