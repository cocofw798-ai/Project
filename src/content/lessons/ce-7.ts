import type { Lesson } from "../types";
import type { Walkthrough } from "../walkthroughs";

/** Part seven: graph representations, file systems, DNS and HTTP, and routing. */
export const ceLessons7: Lesson[] = [
  /* ---------------- Data structures: graphs ---------------- */
  {
    id: "ds-graphs", subjectId: "data-structures", moduleId: "graphs", version: 1,
    title: "Graphs in memory: adjacency lists, matrices and topological sort", minutes: 45,
    summary: "How to store a graph so algorithms can use it: adjacency lists and matrices and when to use each, directed and weighted graphs, sparse and dense graphs, and ordering a DAG's tasks with Kahn's algorithm.",
    concepts: ["adjacency list", "adjacency matrix", "directed graph", "weighted graph", "sparse graph", "in-degree", "DAG", "topological sort"],
    blocks: [
      { type: "text", md: `A graph is vertices joined by edges: roads between towns, links between web pages, wires between gates, prerequisites between courses. Before any algorithm can explore one, it has to be **stored**.

### Kinds of graph

- **Undirected**: an edge {u, v} goes both ways (a friendship).
- **Directed**: an edge u → v goes one way (a one-way street, "A must happen before B").
- **Weighted**: each edge carries a number (a distance, a cost, a delay).

Write $V$ for the number of vertices and $E$ for the number of edges. A simple directed graph can have up to $V(V-1)$ edges. Most real graphs are **sparse** ($E$ much smaller than $V^2$): a road map, where each junction meets only a few roads. A **dense** graph has close to the maximum.

### Adjacency matrix

A $V \\times V$ table where entry \`M[u][v]\` is 1 (or the edge's weight) if there's an edge u → v.

\`\`\`text
      A  B  C  D
  A [ 0  1  1  0 ]
  B [ 0  0  0  1 ]
  C [ 0  0  0  1 ]
  D [ 0  0  0  0 ]
\`\`\`

- "Is there an edge u → v?" is one lookup: **O(1)**.
- Listing u's neighbours means scanning a whole row: **O(V)**.
- Memory is **O(V²)** whatever the number of edges. For an undirected graph the matrix is symmetric.

### Adjacency list

For each vertex, a list of its neighbours. In Python, a dictionary of lists:

\`\`\`text
graph = {
    "A": ["B", "C"],
    "B": ["D"],
    "C": ["D"],
    "D": [],
}
\`\`\`

- Memory is **O(V + E)**.
- Listing u's neighbours takes time proportional to how many it has, which is what BFS, DFS and Dijkstra do all the time.
- "Is there an edge u → v?" means searching u's list: O(degree of u).

For a weighted graph, store pairs: \`"A": [("B", 4), ("C", 1)]\`. For an undirected graph, add each edge to **both** lists.

| | Matrix | List |
|---|---|---|
| Memory | V² | V + E |
| Edge u → v? | O(1) | O(degree) |
| All neighbours of u | O(V) | O(degree) |
| Best for | dense graphs, quick edge checks | sparse graphs, traversals |

A road network of a million junctions as a matrix would need 10¹² entries, about a terabyte even at one byte each. As lists, with a few roads per junction, it's a few million entries.

### DAGs and topological sort

A **directed acyclic graph** (DAG) is a directed graph with no cycles: build dependencies, course prerequisites, the steps of a recipe, the gates of a combinational circuit. A **topological sort** lists the vertices so every edge points forward: each task comes after everything it depends on.

The **in-degree** of a vertex is how many edges point into it. **Kahn's algorithm**:

1. Count every vertex's in-degree.
2. Put every vertex with in-degree 0 (nothing it waits for) in a queue.
3. Repeatedly take a vertex from the queue, add it to the output, and "remove" its outgoing edges by lowering each neighbour's in-degree. Any neighbour that reaches 0 joins the queue.
4. If the output has fewer than $V$ vertices, some were never freed: the graph has a **cycle**, and no order exists.

It runs in **O(V + E)** with adjacency lists. For the graph above, A goes first, then B and C in either order, then D: a DAG can have several valid orders.` },
      { type: "exercise", exercise: {
        id: "ds-gr-fill-memory", kind: "fill",
        prompt: "A directed graph has 1000 vertices and 3000 edges.",
        template: "An adjacency matrix has ___ entries. Adjacency lists hold ___ entries in total.",
        blanks: [["1000000", "1,000,000", "10^6", "1e6"], ["3000", "3,000"]],
        hints: ["A matrix has a row and a column for every vertex.", "In a directed graph each edge appears in exactly one list."],
        explanation: "1000 × 1000 = 1,000,000 matrix entries, almost all zero. The lists hold one entry per edge: 3000.",
      } },
      { type: "exercise", exercise: {
        id: "ds-gr-mcq-choose", kind: "mcq",
        prompt: "A program stores a social network of 2 million people, each with about 200 friends, and mostly runs breadth-first searches. Which representation fits?",
        options: ["Adjacency matrix, for O(1) edge checks", "Adjacency lists", "Either: they use the same memory", "A single list of all edges, unsorted"], answer: 1,
        hints: ["Compare V² with V + E here.", "What does BFS do over and over?"],
        explanation: "V² is 4 × 10¹² entries; V + E is about 4 × 10⁸. BFS keeps asking for a vertex's neighbours, which lists give directly.",
      } },
      { type: "exercise", exercise: {
        id: "ds-gr-multi-topo", kind: "multi",
        prompt: "Edges: A → B, A → C, B → D, C → D. Which are valid topological orders? Choose all that apply.",
        options: ["A, B, C, D", "A, C, B, D", "B, A, C, D", "A, B, D, C", "A, D, B, C"],
        answers: [0, 1],
        hints: ["Every edge must point forward: check each one in each order."],
        explanation: "A must come first and D last; B and C can go either way. B before A breaks A → B, and D before C breaks C → D.",
      } },
      { type: "exercise", exercise: {
        id: "ds-gr-code-indegree", kind: "code", language: "python",
        prompt: "Write `in_degrees(graph)` for a directed graph stored as a dictionary of adjacency lists. Return a dictionary giving every vertex's in-degree (vertices with none count as 0).",
        starter: `def in_degrees(graph):
    pass
`,
        tests: [
          { name: "diamond", expr: "in_degrees({'A': ['B', 'C'], 'B': ['D'], 'C': ['D'], 'D': []})", expected: "{'A': 0, 'B': 1, 'C': 1, 'D': 2}" },
          { name: "single vertex", expr: "in_degrees({'X': []})", expected: "{'X': 0}" },
          { name: "cycle", expr: "in_degrees({1: [2], 2: [3], 3: [1]})", expected: "{1: 1, 2: 1, 3: 1}", hidden: true },
          { name: "star", expr: "in_degrees({'h': ['a', 'b', 'c'], 'a': [], 'b': [], 'c': []})", expected: "{'h': 0, 'a': 1, 'b': 1, 'c': 1}", hidden: true },
        ],
        hints: ["Start every vertex at 0.", "Then go through every list and add 1 for each vertex you find in it."],
        solution: `def in_degrees(graph):
    deg = {v: 0 for v in graph}
    for v in graph:
        for w in graph[v]:
            deg[w] += 1
    return deg
`,
        explanation: "Every entry in an adjacency list is one edge arriving at that vertex, so counting appearances gives the in-degrees in O(V + E).",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "ds-gr-cp-topo", kind: "code", language: "python",
          prompt: "Write `topo_sort(graph)` using Kahn's algorithm. The graph is a dictionary of adjacency lists. Return a list of vertices in topological order, or `None` if the graph has a cycle. When several vertices are ready at once, take them in the order they appear in the dictionary (a plain list as the queue does this).",
          starter: `def topo_sort(graph):
    pass
`,
          tests: [
            { name: "diamond", expr: "topo_sort({'A': ['B', 'C'], 'B': ['D'], 'C': ['D'], 'D': []})", expected: "['A', 'B', 'C', 'D']" },
            { name: "cycle", expr: "topo_sort({'A': ['B'], 'B': ['A']})", expected: "None" },
            { name: "chain", expr: "topo_sort({3: [], 2: [3], 1: [2]})", expected: "[1, 2, 3]", hidden: true },
            { name: "courses", expr: "topo_sort({'maths': ['circuits', 'signals'], 'circuits': ['electronics'], 'signals': [], 'electronics': []})", expected: "['maths', 'circuits', 'signals', 'electronics']", hidden: true },
          ],
          hints: ["Count in-degrees first.", "Start a list with every vertex whose in-degree is 0, and take from its front.", "When you output a vertex, lower each neighbour's in-degree; append any that reach 0. Check the output length at the end."],
          solution: `def topo_sort(graph):
    deg = {v: 0 for v in graph}
    for v in graph:
        for w in graph[v]:
            deg[w] += 1
    ready = [v for v in graph if deg[v] == 0]
    order = []
    i = 0
    while i < len(ready):
        v = ready[i]
        i += 1
        order.append(v)
        for w in graph[v]:
            deg[w] -= 1
            if deg[w] == 0:
                ready.append(w)
    return order if len(order) == len(graph) else None
`,
          explanation: "Each vertex is output once its last prerequisite is output. If a cycle exists, its vertices never reach in-degree 0, so fewer than V are output.",
        },
        { id: "ds-gr-cp-undirected", kind: "fill",
          prompt: "An undirected graph has 50 vertices and 120 edges, stored as adjacency lists.",
          template: "The lists hold ___ entries in total, and the degrees of all vertices add up to ___.",
          blanks: [["240"], ["240"]],
          hints: ["Each undirected edge is added to both endpoints' lists."],
          explanation: "Every edge appears twice, so 2 × 120 = 240 entries. That's the handshake lemma: the degrees sum to twice the number of edges.",
        },
        { id: "ds-gr-cp-matrix", kind: "mcq",
          prompt: "When is an adjacency matrix the better choice?",
          options: ["For a sparse road network with millions of junctions", "For a small, dense graph where the program constantly asks whether two given vertices are joined", "Whenever the graph is directed", "Whenever the edges have weights"], answer: 1,
          hints: ["What is the matrix fast at, and when does its memory stop being a problem?"],
          explanation: "The matrix answers 'is u joined to v?' in O(1), and when the graph is small and dense its V² memory isn't wasted.",
        },
      ] },
    ],
  },

  /* ---------------- Operating systems: file systems ---------------- */
  {
    id: "os-file-systems", subjectId: "operating-systems", moduleId: "file-systems", version: 1,
    title: "File systems: inodes, directories and journaling", minutes: 40,
    summary: "How a disk full of numbered blocks becomes files and folders: inodes and their block pointers, directories as name tables, hard and symbolic links, allocation, and how journaling survives a crash.",
    concepts: ["file system", "inode", "directory", "hard link", "symbolic link", "file descriptor", "journaling", "fsync"],
    blocks: [
      { type: "text", md: `A disk or SSD is just a long array of numbered **blocks**, typically 4 KiB each. A **file system** (ext4, NTFS, APFS) turns that into named files in folders, remembers who may read them, and keeps everything consistent even when the power fails.

### Inodes

On Unix-like systems, each file is described by an **inode** (index node), stored in a table on the disk. An inode holds the file's **metadata**:

- size, owner, permissions, timestamps;
- a count of how many names point to it (the link count);
- **pointers to the data blocks**.

It does **not** hold the file's name.

A classic inode has 12 **direct** pointers, then a **single indirect** pointer (to a block full of pointers), a **double indirect** pointer (to a block of pointers to pointer blocks) and a **triple indirect** one. With 4 KiB blocks and 4-byte pointers, one pointer block holds 1024 pointers:

- direct: 12 × 4 KiB = 48 KiB;
- single indirect: 1024 × 4 KiB = 4 MiB more;
- double indirect: 1024² × 4 KiB = 4 GiB more.

Small files (most files) are reached directly and quickly; big files cost an extra lookup or two. Modern file systems such as ext4 use **extents** instead: "blocks 5000 to 5999" as one entry.

### Directories

A **directory** is a special file whose contents are a table of **(name → inode number)** entries. Opening \`/home/aaron/notes.txt\` means:

1. start at the root directory's inode (a known number);
2. look up \`home\` in it, then \`aaron\` in that, then \`notes.txt\`;
3. reach the file's inode and from it the data blocks.

### Links

- A **hard link** is just another directory entry with the same inode number. Both names are equally real. Deleting one lowers the link count; the data is freed only when the count reaches 0 (and no program still has the file open).
- A **symbolic link** (symlink) is a tiny file whose content is a **path**. It can point to another file system or to a directory, and it breaks ("dangles") if the target is moved or deleted.

### Using files

A program calls \`open()\`, and the kernel returns a **file descriptor**: a small integer indexing the process's table of open files (0, 1 and 2 are standard input, output and error). \`read()\` and \`write()\` take that descriptor. Writes usually go into the kernel's **page cache** in RAM and reach the disk later; \`fsync()\` forces them out, which databases do before reporting that a transaction is saved.

### Free space

The file system tracks which blocks are free, often with a **bitmap**: one bit per block. Allocating blocks close together (contiguously) keeps reads fast; scattering them causes **fragmentation**, which hurts hard disks much more than SSDs.

### Crashes and journaling

Appending to a file touches several structures: the free-space bitmap, the inode, and the data block. If power fails after some of those writes but not others, the file system is **inconsistent**: a block marked used that no file owns, or an inode pointing at garbage. Old systems ran a slow full-disk check (\`fsck\`) after every crash.

**Journaling** borrows a trick from databases. Before changing anything in place, write a description of all the changes to a **journal** (a log area), followed by a **commit** record. Then apply them. After a crash:

- if the commit record is in the journal, **replay** the changes;
- if not, ignore the half-written entry. The real structures were never touched.

Either way, the update happened completely or not at all. Many systems journal only metadata by default (ext4's "ordered" mode writes the data blocks first, then journals the metadata), which keeps the file system consistent while costing less than journaling every byte twice.` },
      { type: "exercise", exercise: {
        id: "os-fs-match-parts", kind: "match",
        prompt: "Match each part of a Unix file system to what it holds.",
        pairs: [["Inode", "Size, owner, permissions and pointers to data blocks"], ["Directory", "A table of names and inode numbers"], ["Symbolic link", "A path to another file"], ["Journal", "A log of changes about to be made"]],
        hints: ["Only one of these holds file names."],
        explanation: "Inodes hold everything about a file except its name; directories map names to inodes; symlinks store a path; the journal records pending changes.",
      } },
      { type: "exercise", exercise: {
        id: "os-fs-fill-sizes", kind: "fill",
        prompt: "An inode has 12 direct pointers and one single indirect pointer. Blocks are 4 KiB and pointers are 4 bytes.",
        template: "One pointer block holds ___ pointers. The direct pointers alone reach ___ KiB of file.",
        blanks: [["1024"], ["48"]],
        hints: ["4096 bytes / 4 bytes per pointer.", "12 blocks × 4 KiB."],
        explanation: "4096 / 4 = 1024 pointers per block; 12 × 4 KiB = 48 KiB through direct pointers.",
      } },
      { type: "exercise", exercise: {
        id: "os-fs-mcq-hardlink", kind: "mcq",
        prompt: "report.txt has a hard link called backup.txt. You delete report.txt. What happens to backup.txt?",
        options: ["It's deleted too", "It still works: the inode's link count drops from 2 to 1, and the data stays", "It becomes a dangling link", "It's turned into a symbolic link"], answer: 1,
        hints: ["Both names point at the same inode. When are the data blocks freed?"],
        explanation: "Deleting a name only removes a directory entry and lowers the link count. The data is freed only when no names (and no open descriptors) remain.",
      } },
      { type: "exercise", exercise: {
        id: "os-fs-order-lookup", kind: "order",
        prompt: "Put the steps of opening /home/sam/a.txt in order.",
        items: ["Read the root directory's inode, at a known number", "Look up 'home' in the root directory to get its inode", "Look up 'sam' in /home to get its inode", "Look up 'a.txt' in /home/sam to get the file's inode", "Return a file descriptor for the open file"],
        hints: ["Path lookup goes one component at a time, starting from the top."],
        explanation: "Each directory maps one name to the next inode, from the root down. Finally the kernel records the open file and returns a descriptor.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "os-fs-cp-journal", kind: "mcq",
          prompt: "Power fails after a journaled update's entries were written to the journal, but before its commit record. What happens at the next mount?",
          options: ["The update is replayed from the journal", "The incomplete journal entry is discarded; the file system is as it was before the update", "A full fsck of the whole disk is required", "The file is left half-updated"], answer: 1,
          hints: ["What does the commit record promise?"],
          explanation: "Without a commit record the entry is treated as never having happened, and the in-place structures were never touched, so the file system is consistent.",
        },
        { id: "os-fs-cp-symlink", kind: "multi",
          prompt: "Which are true of symbolic links but not hard links? Choose all that apply.",
          options: ["They can point to a directory", "They can point to a file on another file system", "They break if the target is deleted", "They share the target's inode number", "They raise the target's link count"],
          answers: [0, 1, 2],
          hints: ["A symlink stores a path; a hard link is another name for the same inode."],
          explanation: "A symlink just holds a path, so it can point anywhere, and it dangles if that path disappears. Sharing the inode and raising the link count are what hard links do.",
        },
        { id: "os-fs-cp-fsync", kind: "mcq",
          prompt: "A program calls write() and the call returns successfully. A second later, the power fails. Is the data guaranteed to be on the disk?",
          options: ["Yes, write() only returns once the data is on the disk", "No: it may still be in the page cache in RAM, unless the program called fsync() and that returned", "Yes, if the file system is journaled", "No, writes are never saved without closing the file"], answer: 1,
          hints: ["Where do writes usually go first?"],
          explanation: "write() normally returns once the data is in the kernel's page cache. fsync() is what waits for the disk. Journaling keeps structures consistent; it doesn't make recent writes durable by itself.",
        },
      ] },
    ],
  },

  /* ---------------- Networks: DNS and HTTP ---------------- */
  {
    id: "net-dns-http", subjectId: "computer-networks", moduleId: "application-protocols-dns-and-http", version: 1,
    title: "DNS and HTTP: from a name to a web page", minutes: 40,
    summary: "What happens when you type a web address: resolving the name through the DNS hierarchy and caches, then the HTTP request and response, methods and status codes, cookies, HTTPS and what changed in HTTP/2 and HTTP/3.",
    concepts: ["DNS", "domain name", "DNS resolver", "DNS record", "HTTP", "HTTP method", "status code", "cookie", "HTTPS"],
    blocks: [
      { type: "text", md: `Type \`www.example.com\` into a browser and two protocols do most of the work: **DNS** finds the server's IP address, and **HTTP** asks it for the page.

### DNS: names to addresses

People remember names; packets need IP addresses. The **Domain Name System** is a huge distributed database that maps one to the other. **Domain names** are read right to left as a tree: the root, then a top-level domain (\`com\`, \`ca\`, \`org\`), then \`example\`, then \`www\`.

Your computer asks a **recursive resolver** (run by your ISP, your university, or a public one like 1.1.1.1). If the answer isn't already cached there, the resolver walks down the tree:

1. ask a **root server**: "who handles \`.com\`?" It names the \`.com\` servers.
2. ask a \`.com\` server: "who handles \`example.com\`?" It names example.com's **authoritative** servers.
3. ask an authoritative server: "what's the address of \`www.example.com\`?" It answers.

The resolver returns the answer to you and caches it. Every answer carries a **TTL** (time to live) saying how many seconds it may be cached. Caching at your computer, your router and the resolver means most lookups never leave your building. DNS usually runs over **UDP port 53**: one small question, one small answer.

Common **records**:

| Type | Maps | Example |
|---|---|---|
| A | name → IPv4 address | www.example.com → 93.184.215.14 |
| AAAA | name → IPv6 address | |
| CNAME | name → another name (an alias) | shop.example.com → shops.host.net |
| MX | domain → its mail servers | |
| NS | domain → its authoritative name servers | |

### HTTP: request and response

With an address in hand, the browser opens a TCP connection (port 80, or 443 for HTTPS) and sends a text **request**:

\`\`\`text
GET /index.html HTTP/1.1
Host: www.example.com
Accept: text/html
\`\`\`

The server sends back a **response**: a status line, headers, a blank line, then the body.

\`\`\`text
HTTP/1.1 200 OK
Content-Type: text/html
Content-Length: 1256

<!doctype html> ...
\`\`\`

**Methods** say what the request wants:

- **GET**: fetch something; shouldn't change anything.
- **POST**: submit data (a form, a new comment).
- **PUT** replaces a resource; **DELETE** removes one.

**Status codes** are grouped by their first digit:

| Range | Meaning | Examples |
|---|---|---|
| 2xx | success | 200 OK, 201 Created |
| 3xx | go somewhere else | 301 Moved Permanently, 304 Not Modified |
| 4xx | the client's mistake | 400 Bad Request, 401 Unauthorized, 403 Forbidden, 404 Not Found |
| 5xx | the server's failure | 500 Internal Server Error, 503 Service Unavailable |

### State with cookies

HTTP is **stateless**: each request stands alone. To remember that you're logged in, the server sends a \`Set-Cookie\` header; the browser stores the **cookie** and sends it back in a \`Cookie\` header with every later request to that site.

### HTTPS

**HTTPS** is HTTP inside **TLS**. TLS encrypts the traffic so others on the network can't read or change it, and the server proves who it is with a **certificate** signed by a trusted certificate authority. The padlock means the connection is private and really goes to that domain. It doesn't mean the site itself is trustworthy.

### Faster versions

- HTTP/1.1 reuses one connection for several requests, but one at a time.
- **HTTP/2** sends many requests at once over one connection, in binary frames, with compressed headers.
- **HTTP/3** runs over **QUIC**, on UDP, so a lost packet only delays the stream it belongs to, and connections start faster.` },
      { type: "exercise", exercise: {
        id: "net-dh-order-dns", kind: "order",
        prompt: "Put the steps of an uncached DNS lookup for www.example.com in order.",
        items: ["The laptop asks its recursive resolver", "The resolver asks a root server, which points it to the .com servers", "A .com server points it to example.com's authoritative servers", "An authoritative server returns the address", "The resolver caches the answer and returns it to the laptop"],
        hints: ["The resolver walks down the name from the right-hand end."],
        explanation: "Root, then top-level domain, then the authoritative servers for the domain. The resolver caches what it learns for the TTL.",
      } },
      { type: "exercise", exercise: {
        id: "net-dh-match-codes", kind: "match",
        prompt: "Match each status code to its meaning.",
        pairs: [["200", "The request succeeded"], ["301", "The resource has moved permanently"], ["404", "No resource at that path"], ["503", "The server can't handle the request right now"]],
        hints: ["2xx success, 3xx redirect, 4xx client error, 5xx server error."],
        explanation: "The first digit gives the family: 200 OK, 301 Moved Permanently, 404 Not Found, 503 Service Unavailable.",
      } },
      { type: "exercise", exercise: {
        id: "net-dh-match-records", kind: "match",
        prompt: "Match each DNS record type to what it gives.",
        pairs: [["A", "An IPv4 address"], ["AAAA", "An IPv6 address"], ["CNAME", "Another name this one is an alias for"], ["MX", "The mail servers for the domain"]],
        hints: ["IPv6 addresses are four times as long as IPv4: count the letters."],
        explanation: "A is IPv4, AAAA (four As) is IPv6, CNAME is an alias, MX is mail exchange.",
      } },
      { type: "exercise", exercise: {
        id: "net-dh-fill-request", kind: "fill",
        prompt: "Complete the first line of an HTTP request that submits a login form to /login.",
        template: "___ /login HTTP/1.1",
        blanks: [["POST", "post"]],
        hints: ["Submitting data that changes something on the server isn't a plain fetch."],
        explanation: "Forms that send data use POST. GET is meant for fetching without side effects, and its parameters end up in the URL and logs.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "net-dh-cp-ttl", kind: "mcq",
          prompt: "A company moves its website to a new server and updates the A record. Some users still reach the old server for an hour. Why?",
          options: ["DNS updates take an hour to type in", "Resolvers and browsers cached the old answer and may keep it for its TTL", "HTTP keeps the old address in a cookie", "The root servers only update hourly"], answer: 1,
          hints: ["Where do lookups usually get answered, and for how long?"],
          explanation: "Each cached answer lives for its TTL. Lowering the TTL well before a move makes the change take effect faster.",
        },
        { id: "net-dh-cp-stateless", kind: "mcq",
          prompt: "HTTP is stateless. How does a site keep you logged in from one page to the next?",
          options: ["The TCP connection stays open forever", "The server sets a cookie, and the browser sends it back with each request", "The server remembers your IP address", "The DNS record stores your session"], answer: 1,
          hints: ["Something has to travel with every request to identify you."],
          explanation: "A session cookie, sent back with every request, lets the server look up who you are.",
        },
        { id: "net-dh-cp-https", kind: "multi",
          prompt: "What does HTTPS guarantee? Choose all that apply.",
          options: ["Others on the network can't read the traffic", "Others on the network can't change the traffic without being detected", "The server holds a valid certificate for that domain name", "The website is honest and safe to use", "The server itself can't be hacked"],
          answers: [0, 1, 2],
          hints: ["HTTPS protects the connection. Does it say anything about who runs the site?"],
          explanation: "TLS gives privacy, integrity and proof of the domain name. A scam site can have a perfectly valid certificate for its own scam domain.",
        },
      ] },
    ],
  },

  /* ---------------- Networks: routing ---------------- */
  {
    id: "net-routing", subjectId: "computer-networks", moduleId: "routing", version: 1,
    title: "Routing: forwarding tables, longest prefix match and routing protocols", minutes: 45,
    summary: "How packets find their way across the internet: routers and forwarding tables, longest prefix match, TTL, and how tables get built: distance-vector and link-state protocols inside a network, and BGP between networks.",
    concepts: ["router", "forwarding table", "longest prefix match", "default route", "TTL", "distance-vector routing", "link-state routing", "BGP"],
    blocks: [
      { type: "text", md: `A packet from your laptop in Milton to a server in Frankfurt passes through perhaps 15 **routers**. None of them knows the whole path. Each one only decides the **next hop**: which of its links to send the packet out on.

### Forwarding

Every router has a **forwarding table** (routing table) of prefixes, each with a next hop:

| Prefix | Next hop |
|---|---|
| 10.0.0.0/8 | interface 1 |
| 10.1.0.0/16 | interface 2 |
| 10.1.2.0/24 | interface 3 |
| 0.0.0.0/0 | interface 4 (towards the ISP) |

A destination address can match several prefixes. The rule is **longest prefix match**: use the most specific one, the matching prefix with the most bits.

- 10.1.2.7 matches all four rows; the /24 is longest, so it goes out interface 3.
- 10.1.9.9 matches /8, /16 and /0, so it takes the /16: interface 2.
- 10.200.0.1 matches only /8 and /0: interface 1.
- 8.8.8.8 matches only 0.0.0.0/0, the **default route**, which catches everything else.

Routers do this lookup for hundreds of millions of packets a second, using special memories (TCAM) and tree structures (tries) built for it.

### TTL

Each IP packet carries a **TTL** (time to live, called hop limit in IPv6), set by the sender, usually to 64. Every router subtracts 1, and a router that brings it to 0 discards the packet and sends back an ICMP "time exceeded" message. That stops a packet caught in a routing loop from circling forever. \`traceroute\` uses it cleverly: it sends packets with TTL 1, 2, 3 and so on, and each router along the way reveals itself by sending back that message.

### Routing: building the tables

Tables could be typed in by hand (**static routes**), but networks change: links fail, new ones appear. **Routing protocols** let routers build tables automatically. Inside one organisation's network there are two main families.

**Distance-vector** (RIP): each router keeps its best-known distance to every destination and **tells only its neighbours**. When a neighbour N says "I can reach X at cost d", and the link to N costs c, this router can reach X at cost c + d through N. It keeps the cheapest. This is the **Bellman–Ford** idea, run in a distributed way. It's simple, but bad news travels slowly: after a failure, routers can keep "counting to infinity" for a while.

**Link-state** (OSPF, IS-IS): every router **floods** a description of its own links to **every** router in the network. Each router then holds a complete map and runs **Dijkstra's shortest-path algorithm** itself. More messages and computation, but it reacts quickly and doesn't loop.

### Between networks: BGP

The internet is about 75,000 **autonomous systems** (AS): networks run by ISPs, universities, cloud providers and big companies. **BGP** (Border Gateway Protocol) connects them. Each AS announces which prefixes it can reach and the **list of ASes** on the way (the AS path). BGP doesn't pick the shortest path; it picks according to each network's **policy**: business relationships, cost and preference.

Because ASes largely trust each other's announcements, mistakes spread. In 2008 a Pakistani ISP announced a more specific prefix for YouTube's addresses, longest prefix match did the rest, and YouTube was unreachable worldwide for about two hours. Signed route origins (RPKI) are slowly making that harder.` },
      { type: "exercise", exercise: {
        id: "net-rt-fill-lpm", kind: "fill",
        prompt: "A router's table holds 10.0.0.0/8 → A, 10.1.0.0/16 → B, 10.1.2.0/24 → C and 0.0.0.0/0 → D.",
        template: "10.1.2.200 goes to ___, 10.1.50.1 goes to ___, and 172.16.0.1 goes to ___.",
        blanks: [["C", "c"], ["B", "b"], ["D", "d"]],
        hints: ["List every prefix each address matches, then take the longest."],
        explanation: "10.1.2.200 matches the /24 (C). 10.1.50.1 matches /16 but not the /24 (B). 172.16.0.1 matches only the default route (D).",
      } },
      { type: "exercise", exercise: {
        id: "net-rt-fill-ttl", kind: "fill",
        prompt: "A packet is sent with TTL 64 and passes through 12 routers to reach its destination.",
        template: "It arrives with TTL ___",
        blanks: [["52"]],
        hints: ["Each router subtracts one."],
        explanation: "64 − 12 = 52.",
      } },
      { type: "exercise", exercise: {
        id: "net-rt-match-proto", kind: "match",
        prompt: "Match each routing approach to how it works.",
        pairs: [["Distance-vector", "Tell neighbours your distance to every destination"], ["Link-state", "Flood your own links to everyone, then each router runs Dijkstra"], ["BGP", "Announce reachable prefixes and AS paths between networks, chosen by policy"], ["Static routing", "Routes typed in by an administrator"]],
        hints: ["Which ones give every router a full map?"],
        explanation: "Distance-vector shares summaries with neighbours; link-state shares raw link information with everyone; BGP connects whole networks by policy; static routes don't change by themselves.",
      } },
      { type: "exercise", exercise: {
        id: "net-rt-fill-dv", kind: "fill",
        prompt: "Router R has a link of cost 2 to neighbour N1 and cost 5 to neighbour N2. N1 reports it can reach network X at cost 7; N2 reports cost 3.",
        template: "R's best cost to X is ___, through ___.",
        blanks: [["8"], ["N2", "n2"]],
        hints: ["Add the link cost to each neighbour's reported cost."],
        explanation: "Through N1: 2 + 7 = 9. Through N2: 5 + 3 = 8. The cheaper route is 8, through N2.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "net-rt-cp-code", kind: "code", language: "python",
          prompt: "Write `next_hop(table, addr)`. `table` is a list of `(prefix, length, hop)` tuples where `prefix` is a 32-bit integer; `addr` is a 32-bit integer. Return the hop of the longest matching prefix, or `None` if nothing matches. A prefix of length L matches when the top L bits of `addr` equal the top L bits of `prefix`.",
          starter: `def next_hop(table, addr):
    pass
`,
          tests: [
            { name: "most specific wins", expr: "next_hop([(0x0A000000, 8, 'A'), (0x0A010000, 16, 'B'), (0x0A010200, 24, 'C')], 0x0A0102C8)", expected: "'C'" },
            { name: "falls back to /16", expr: "next_hop([(0x0A000000, 8, 'A'), (0x0A010000, 16, 'B'), (0x0A010200, 24, 'C')], 0x0A013201)", expected: "'B'" },
            { name: "no match", expr: "next_hop([(0x0A000000, 8, 'A')], 0xAC100001)", expected: "None" },
            { name: "default route", expr: "next_hop([(0, 0, 'D'), (0x0A000000, 8, 'A')], 0x08080808)", expected: "'D'", hidden: true },
            { name: "order doesn't matter", expr: "next_hop([(0x0A010200, 24, 'C'), (0, 0, 'D'), (0x0A000000, 8, 'A')], 0x0A0102FF)", expected: "'C'", hidden: true },
          ],
          hints: ["Build a mask with L ones at the top: for L > 0 that's (0xFFFFFFFF << (32 − L)) & 0xFFFFFFFF; for L = 0 it's 0.", "A row matches when addr & mask == prefix & mask.", "Keep the matching row with the largest L."],
          solution: `def next_hop(table, addr):
    best, best_len = None, -1
    for prefix, length, hop in table:
        mask = (0xFFFFFFFF << (32 - length)) & 0xFFFFFFFF if length else 0
        if addr & mask == prefix & mask and length > best_len:
            best, best_len = hop, length
    return best
`,
          explanation: "Each row is checked by masking off everything below its prefix length; the longest matching length wins, and a /0 row matches everything.",
        },
        { id: "net-rt-cp-ttl", kind: "mcq",
          prompt: "Why does every IP packet carry a TTL?",
          options: ["To measure the speed of each link", "So a packet caught in a routing loop is eventually discarded instead of circling forever", "To decide which route is shortest", "To tell the receiver how old the data is"], answer: 1,
          hints: ["What would happen to a packet if two routers each thought the other was the way to go?"],
          explanation: "Each hop lowers the TTL, so a looping packet dies after at most TTL hops. traceroute makes use of the 'time exceeded' replies.",
        },
        { id: "net-rt-cp-hijack", kind: "mcq",
          prompt: "An ISP wrongly announces a /24 inside a company's /22 block over BGP. Why does traffic for that /24 go to the wrong ISP even though the correct /22 is still announced?",
          options: ["BGP always prefers the newest announcement", "Routers use longest prefix match, and the /24 is more specific than the /22", "The /22 announcement is deleted", "DNS sends users to the wrong address"], answer: 1,
          hints: ["Which entry does a router choose when several prefixes match?"],
          explanation: "Every router that accepts the bogus /24 prefers it over the /22 for those addresses. That's how the 2008 YouTube outage happened.",
        },
      ] },
    ],
  },
];

export const ceWalkthroughs7: Record<string, Walkthrough> = {
  /* Graphs */
  "ds-gr-fill-memory": { approach: ["A matrix has V × V entries no matter how many edges there are.", "A directed graph's lists have one entry per edge."] },
  "ds-gr-mcq-choose": { approach: ["Estimate V² and V + E for this graph.", "Think about which operation BFS repeats."] },
  "ds-gr-multi-topo": { approach: ["For each order, check every edge points from earlier to later."], traps: ["Assuming there's only one valid order."] },
  "ds-gr-code-indegree": { approach: ["Make a dictionary with every vertex at 0.", "Loop over every adjacency list and count each vertex that appears."], traps: ["Only creating entries for vertices that appear in lists, so sources go missing."] },
  "ds-gr-cp-topo": { approach: ["Compute in-degrees.", "Seed a list with in-degree-0 vertices in dictionary order and walk it with an index.", "Lower neighbours' in-degrees as you output vertices; append those that reach 0.", "Compare the output length with the number of vertices."], traps: ["Using pop() from the end, which changes the order.", "Forgetting the cycle check."] },
  "ds-gr-cp-undirected": { approach: ["Each undirected edge goes into two lists.", "Relate that to the sum of the degrees."] },
  "ds-gr-cp-matrix": { approach: ["Recall what the matrix is fast at and what it costs in memory, then find the case where the cost doesn't matter."] },

  /* File systems */
  "os-fs-match-parts": { approach: ["Decide which structure holds names, which holds metadata, which holds a path, and which holds pending changes."] },
  "os-fs-fill-sizes": { approach: ["Divide the block size by the pointer size.", "Multiply the number of direct pointers by the block size."] },
  "os-fs-mcq-hardlink": { approach: ["Picture two directory entries pointing at one inode, then remove one entry."] },
  "os-fs-order-lookup": { approach: ["Resolve the path one component at a time from the root."] },
  "os-fs-cp-journal": { approach: ["Ask what the commit record signals, and whether the real structures were changed yet."] },
  "os-fs-cp-symlink": { approach: ["Remember a symlink stores a path, while a hard link is another name for the same inode. Test each option against that."] },
  "os-fs-cp-fsync": { approach: ["Think about where write() puts data before it reaches the disk, and which call waits for the disk."] },

  /* DNS and HTTP */
  "net-dh-order-dns": { approach: ["Start at your own machine, then walk the name from its right-hand end."] },
  "net-dh-match-codes": { approach: ["Use the first digit to find each code's family."] },
  "net-dh-match-records": { approach: ["Match the two address types by length, then the alias and the mail entry."] },
  "net-dh-fill-request": { approach: ["Decide whether logging in is a plain fetch or a submission of data."] },
  "net-dh-cp-ttl": { approach: ["Think about where answers are cached and for how long."] },
  "net-dh-cp-stateless": { approach: ["Find the option where something identifying you is sent with every request."] },
  "net-dh-cp-https": { approach: ["Separate what protects the connection from claims about the site's owner."] },

  /* Routing */
  "net-rt-fill-lpm": { approach: ["For each address, list the prefixes it matches.", "Pick the one with the largest /number."] },
  "net-rt-fill-ttl": { approach: ["Subtract one per router."] },
  "net-rt-match-proto": { approach: ["Ask for each one: who receives the information, and is it a summary or the raw links?"] },
  "net-rt-fill-dv": { approach: ["For each neighbour, add the link cost to its reported cost.", "Keep the smaller total."] },
  "net-rt-cp-code": { approach: ["Build a mask with the top L bits set (and handle L = 0).", "Compare masked address and masked prefix.", "Track the longest matching length."], traps: ["Python integers don't wrap: mask the shifted value back to 32 bits.", "Returning the first match instead of the longest."] },
  "net-rt-cp-ttl": { approach: ["Imagine two routers each forwarding a packet to the other."] },
  "net-rt-cp-hijack": { approach: ["Recall which entry wins when several prefixes match."] },
};
