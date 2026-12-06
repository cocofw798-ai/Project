import type { Lesson } from "../types";
import type { Walkthrough } from "../walkthroughs";

/** Security (cryptography, authentication, web security) and software engineering (git, test design). */
export const securitySeLessons: Lesson[] = [
  /* ---------------- Cryptography ---------------- */
  {
    id: "cr-symmetric", subjectId: "cryptography", moduleId: "symmetric-encryption", version: 1,
    title: "Symmetric encryption: one shared key", minutes: 35,
    summary: "From the Caesar cipher to modern block ciphers: what a key is, Kerckhoffs's principle, why brute force fails against long keys, and why ECB mode leaks patterns.",
    concepts: ["plaintext", "ciphertext", "key", "symmetric cipher", "Kerckhoffs's principle", "brute force", "AES", "block cipher mode", "ECB"],
    blocks: [
      { type: "text", md: `**Encryption** turns readable **plaintext** into unreadable **ciphertext** using a **key**; decryption reverses it. In **symmetric** encryption the *same* key does both, so both sides must already share it secretly.

### A toy cipher

The **Caesar cipher** shifts each letter a fixed number of places: with key 3, \`A → D\`, \`B → E\`, …, \`Z → C\`. It has only 25 useful keys, so an attacker just tries them all (**brute force**). It also keeps letter frequencies (E is still the most common letter), which gives it away.

### Kerckhoffs's principle

A system should stay secure even if the attacker knows **everything except the key**. Secret algorithms don't stay secret; keys can be changed. So security rests on the key being long and random enough that brute force is hopeless:

- 2⁵⁶ keys (old DES): searchable with special hardware, and broken in practice in the late 1990s.
- 2¹²⁸ keys (AES-128): even at a trillion trillion guesses a second, the search would take millions of years.

### Modern block ciphers

**AES** encrypts fixed-size **blocks** of 128 bits. To encrypt longer messages you need a **mode of operation**. The naïve one, **ECB**, encrypts each block independently, so identical plaintext blocks give identical ciphertext blocks, and patterns (famously, the outline of an image) show straight through. Good modes such as **GCM** mix in a fresh random **nonce** each time, so encrypting the same message twice gives different ciphertext, and GCM also detects tampering.

Rule of thumb: never invent your own cipher or mode. Use a well-reviewed library and its recommended defaults.` },
      { type: "exercise", exercise: {
        id: "cr-sym-fill-caesar", kind: "fill",
        prompt: "Encrypt with a Caesar shift of 3 (A→D).",
        template: "CAT → ___    ZOO → ___",
        blanks: [["FDW", "fdw"], ["CRR", "crr"]],
        hints: ["Move each letter three places forward.", "After Z, wrap round to A."],
        explanation: "C→F, A→D, T→W; Z wraps to C, O→R, O→R.",
      } },
      { type: "exercise", exercise: {
        id: "cr-sym-mcq-kerck", kind: "mcq",
        prompt: "According to Kerckhoffs's principle, what should a cipher's security depend on?",
        options: ["Keeping the algorithm secret", "Only the secrecy of the key", "The length of the message", "Using several algorithms at once"], answer: 1,
        hints: ["Assume the attacker has read the specification."],
        explanation: "Algorithms get published, leaked or reverse-engineered. A design that's secure when only the key is secret survives that.",
      } },
      { type: "exercise", exercise: {
        id: "cr-sym-code-caesar", kind: "code", language: "python",
        prompt: "Write `caesar(text, shift)` that shifts every letter by `shift` places, wrapping round the alphabet, keeping upper and lower case, and leaving other characters unchanged. A negative shift decrypts.",
        starter: `def caesar(text, shift):
    pass
`,
        tests: [
          { name: "simple", expr: "caesar('abc', 1)", expected: "'bcd'" },
          { name: "wraps", expr: "caesar('xyz', 3)", expected: "'abc'" },
          { name: "case and punctuation", expr: "caesar('Hello, World!', 13)", expected: "'Uryyb, Jbeyq!'", hidden: true },
          { name: "decrypt", expr: "caesar('Khoor', -3)", expected: "'Hello'", hidden: true },
        ],
        hints: ["`ord('a')` gives a letter's code; subtract it to get a position 0–25.", "Add the shift and use % 26 to wrap; Python's % also handles negative shifts.", "Handle lowercase, uppercase and other characters separately."],
        solution: `def caesar(text, shift):
    out = []
    for ch in text:
        if "a" <= ch <= "z":
            base = ord("a")
        elif "A" <= ch <= "Z":
            base = ord("A")
        else:
            out.append(ch)
            continue
        out.append(chr((ord(ch) - base + shift) % 26 + base))
    return "".join(out)
`,
        explanation: "Convert each letter to a position 0–25, add the shift modulo 26, and convert back with the same base, so case is kept and wrap-around is automatic.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "cr-sym-cp-ecb", kind: "mcq",
          prompt: "Why is ECB mode a poor choice for encrypting an image?",
          options: ["It's too slow", "Identical plaintext blocks produce identical ciphertext blocks, so patterns stay visible", "It needs a 2048-bit key", "It can't decrypt"], answer: 1,
          hints: ["Large areas of an image are the same colour."],
          explanation: "ECB encrypts each block on its own with the same key, so repeated blocks repeat in the ciphertext and the picture's outline survives.",
        },
        { id: "cr-sym-cp-brute", kind: "match",
          prompt: "Match each cipher to how practical brute-forcing its key is.",
          pairs: [["Caesar (25 keys)", "Trivial: try them all by hand"], ["DES (2⁵⁶ keys)", "Done with special hardware decades ago"], ["AES-128 (2¹²⁸ keys)", "Hopeless with any foreseeable computer"]],
          hints: ["Each extra key bit doubles the work."],
          explanation: "2¹²⁸ is about 2⁷² times larger than 2⁵⁶, the difference between days and far longer than the age of the universe.",
        },
      ] },
    ],
  },
  {
    id: "cr-hashes", subjectId: "cryptography", moduleId: "hashes-and-macs", version: 1,
    title: "Hash functions and MACs", minutes: 30,
    summary: "Fingerprints for data: the properties of a cryptographic hash, what integrity checks do and don't prove, and how a MAC adds a secret key.",
    concepts: ["hash function", "digest", "preimage resistance", "collision resistance", "avalanche effect", "integrity", "MAC", "HMAC"],
    blocks: [
      { type: "text", md: `A **cryptographic hash function** such as **SHA-256** turns any input into a fixed-size **digest** (256 bits for SHA-256). It's a fingerprint:

- **Deterministic**: the same input always gives the same digest.
- **Avalanche effect**: changing one bit of input changes about half the output bits.
- **Preimage resistance**: given a digest, you can't find an input that produces it.
- **Collision resistance**: you can't find *any* two different inputs with the same digest. (Collisions must exist, since there are more inputs than digests, but they should be infeasible to find.)

MD5 and SHA-1 have known practical collisions, so they shouldn't be used where security matters.

### Integrity

Publish a file's SHA-256 digest, and anyone can check their download matches. But a hash alone doesn't prove **who** made the file: an attacker who can replace the file can replace the published digest too.

### MACs

A **message authentication code** mixes in a **secret key**: \`tag = MAC(key, message)\`. Only someone with the key can make a valid tag, so a correct tag shows the message is unchanged *and* came from a key holder. **HMAC** builds a MAC from a hash function, e.g. HMAC-SHA256.

Hashing is **not encryption**: there's no key to "decrypt" a digest. (For storing passwords you need a deliberately *slow* hash, covered in the Authentication lesson.)` },
      { type: "exercise", exercise: {
        id: "cr-hash-match-props", kind: "match",
        prompt: "Match each property to its meaning.",
        pairs: [["Preimage resistance", "Given a digest, you can't find an input for it"], ["Collision resistance", "You can't find two inputs with the same digest"], ["Avalanche effect", "A tiny input change scrambles the whole digest"], ["Deterministic", "The same input always gives the same digest"]],
        hints: ["Preimage: going backwards from one digest. Collision: any pair at all."],
        explanation: "These properties together make a digest a trustworthy fingerprint.",
      } },
      { type: "exercise", exercise: {
        id: "cr-hash-mcq-encrypt", kind: "mcq",
        prompt: "A colleague says: “We encrypted the data with SHA-256, so we can decrypt it later.” What's wrong?",
        options: ["Nothing", "SHA-256 is a hash, not encryption: there's no key and no way to reverse it", "SHA-256 needs a longer key", "SHA-256 only works on text"], answer: 1,
        hints: ["Does a hash function take a key?"],
        explanation: "A hash is one-way by design. To get data back you need encryption (such as AES) with a key.",
      } },
      { type: "exercise", exercise: {
        id: "cr-hash-mcq-mac", kind: "mcq",
        prompt: "An attacker can modify messages in transit and knows which hash function you use. Why does sending `SHA-256(message)` alongside the message not stop tampering, while an HMAC does?",
        options: ["SHA-256 is too short", "The attacker can recompute the plain hash for a modified message, but can't compute the HMAC without the secret key", "HMAC encrypts the message", "HMAC is faster"], answer: 1,
        hints: ["What does the attacker need to produce a valid check value for their modified message?"],
        explanation: "Anyone can hash; only key holders can MAC. That's the difference between integrity against accidents and integrity against attackers.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "cr-hash-cp-multi", kind: "multi",
          prompt: "Which statements about cryptographic hashes are true?",
          options: ["Collisions exist for every hash function", "A good hash makes collisions infeasible to find", "You can recover the input from a SHA-256 digest", "MD5 is still recommended for security uses"], answers: [0, 1],
          hints: ["Infinitely many inputs map to finitely many digests.", "Which old hash has practical collisions?"],
          explanation: "By the pigeonhole principle collisions must exist; security means they can't be found. Digests can't be reversed, and MD5 is broken.",
        },
        { id: "cr-hash-cp-use", kind: "match",
          prompt: "Match each goal to the right tool.",
          pairs: [["Check a download wasn't corrupted", "Hash (e.g. SHA-256)"], ["Prove an API message came from a key holder and wasn't changed", "MAC (e.g. HMAC-SHA256)"], ["Keep the message contents secret", "Encryption (e.g. AES-GCM)"]],
          hints: ["Secrecy, integrity and authenticity are different goals."],
          explanation: "Hashes give integrity, MACs add authenticity with a shared key, and encryption gives confidentiality.",
        },
      ] },
    ],
  },

  /* ---------------- Authentication and authorisation ---------------- */
  {
    id: "au-passwords", subjectId: "auth", moduleId: "authentication", version: 1,
    title: "Storing passwords and multi-factor authentication", minutes: 35,
    summary: "Why passwords are hashed with a salt and a slow algorithm, what multi-factor authentication adds, and how sessions keep you logged in.",
    concepts: ["authentication", "password hashing", "salt", "slow hash", "bcrypt", "Argon2", "multi-factor authentication", "session"],
    blocks: [
      { type: "text", md: `**Authentication** answers *who are you?* (Authorisation, the next lesson, answers *what may you do?*)

### Never store passwords

Databases leak. If you store passwords as plain text, every account, and every *other* site where people reused the password, is exposed. Instead, store a **hash** of the password and compare hashes at login.

A plain fast hash isn't enough:

1. **Identical passwords give identical hashes**, so one cracked hash cracks everyone using that password, and attackers can use precomputed tables. The fix is a **salt**: a random value, unique per user, stored next to the hash and mixed in before hashing. Same password, different salt, different hash.
2. **Fast hashes are fast for attackers too**: billions of guesses per second on a GPU. Use a deliberately **slow, memory-hard** password hash such as **Argon2**, **scrypt** or **bcrypt**, with a tunable cost.

\`\`\`
stored = salt, Argon2(password, salt, cost)
login:  Argon2(attempt, stored.salt, cost) == stored.hash ?
\`\`\`

### More than a password

**Multi-factor authentication (MFA)** combines factors from different categories:

- something you **know** (password, PIN)
- something you **have** (phone authenticator app, hardware security key)
- something you **are** (fingerprint, face)

A stolen password alone then isn't enough. Hardware keys also resist phishing, because they check which website is asking.

### Sessions

After login the server issues a random, unguessable **session token** (often in a cookie) so you don't re-enter your password on every request. Tokens should expire, be sent only over HTTPS, and be invalidated at logout.` },
      { type: "exercise", exercise: {
        id: "au-pw-mcq-salt", kind: "mcq",
        prompt: "What problem does a per-user salt solve?",
        options: ["It makes the hash shorter", "It stops identical passwords having identical hashes, which defeats precomputed tables and cracking many accounts at once", "It encrypts the password", "It replaces the need for a slow hash"], answer: 1,
        hints: ["Two users both choose “sunshine1”. What do their stored hashes look like with and without salts?"],
        explanation: "Salts make every hash unique, so attackers must attack each account separately. You still need a slow hash to make each guess expensive.",
      } },
      { type: "exercise", exercise: {
        id: "au-pw-match-factors", kind: "match",
        prompt: "Match each authenticator to its factor category.",
        pairs: [["A PIN", "Something you know"], ["A hardware security key", "Something you have"], ["A fingerprint", "Something you are"], ["A code from an authenticator app", "Something you have"]],
        hints: ["The authenticator app proves you have your phone."],
        explanation: "MFA means combining different categories. Two passwords would still be one factor.",
      } },
      { type: "exercise", exercise: {
        id: "au-pw-multi-store", kind: "multi",
        prompt: "Which are acceptable ways to store user passwords?",
        options: ["Argon2 with a per-user salt", "bcrypt with a per-user salt", "SHA-256 with no salt", "AES-encrypted, with the key on the same server", "Plain text in a private table"], answers: [0, 1],
        hints: ["A fast unsalted hash can be guessed billions of times a second.", "If the database and the key leak together, encryption gives no protection."],
        explanation: "Use a salted, slow password hash. Reversible encryption and fast hashes fall quickly when a server is breached.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "au-pw-cp-order", kind: "order",
          prompt: "Order the steps a server takes to check a login.",
          items: ["Look up the user's stored salt and hash", "Hash the submitted password with that salt and the same cost", "Compare the result with the stored hash", "If they match, issue a new random session token"],
          hints: ["You need the salt before you can hash."],
          explanation: "Fetch salt → recompute → compare → start a session. The real password is never stored or decrypted.",
        },
        { id: "au-pw-cp-session", kind: "multi",
          prompt: "Which are good practices for session tokens?",
          options: ["Long and randomly generated", "Sent only over HTTPS", "Invalidated at logout", "Derived from the user ID so they're easy to recreate"], answers: [0, 1, 2],
          hints: ["A token anyone can predict is as good as a password everyone knows."],
          explanation: "Tokens must be unguessable, protected in transit and short-lived. Predictable tokens let attackers hijack sessions.",
        },
      ] },
    ],
  },
  {
    id: "au-access", subjectId: "auth", moduleId: "access-control", version: 1,
    title: "Access control and least privilege", minutes: 30,
    summary: "Deciding who may do what: discretionary, mandatory and role-based access control, and the principle of least privilege.",
    concepts: ["authorisation", "access control", "DAC", "MAC", "RBAC", "least privilege", "permission", "role"],
    blocks: [
      { type: "text", md: `**Authorisation** decides what an authenticated user may do. Every request should be checked **on the server**: hiding a button in the UI is not access control.

### Models

- **Discretionary access control (DAC)**: the owner of a resource decides who can use it. File permissions and “share this document with…” work this way.
- **Mandatory access control (MAC)**: a central policy decides, and users can't override it. Classic example: clearance levels (a *Secret* user can't read *Top Secret* files, and can't share them downwards either).
- **Role-based access control (RBAC)**: permissions are attached to **roles** (*viewer*, *editor*, *admin*), and users are given roles. When someone changes job, you change their roles instead of editing hundreds of individual permissions.

\`\`\`
roles:  viewer → {read}
        editor → {read, write}
        admin  → {read, write, delete, manage_users}
users:  Ana → {editor}
\`\`\`

### Least privilege

Give every user, program and service **only the permissions it needs, for only as long as it needs them**. A compromised account then does limited damage. In practice: separate admin accounts from everyday ones, scope API keys narrowly, and remove access when people change role.` },
      { type: "exercise", exercise: {
        id: "au-ac-match-models", kind: "match",
        prompt: "Match each scenario to its access-control model.",
        pairs: [["You share a document with a colleague", "DAC"], ["Clearance levels that users can't override", "MAC"], ["Everyone in Support gets the “support agent” permissions", "RBAC"]],
        hints: ["Who makes the decision: the owner, a central policy, or a role?"],
        explanation: "Owner decides → DAC; system policy decides → MAC; permissions come from roles → RBAC.",
      } },
      { type: "exercise", exercise: {
        id: "au-ac-mcq-ui", kind: "mcq",
        prompt: "A web app hides the “Delete user” button from non-admins but doesn't check the role on the server. What can happen?",
        options: ["Nothing: the button is hidden", "A non-admin can send the delete request directly and it will succeed", "The browser blocks it", "Only admins can see the network tab"], answer: 1,
        hints: ["Can a user send an HTTP request without clicking a button?"],
        explanation: "Anyone can craft requests with developer tools or scripts. Authorisation must be enforced where the action happens: on the server.",
      } },
      { type: "exercise", exercise: {
        id: "au-ac-code-rbac", kind: "code", language: "python",
        prompt: "Write `allowed(user_roles, role_perms, perm)`. `user_roles` is a list of role names, `role_perms` maps role names to lists of permissions, and the result is `True` if any of the user's roles grants `perm`. Roles missing from `role_perms` grant nothing.",
        starter: `def allowed(user_roles, role_perms, perm):
    pass
`,
        tests: [
          { name: "editor can write", expr: "allowed(['editor'], {'editor': ['read', 'write'], 'viewer': ['read']}, 'write')", expected: "True" },
          { name: "viewer can't write", expr: "allowed(['viewer'], {'editor': ['read', 'write'], 'viewer': ['read']}, 'write')", expected: "False" },
          { name: "no roles", expr: "allowed([], {'admin': ['delete']}, 'delete')", expected: "False", hidden: true },
          { name: "unknown role", expr: "allowed(['ghost', 'viewer'], {'viewer': ['read']}, 'read')", expected: "True", hidden: true },
        ],
        hints: ["Loop over the user's roles.", "`role_perms.get(role, [])` avoids errors for unknown roles.", "Return a real True or False."],
        solution: `def allowed(user_roles, role_perms, perm):
    for role in user_roles:
        if perm in role_perms.get(role, []):
            return True
    return False
`,
        explanation: "The user has a permission if at least one role grants it. Unknown roles default to no permissions, which fails safe.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "au-ac-cp-least", kind: "mcq",
          prompt: "A nightly backup script needs to read the database. Which credential follows least privilege?",
          options: ["The database admin account", "A dedicated account with read-only access", "The developer's personal account", "An account with read and write access, in case it's needed later"], answer: 1,
          hints: ["What's the least the script needs to do its job?"],
          explanation: "A dedicated read-only account means a leaked backup credential can't change or delete data.",
        },
        { id: "au-ac-cp-authn", kind: "match",
          prompt: "Match each question to the process that answers it.",
          pairs: [["Who are you?", "Authentication"], ["What may you do?", "Authorisation"]],
          hints: ["Logging in comes first."],
          explanation: "Authentication establishes identity; authorisation checks permissions for that identity.",
        },
      ] },
    ],
  },

  /* ---------------- Web security ---------------- */
  {
    id: "ws-injection", subjectId: "web-security", moduleId: "injection-and-xss", version: 1,
    title: "SQL injection and cross-site scripting", minutes: 40,
    summary: "The two classic web flaws, both caused by mixing untrusted data with code, and the defences that fix them: parameterised queries and output escaping.",
    concepts: ["injection", "SQL injection", "parameterised query", "cross-site scripting", "XSS", "output escaping", "untrusted input", "Content Security Policy"],
    blocks: [
      { type: "text", md: `Both flaws in this lesson have the same root cause: **untrusted data is mixed into code**, and the data gets treated as part of the code.

### SQL injection

Building a query by gluing strings together:

\`\`\`python
query = "SELECT * FROM users WHERE name = '" + name + "'"
\`\`\`

If \`name\` is \`' OR '1'='1\`, the query becomes \`… WHERE name = '' OR '1'='1'\`, which is true for every row. Worse inputs can read or delete other tables.

**Fix: parameterised queries.** Send the query and the data separately, so the database never parses the data as SQL:

\`\`\`python
cursor.execute("SELECT * FROM users WHERE name = ?", (name,))
\`\`\`

### Cross-site scripting (XSS)

If a site puts user input straight into a page, a comment such as \`<script>…</script>\` runs in **other visitors' browsers**, with their cookies and their permissions on the site.

**Fix: escape output for its context.** In HTML text, replace \`&\` with \`&amp;\`, \`<\` with \`&lt;\`, \`>\` with \`&gt;\`, \`"\` with \`&quot;\` and \`'\` with \`&#x27;\`, so the browser shows the characters instead of running them. Escape \`&\` **first**, or you'll double-escape the others. Modern frameworks (React, for example) escape text by default; the danger returns when you bypass that, for instance by inserting raw HTML. A **Content Security Policy** adds a second layer by telling the browser which scripts may run at all.

Input validation (rejecting obviously wrong data) helps, but it isn't a substitute: the real fix is keeping data and code separate.` },
      { type: "exercise", exercise: {
        id: "ws-inj-mcq-sqli", kind: "mcq",
        prompt: "Which change actually prevents SQL injection in a login query?",
        options: ["Removing quote characters from the input", "Using a parameterised query with placeholders", "Making the input box shorter", "Hiding error messages"], answer: 1,
        feedback: { 0: "Blocklists are easy to get wrong and can break legitimate names like O'Brien. Keep the data out of the SQL instead." },
        hints: ["The fix should make it impossible for data to be read as SQL at all."],
        explanation: "Placeholders send data separately from the query, so no input can change the query's structure.",
      } },
      { type: "exercise", exercise: {
        id: "ws-inj-fill-escape", kind: "fill",
        prompt: "HTML-escape these characters.",
        template: "<  →  ___     &  →  ___     \"  →  ___",
        blanks: [["&lt;"], ["&amp;"], ["&quot;"]],
        hints: ["“lt” means less than.", "The ampersand itself must be escaped too."],
        explanation: "&lt;, &amp; and &quot; display as <, & and \" without being treated as markup.",
      } },
      { type: "exercise", exercise: {
        id: "ws-inj-code-escape", kind: "code", language: "python",
        prompt: "Write `escape_html(s)` that escapes `&`, `<`, `>`, `\"` and `'` as `&amp;`, `&lt;`, `&gt;`, `&quot;` and `&#x27;`. Don't use the `html` module.",
        starter: `def escape_html(s):
    pass
`,
        tests: [
          { name: "tags", expr: "escape_html('<b>hi</b>')", expected: "'&lt;b&gt;hi&lt;/b&gt;'" },
          { name: "ampersand", expr: "escape_html('Tom & Jerry')", expected: "'Tom &amp; Jerry'" },
          { name: "quotes", expr: "escape_html('say \"hi\" it\\'s')", expected: "'say &quot;hi&quot; it&#x27;s'", hidden: true },
          { name: "no double escaping", expr: "escape_html('a < b & c')", expected: "'a &lt; b &amp; c'", hidden: true },
          { name: "plain text", expr: "escape_html('hello')", expected: "'hello'", hidden: true },
        ],
        hints: ["str.replace works, but order matters.", "If you replace < with &lt; first and & afterwards, what happens to the & in &lt;?", "Or build the output one character at a time with a lookup table."],
        solution: `def escape_html(s):
    table = {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#x27;"}
    return "".join(table.get(ch, ch) for ch in s)
`,
        explanation: "Mapping each character once avoids the double-escaping trap entirely; with chained replace calls, & must go first.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "ws-inj-cp-match", kind: "match",
          prompt: "Match each flaw to its main defence.",
          pairs: [["SQL injection", "Parameterised queries"], ["Stored XSS in comments", "Escape output for the HTML context"], ["Defence in depth against injected scripts", "Content Security Policy"]],
          hints: ["Each defence keeps data from being treated as code in its own setting."],
          explanation: "Parameterise SQL, escape HTML output, and add CSP as a backstop.",
        },
        { id: "ws-inj-cp-root", kind: "mcq",
          prompt: "What do SQL injection and XSS have in common?",
          options: ["Both need a weak password", "Untrusted data is interpreted as code (SQL or script)", "Both only affect old browsers", "Both are network attacks on TCP"], answer: 1,
          hints: ["Look at where the attacker's input ends up."],
          explanation: "In both cases data crosses into a code context. Keeping them separate (placeholders, escaping) is the general fix.",
        },
      ] },
    ],
  },

  /* ---------------- Version control ---------------- */
  {
    id: "vc-git", subjectId: "version-control", moduleId: "git-fundamentals", version: 1,
    title: "Git: commits, the staging area and history", minutes: 30,
    summary: "The working tree, staging area and repository; the add–commit cycle; reading history with log and diff; and writing useful commit messages.",
    concepts: ["repository", "working tree", "staging area", "commit", "git add", "git commit", "git log", "git diff", "commit message"],
    blocks: [
      { type: "text", md: `**Git** records snapshots of a project so you can see what changed, when and why, and get back any earlier version.

### Three places your changes live

1. **Working tree**: the files you edit.
2. **Staging area** (the *index*): changes you've chosen to include in the next commit.
3. **Repository**: the history of **commits**. Each commit is a snapshot with an author, a message, a parent commit and a unique ID (a hash).

\`\`\`bash
git status              # what's changed, what's staged
git add parser.py       # stage this file's changes
git commit -m "Handle empty input in parser"
git log --oneline       # history, newest first
git diff                # unstaged changes
git diff --staged       # staged changes
\`\`\`

The staging area lets you build a commit deliberately: you might fix two unrelated things, then stage and commit them separately so each commit does one thing.

### Good commits

- **Small and focused**: one logical change each, which makes review and undoing easy.
- **Messages that say why**: “Handle empty input in parser” beats “fix stuff”. A short summary line, then details if needed.
- **Don't commit secrets** (passwords, API keys): history is forever, and removing them later is painful. List generated files and local config in \`.gitignore\`.` },
      { type: "exercise", exercise: {
        id: "vc-git-order", kind: "order",
        prompt: "Order the steps to record a change in Git.",
        items: ["Edit the file in the working tree", "Check what changed with git status / git diff", "Stage it with git add", "Record it with git commit"],
        hints: ["Changes move from the working tree to the staging area to the repository."],
        explanation: "Edit → inspect → stage → commit.",
      } },
      { type: "exercise", exercise: {
        id: "vc-git-match", kind: "match",
        prompt: "Match each command to what it does.",
        pairs: [["git status", "Shows which files are modified or staged"], ["git add", "Moves changes into the staging area"], ["git commit", "Saves the staged snapshot to history"], ["git log", "Lists previous commits"]],
        hints: ["One command reports, one stages, one records, one shows history."],
        explanation: "status reports, add stages, commit records, log shows history.",
      } },
      { type: "exercise", exercise: {
        id: "vc-git-mcq-msg", kind: "mcq",
        prompt: "Which is the most useful commit message?",
        options: ["changes", "fix", "Reject negative quantities in the basket total", "Updated basket.py on Tuesday"], answer: 2,
        hints: ["A good message tells a future reader what changed and why without opening the diff."],
        explanation: "It names the behaviour that changed. Dates and file names are already recorded by Git.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "vc-git-cp-diff", kind: "mcq",
          prompt: "You've edited two files and staged one of them. Which command shows the changes that will go into the next commit?",
          options: ["git diff", "git diff --staged", "git log", "git status --short"], answer: 1,
          hints: ["Plain git diff shows what you have *not* staged."],
          explanation: "`git diff --staged` compares the staging area with the last commit, which is exactly what the next commit will contain.",
        },
        { id: "vc-git-cp-multi", kind: "multi",
          prompt: "Which of these belong in .gitignore rather than in commits?",
          options: ["A .env file with API keys", "Build output such as a dist/ folder", "The project's source code", "The README"], answers: [0, 1],
          hints: ["Secrets and files a build can regenerate shouldn't be tracked."],
          explanation: "Keep secrets and generated files out of history; source and documentation belong in it.",
        },
      ] },
    ],
  },
  {
    id: "vc-branching", subjectId: "version-control", moduleId: "branching-and-merging", version: 1,
    title: "Branching and merging", minutes: 35,
    summary: "Branches as movable pointers, fast-forward and three-way merges, and how to resolve a merge conflict calmly.",
    concepts: ["branch", "HEAD", "merge", "fast-forward", "merge commit", "merge conflict", "conflict markers"],
    blocks: [
      { type: "text", md: `A **branch** is just a movable pointer to a commit. \`HEAD\` points to the branch you're on. New commits move the current branch forward.

\`\`\`bash
git switch -c fix-login     # create a branch and move to it
# …edit and commit…
git switch main
git merge fix-login
\`\`\`

Branches let you develop a feature or fix in isolation, and leave \`main\` working.

### Two kinds of merge

- **Fast-forward**: if \`main\` hasn't moved since you branched, Git just slides the \`main\` pointer up to your latest commit. No new commit is needed.
- **Three-way merge**: if both branches have new commits, Git combines them using their common ancestor and creates a **merge commit** with two parents.

### Conflicts

If both branches changed the **same lines** differently, Git can't choose, so it stops and marks the file:

\`\`\`
<<<<<<< HEAD
timeout = 30
=======
timeout = 60
>>>>>>> fix-login
\`\`\`

To resolve: edit the file to the correct final version (one side, the other, or a combination), delete the markers, run the tests, then \`git add\` the file and \`git commit\`. Conflicts are normal. They're Git asking a person to decide, not an error.` },
      { type: "exercise", exercise: {
        id: "vc-br-mcq-ff", kind: "mcq",
        prompt: "You branch `feature` from `main`, make three commits on `feature`, and nobody commits to `main`. What happens when you merge `feature` into `main`?",
        options: ["A merge conflict", "A fast-forward: main simply moves to feature's latest commit", "A new merge commit with two parents", "Git refuses to merge"], answer: 1,
        hints: ["Has main diverged?"],
        explanation: "main's commit is an ancestor of feature, so Git just moves the pointer forward.",
      } },
      { type: "exercise", exercise: {
        id: "vc-br-order-resolve", kind: "order",
        prompt: "Order the steps to resolve a merge conflict.",
        items: ["Open the file and find the conflict markers", "Edit it to the correct combined version and delete the markers", "Run the tests", "git add the resolved file", "git commit to complete the merge"],
        hints: ["Git needs to be told the file is resolved before you commit."],
        explanation: "Fix the content, check it works, stage it to mark it resolved, then commit.",
      } },
      { type: "exercise", exercise: {
        id: "vc-br-mcq-branch", kind: "mcq",
        prompt: "What is a Git branch, internally?",
        options: ["A full copy of the project's files", "A movable pointer to a commit", "A separate repository", "A zip of the changes"], answer: 1,
        hints: ["Creating a branch is instant even in a huge project. Why?"],
        explanation: "A branch is a tiny reference to a commit. That's why branches are cheap to create.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "vc-br-cp-conflict", kind: "mcq",
          prompt: "When does Git report a merge conflict?",
          options: ["Whenever both branches have new commits", "When both branches changed the same part of the same file in different ways", "When a file was added on one branch", "When the branch names are different"], answer: 1,
          hints: ["Git combines changes to different lines automatically."],
          explanation: "Only overlapping, different edits need a human. Divergent branches touching different lines merge cleanly.",
        },
        { id: "vc-br-cp-match", kind: "match",
          prompt: "Match each term to its meaning.",
          pairs: [["HEAD", "Which branch or commit you're on now"], ["Merge commit", "A commit with two parents joining two lines of work"], ["Fast-forward", "Moving a branch pointer ahead without a new commit"], ["Conflict markers", "<<<<<<<, ======= and >>>>>>> lines in a file"]],
          hints: ["Which one has two parents?"],
          explanation: "HEAD says where you are; merges join histories; fast-forwards just move pointers; markers show conflicts.",
        },
      ] },
    ],
  },

  /* ---------------- Software testing ---------------- */
  {
    id: "se-test-design", subjectId: "software-testing", moduleId: "test-design-techniques", version: 1,
    title: "Equivalence partitions and boundary values", minutes: 30,
    summary: "Choosing a small set of tests that finds most bugs: partition the inputs into classes that behave alike, then test at and around the boundaries.",
    concepts: ["test design", "equivalence partitioning", "boundary value analysis", "off-by-one error", "valid and invalid partitions"],
    blocks: [
      { type: "text", md: `You can't test every input. **Test design** picks a few inputs that are most likely to reveal bugs.

### Equivalence partitioning

Split the input space into **partitions** whose members should all behave the same, then test one value from each. For a function that accepts ages 18–65 for a policy:

| Partition | Example |
|---|---|
| Too young (invalid) | 10 |
| Eligible (valid) | 40 |
| Too old (invalid) | 80 |

If 40 works, 41 almost certainly works too, so testing both adds little.

### Boundary value analysis

Bugs cluster at **edges**: \`<\` versus \`<=\`, off-by-one loop limits. So test **at** each boundary and **just either side** of it: 17, 18, 19 and 64, 65, 66.

Together: one value from inside each partition, plus the boundaries. Don't forget the unusual partitions: empty input, zero, negative numbers, very large values, wrong types.

### What makes a good test

Each test should check one behaviour, have a clear expected result worked out **before** running it, and name what it checks (\`test_rejects_age_17\`), so a failure explains itself.` },
      { type: "exercise", exercise: {
        id: "se-td-multi-bound", kind: "multi",
        prompt: "A discount applies to orders of 10 to 50 items inclusive. Which test inputs are boundary values?",
        options: ["9", "10", "30", "50", "51"], answers: [0, 1, 3, 4],
        hints: ["Boundaries are the edges of the range and the values just outside them."],
        explanation: "9, 10, 50 and 51 sit on or next to the boundaries. 30 is a representative of the valid partition, not a boundary.",
      } },
      { type: "exercise", exercise: {
        id: "se-td-fill-parts", kind: "fill",
        prompt: "A password must be 8 to 64 characters long. Using equivalence partitioning on the length:",
        template: "There are ___ partitions: ___ valid and ___ invalid.",
        blanks: [["3", "three"], ["1", "one"], ["2", "two"]],
        hints: ["Too short, acceptable, too long."],
        explanation: "Under 8 (invalid), 8–64 (valid) and over 64 (invalid).",
      } },
      { type: "exercise", exercise: {
        id: "se-td-mcq-bug", kind: "mcq",
        prompt: "The rule is “ages 18 to 65 inclusive”, but the code says `18 <= age < 65`. Which single test exposes the bug?",
        options: ["age = 40", "age = 18", "age = 65", "age = 10"], answer: 2,
        hints: ["Where do the rule and the code disagree?"],
        explanation: "At 65 the rule says eligible but the code says no. Only a test at the boundary catches this off-by-one bug.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "se-td-cp-select", kind: "mcq",
          prompt: "A function accepts a percentage from 0 to 100 inclusive. Which set of tests is best?",
          options: ["10, 20, 30, 40, 50", "−1, 0, 1, 50, 99, 100, 101", "0 and 100 only", "50 only"], answer: 1,
          hints: ["Cover each partition and both edges, with values on either side."],
          explanation: "It covers the invalid low partition, both boundaries with their neighbours, a middle value and the invalid high partition.",
        },
        { id: "se-td-cp-name", kind: "mcq",
          prompt: "Which test name best explains a failure on its own?",
          options: ["test1", "test_discount", "test_no_discount_for_9_items", "test_it_works"], answer: 2,
          hints: ["Could you tell what broke without opening the test?"],
          explanation: "A name that states the input and the expected behaviour turns a failure into a bug report.",
        },
      ] },
    ],
  },
];

export const securitySeWalkthroughs: Record<string, Walkthrough> = {
  "cr-sym-fill-caesar": { approach: ["Write out the alphabet and count three letters forward from each one.", "Remember the alphabet wraps round after Z."] },
  "cr-sym-mcq-kerck": { approach: ["Imagine the attacker has the cipher's full specification. What's left that they don't know?"] },
  "cr-sym-code-caesar": { approach: ["Turn each letter into a position in the alphabet.", "Shift the position and wrap it into the range 0–25.", "Turn it back into a letter of the same case; pass other characters through."], traps: ["Shifting punctuation and spaces.", "Losing the original case.", "Forgetting negative shifts."] },
  "cr-sym-cp-ecb": { approach: ["Think about what happens to two identical blocks under the same key."] },
  "cr-sym-cp-brute": { approach: ["Compare the size of each key space with how fast guesses can be made."] },
  "cr-hash-match-props": { approach: ["Read each definition and ask whether it's about one digest, a pair of inputs, a small change, or repeatability."] },
  "cr-hash-mcq-encrypt": { approach: ["Ask what you would need in order to reverse the operation."] },
  "cr-hash-mcq-mac": { approach: ["Put yourself in the attacker's position: what can you recompute after changing the message?"] },
  "cr-hash-cp-multi": { approach: ["Think about how many possible inputs and how many possible digests there are."] },
  "cr-hash-cp-use": { approach: ["Separate the three goals: no accidents, no forgeries, no eavesdropping."] },
  "au-pw-mcq-salt": { approach: ["Compare two users with the same password, with and without salts."] },
  "au-pw-match-factors": { approach: ["Ask whether each one is known, held or part of your body."] },
  "au-pw-multi-store": { approach: ["Imagine the whole database leaks. How long would each option protect the passwords?"], traps: ["Thinking encryption is safe when the key sits next to the data."] },
  "au-pw-cp-order": { approach: ["The server must recreate the same computation it did at sign-up."] },
  "au-pw-cp-session": { approach: ["Ask, for each option, whether an attacker could guess, intercept or reuse the token."] },
  "au-ac-match-models": { approach: ["Identify who decides in each scenario."] },
  "au-ac-mcq-ui": { approach: ["Separate what the user sees from what the server accepts."] },
  "au-ac-code-rbac": { approach: ["Check each of the user's roles in turn.", "Look up that role's permissions safely, treating unknown roles as having none.", "Return as soon as one role grants the permission; otherwise deny."], traps: ["Crashing on a role that isn't in the map.", "Returning a list or None instead of a boolean."] },
  "au-ac-cp-least": { approach: ["List what the script must do, then pick the narrowest access that allows it."] },
  "au-ac-cp-authn": { approach: ["Which happens at login, and which happens on every action?"] },
  "ws-inj-mcq-sqli": { approach: ["Prefer a fix that removes the cause over one that filters symptoms."] },
  "ws-inj-fill-escape": { approach: ["Recall the named entities from the lesson's list."] },
  "ws-inj-code-escape": { approach: ["Decide how to replace each special character exactly once.", "Check that an ampersand produced by an earlier replacement can't be escaped again."], traps: ["Escaping & after < and >, which turns &lt; into &amp;lt;."] },
  "ws-inj-cp-match": { approach: ["Ask in which language each flaw lets data become code."] },
  "ws-inj-cp-root": { approach: ["Follow the attacker's input to the place where it causes harm."] },
  "vc-git-order": { approach: ["Follow a change from the working tree into history."] },
  "vc-git-match": { approach: ["Ask whether each command reports, stages, records or shows history."] },
  "vc-git-mcq-msg": { approach: ["Imagine reading the history in a year's time."] },
  "vc-git-cp-diff": { approach: ["Recall which of the two diff commands looks at the staging area."] },
  "vc-git-cp-multi": { approach: ["Ask whether each file is secret, regenerable, or part of the project itself."] },
  "vc-br-mcq-ff": { approach: ["Check whether main has any commits that feature doesn't."] },
  "vc-br-order-resolve": { approach: ["Fix, verify, mark as resolved, then finish the merge."] },
  "vc-br-mcq-branch": { approach: ["Think about why creating a branch costs almost nothing."] },
  "vc-br-cp-conflict": { approach: ["Ask when Git genuinely can't decide for you."] },
  "vc-br-cp-match": { approach: ["Use the number of parents and what moves as clues."] },
  "se-td-multi-bound": { approach: ["Find the edges of the range, then the values just outside them."] },
  "se-td-fill-parts": { approach: ["List the ranges of length that are treated differently."] },
  "se-td-mcq-bug": { approach: ["Compare the rule and the code at each end of the range."] },
  "se-td-cp-select": { approach: ["Check each option covers every partition and both edges with their neighbours."] },
  "se-td-cp-name": { approach: ["Imagine seeing only the name in a failing CI report."] },
};
