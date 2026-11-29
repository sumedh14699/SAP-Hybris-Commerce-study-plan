/* Visual walkthroughs appended to DSA (s*, d*) and Java (j*) lessons */
(function () {
const {code,tip,iv,table,ul,flow,stack,seq,grid,arr,list,tree,T,graph,steps,dp,bars,cells,intervals,net,plain,ex,deep}=L;
const V = t => deep("Visual walkthrough · " + t);
const INF = "∞";

/* ===================== DSA course ===================== */
LS.s1 += `
${V("How complexity grows")}
${dp(["n=10","n=100","n=1,000","n=1,000,000"],["log n","n","n log n","n²","2ⁿ"],[["3","10","33","100","1,024"],["7","100","664","10⁴","10³⁰"],["10","10³","10⁴","10⁶","—"],["20","10⁶","2×10⁷","10¹²","—"]],["3,1","3,2"],"Operations by input size: at 10⁶ only O(n log n) or better is practical")}
${flow(["Read problem","Clarify input/constraints","Tiny example by hand","Brute force + Big-O","Find repeated work","Pick pattern","Code","Dry-run + edge cases"],4,"The interview loop you should narrate aloud")}
`;

LS.s2 += `
${V("Two pointers, sliding window, prefix sums")}
<p><b>Two Sum II (sorted), target 15.</b> Move the pointer that brings the sum closer to the target.</p>
${steps([{a:[1,2,4,7,11,15],hi:[0,5],ptr:{0:"L",5:"R"},note:"1+15=16 > 15 → move R left"},{a:[1,2,4,7,11,15],hi:[0,4],ptr:{0:"L",4:"R"},note:"1+11=12 < 15 → move L right"},{a:[1,2,4,7,11,15],hi:[1,4],ptr:{1:"L",4:"R"},note:"2+11=13 < 15 → move L right"},{a:[1,2,4,7,11,15],hi:[2,4],ptr:{2:"L",4:"R"},note:"4+11=15 ✓ found (indices 2,4)"}],"Each step discards one candidate: O(n) instead of O(n²)")}
<p><b>Longest substring without repeating characters</b> on "abcabcbb".</p>
${steps([{a:["a","b","c","a","b","c","b","b"],hi:[0,1,2],ptr:{0:"L",2:"R"},note:"window 'abc', best = 3"},{a:["a","b","c","a","b","c","b","b"],hi:[1,2,3],ptr:{1:"L",3:"R"},note:"'a' repeats (last at 0) → L jumps to 1"},{a:["a","b","c","a","b","c","b","b"],hi:[4,5],ptr:{4:"L",5:"R"},note:"... at R=6 'b' repeats (last 4) → L = 5"},{a:["a","b","c","a","b","c","b","b"],hi:[7],ptr:{7:"L,R"},note:"'b' repeats again → L = 7. Answer 3"}],"Window only moves forward: O(n)")}
<p><b>Prefix sums</b>: precompute once, answer any range sum in O(1).</p>
${steps([{a:[3,1,4,1,5],note:"input a[]"},{a:[0,3,4,8,9,14],hi:[1,4],ptr:{1:"p[1]",4:"p[4]"},note:"prefix p[i] = sum of first i items"},{a:[1,4,1],hi:[0,1,2],note:"sum(a[1..3]) = p[4] − p[1] = 9 − 3 = 6"}])}
${ex("Hash map for Two Sum (unsorted)", steps([{a:[2,7,11,15],hi:[0],note:"need 9−2=7, not in map → store {2:0}"},{a:[2,7,11,15],hi:[1],note:"need 9−7=2, found at 0 → answer [0,1]"}]))}
`;

LS.s3 += `
${V("Linked list reversal and monotonic stack")}
<p><b>Reverse a linked list</b>: three pointers, one link flipped per step.</p>
${net({"null":[50,30],"1":[170,30],"2":[290,30],"3":[410,30],"4":[530,30]},[["1","2"],["2","3"],["3","4"]],"Start: prev=null, cur=1")}
${net({"null":[50,30],"1":[170,30],"2":[290,30],"3":[410,30],"4":[530,30]},[["1","null","flipped"],["2","3"],["3","4"]],"Step 1: 1.next = prev; prev=1; cur=2")}
${net({"null":[50,30],"1":[170,30],"2":[290,30],"3":[410,30],"4":[530,30]},[["1","null"],["2","1","flipped"],["3","2","flipped"],["4","3","flipped"]],"End: head = 4 (prev)")}
<p><b>Daily temperatures</b> with a monotonic decreasing stack of indices.</p>
${steps([{a:[73,74,75,71,69,72,76,73],hi:[0],note:"push 0 (73)"},{a:[73,74,75,71,69,72,76,73],hi:[1],note:"74 > 73 → pop 0, ans[0]=1; push 1"},{a:[73,74,75,71,69,72,76,73],hi:[2,3,4],note:"75 pops 1; 71, 69 pushed → stack [2,3,4]"},{a:[73,74,75,71,69,72,76,73],hi:[5],note:"72 pops 4 (ans=1), 3 (ans=2); push 5"},{a:[73,74,75,71,69,72,76,73],hi:[6],note:"76 pops 5 (1), 2 (4); remaining get 0"}],"Answer: [1,1,4,2,1,1,0,0] in O(n)")}
${ex("Fast/slow pointers", net({"1":[40,30],"2":[150,30],"3":[260,30],"4":[370,30],"5":[370,100],"6":[260,100]},[["1","2"],["2","3"],["3","4"],["4","5"],["5","6"],["6","3","cycle"]],"Slow moves 1, fast moves 2 → they meet inside the cycle"))}
`;

LS.s4 += `
${V("Recursion tree, merge sort, binary search")}
${tree(T("f5",T("f4",T("f3",T("f2"),T("f1")),T("f2")),T("f3",T("f2"),T("f1"))),["f2","f3"],"fib(5) without memo: f3 computed twice, f2 three times → memoise")}
${net({"38 27 43 3":[300,24],"38 27":[160,90],"43 3":[440,90],"38":[90,156],"27":[230,156],"43":[370,156],"3":[510,156],"27 38":[160,222],"3 43":[440,222],"3 27 38 43":[300,288]},[["38 27 43 3","38 27","split"],["38 27 43 3","43 3","split"],["38 27","38"],["38 27","27"],["43 3","43"],["43 3","3"],["38","27 38"],["27","27 38"],["43","3 43"],["3","3 43"],["27 38","3 27 38 43","merge"],["3 43","3 27 38 43","merge"]],"Merge sort: split to size 1, merge sorted halves: O(n log n)")}
<p><b>Binary search</b> for 15.</p>
${steps([{a:[1,3,5,7,9,11,13,15,17],hi:[4],ptr:{0:"lo",4:"mid",8:"hi"},note:"9 < 15 → lo = mid+1"},{a:[1,3,5,7,9,11,13,15,17],hi:[6],ptr:{5:"lo",6:"mid",8:"hi"},note:"13 < 15 → lo = mid+1"},{a:[1,3,5,7,9,11,13,15,17],hi:[7],ptr:{7:"lo,mid",8:"hi"},note:"15 found at index 7"}],"Halving the range: at most ⌈log₂ 9⌉ = 4 steps")}
${ex("Quick sort partition (Lomuto, pivot = last)", steps([{a:[7,2,9,4,3,5],hi:[5],ptr:{5:"pivot"},note:"i = 0; scan j, move smaller than 5 to the left"},{a:[2,4,3,7,9,5],hi:[0,1,2],note:"2,4,3 moved left (i = 3)"},{a:[2,4,3,5,9,7],hi:[3],note:"swap pivot into i → 5 in final place"}]))}
`;

LS.s5 += `
${V("BST insert, traversals and tries")}
${tree(T(8,T(3,T(1),T(6,T(4,null,T(5)),T(7))),T(10,null,T(14))),[8,3,6,4,5],"Insert 5: 5<8 left, 5>3 right, 5<6 left, 5>4 right → new leaf (highlighted path)")}
${table(["Traversal","Order on the tree above","Use"],[["In-order (L, N, R)","1 3 4 5 6 7 8 10 14","Sorted output, validate BST"],["Pre-order (N, L, R)","8 3 1 6 4 5 7 10 14","Copy/serialise"],["Post-order (L, R, N)","1 5 4 7 6 3 14 10 8","Delete, compute from children"],["Level-order (BFS)","8 | 3 10 | 1 6 14 | 4 7 | 5","Levels, right side view"]])}
${tree(T(4,T(2,T(1),T(3)),T(7,T(6),T(9))),[],"Invert binary tree: before")}
${tree(T(4,T(7,T(9),T(6)),T(2,T(3),T(1))),[],"After swapping left/right at every node")}
${net({"root":[220,24],"c":[100,90],"d":[340,90],"a":[60,156],"o":[160,156],"o ":[340,156],"r ✓":[60,222],"t ✓":[160,222],"g ✓":[340,222]},[["root","c"],["root","d"],["c","a"],["c","o"],["d","o "],["a","r ✓"],["o","t ✓"],["o ","g ✓"]],"Trie with car, cot, dog (✓ = end of word)")}
`;

LS.s6 += `
${V("Heap insert and top-k")}
<p><b>Insert 0 into a min-heap</b> (array form): append, then sift up while smaller than parent.</p>
${steps([{a:[1,3,2,6,5,9,8,0],hi:[7],ptr:{7:"new"},note:"append at index 7; parent (7−1)/2 = 3 (6)"},{a:[1,3,2,0,5,9,8,6],hi:[3],note:"0 < 6 → swap; parent 1 (3)"},{a:[1,0,2,3,5,9,8,6],hi:[1],note:"0 < 3 → swap; parent 0 (1)"},{a:[0,1,2,3,5,9,8,6],hi:[0],note:"0 < 1 → swap; at root. O(log n)"}])}
${tree(T(0,T(1,T(3,T(6)),T(5)),T(2,T(9),T(8))),[0],"Resulting heap as a tree")}
<p><b>Top-2 frequent</b> of [1,1,1,2,2,3] with a size-k min-heap:</p>
${steps([{a:["1:3"],note:"push (1,3)"},{a:["2:2","1:3"],note:"push (2,2) — heap ordered by count"},{a:["3:1","1:3","2:2"],hi:[0],note:"push (3,1) → size 3 > k → pop smallest (3)"},{a:["2:2","1:3"],note:"answer: 1 and 2"}])}
${ex("Merge intervals (sort + sweep)", intervals([[1,3,"1-3"],[2,6,"2-6"],[8,10,"8-10"],[15,18,"15-18"],[1,6,"merged 1-6",1],[8,10,"8-10",1],[15,18,"15-18",1]],"Overlapping [1,3] and [2,6] merge into [1,6]"))}
`;

LS.s7 += `
${V("BFS queue, grid islands, Dijkstra, union-find")}
${graph({A:[10,60],B:[130,10],C:[130,110],D:[250,60],E:[370,60]},[["A","B"],["A","C"],["B","D"],["C","D"],["D","E"]],false,"Graph for BFS from A")}
${steps([{a:["A"],note:"queue [A]; visit A → enqueue B, C (level 1)"},{a:["B","C"],note:"visit B → enqueue D (level 2)"},{a:["C","D"],note:"visit C → D already seen"},{a:["D"],note:"visit D → enqueue E (level 3)"},{a:["E"],note:"visit E → done. Distance A→E = 3"}],"BFS queue contents step by step")}
<p><b>Number of islands</b>: each DFS/BFS flood fill marks one island.</p>
${cells([["1","1","0","0","0"],["1","1","0","0","0"],["0","0","1","0","0"],["0","0","0","1","1"]],"Input grid (green = land)")}
${cells([["A","A","0","0","0"],["A","A","0","0","0"],["0","0","B","0","0"],["0","0","0","C","C"]],"Three flood fills → 3 islands")}
<p><b>Dijkstra</b> from S (graph S–A 2, S–B 5, A–B 1, A–T 7, B–T 2):</p>
${dp(["start","pop S","pop A","pop B","pop T"],["S","A","B","T"],[["0",INF,INF,INF],["0","2","5",INF],["0","2","3","9"],["0","2","3","5"],["0","2","3","5"]],["1,1","2,2","3,3","4,3"],"Distance table after each pop from the priority queue")}
<p><b>Union-Find</b> parent array for unions (0,1), (2,3), (1,3):</p>
${steps([{a:[0,1,2,3,4],note:"each node is its own parent"},{a:[0,0,2,3,4],hi:[1],note:"union(0,1): parent[1] = 0"},{a:[0,0,2,2,4],hi:[3],note:"union(2,3): parent[3] = 2"},{a:[0,0,0,2,4],hi:[2],note:"union(1,3): roots 0 and 2 → parent[2] = 0"}],"Components: {0,1,2,3} and {4}")}
${net({"Course 0":[70,30],"Course 1":[250,30],"Course 2":[70,110],"Course 3":[250,110]},[["Course 0","Course 1"],["Course 0","Course 2"],["Course 1","Course 3"],["Course 2","Course 3"]],"Topological order: 0, 1, 2, 3 (Kahn: start with in-degree 0)")}
`;

(function(){ // subsets decision tree positions
  const pos = {"[ ]":[380,24]}, ed = [];
  const L1 = [["[1]",190],["[ ] ",570]], L2 = [["[1,2]",95],["[1] ",285],["[2]",475],["[ ]  ",665]];
  const L3 = [["[1,2,3]",48],["[1,2]✓",142],["[1,3]",237],["[1]✓",331],["[2,3]",426],["[2]✓",520],["[3]",615],["[ ]✓",709]];
  L1.forEach(([k,x])=>{pos[k]=[x,90];ed.push(["[ ]",k])}); L2.forEach(([k,x],i)=>{pos[k]=[x,156];ed.push([L1[i>>1][0],k,i%2?"skip 2":"take 2"])}); L3.forEach(([k,x],i)=>{pos[k]=[x,222];ed.push([L2[i>>1][0],k])});
  ed[0][2]="take 1"; ed[1][2]="skip 1";
  LS.s8 += `
${V("Decision trees and DP tables")}
${net(pos, ed, "Subsets of [1,2,3]: each level decides take/skip → 2³ leaves (all subsets)")}
<p><b>Coin change</b> (coins 1, 2, 5; amount 11): dp[i] = 1 + min(dp[i − coin]).</p>
${dp(["dp"],[0,1,2,3,4,5,6,7,8,9,10,11],[[0,1,1,2,2,1,2,2,3,3,2,3]],["0,5","0,10","0,11"],"dp[11] = dp[10] + 1 = 3 (5+5+1)")}
<p><b>Longest common subsequence</b> of "ACE" and "ABCDE":</p>
${dp(["","A","C","E"],["","A","B","C","D","E"],[[0,0,0,0,0,0],[0,1,1,1,1,1],[0,1,1,2,2,2],[0,1,1,2,2,3]],["1,1","2,3","3,5"],"Match → diagonal + 1; else max(up, left). Answer 3 ('ACE')")}
<p><b>Edit distance</b> "horse" → "ros":</p>
${dp(["","h","o","r","s","e"],["","r","o","s"],[[0,1,2,3],[1,1,2,3],[2,2,1,2],[3,2,2,2],[4,3,3,2],[5,4,4,3]],["2,2","3,2","4,3","5,3"],"Cell = min(insert, delete, replace) + 1, or diagonal if chars equal → 3")}
<p><b>Unique paths</b> in a 3×4 grid: each cell = top + left.</p>
${dp(["r0","r1","r2"],["c0","c1","c2","c3"],[[1,1,1,1],[1,2,3,4],[1,3,6,10]],["2,3"],"10 paths to bottom-right")}
`;
})();

/* ===================== NeetCode problem lists ===================== */
LS.d1 += `
${V("Classic problems in pictures")}
<p><b>Trapping Rain Water</b> [0,1,0,2,1,0,1,3,2,1,2,1]: water at i = min(maxLeft, maxRight) − height.</p>
${bars([0,1,0,2,1,0,1,3,2,1,2,1],[0,0,1,0,1,2,1,0,0,1,0,0],"Grey = bars, blue = trapped water (total 6). Two pointers move the side with the smaller max.")}
<p><b>Container With Most Water</b>: area = min(h[L], h[R]) × (R − L); always move the shorter line.</p>
${steps([{a:[1,8,6,2,5,4,8,3,7],hi:[0,8],ptr:{0:"L",8:"R"},note:"min(1,7)×8 = 8 → move L (shorter)"},{a:[1,8,6,2,5,4,8,3,7],hi:[1,8],ptr:{1:"L",8:"R"},note:"min(8,7)×7 = 49 ✓ best → move R"},{a:[1,8,6,2,5,4,8,3,7],hi:[1,7],ptr:{1:"L",7:"R"},note:"min(8,3)×6 = 18 → move R ... best stays 49"}])}
<p><b>Group Anagrams</b>: key = sorted letters.</p>
${table(["Word","Key","Group"],[["eat","aet","[eat, tea, ate]"],["tea","aet",""],["tan","ant","[tan, nat]"],["ate","aet",""],["nat","ant",""],["bat","abt","[bat]"]])}
`;
LS.d2 += `
${V("Stack, binary search and lists in pictures")}
<p><b>Valid Parentheses</b> "{[()]}":</p>
${steps([{a:["{"],note:"push {"},{a:["{","["],note:"push ["},{a:["{","[","("],note:"push ("},{a:["{","["],note:"')' matches '(' → pop"},{a:["{"],note:"']' matches → pop"},{a:[" "],note:"'}' matches → empty stack → valid"}])}
<p><b>Search in Rotated Sorted Array</b> [4,5,6,7,0,1,2], target 0: one half is always sorted.</p>
${steps([{a:[4,5,6,7,0,1,2],hi:[3],ptr:{0:"lo",3:"mid",6:"hi"},note:"left half 4..7 sorted, 0 not in it → lo = 4"},{a:[4,5,6,7,0,1,2],hi:[5],ptr:{4:"lo",5:"mid",6:"hi"},note:"left 0..1 sorted, 0 in it → hi = 4"},{a:[4,5,6,7,0,1,2],hi:[4],ptr:{4:"lo,mid,hi"},note:"found 0 at index 4"}])}
<p><b>LRU Cache</b> (capacity 2): HashMap + doubly linked list (most recent at head).</p>
${steps([{a:["1"],note:"put(1)"},{a:["2","1"],note:"put(2) → 2 most recent"},{a:["1","2"],note:"get(1) → move 1 to head"},{a:["3","1"],hi:[0],note:"put(3) → full → evict tail (2)"}])}
`;
LS.d3 += `
${V("Trees and heaps in pictures")}
${tree(T(3,T(9),T(20,T(15),T(7))),[],"Max depth = 3; level order = [[3],[9,20],[15,7]]")}
${tree(T(5,T(3,T(2),T(4)),T(8,T(7),T(9))),[2,4,3],"LCA of 2 and 4 in a BST = 3 (first node between them)")}
${tree(T(-10,T(9),T(20,T(15),T(7))),[15,20,7],"Max path sum: 15 + 20 + 7 = 42 (path can bend at a node)")}
${steps([{a:[3,2,1,5,6,4],note:"Kth largest (k=2): keep min-heap of size 2"},{a:[5,6],hi:[0],note:"after all inserts heap = {5,6} → answer heap top = 5"}])}
`;
LS.d4 += `
${V("Graphs and backtracking in pictures")}
${cells([["2","1","1"],["1","1","0"],["0","1","1"]],"Rotting Oranges: '2' rotten, '1' fresh. Multi-source BFS minute by minute")}
${steps([{a:["min 0","(0,0)"],note:"queue starts with all rotten oranges"},{a:["min 1","(0,1)","(1,0)"],note:"neighbours rot"},{a:["min 2","(0,2)","(1,1)"],note:"..."},{a:["min 3","(2,1)"],note:""},{a:["min 4","(2,2)"],note:"all rotten → answer 4"}])}
${net({"Course 0":[70,30],"Course 1":[250,30],"Course 2":[160,110]},[["Course 0","Course 1"],["Course 1","Course 2"],["Course 2","Course 0","cycle!"]],"Course Schedule: a cycle means it is impossible")}
<p><b>Word Search</b> "ABCCED" — DFS with backtracking (mark visited, unmark on return).</p>
${cells([["A","B","C","E"],["S","F","C","S"],["A","D","E","E"]].map((r,i)=>r.map((v,j)=>["0,0","0,1","0,2","1,2","2,2","2,1"].includes(i+","+j)?v:v==="E"||v==="S"||v==="F"||v==="A"||v==="D"||v==="C"||v==="B"?"0":v)),"Path A→B→C→C→E→D highlighted; other cells shown as plain")}
`;
LS.d5 += `
${V("Dynamic programming in pictures")}
${dp(["ways"],[0,1,2,3,4,5,6],[[1,1,2,3,5,8,13]],["0,6"],"Climbing stairs: ways(n) = ways(n−1) + ways(n−2)")}
${steps([{a:[2,7,9,3,1],note:"House Robber input"},{a:[2,7,11,11,12],hi:[4],note:"best[i] = max(best[i−1], best[i−2] + a[i]) → 12 (2+9+1)"}])}
${steps([{a:[10,9,2,5,3,7,101,18],note:"Longest increasing subsequence"},{a:[2,3,7,18],hi:[0,1,2,3],note:"tails array via binary search → length 4"}])}
${steps([{a:[-2,1,-3,4,-1,2,1,-5,4],note:"Maximum subarray (Kadane)"},{a:[-2,1,-2,4,3,5,6,1,5],hi:[6],note:"cur = max(a[i], cur + a[i]) → best 6 ([4,-1,2,1])"}])}
`;
LS.d6 += `
${V("Intervals, matrix and bits in pictures")}
${intervals([[0,30,"meeting A"],[5,10,"B"],[15,20,"C"],[5,10,"room 2: B",1],[15,20,"room 2: C",1]],"Meeting Rooms II: A overlaps B and C → 2 rooms (min-heap of end times)")}
${dp(["r0","r1","r2"],["c0","c1","c2"],[[1,2,3],[4,5,6],[7,8,9]],[],"Rotate image: original")}
${dp(["r0","r1","r2"],["c0","c1","c2"],[[7,4,1],[8,5,2],[9,6,3]],["0,0","1,1","2,2"],"Transpose then reverse each row = 90° clockwise")}
${steps([{a:[4,1,2,1,2],note:"Single Number: XOR all"},{a:["4^1=5","5^2=7","7^1=6","6^2=4"],hi:[3],note:"pairs cancel → 4"}])}
`;

/* ===================== Java course ===================== */
LS.j1 += `
${V("Memory model of objects and strings")}
${net({"stack: a":[80,30],"stack: b":[80,100],"stack: c":[80,170],"pool: \"hello\"":[320,65],"heap: new String(\"hello\")":[360,170]},[["stack: a","pool: \"hello\""],["stack: b","pool: \"hello\""],["stack: c","heap: new String(\"hello\")"]],"a == b is true (same pooled literal); a == c is false; a.equals(c) is true")}
${net({"caller: order":[90,40],"Order object (heap)":[340,40],"method param: o":[90,120]},[["caller: order","Order object (heap)"],["method param: o","Order object (heap)","copy of reference"]],"Java is pass-by-value: the reference is copied, so o.setX() changes the shared object but o = new Order() does not affect the caller")}
${net({"PaymentMethod (interface)":[260,30],"BasePayment (abstract)":[260,100],"CardPayment":[140,170],"WalletPayment":[380,170]},[["BasePayment (abstract)","PaymentMethod (interface)","implements"],["CardPayment","BasePayment (abstract)","extends"],["WalletPayment","BasePayment (abstract)","extends"]],"Inheritance and polymorphism: code depends on PaymentMethod")}
`;
LS.j2 += `
${V("HashMap put and ArrayList growth")}
${flow(["put(key, value)","hash = h ^ (h >>> 16)","index = hash & (n−1)","bucket empty? → new node","else walk: same key → replace","else append (treeify at 8)","size > 0.75·n → resize ×2"],4,"What happens inside HashMap.put")}
${steps([{a:["e0","e1","e2","e3","e4","e5","e6","e7","e8","e9"],hi:[9],note:"capacity 10 full"},{a:["e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","e10","",  "", "", ""],hi:[10],note:"add → new array 15 (×1.5), copy, insert: amortised O(1)"}],"ArrayList growth")}
${net({"Collection":[230,30],"List":[90,100],"Set":[230,100],"Queue/Deque":[380,100],"ArrayList":[60,170],"HashSet":[200,170],"TreeSet":[300,170],"ArrayDeque":[420,170]},[["List","Collection"],["Set","Collection"],["Queue/Deque","Collection"],["ArrayList","List"],["HashSet","Set"],["TreeSet","Set"],["ArrayDeque","Queue/Deque"]],"Collections hierarchy (Map is separate)")}
`;
LS.j3 += `
${V("Stream laziness, element by element")}
${seq(["source","filter(price > 50)","map(name)","collect"],[[0,1,"mouse (20)"],[1,1+0===1?1:0,"rejected"],[0,1,"tv (500)"],[1,2,"tv"],[2,3,"\"TV\""],[0,1,"laptop (900)"],[1,2,"laptop"],[2,3,"\"LAPTOP\""]].filter(m=>m[0]!==m[1]),"Each element flows through the whole pipeline before the next one starts")}
${flow(["List<Order>","stream()","filter(PAID)","map(Order::total)","reduce(ZERO, add)","BigDecimal revenue"],6)}
`;
LS.j4 += `
${V("Thread states, thread pools and futures")}
${net({"NEW":[60,30],"RUNNABLE":[240,30],"BLOCKED":[90,120],"WAITING":[240,120],"TIMED_WAITING":[410,120],"TERMINATED":[430,30]},[["NEW","RUNNABLE","start()"],["RUNNABLE","BLOCKED","wait lock"],["BLOCKED","RUNNABLE"],["RUNNABLE","WAITING","wait()/join()"],["WAITING","RUNNABLE"],["RUNNABLE","TIMED_WAITING","sleep(n)"],["RUNNABLE","TERMINATED","run() ends"]],"Thread lifecycle (what you see in thread dumps)")}
${flow(["submit(task)","core threads busy?","no → run on new core thread","yes → queue has room?","yes → enqueue","no → below max? new thread","else → rejection policy"],4,"ThreadPoolExecutor decision path")}
${net({"supplyAsync(price)":[110,30],"supplyAsync(stock)":[110,110],"thenCombine":[320,70],"orTimeout(2s)":[480,70],"exceptionally(fallback)":[480,150],"join()":[320,150]},[["supplyAsync(price)","thenCombine"],["supplyAsync(stock)","thenCombine"],["thenCombine","orTimeout(2s)"],["orTimeout(2s)","exceptionally(fallback)"],["exceptionally(fallback)","join()"]],"CompletableFuture composition: two calls in parallel, combined, with timeout and fallback")}
`;
LS.j5 += `
${V("Reachability, generations and class loading")}
${net({"GC roots (stacks, statics)":[110,30],"Cart":[110,110],"Entry":[300,110],"Product":[300,30],"Old Session (unreachable)":[480,30],"Temp list (unreachable)":[480,110]},[["GC roots (stacks, statics)","Cart"],["Cart","Entry"],["Entry","Product"],["Old Session (unreachable)","Temp list (unreachable)"]],"Only objects reachable from GC roots survive; the right column will be collected")}
${flow(["Eden (new objects)","Minor GC","Survivor S0/S1 (age++)","Age ≥ threshold","Old generation","Mixed/major GC"],6,"Object ageing")}
${net({"Application loader":[120,30],"Platform loader":[320,30],"Bootstrap loader":[520,30]},[["Application loader","Platform loader","delegate"],["Platform loader","Bootstrap loader","delegate"]],"Parent-first delegation: a class is loaded by the highest loader that can find it")}
`;
LS.j6 += `
${V("Patterns as diagrams")}
${net({"ShippingService":[110,30],"ShippingCostStrategy":[340,30],"StandardShipping":[200,120],"ExpressShipping":[360,120],"FreeOver100":[510,120]},[["ShippingService","ShippingCostStrategy","uses"],["StandardShipping","ShippingCostStrategy","implements"],["ExpressShipping","ShippingCostStrategy","implements"],["FreeOver100","ShippingCostStrategy","implements"]],"Strategy: add a new behaviour = add a class")}
${net({"Publisher (EventService)":[140,30],"OrderPlacedEvent":[400,30],"EmailListener":[220,120],"KafkaListener":[420,120],"AuditListener":[600,120]},[["Publisher (EventService)","OrderPlacedEvent","publish"],["OrderPlacedEvent","EmailListener"],["OrderPlacedEvent","KafkaListener"],["OrderPlacedEvent","AuditListener"]],"Observer: listeners react without the publisher knowing them")}
${net({"Converter":[110,40],"Populator: basic":[330,30],"Populator: price":[330,80],"Populator: stock":[330,130],"ProductData":[540,80]},[["Converter","Populator: basic"],["Converter","Populator: price"],["Converter","Populator: stock"],["Populator: basic","ProductData"],["Populator: price","ProductData"],["Populator: stock","ProductData"]],"Converter/Populator (Hybris): each populator fills one concern")}
`;
LS.j7 += `
${V("Transactions and tests")}
${seq(["Service","Connection","Database"],[[0,1,"setAutoCommit(false)"],[0,2,"UPDATE stock"],[0,2,"INSERT order"],[2,0,"error?",true],[0,1,"commit() or rollback()"]],"One unit of work: all statements succeed or none")}
${flow(["Arrange: mocks + data","Act: call method","Assert: result","Verify: interactions"],4,"Unit test structure")}
${grid(["E2E (few)|slow, brittle, real UI","API / contract|service boundaries","Integration|platform + DB","Unit (many)|fast, isolated"],1,"Test pyramid (top = fewest)")}
`;
})();
