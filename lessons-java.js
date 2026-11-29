/* Full lessons: Java course j1..j7 */
(function () {
const {code,info,tip,warn,iv,table,ul,ol,flow,stack,seq,grid,buckets}=L;

LS.j1 = `
<h4>1. How Java runs</h4>
${flow([".java source","javac compiler","bytecode (.class)","JVM loads + verifies","JIT compiles hot code to machine code","Runs"],3,"Compile once, run on any JVM")}
<p><b>JDK</b> = compiler + tools + JRE; <b>JRE</b> = JVM + class libraries; <b>JVM</b> executes bytecode. SAP Commerce 2211 targets Java 17.</p>
<h4>2. Types and variables</h4>
${table(["Kind","Types","Notes"],[["Primitives","byte short int long float double boolean char","Stored by value; defaults 0/false; no null"],["References","classes, interfaces, arrays, enums, records","Variables hold a reference; default null"],["Wrappers","Integer Long Double Boolean ...","Autoboxing; <code>Integer</code> cache -128..127 so <code>==</code> is unreliable, use <code>equals</code>"]])}
${code(`
int a = 7; long big = 1L << 40; double d = 0.1 + 0.2;      // 0.30000000000000004 -> use BigDecimal for money
BigDecimal price = new BigDecimal("19.99");                 // construct from String, not double
var list = new ArrayList<String>();                         // local type inference (Java 10+)
String s = "a" + 1 + 2;                                      // "a12"
`)}
<h4>3. Strings</h4>
<p>Strings are <b>immutable</b>, pooled literals. Use <code>StringBuilder</code> in loops; <code>equals</code> for comparison; <code>String.format</code> / text blocks for long text. <code>intern()</code> rarely needed.</p>
<h4>4. Object-oriented programming</h4>
${table(["Pillar","Meaning","Java tool"],[["Encapsulation","Hide state, expose behaviour","private fields + methods, immutability"],["Inheritance","Reuse and specialise","extends, super, abstract classes"],["Polymorphism","Same call, different behaviour","method overriding, interfaces, dynamic dispatch"],["Abstraction","Depend on contracts","interface, abstract class"]])}
${code(`
public interface PaymentMethod { Receipt pay(Money amount); }

public abstract class BasePayment implements PaymentMethod {
  protected final String id;
  protected BasePayment(String id) { this.id = id; }
  public final Receipt pay(Money m) { validate(m); return doPay(m); }   // template method
  protected abstract Receipt doPay(Money m);
  private void validate(Money m) { if (m.isNegative()) throw new IllegalArgumentException(); }
}

class CardPayment extends BasePayment {
  CardPayment(String id) { super(id); }
  @Override protected Receipt doPay(Money m) { /* call PSP */ return new Receipt(id, m); }
}
PaymentMethod p = new CardPayment("c1");   // static type interface, runtime type CardPayment
`)}
<ul><li><b>Overloading</b> (same name, different parameters, compile time) vs <b>overriding</b> (same signature in subclass, runtime).</li>
<li><b>Interface</b>: contract, multiple inheritance of type; default and static methods since 8. <b>Abstract class</b>: shared state and partial implementation, single inheritance.</li>
<li><b>static</b> belongs to the class; <b>final</b> variable cannot be reassigned, final method cannot be overridden, final class cannot be extended.</li>
<li><b>Access</b>: private &lt; package-private &lt; protected &lt; public.</li>
<li>Prefer <b>composition over inheritance</b>: hold a collaborator instead of extending it.</li></ul>
<h4>5. equals, hashCode, toString</h4>
${code(`
public final class Money {
  private final BigDecimal amount; private final String currency;
  public Money(BigDecimal a, String c) { amount = a; currency = c; }
  @Override public boolean equals(Object o) {
    if (this == o) return true;
    if (!(o instanceof Money m)) return false;           // pattern matching (16+)
    return amount.compareTo(m.amount) == 0 && currency.equals(m.currency);
  }
  @Override public int hashCode() { return Objects.hash(amount.stripTrailingZeros(), currency); }
}
// or simply: record Money(BigDecimal amount, String currency) {}
`)}
<p><b>Contract</b>: equal objects must have equal hash codes; hashCode must be stable while the object is a key in a hash collection. Breaking it makes <code>HashMap.get</code> fail silently.</p>
<h4>6. Exceptions</h4>
${stack(["Throwable|root","Error|OutOfMemoryError, StackOverflowError (do not catch)","Exception|checked: must handle or declare (IOException, SQLException)","RuntimeException|unchecked: NPE, IllegalArgumentException, IllegalStateException"],"Exception hierarchy")}
${code(`
try (var in = Files.newBufferedReader(path)) {       // try-with-resources closes automatically
  return in.readLine();
} catch (IOException e) {
  throw new UncheckedIOException("cannot read " + path, e);   // keep the cause
} finally {
  metrics.increment();                               // always runs
}
`)}
<ul><li>Do not swallow exceptions; log once with context, rethrow or translate at boundaries.</li>
<li>Custom exceptions: extend <code>RuntimeException</code> for programming/business errors, checked only when callers can meaningfully recover.</li>
<li><code>finally</code> with return overrides exceptions: avoid.</li></ul>
<h4>7. Generics, enums, records, immutability</h4>
${code(`
public final class Pair<A, B> { public final A first; public final B second;
  public Pair(A a, B b) { first = a; second = b; }
  static <T extends Comparable<T>> T max(T a, T b) { return a.compareTo(b) >= 0 ? a : b; } }

enum OrderStatus { CREATED, PAID, SHIPPED; boolean isFinal() { return this == SHIPPED; } }
record Point(int x, int y) { Point { if (x < 0) throw new IllegalArgumentException(); } }
sealed interface Shape permits Circle, Rect {}                 // 17
String d = switch (shape) { case Circle c -> "circle"; case Rect r -> "rect"; };  // pattern switch (21)
`)}
<p>Generics are <b>erased</b> at runtime (no <code>new T[]</code>, no <code>instanceof List&lt;String&gt;</code>). Wildcards: <code>? extends T</code> (read: producer), <code>? super T</code> (write: consumer), PECS.</p>
<p><b>Immutability recipe</b>: final class, private final fields, no setters, defensive copies of mutable inputs, return unmodifiable views. Immutable objects are thread-safe and safe as map keys.</p>
${iv("Common questions: equals/hashCode contract, String immutability, abstract class vs interface, checked vs unchecked, why Integer == fails at 128, how to make a class immutable, what is erasure.")}
`;

LS.j2 = `
<h4>1. Collections framework map</h4>
${stack(["Iterable to Collection|add, remove, size, contains, stream","List|ordered, index access: ArrayList, LinkedList, CopyOnWriteArrayList","Set|no duplicates: HashSet, LinkedHashSet, TreeSet","Queue / Deque|ArrayDeque, PriorityQueue, LinkedList","Map (separate)|HashMap, LinkedHashMap, TreeMap, ConcurrentHashMap"],"Core interfaces and common implementations")}
${table(["Structure","get","add","remove","Use when"],[["ArrayList","O(1)","O(1) amortised end","O(n)","Default list; random access"],["LinkedList","O(n)","O(1) at ends","O(1) given node","Rarely; ArrayDeque is better as queue"],["HashMap / HashSet","O(1) avg","O(1) avg","O(1) avg","Fast lookup, no order"],["LinkedHashMap","O(1)","O(1)","O(1)","Insertion/access order, LRU cache"],["TreeMap / TreeSet","O(log n)","O(log n)","O(log n)","Sorted keys, range queries"],["PriorityQueue","peek O(1)","O(log n)","poll O(log n)","Top-k, scheduling"],["ArrayDeque","—","O(1)","O(1)","Stack/queue (faster than Stack, LinkedList)"]])}
<h4>2. How HashMap works</h4>
${buckets([["k1:A","k5:B"],[],["k2:C"],[],["k3:D","k9:E","k12:F"],["k4:G"],[],["k7:H"]],"table[] of buckets; a collision becomes a chain (list, or a red-black tree when it has 8+ nodes and the table has 64+ slots)")}
<ol><li><code>hash = key.hashCode() ^ (h &gt;&gt;&gt; 16)</code> spreads high bits.</li><li><code>index = hash &amp; (capacity-1)</code> (capacity is a power of two).</li><li>Walk the bucket comparing <code>hash</code> then <code>equals</code>.</li><li>When <b>size &gt; capacity x 0.75</b>, <b>resize</b> to double and redistribute.</li></ol>
<ul><li>Not thread-safe: concurrent puts can lose data or (older JDKs) loop. Use <code>ConcurrentHashMap</code> (CAS and per-bin locks, no null keys/values).</li>
<li>Mutable keys break lookups; use immutable keys with good <code>hashCode</code>.</li>
<li><code>Collections.synchronizedMap</code> locks the whole map; slower than ConcurrentHashMap.</li></ul>
<h4>3. Useful APIs and patterns</h4>
${code(`
Map<String, List<Order>> byUser = new HashMap<>();
byUser.computeIfAbsent(userId, k -> new ArrayList<>()).add(order);
map.merge(word, 1, Integer::sum);                       // frequency count
for (var e : map.entrySet()) { e.getKey(); e.getValue(); }
List<Integer> imm = List.of(1, 2, 3);                   // immutable (Java 9+)
Collections.sort(list); list.sort(Comparator.comparing(Order::total).reversed());
Iterator<String> it = list.iterator(); while (it.hasNext()) if (bad(it.next())) it.remove();
`)}
<ul><li><b>ConcurrentModificationException</b>: modifying a collection while iterating; use <code>Iterator.remove</code> or <code>removeIf</code>.</li>
<li><b>Comparable</b> (natural order, inside the class) vs <b>Comparator</b> (external, multiple orders). Keep compareTo consistent with equals for sorted sets/maps.</li>
<li><b>Fail-fast</b> iterators (ArrayList, HashMap) vs <b>weakly consistent</b> (concurrent collections).</li></ul>
<h4>4. LRU cache in Java (also a classic interview question)</h4>
${code(`
class LRU<K, V> extends LinkedHashMap<K, V> {
  private final int cap;
  LRU(int cap) { super(16, 0.75f, true); this.cap = cap; }   // accessOrder = true
  @Override protected boolean removeEldestEntry(Map.Entry<K, V> e) { return size() > cap; }
}
`)}
<h4>5. Generics deep-dive</h4>
${code(`
void printAll(List<? extends Number> src) { for (Number n : src) System.out.println(n); }   // read only
void fill(List<? super Integer> dst) { dst.add(42); }                                         // write only
static <T> void copy(List<? super T> dst, List<? extends T> src) { dst.addAll(src); }
`)}
${iv("Be able to draw HashMap, explain resize and treeification, why equals/hashCode matter, ConcurrentHashMap vs synchronizedMap, ArrayList growth (1.5x), fail-fast iterators, and implement an LRU cache.")}
`;

LS.j3 = `
<h4>1. Lambdas and functional interfaces</h4>
<p>A <b>functional interface</b> has one abstract method; a lambda is a short implementation. Common ones in <code>java.util.function</code>:</p>
${table(["Interface","Signature","Example"],[["Predicate&lt;T&gt;","T → boolean","<code>p -&gt; p.isActive()</code>"],["Function&lt;T,R&gt;","T → R","<code>String::length</code>"],["Consumer&lt;T&gt;","T → void","<code>System.out::println</code>"],["Supplier&lt;T&gt;","() → T","<code>ArrayList::new</code>"],["BiFunction, UnaryOperator, BinaryOperator","","<code>Integer::sum</code>"]])}
<p>Lambdas capture <b>effectively final</b> variables only. Method references: <code>Type::static</code>, <code>obj::instance</code>, <code>Type::instance</code>, <code>Type::new</code>.</p>
<h4>2. Streams</h4>
${flow(["Source: collection, array, generate","Intermediate (lazy): filter, map, flatMap, sorted, distinct, limit","Terminal: collect, forEach, reduce, count, anyMatch, findFirst","Result"],4,"A stream pipeline runs only when a terminal operation is called")}
${code(`
List<Order> orders = repo.findAll();
Map<String, BigDecimal> revenueByCountry = orders.stream()
    .filter(o -> o.status() == Status.PAID)
    .collect(Collectors.groupingBy(Order::country,
             Collectors.mapping(Order::total, Collectors.reducing(BigDecimal.ZERO, BigDecimal::add))));

List<String> top3 = products.stream()
    .sorted(Comparator.comparing(Product::sales).reversed())
    .limit(3).map(Product::name).toList();                 // Java 16+

boolean any = orders.stream().anyMatch(o -> o.total().compareTo(LIMIT) > 0);
int sum = IntStream.rangeClosed(1, 100).sum();             // primitive streams avoid boxing
String csv = names.stream().collect(Collectors.joining(", "));
List<Tag> all = posts.stream().flatMap(p -> p.tags().stream()).distinct().toList();
`)}
<ul><li>Streams are <b>single use</b> and should not modify the source or hold shared mutable state.</li>
<li><b>Parallel streams</b> use the common ForkJoinPool: good for CPU-heavy independent work on large data; bad for I/O, small lists, ordering needs.</li>
<li>Prefer plain loops when the stream becomes harder to read or needs index/exceptions.</li></ul>
<h4>3. Optional</h4>
${code(`
String city = Optional.ofNullable(user)
    .map(User::address).map(Address::city).orElse("unknown");
user.ifPresentOrElse(this::greet, this::askLogin);
// Use Optional as a return type. Do not use as field/parameter; never call get() without isPresent.
`)}
<h4>4. Modern Java features you should be able to explain</h4>
${table(["Version","Feature","Why it matters"],[["8","Lambdas, streams, Optional, default methods, java.time","Foundation of modern code"],["9","Module system, List.of/Map.of, private interface methods","Immutable collection factories"],["10-11","var, HttpClient, String methods (isBlank, lines, strip)","Less boilerplate"],["14-17","Switch expressions, text blocks, records, pattern matching instanceof, sealed classes","Data classes and safer branching"],["17 (LTS)","Sealed classes final; strong encapsulation","Required for newer SAP Commerce"],["21 (LTS)","Virtual threads, pattern matching for switch, record patterns, sequenced collections","Massive concurrency with simple code"]])}
${code(`
String json = """
    {"id": 7, "name": "mouse"}
    """;                                    // text block
sealed interface Result<T> permits Ok, Err {}
record Ok<T>(T value) implements Result<T> {}
record Err<T>(String msg) implements Result<T> {}
String show = switch (res) { case Ok<Integer> ok -> "ok " + ok.value(); case Err<Integer> e -> e.msg(); };
try (var ex = Executors.newVirtualThreadPerTaskExecutor()) { ex.submit(() -> callSlowApi()); }
`)}
<h4>5. java.time</h4>
<p>Use <code>Instant</code> (timeline), <code>LocalDate/LocalDateTime</code> (no zone), <code>ZonedDateTime</code>, <code>Duration/Period</code>. Store UTC; convert at the edge. Avoid <code>Date</code>/<code>Calendar</code>/<code>SimpleDateFormat</code> (not thread-safe).</p>
${iv("Typical: explain stream laziness, map vs flatMap, groupingBy, why parallel streams are risky, what records/sealed classes solve, what Java 21 virtual threads change for blocking I/O servers.")}
`;

LS.j4 = `
<h4>1. Threads and the problem</h4>
<p>A thread is an independent path of execution sharing heap memory. Shared mutable state causes <b>race conditions</b> (result depends on timing), <b>visibility</b> problems (one thread's write is not seen by another) and <b>deadlocks</b>.</p>
${code(`
int counter;                       // BUG: counter++ is read, add, write - not atomic
synchronized void inc() { counter++; }          // lock = monitor of 'this'
AtomicInteger c = new AtomicInteger(); c.incrementAndGet();      // lock-free CAS
volatile boolean running = true;                // visibility + ordering, NOT atomicity
`)}
<h4>2. Java Memory Model in one paragraph</h4>
<p>Without synchronisation, the compiler/CPU may reorder and cache. <b>happens-before</b> edges (synchronized unlock → lock, volatile write → read, thread start/join, final field safe publication) guarantee visibility. Use higher-level utilities rather than reasoning about raw reordering.</p>
<h4>3. Locks</h4>
${table(["Tool","Features","Notes"],[["synchronized","Simple, reentrant, auto-release","Use for short critical sections"],["ReentrantLock","tryLock, timeout, interruptible, fair option, multiple Conditions","Always unlock in finally"],["ReadWriteLock / StampedLock","Many readers, one writer","Beneficial for read-heavy"],["Semaphore, CountDownLatch, CyclicBarrier, Phaser","Coordination","Limit concurrency, wait for N events"],["Atomic*, LongAdder","Lock-free counters","LongAdder better under heavy contention"]])}
${code(`
lock.lock();
try { balance -= amt; } finally { lock.unlock(); }
`)}
<h4>4. Executors and pools</h4>
${code(`
ExecutorService pool = new ThreadPoolExecutor(8, 16, 60, TimeUnit.SECONDS,
    new ArrayBlockingQueue<>(1000), new ThreadPoolExecutor.CallerRunsPolicy());
Future<Integer> f = pool.submit(() -> compute());
pool.shutdown(); pool.awaitTermination(10, TimeUnit.SECONDS);
`)}
<ul><li>Pool sizing: CPU-bound ≈ cores; I/O-bound ≈ cores x (1 + wait/compute). Bound the queue; choose rejection policy deliberately.</li>
<li>Never create unbounded threads or share one pool for slow I/O and fast work (bulkhead).</li></ul>
<h4>5. CompletableFuture</h4>
${code(`
CompletableFuture<Price> price = CompletableFuture.supplyAsync(() -> pricing.get(id), io);
CompletableFuture<Stock> stock = CompletableFuture.supplyAsync(() -> inventory.get(id), io);
CompletableFuture<View> view = price.thenCombine(stock, View::new)
        .orTimeout(2, TimeUnit.SECONDS)
        .exceptionally(ex -> View.fallback());
View v = view.join();
`)}
<h4>6. Concurrent collections and producer-consumer</h4>
${code(`
BlockingQueue<Job> q = new LinkedBlockingQueue<>(500);
// producer: q.put(job)  blocks when full;  consumer: Job j = q.take()  blocks when empty
ConcurrentHashMap<String, LongAdder> hits = new ConcurrentHashMap<>();
hits.computeIfAbsent(page, k -> new LongAdder()).increment();
`)}
<h4>7. Deadlock and how to find it</h4>
${seq(["Thread A","Lock 1","Lock 2","Thread B"],[[0,1,"acquire"],[3,2,"acquire"],[0,2,"wait for Lock 2"],[3,1,"wait for Lock 1"]],"Classic deadlock: opposite lock order")}
<ul><li>Avoid by consistent global lock order, <code>tryLock</code> with timeout, small critical sections, no calls to unknown code while locked.</li>
<li>Detect with <code>jstack &lt;pid&gt;</code> (it reports "Found one Java-level deadlock") or JMX/VisualVM.</li></ul>
<h4>8. Virtual threads (Java 21)</h4>
<p>Cheap threads managed by the JVM: write simple blocking code, run millions. Do not pool them; avoid long <code>synchronized</code> blocks that pin carrier threads. Not a fit for CPU-bound work.</p>
${iv("Be ready for: volatile vs synchronized vs Atomic, what happens inside ConcurrentHashMap, thread pool parameters, deadlock vs livelock vs starvation, how you'd implement a thread-safe singleton (enum / holder idiom), and how Hybris cluster nodes handle concurrent cronjobs.")}
`;

LS.j5 = `
<h4>1. JVM runtime areas</h4>
${stack(["Heap (shared)|Objects: Young (Eden, S0, S1) + Old generation","Metaspace (native)|Class metadata (replaced PermGen in Java 8)","Thread stacks (per thread)|Frames, locals, references; StackOverflowError","PC register, native stacks|Per thread","Code cache|JIT-compiled machine code","Direct buffers / native memory|Off-heap, NIO, Netty"],"Where memory lives")}
<h4>2. Object lifecycle and GC</h4>
${flow(["new Object() in Eden","Minor GC: survivors move to S0/S1","Age threshold reached","Promoted to Old gen","Major/mixed GC reclaims Old"],5,"Generational garbage collection")}
<ul><li>GC finds objects <b>unreachable from GC roots</b> (thread stacks, static fields, JNI refs). Cycles are fine.</li>
<li><b>Stop-the-world</b> pauses: minor GC short; full GC long. Goal of tuning: reduce pause and frequency.</li></ul>
${table(["Collector","Style","When"],[["G1 (default since 9)","Region-based, predictable pauses (-XX:MaxGCPauseMillis)","Most servers incl. SAP Commerce"],["ZGC / Shenandoah","Concurrent, sub-ms pauses","Large heaps, latency-sensitive"],["Parallel","Throughput","Batch jobs"],["Serial","Single thread","Tiny apps"]])}
${code(`
-Xms4g -Xmx4g                         # same min/max avoids resize pauses
-XX:+UseG1GC -XX:MaxGCPauseMillis=200
-Xlog:gc*:file=gc.log:time,uptime      # GC logging (Java 9+)
-XX:+HeapDumpOnOutOfMemoryError -XX:HeapDumpPath=/dumps
`)}
<h4>3. Class loading</h4>
<p>Bootstrap → Platform → Application class loaders; parent-first delegation. A class is identified by name + loader (hence <code>ClassCastException</code> with duplicate jars, and memory leaks when a webapp loader cannot be collected). Phases: load, link (verify, prepare, resolve), initialise (static blocks).</p>
<h4>4. Memory leaks in Java</h4>
<p>"Leak" = objects reachable but no longer needed. Typical causes: static collections that grow, unbounded caches, listeners never removed, <code>ThreadLocal</code> in pooled threads, sessions holding big graphs, un-closed resources, large result sets held by long-lived sessions (very common in cronjobs).</p>
<h4>5. Diagnosing</h4>
${table(["Symptom","Tools","What to look at"],[["OutOfMemoryError: heap","jmap/jcmd heap dump → Eclipse MAT","Dominator tree, biggest retained sets, path to GC roots"],["High CPU","3x jstack, async-profiler, JFR","Hot stacks, runaway loops, regex backtracking"],["Long pauses","GC logs, GCViewer, JFR","Allocation rate, promotion, humongous objects (G1)"],["Metaspace OOM","jcmd VM.metaspace, class histogram","Classloader leaks, dynamic proxies, hot redeploys"],["Thread starvation","jstack","Many threads WAITING on same lock or pool exhausted"]])}
${code(`
jcmd <pid> GC.heap_dump /tmp/heap.hprof
jcmd <pid> Thread.print > threads.txt
jcmd <pid> VM.flags
jstat -gcutil <pid> 1000
`)}
<h4>6. References and tricks</h4>
<p>Strong, <code>SoftReference</code> (cleared under memory pressure; cache), <code>WeakReference</code> (cleared at next GC; <code>WeakHashMap</code>), <code>PhantomReference</code> (cleanup). <code>finalize()</code> is deprecated; use <code>try-with-resources</code> and <code>Cleaner</code>.</p>
${iv("Walk through an OOM investigation: confirm which memory (heap/metaspace/native), get heap dump, open in MAT, find dominator, trace to GC root, fix and add a limit, add a heap-dump flag to prod.")}
`;

LS.j6 = `
<h4>1. SOLID</h4>
${table(["Principle","Meaning","Hybris example"],[["S – Single responsibility","One reason to change","Populators fill one concern; services do not render JSON"],["O – Open/closed","Extend without modifying","Add a populator or strategy bean instead of editing a service"],["L – Liskov substitution","Subtypes honour the contract","Custom PriceService must still return PriceInformation like the default"],["I – Interface segregation","Small, focused interfaces","Facades per concern (CartFacade, CheckoutFacade)"],["D – Dependency inversion","Depend on abstractions","Inject interfaces; Spring wires implementations"]])}
<h4>2. Creational</h4>
${code(`
// Singleton: enum is thread-safe and serialisation-safe
enum Registry { INSTANCE; void register(String s) {} }

// Builder: many optional parameters
Order o = Order.builder().id("o1").currency("EUR").addLine(sku, 2).build();

// Factory method / abstract factory
interface Notifier { void send(String msg); }
static Notifier of(Channel c) { return switch (c) { case EMAIL -> new Mail(); case SMS -> new Sms(); }; }
`)}
<h4>3. Structural</h4>
${table(["Pattern","Idea","Seen in"],[["Adapter","Wrap one interface to match another","ERP client adapters to your domain API"],["Decorator","Add behaviour by wrapping","Caching or logging wrapper around a service; Java IO streams"],["Facade","Simple front for a subsystem","Commerce facades"],["Proxy","Stand-in controlling access","Spring AOP, @Transactional, lazy loading"],["Composite","Tree treated like a node","Category tree, B2B unit hierarchy"]])}
<h4>4. Behavioural</h4>
${table(["Pattern","Idea","Seen in"],[["Strategy","Interchangeable algorithms","CommercePlaceOrderStrategy, sourcing strategies, price strategies"],["Observer","Publish/subscribe","Hybris events and listeners"],["Template method","Skeleton in base, steps in subclass","AbstractJobPerformable, AbstractSimpleDecisionAction"],["Chain of responsibility","Pipeline of handlers","Servlet filters, validation chains, Spring Security filters"],["Command","Request as object","Payment provider commands, process actions"],["State","Behaviour per state","Order/consignment lifecycle; use enum + transitions"],["Visitor","Operation over structure","Rare; AST processing"]])}
${code(`
// Strategy via Spring
interface ShippingCostStrategy { Money cost(Cart cart); }
@Component class Standard implements ShippingCostStrategy { ... }
@Component class FreeOver100 implements ShippingCostStrategy { ... }
class ShippingService { Map<String, ShippingCostStrategy> strategies; /* chosen by key */ }

// Populator/Converter (Hybris)
interface Populator<S, T> { void populate(S source, T target); }
class ProductConverter { T convert(S s) { T t = create(); populators.forEach(p -> p.populate(s, t)); return t; } }
`)}
<h4>5. Clean-code habits that interviewers notice</h4>
${ul(["Small methods, intention-revealing names, no flag arguments.","Fail fast with clear exceptions; validate at boundaries.","Immutability and constructor injection (not field injection) for testability.","No God classes; split by responsibility.","Tests at the right level; avoid mocking everything.","Prefer interfaces for collaborators, concrete classes for values."])}
<h4>6. Architecture patterns</h4>
${table(["Pattern","When"],[["Layered (controller → service → dao)","Default for Hybris and Spring apps"],["Hexagonal / ports and adapters","Isolate domain from frameworks and integrations"],["Event-driven","Decouple producers and consumers; eventual consistency"],["CQRS","Separate read model (Solr/cache) from write model"],["Saga","Distributed workflow with compensation (order, payment, stock)"],["Circuit breaker, bulkhead, retry","Resilient integration"]])}
${iv("Name two patterns in code you wrote and the problem each solved. In Hybris: Strategy (checkout), Template (job performable), Observer (events), Chain (filters), Facade (facades), Proxy (transactions), Builder (queries).")}
`;

LS.j7 = `
<h4>1. JDBC and transactions</h4>
${code(`
try (Connection c = dataSource.getConnection()) {
  c.setAutoCommit(false);
  try (PreparedStatement ps = c.prepareStatement("UPDATE stock SET qty = qty - ? WHERE sku = ? AND qty >= ?")) {
    ps.setInt(1, n); ps.setString(2, sku); ps.setInt(3, n);
    if (ps.executeUpdate() == 0) throw new IllegalStateException("insufficient stock");
  }
  c.commit();
} catch (SQLException | RuntimeException e) { /* rollback on the connection */ throw e; }
`)}
<ul><li>Always use <b>PreparedStatement</b> (SQL injection + plan caching). Close resources. Use a <b>connection pool</b> (HikariCP; Hybris uses a configured pool).</li>
<li><b>ACID</b>: atomic, consistent, isolated, durable. Isolation levels: READ UNCOMMITTED, READ COMMITTED, REPEATABLE READ, SERIALIZABLE. Optimistic locking with a version column; pessimistic with <code>SELECT ... FOR UPDATE</code>.</li>
<li><b>Batch</b> writes: <code>addBatch/executeBatch</code>; fetch size for large reads.</li>
<li>ORM concepts (Hibernate/JPA): entity, session/persistence context, lazy loading, <b>N+1 select</b>, flush, first-level cache, transactions, <code>@OneToMany</code> mapping. SAP Commerce uses its own persistence layer, but interviewers still ask.</li></ul>
<h4>2. Unit testing with JUnit 5 and Mockito</h4>
${code(`
@ExtendWith(MockitoExtension.class)
class PriceServiceTest {
  @Mock PriceDao dao;
  @InjectMocks DefaultPriceService service;

  @Test
  void returnsBestPriceForQuantity() {
    when(dao.findPrices("SKU1")).thenReturn(List.of(price(10, 1), price(8, 50)));
    assertEquals(new BigDecimal("8"), service.priceFor("SKU1", 60).amount());
    verify(dao).findPrices("SKU1");
  }

  @Test
  void throwsWhenNoPrice() {
    when(dao.findPrices("X")).thenReturn(List.of());
    assertThrows(NoPriceException.class, () -> service.priceFor("X", 1));
  }
}
`)}
${table(["Hybris test type","Class/annotation","Boots platform?"],[["Unit","<code>@UnitTest</code>, Mockito (JUnit 4 style in older versions)","No"],["Integration","<code>@IntegrationTest extends ServicelayerTransactionalTest</code>","Yes (HSQL/test DB)"],["Demand","<code>@DemoTest</code>/manual","Depends"]])}
<ul><li>Arrange–Act–Assert; one behaviour per test; test names describe behaviour.</li>
<li>Prefer fakes for DAOs, mocks for outbound calls; do not mock value objects.</li>
<li>Test pyramid: many unit, fewer integration, few end-to-end. Aim for coverage on branches that matter, not a number.</li>
<li>Time/IDs/random as injected collaborators so tests are deterministic.</li></ul>
<h4>3. Logging and I/O basics</h4>
${code(`
private static final Logger LOG = LoggerFactory.getLogger(OrderService.class);   // log4j2/slf4j
LOG.info("order placed code={} total={}", order.getCode(), order.getTotalPrice());   // placeholders, no string concat
LOG.error("payment failed for {}", code, ex);                                         // exception last
`)}
<p>Levels: ERROR (action needed), WARN (unexpected but handled), INFO (business events), DEBUG/TRACE (diagnostics, off in prod). Never log secrets, full card numbers or personal data; include correlation ids. NIO: <code>Files.readAllLines</code>, <code>Files.walk</code>, <code>try-with-resources</code> always.</p>
<h4>4. Build and dependency basics (Java side)</h4>
<ul><li>Maven: <code>pom.xml</code>, lifecycle <code>validate compile test package verify install deploy</code>, scopes (compile, provided, test), BOMs, transitive conflicts (<code>mvn dependency:tree</code>).</li>
<li>Semantic versioning, avoid SNAPSHOTs in releases, scan dependencies for CVEs.</li></ul>
${iv("Expect: write a unit test for a service with a mocked DAO, explain isolation levels and N+1 selects, explain @Transactional proxy self-invocation pitfall.")}
`;
})();
