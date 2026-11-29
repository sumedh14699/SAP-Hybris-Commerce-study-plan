/* Full lessons: DSA theory s1..s8 (Java code) */
(function () {
const {code,info,tip,warn,iv,table,ul,ol,flow,stack,seq,grid,arr,list,tree,T,graph,buckets}=L;

LS.s1 = `
<h4>1. Why DSA matters for a Commerce developer</h4>
<p>Interviews for senior Java roles use DSA to check structured thinking, and the same ideas appear in real work: hashing for lookups, trees for category hierarchies, queues for order processing, graphs for dependencies (extension order, process definitions), heaps for scheduling, DP for pricing rules.</p>
<h4>2. Complexity analysis</h4>
<p>Big-O describes how time or memory grows with input size <b>n</b> in the worst case, ignoring constants.</p>
${table(["Class","Name","Example","n = 1,000,000"],[["O(1)","constant","HashMap get, array index","1"],["O(log n)","logarithmic","binary search, balanced tree","~20"],["O(n)","linear","scan array","1e6"],["O(n log n)","linearithmic","merge sort, heap sort","~2e7"],["O(n²)","quadratic","nested loops, bubble sort","1e12 (too slow)"],["O(2ⁿ)","exponential","subsets, naive recursion","impossible"],["O(n!)","factorial","permutations","impossible"]])}
<ul><li><b>Amortised</b>: ArrayList add is O(1) amortised although a resize is O(n).</li>
<li><b>Space</b>: extra memory used, including recursion stack depth.</li>
<li>Rule of thumb for a 1-second limit: ~10⁸ simple operations. n ≤ 20 → exponential OK; n ≤ 5,000 → O(n²); n ≤ 10⁶ → O(n log n).</li>
<li>Drop constants and lower-order terms: 3n²+5n+9 → O(n²). Sequential steps add; nested steps multiply.</li></ul>
<h4>3. A repeatable approach to any problem</h4>
${flow(["Restate + clarify input, output, constraints","Work a tiny example by hand","Brute force and its complexity","Spot the pattern (hash? two pointers? DP?)","Code it cleanly","Test: empty, one, duplicates, large, negative"],3,"Interview procedure")}
${table(["Clue in the problem","Try"],[["Find pair/duplicate/frequency","HashMap / HashSet"],["Sorted array, pair/triple, palindrome","Two pointers or binary search"],["Longest/shortest subarray or substring with a condition","Sliding window"],["Next greater/smaller, matching brackets","Stack (monotonic)"],["Shortest path unweighted, level order","BFS"],["All combinations/permutations","Backtracking"],["Optimal substructure with overlapping subproblems (min/max/count ways)","Dynamic programming"],["Top-k, running median, merge k lists","Heap"],["Intervals, scheduling","Sort + sweep / greedy"],["Connectivity, grouping","Union-Find or DFS"],["Prefix/range sums","Prefix sums"]])}
<h4>4. Java toolbox for interviews</h4>
${code(`
int[] a = new int[n]; Arrays.fill(a, -1); Arrays.sort(a);
List<Integer> list = new ArrayList<>(); Collections.sort(list);
Map<Character,Integer> freq = new HashMap<>(); freq.merge(c, 1, Integer::sum);
Deque<Integer> stack = new ArrayDeque<>(); stack.push(1); stack.pop(); stack.peek();
Queue<int[]> q = new ArrayDeque<>(); q.offer(new int[]{0,0}); q.poll();
PriorityQueue<Integer> minHeap = new PriorityQueue<>();
PriorityQueue<Integer> maxHeap = new PriorityQueue<>(Collections.reverseOrder());
StringBuilder sb = new StringBuilder(); sb.append('x').reverse().toString();
char[] cs = s.toCharArray(); int digit = c - '0'; int idx = c - 'a';
long big = (long) a * b; Integer.MAX_VALUE; Math.floorMod(x, m);
`)}
${warn("Overflow: <code>mid = (lo + hi) / 2</code> can overflow; use <code>lo + (hi - lo) / 2</code>. Compare boxed Integers with <code>equals</code>.")}
`;

LS.s2 = `
<h4>1. Arrays</h4>
<p>Contiguous memory; index O(1); insert/delete in the middle O(n). Strings in Java are immutable char sequences, so repeated concatenation in loops is O(n²): use StringBuilder.</p>
${arr([2,7,11,15,3,6],[0,1],{0:"i",1:"j"},"Two pointers or hashing reduce O(n²) pair search")}
<h4>2. Hashing (HashMap / HashSet)</h4>
<p>Trade memory for speed: store what you have seen so lookup is O(1).</p>
${code(`
// Two Sum: return indices whose values add to target
int[] twoSum(int[] a, int target) {
  Map<Integer,Integer> seen = new HashMap<>();
  for (int i = 0; i < a.length; i++) {
    Integer j = seen.get(target - a[i]);
    if (j != null) return new int[]{j, i};
    seen.put(a[i], i);
  }
  return new int[0];                                  // O(n) time, O(n) space
}
// Group anagrams: key = sorted letters (or 26-count signature)
Map<String,List<String>> groups = new HashMap<>();
for (String s : words) { char[] c = s.toCharArray(); Arrays.sort(c); groups.computeIfAbsent(new String(c), k -> new ArrayList<>()).add(s); }
`)}
<h4>3. Two pointers</h4>
<p>On sorted data or symmetric structures, move two indices inward/forward to avoid nested loops.</p>
${code(`
// 3Sum (sorted array, skip duplicates)  O(n^2)
List<List<Integer>> threeSum(int[] a) {
  Arrays.sort(a); List<List<Integer>> res = new ArrayList<>();
  for (int i = 0; i < a.length - 2; i++) {
    if (i > 0 && a[i] == a[i-1]) continue;
    int l = i + 1, r = a.length - 1;
    while (l < r) {
      int s = a[i] + a[l] + a[r];
      if (s == 0) { res.add(List.of(a[i], a[l], a[r])); l++; r--; while (l < r && a[l] == a[l-1]) l++; }
      else if (s < 0) l++; else r--;
    }
  }
  return res;
}
`)}
<h4>4. Sliding window</h4>
${arr([1,3,2,6,-1,4,1,8],[2,3,4],{2:"left",4:"right"},"Window [left..right] expands right, shrinks left while invalid")}
${code(`
// Longest substring without repeating characters  O(n)
int longest(String s) {
  Map<Character,Integer> last = new HashMap<>(); int best = 0, left = 0;
  for (int r = 0; r < s.length(); r++) {
    char c = s.charAt(r);
    if (last.containsKey(c) && last.get(c) >= left) left = last.get(c) + 1;
    last.put(c, r);
    best = Math.max(best, r - left + 1);
  }
  return best;
}
`)}
<h4>5. Prefix sums and Kadane</h4>
${code(`
// prefix[i] = sum of a[0..i-1];  sum(l..r) = prefix[r+1] - prefix[l]
int[] prefix = new int[a.length + 1];
for (int i = 0; i < a.length; i++) prefix[i+1] = prefix[i] + a[i];

// Subarray sum equals k with a HashMap of prefix counts
int count = 0, sum = 0; Map<Integer,Integer> m = new HashMap<>(); m.put(0, 1);
for (int x : a) { sum += x; count += m.getOrDefault(sum - k, 0); m.merge(sum, 1, Integer::sum); }

// Kadane: max subarray sum
int best = a[0], cur = a[0];
for (int i = 1; i < a.length; i++) { cur = Math.max(a[i], cur + a[i]); best = Math.max(best, cur); }
`)}
${iv("Say the brute force first (O(n²)), then name the redundancy you remove and how (hash lookup, pointer move, window shrink). Always state time and space.")}
`;

LS.s3 = `
<h4>1. Linked lists</h4>
${list([1,2,3,4])}
<p>Nodes with <code>next</code> pointers. Insert/delete at a known node O(1); search and indexing O(n). Doubly linked list adds <code>prev</code>.</p>
${code(`
class ListNode { int val; ListNode next; ListNode(int v) { val = v; } }

ListNode reverse(ListNode head) {            // iterative, O(n) time O(1) space
  ListNode prev = null, cur = head;
  while (cur != null) { ListNode nxt = cur.next; cur.next = prev; prev = cur; cur = nxt; }
  return prev;
}
ListNode middle(ListNode head) {             // fast/slow pointers
  ListNode slow = head, fast = head;
  while (fast != null && fast.next != null) { slow = slow.next; fast = fast.next.next; }
  return slow;
}
boolean hasCycle(ListNode head) {            // Floyd's cycle detection
  ListNode s = head, f = head;
  while (f != null && f.next != null) { s = s.next; f = f.next.next; if (s == f) return true; }
  return false;
}
ListNode merge(ListNode a, ListNode b) {     // dummy-node trick
  ListNode dummy = new ListNode(0), t = dummy;
  while (a != null && b != null) { if (a.val <= b.val) { t.next = a; a = a.next; } else { t.next = b; b = b.next; } t = t.next; }
  t.next = (a != null) ? a : b; return dummy.next;
}
`)}
<ul><li>Techniques: dummy head to avoid special cases, fast/slow pointers, reverse sub-list, two pointers with gap n to delete n-th from end.</li>
<li>LRU cache = HashMap + doubly linked list (O(1) get/put) or <code>LinkedHashMap</code> with access order.</li></ul>
<h4>2. Stacks (LIFO)</h4>
${code(`
boolean valid(String s) {                     // balanced brackets
  Deque<Character> st = new ArrayDeque<>();
  for (char c : s.toCharArray()) {
    if ("([{".indexOf(c) >= 0) st.push(c);
    else { if (st.isEmpty()) return false; char o = st.pop();
           if ((c == ')' && o != '(') || (c == ']' && o != '[') || (c == '}' && o != '{')) return false; }
  }
  return st.isEmpty();
}
int[] nextGreater(int[] a) {                  // monotonic stack, O(n)
  int[] res = new int[a.length]; Arrays.fill(res, -1); Deque<Integer> st = new ArrayDeque<>();
  for (int i = 0; i < a.length; i++) {
    while (!st.isEmpty() && a[st.peek()] < a[i]) res[st.pop()] = a[i];
    st.push(i);
  }
  return res;
}
`)}
<p>Use stacks for: matching, undo, expression evaluation, DFS without recursion, monotonic problems (daily temperatures, histogram).</p>
<h4>3. Queues and deques (FIFO)</h4>
${flow(["enqueue at tail","...","...","dequeue at head"],4,"Queue: first in, first out")}
<ul><li><code>ArrayDeque</code> for queue/stack; <code>PriorityQueue</code> for priority; <code>BlockingQueue</code> for producer/consumer.</li>
<li><b>Sliding window maximum</b> uses a monotonic deque of indices; <b>BFS</b> uses a queue; order processing uses queues (JMS/Kafka) conceptually the same.</li></ul>
${code(`
int[] maxSliding(int[] a, int k) {
  Deque<Integer> dq = new ArrayDeque<>(); int[] res = new int[a.length - k + 1];
  for (int i = 0; i < a.length; i++) {
    if (!dq.isEmpty() && dq.peekFirst() <= i - k) dq.pollFirst();
    while (!dq.isEmpty() && a[dq.peekLast()] < a[i]) dq.pollLast();
    dq.offerLast(i);
    if (i >= k - 1) res[i - k + 1] = a[dq.peekFirst()];
  }
  return res;
}
`)}
${iv("Linked list questions test pointer discipline: draw boxes and arrows, handle null/one node/two nodes, and say which pointers you reassign in what order.")}
`;

LS.s4 = `
<h4>1. Recursion</h4>
<p>A function calling itself with a smaller input and a <b>base case</b>. Each call adds a stack frame: depth n costs O(n) space and may overflow (default stack ≈ 10–20k frames). Think: <i>what does the function promise? what is the smaller problem? what combines results?</i></p>
${code(`
long fact(int n) { return n <= 1 ? 1 : n * fact(n - 1); }
int fib(int n, int[] memo) { if (n < 2) return n; if (memo[n] != 0) return memo[n];
  return memo[n] = fib(n-1, memo) + fib(n-2, memo); }          // memoisation: O(2^n) -> O(n)
`)}
<h4>2. Sorting</h4>
${table(["Algorithm","Time (avg)","Worst","Space","Stable","Notes"],[["Bubble/Insertion/Selection","O(n²)","O(n²)","O(1)","B,I yes","Insertion is great on nearly sorted/small data"],["Merge sort","O(n log n)","O(n log n)","O(n)","yes","Predictable; used for objects (TimSort)"],["Quick sort","O(n log n)","O(n²)","O(log n)","no","Fast in practice; random pivot"],["Heap sort","O(n log n)","O(n log n)","O(1)","no","In place"],["Counting/Radix","O(n + k)","","O(k)","yes","Integers in small range"]])}
<p>Java: <code>Arrays.sort(int[])</code> = dual-pivot quicksort; <code>Arrays.sort(Object[])</code>/<code>Collections.sort</code> = TimSort (stable merge/insertion hybrid).</p>
${code(`
void mergeSort(int[] a, int l, int r, int[] tmp) {
  if (r - l < 1) return; int m = (l + r) >>> 1;
  mergeSort(a, l, m, tmp); mergeSort(a, m + 1, r, tmp);
  int i = l, j = m + 1, k = l;
  while (i <= m && j <= r) tmp[k++] = a[i] <= a[j] ? a[i++] : a[j++];
  while (i <= m) tmp[k++] = a[i++]; while (j <= r) tmp[k++] = a[j++];
  System.arraycopy(tmp, l, a, l, r - l + 1);
}
int partition(int[] a, int lo, int hi) { int p = a[hi], i = lo;       // Lomuto partition (quick sort)
  for (int j = lo; j < hi; j++) if (a[j] < p) { int t = a[i]; a[i] = a[j]; a[j] = t; i++; }
  int t = a[i]; a[i] = a[hi]; a[hi] = t; return i; }
`)}
<h4>3. Binary search</h4>
${arr([1,3,5,7,9,11,13],[3],{0:"lo",3:"mid",6:"hi"},"Compare with mid, discard half: O(log n)")}
${code(`
int search(int[] a, int target) {
  int lo = 0, hi = a.length - 1;
  while (lo <= hi) { int mid = lo + (hi - lo) / 2;
    if (a[mid] == target) return mid; if (a[mid] < target) lo = mid + 1; else hi = mid - 1; }
  return -1;
}
// First index with a[i] >= x (lower bound)
int lowerBound(int[] a, int x) { int lo = 0, hi = a.length; while (lo < hi) { int m = lo + (hi - lo) / 2; if (a[m] >= x) hi = m; else lo = m + 1; } return lo; }
// Binary search on the ANSWER: min speed so that all piles are eaten in h hours
int minSpeed(int[] piles, int h) { int lo = 1, hi = Arrays.stream(piles).max().getAsInt();
  while (lo < hi) { int mid = lo + (hi - lo) / 2; long hrs = 0; for (int p : piles) hrs += (p + mid - 1) / mid;
    if (hrs <= h) hi = mid; else lo = mid + 1; } return lo; }
`)}
<ul><li>Use when data is sorted or when a yes/no check is <b>monotonic</b> over the answer range (capacity, speed, time).</li>
<li>Rotated array: decide which half is sorted, then check whether the target lies in it.</li></ul>
${iv("Know quick vs merge vs heap trade-offs, stability and when each is used, and be able to write binary search without off-by-one bugs using one invariant (e.g., answer is in [lo, hi)).")}
`;

LS.s5 = `
<h4>1. Binary trees</h4>
${tree(T(8,T(3,T(1),T(6,T(4),T(7))),T(10,null,T(14,T(13)))),[],"Binary search tree: left subtree is smaller than the node, right subtree is larger")}
<p>A tree has a root; each node has up to two children. <b>Height</b> = longest root-to-leaf path. <b>Balanced</b> trees keep height O(log n). A <b>BST</b>'s in-order traversal is sorted; search/insert/delete O(h) (O(log n) balanced, O(n) skewed). Java's TreeMap is a red-black tree.</p>
<h4>2. Traversals</h4>
${code(`
class TreeNode { int val; TreeNode left, right; TreeNode(int v) { val = v; } }

void inorder(TreeNode n, List<Integer> out) { if (n == null) return; inorder(n.left, out); out.add(n.val); inorder(n.right, out); }
// preorder: node, left, right  (copy tree, serialise)     postorder: left, right, node (delete, compute from children)

List<List<Integer>> levels(TreeNode root) {            // BFS / level order
  List<List<Integer>> res = new ArrayList<>(); if (root == null) return res;
  Queue<TreeNode> q = new ArrayDeque<>(); q.offer(root);
  while (!q.isEmpty()) { int sz = q.size(); List<Integer> lvl = new ArrayList<>();
    for (int i = 0; i < sz; i++) { TreeNode n = q.poll(); lvl.add(n.val);
      if (n.left != null) q.offer(n.left); if (n.right != null) q.offer(n.right); }
    res.add(lvl); }
  return res;
}
`)}
<h4>3. Recursion patterns on trees</h4>
${code(`
int height(TreeNode n) { return n == null ? 0 : 1 + Math.max(height(n.left), height(n.right)); }

boolean isValidBST(TreeNode n, long lo, long hi) {                // pass allowed range down
  if (n == null) return true; if (n.val <= lo || n.val >= hi) return false;
  return isValidBST(n.left, lo, n.val) && isValidBST(n.right, n.val, hi);
}
TreeNode lca(TreeNode root, TreeNode p, TreeNode q) {              // lowest common ancestor (any binary tree)
  if (root == null || root == p || root == q) return root;
  TreeNode l = lca(root.left, p, q), r = lca(root.right, p, q);
  return l != null && r != null ? root : (l != null ? l : r);
}
int diameter = 0;
int depth(TreeNode n) { if (n == null) return 0; int l = depth(n.left), r = depth(n.right); diameter = Math.max(diameter, l + r); return 1 + Math.max(l, r); }
`)}
<p>Two flavours: <b>top-down</b> (pass information down: range, depth) and <b>bottom-up</b> (return information up: height, sum), often with a global to record the answer.</p>
<h4>4. Self-balancing trees (concept)</h4>
<ul><li><b>AVL</b>: strict balance, rotations; <b>Red-black</b>: looser balance, fewer rotations (TreeMap); <b>B-tree/B+tree</b>: wide nodes for disk, used by database indexes (this is why DB indexes make range queries fast).</li></ul>
<h4>5. Trie (prefix tree)</h4>
${code(`
class Trie {
  private final Trie[] next = new Trie[26]; private boolean end;
  void insert(String w) { Trie t = this; for (char c : w.toCharArray()) { if (t.next[c-'a'] == null) t.next[c-'a'] = new Trie(); t = t.next[c-'a']; } t.end = true; }
  boolean search(String w) { Trie t = find(w); return t != null && t.end; }
  boolean startsWith(String p) { return find(p) != null; }
  private Trie find(String s) { Trie t = this; for (char c : s.toCharArray()) { t = t.next[c-'a']; if (t == null) return null; } return t; }
}
`)}
<p>Use for autocomplete, prefix search, dictionary problems (word search II); this is what Solr/Lucene autocomplete resembles conceptually.</p>
${iv("Always say which traversal and why: BFS for levels, in-order for BST order, post-order when the parent needs results from the children. State recursion depth risk for skewed trees.")}
`;

LS.s6 = `
<h4>1. Heap</h4>
<p>A binary heap is a complete binary tree stored in an array where each parent is ≤ its children (min-heap) or ≥ (max-heap). Peek O(1), insert and extract O(log n), build O(n).</p>
${tree(T(1,T(3,T(6),T(5)),T(2,T(9),T(8))),[1],"Min-heap: parent is always smaller than children")}
${arr([1,3,2,6,5,9,8],[0],{0:"root"},"Array form: children of i are 2i+1 and 2i+2, parent is (i-1)/2")}
${code(`
PriorityQueue<Integer> minHeap = new PriorityQueue<>();
PriorityQueue<int[]> byDist = new PriorityQueue<>((a, b) -> Integer.compare(a[1], b[1]));
minHeap.offer(5); minHeap.peek(); minHeap.poll();
`)}
<h4>2. Patterns</h4>
${code(`
// Top-K frequent: keep a min-heap of size k  -> O(n log k)
List<Integer> topK(int[] a, int k) {
  Map<Integer,Integer> f = new HashMap<>(); for (int x : a) f.merge(x, 1, Integer::sum);
  PriorityQueue<Map.Entry<Integer,Integer>> pq = new PriorityQueue<>(Map.Entry.comparingByValue());
  for (var e : f.entrySet()) { pq.offer(e); if (pq.size() > k) pq.poll(); }
  List<Integer> res = new ArrayList<>(); for (var e : pq) res.add(e.getKey()); return res;
}

// Running median with two heaps: max-heap (lower half) + min-heap (upper half)
class MedianFinder {
  PriorityQueue<Integer> lo = new PriorityQueue<>(Collections.reverseOrder()), hi = new PriorityQueue<>();
  void add(int x) { lo.offer(x); hi.offer(lo.poll()); if (hi.size() > lo.size()) lo.offer(hi.poll()); }
  double median() { return lo.size() > hi.size() ? lo.peek() : (lo.peek() + hi.peek()) / 2.0; }
}

// Merge K sorted lists: heap holds the current head of each list -> O(N log k)
ListNode mergeK(ListNode[] lists) {
  PriorityQueue<ListNode> pq = new PriorityQueue<>((a, b) -> a.val - b.val);
  for (ListNode l : lists) if (l != null) pq.offer(l);
  ListNode dummy = new ListNode(0), t = dummy;
  while (!pq.isEmpty()) { ListNode n = pq.poll(); t.next = n; t = n; if (n.next != null) pq.offer(n.next); }
  return dummy.next;
}
`)}
<ul><li>"K largest" → <b>min-heap of size k</b>; "K smallest" → max-heap of size k.</li>
<li>Schedulers (task scheduler, meeting rooms) and Dijkstra use heaps. Job queues with priorities in Commerce (process priorities, cron triggers) follow the same idea.</li></ul>
<h4>3. Greedy (often combined with heaps and sorting)</h4>
<p>Make the locally best choice and justify by an exchange argument. Examples: interval scheduling (sort by end), jump game, gas station, Huffman coding, task scheduler.</p>
${code(`
// Merge intervals  O(n log n)
int[][] merge(int[][] iv) {
  Arrays.sort(iv, (a, b) -> a[0] - b[0]); List<int[]> out = new ArrayList<>();
  for (int[] cur : iv) { if (out.isEmpty() || out.get(out.size()-1)[1] < cur[0]) out.add(cur);
                         else out.get(out.size()-1)[1] = Math.max(out.get(out.size()-1)[1], cur[1]); }
  return out.toArray(new int[0][]);
}
`)}
${iv("When you hear 'top k', 'k-th', 'merge k' or 'streaming median', say 'heap' and give the size and complexity.")}
`;

LS.s7 = `
<h4>1. Representations</h4>
${graph({A:[10,10],B:[140,10],C:[10,110],D:[140,110],E:[270,60]},[["A","B"],["A","C"],["B","D"],["C","D"],["D","E"]],false,"Undirected graph")}
${code(`
// adjacency list (most common)
List<List<Integer>> g = new ArrayList<>(); for (int i = 0; i < n; i++) g.add(new ArrayList<>());
for (int[] e : edges) { g.get(e[0]).add(e[1]); g.get(e[1]).add(e[0]); }       // drop second add for directed
`)}
<p>Adjacency list: O(V + E) space; adjacency matrix: O(V²), O(1) edge check. Grids are implicit graphs (4 or 8 neighbours).</p>
<h4>2. BFS and DFS</h4>
${code(`
void bfs(List<List<Integer>> g, int s) {                       // shortest path in edges for unweighted graphs
  boolean[] seen = new boolean[g.size()]; Queue<Integer> q = new ArrayDeque<>(); q.offer(s); seen[s] = true;
  while (!q.isEmpty()) { int u = q.poll(); for (int v : g.get(u)) if (!seen[v]) { seen[v] = true; q.offer(v); } }
}
void dfs(List<List<Integer>> g, int u, boolean[] seen) { seen[u] = true; for (int v : g.get(u)) if (!seen[v]) dfs(g, v, seen); }

int islands(char[][] grid) {                                   // flood fill
  int c = 0; for (int r = 0; r < grid.length; r++) for (int k = 0; k < grid[0].length; k++)
    if (grid[r][k] == '1') { c++; sink(grid, r, k); } return c;
}
void sink(char[][] g, int r, int c) { if (r < 0 || c < 0 || r >= g.length || c >= g[0].length || g[r][c] != '1') return;
  g[r][c] = '0'; sink(g, r+1, c); sink(g, r-1, c); sink(g, r, c+1); sink(g, r, c-1); }
`)}
<h4>3. Topological sort (dependencies)</h4>
${graph({A:[10,50],B:[130,10],C:[130,90],D:[250,50]},[["A","B"],["A","C"],["B","D"],["C","D"]],true,"DAG: A before B and C, both before D")}
${code(`
List<Integer> topo(int n, int[][] edges) {                    // Kahn's algorithm; also detects cycles
  List<List<Integer>> g = new ArrayList<>(); int[] indeg = new int[n];
  for (int i = 0; i < n; i++) g.add(new ArrayList<>());
  for (int[] e : edges) { g.get(e[0]).add(e[1]); indeg[e[1]]++; }
  Queue<Integer> q = new ArrayDeque<>(); for (int i = 0; i < n; i++) if (indeg[i] == 0) q.offer(i);
  List<Integer> order = new ArrayList<>();
  while (!q.isEmpty()) { int u = q.poll(); order.add(u); for (int v : g.get(u)) if (--indeg[v] == 0) q.offer(v); }
  return order.size() == n ? order : List.of();               // empty = cycle (Course Schedule)
}
`)}
<p>Real use: extension build order, process definitions, build pipelines, course prerequisites.</p>
<h4>4. Shortest paths (weighted)</h4>
${graph({S:[10,50],A:[130,10],B:[130,90],T:[260,50]},[["S","A",2],["S","B",5],["A","B",1],["A","T",7],["B","T",2]],true,"Dijkstra from S: S-A-B-T costs 5")}
${code(`
int[] dijkstra(List<List<int[]>> g, int src) {                 // non-negative weights, O((V+E) log V)
  int[] dist = new int[g.size()]; Arrays.fill(dist, Integer.MAX_VALUE); dist[src] = 0;
  PriorityQueue<int[]> pq = new PriorityQueue<>((a, b) -> a[1] - b[1]); pq.offer(new int[]{src, 0});
  while (!pq.isEmpty()) { int[] cur = pq.poll(); int u = cur[0]; if (cur[1] > dist[u]) continue;
    for (int[] e : g.get(u)) { int v = e[0], nd = dist[u] + e[1]; if (nd < dist[v]) { dist[v] = nd; pq.offer(new int[]{v, nd}); } } }
  return dist;
}
`)}
<p>Bellman-Ford handles negative edges (O(VE)); Floyd–Warshall all-pairs O(V³); A* uses a heuristic.</p>
<h4>5. Union-Find (disjoint set)</h4>
${code(`
class DSU { int[] p, r; DSU(int n) { p = new int[n]; r = new int[n]; for (int i = 0; i < n; i++) p[i] = i; }
  int find(int x) { return p[x] == x ? x : (p[x] = find(p[x])); }               // path compression
  boolean union(int a, int b) { a = find(a); b = find(b); if (a == b) return false;
    if (r[a] < r[b]) { int t = a; a = b; b = t; } p[b] = a; if (r[a] == r[b]) r[a]++; return true; }   // by rank
}
`)}
<p>Uses: connected components, redundant connection (cycle in undirected graph), Kruskal's minimum spanning tree.</p>
${iv("Pick by question: shortest unweighted = BFS; weighted non-negative = Dijkstra; ordering with dependencies = topological sort; connectivity = DFS/DSU; cycle in directed = DFS colours or Kahn.")}
`;

LS.s8 = `
<h4>1. Backtracking</h4>
<p>Build a solution step by step; if a partial solution cannot succeed, <b>undo</b> and try another. Template: <b>choose → explore → unchoose</b>, prune early, sort to skip duplicates.</p>
${code(`
List<List<Integer>> subsets(int[] a) { List<List<Integer>> res = new ArrayList<>(); bt(a, 0, new ArrayList<>(), res); return res; }
void bt(int[] a, int start, List<Integer> cur, List<List<Integer>> res) {
  res.add(new ArrayList<>(cur));                         // copy!
  for (int i = start; i < a.length; i++) { cur.add(a[i]); bt(a, i + 1, cur, res); cur.remove(cur.size() - 1); }
}
void permute(int[] a, boolean[] used, List<Integer> cur, List<List<Integer>> res) {
  if (cur.size() == a.length) { res.add(new ArrayList<>(cur)); return; }
  for (int i = 0; i < a.length; i++) { if (used[i]) continue; used[i] = true; cur.add(a[i]);
    permute(a, used, cur, res); cur.remove(cur.size() - 1); used[i] = false; }
}
`)}
<p>Complexity is exponential (2ⁿ subsets, n! permutations); pruning is the optimisation. Examples: combination sum, N-Queens, word search, palindrome partitioning, sudoku.</p>
<h4>2. Dynamic programming</h4>
<p>Use when a problem has <b>optimal substructure</b> and <b>overlapping subproblems</b>. Steps: (1) define <code>dp[state]</code> in words, (2) recurrence, (3) base cases, (4) order of computation, (5) answer cell, (6) optimise space.</p>
${flow(["Brute-force recursion","Add memoisation (top-down)","Convert to table (bottom-up)","Reduce space (rolling variables)"],4,"The path from recursion to DP")}
${code(`
// 1-D: climbing stairs / house robber / coin change
int rob(int[] a) { int take = 0, skip = 0; for (int x : a) { int nt = skip + x; skip = Math.max(skip, take); take = nt; } return Math.max(take, skip); }

int coinChange(int[] coins, int amount) {                   // min coins; dp[i] = fewest coins for amount i
  int[] dp = new int[amount + 1]; Arrays.fill(dp, amount + 1); dp[0] = 0;
  for (int i = 1; i <= amount; i++) for (int c : coins) if (c <= i) dp[i] = Math.min(dp[i], dp[i - c] + 1);
  return dp[amount] > amount ? -1 : dp[amount];
}
// Longest increasing subsequence: O(n log n) with tails + binary search
int lis(int[] a) { int[] t = new int[a.length]; int len = 0;
  for (int x : a) { int i = Arrays.binarySearch(t, 0, len, x); if (i < 0) i = -(i + 1); t[i] = x; if (i == len) len++; } return len; }

// 2-D: longest common subsequence
int lcs(String a, String b) { int[][] dp = new int[a.length()+1][b.length()+1];
  for (int i = 1; i <= a.length(); i++) for (int j = 1; j <= b.length(); j++)
    dp[i][j] = a.charAt(i-1) == b.charAt(j-1) ? dp[i-1][j-1] + 1 : Math.max(dp[i-1][j], dp[i][j-1]);
  return dp[a.length()][b.length()]; }
// Edit distance: dp[i][j] = min(insert, delete, replace) on prefixes
`)}
${table(["Family","State","Examples"],[["Linear","dp[i] over prefix","Stairs, house robber, decode ways, word break"],["Knapsack / subset","dp[i][capacity] or dp[sum]","Partition equal subset, coin change II, target sum"],["Two strings","dp[i][j] prefixes","LCS, edit distance, interleaving string"],["Grid","dp[r][c]","Unique paths, min path sum, maximal square"],["Interval","dp[l][r]","Burst balloons, palindrome partitioning"],["State machine","dp[i][state]","Stock buy/sell with cooldown"],["Bitmask","dp[mask]","TSP-like, small n ≤ 20"]])}
<h4>3. Bit manipulation</h4>
${code(`
x & (x - 1)      // clears lowest set bit; x & (x-1) == 0 means power of two (x > 0)
x ^ x == 0       // XOR cancels pairs: Single Number = XOR of all
x >> 1, x << 1   // divide/multiply by 2;   (x >> i) & 1 reads bit i
Integer.bitCount(x), Long.numberOfTrailingZeros(x)
`)}
${iv("Explain DP out loud as: what does dp[i] mean, how do I get it from smaller states, what are the base cases, and the order. If you can't define the state, DP is not yet the right tool.")}
`;
})();
