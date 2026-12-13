import type { Lesson } from "../types";
import type { Walkthrough } from "../walkthroughs";

/** Defensive security subjects: network defences, vulnerability classes, incident response, forensics and threat modelling. */
export const moreSecLessons: Lesson[] = [
  /* ---------------- Network security: defences ---------------- */
  {
    id: "ns-defences", subjectId: "network-security", moduleId: "network-defences", version: 1,
    title: "Network defences: firewalls, segmentation and intrusion detection", minutes: 40,
    summary: "How networks are protected in layers: packet-filtering and stateful firewalls with first-match rules and default deny, segmentation and DMZs, and intrusion detection by signatures and anomalies, with the trade-off between false positives and missed attacks.",
    concepts: ["firewall", "default deny", "stateful firewall", "network segmentation", "DMZ", "intrusion detection system", "defence in depth"],
    blocks: [
      { type: "text", md: `No single control stops every attack, so networks are protected in layers: **defence in depth**. If one layer fails, the next still stands.

### Firewalls

A **firewall** decides which traffic may pass between networks, using a list of rules. Each rule matches on fields such as source address, destination address, protocol and port, and says **allow** or **deny**.

Rules are checked **top to bottom, and the first match wins**. Order matters: a broad "allow all from the office network" placed above a specific "deny port 23" means the deny is never reached.

The safest policy is **default deny**: the last rule denies everything, and only traffic you've explicitly allowed gets through. Its opposite, default allow, only blocks what you've thought of, and attackers specialise in what you haven't.

\`\`\`text
1  allow  tcp  any          -> 203.0.113.10  port 443   (public web server)
2  allow  tcp  10.0.5.0/24  -> 10.0.9.20     port 5432  (app servers to database)
3  deny   any  any          -> any                      (default deny)
\`\`\`

A simple **packet filter** looks at each packet on its own. A **stateful firewall** remembers connections: once an inside machine opens a connection out, the replies are allowed back in automatically, while unsolicited packets from outside are dropped. That's how a home router lets you browse while blocking strangers.

**Next-generation** and **web application firewalls** look deeper, into the application data, to spot things like SQL injection in HTTP requests.

### Segmentation

A flat network, where every machine can reach every other, lets an attacker who compromises one laptop move freely (**lateral movement**). **Network segmentation** divides it into zones (staff, servers, payment systems, guest Wi-Fi, building sensors) with firewalls or VLANs between them, so each zone can reach only what it needs.

A classic design is the **DMZ** (demilitarised zone): a segment for public-facing servers, between the internet and the internal network. The internet can reach the web server in the DMZ, but the DMZ can reach only the specific internal services it needs, so a compromised web server isn't a doorway into everything.

### Intrusion detection

An **intrusion detection system (IDS)** watches traffic or host activity and raises alerts; an **intrusion prevention system (IPS)** sits inline and can block.

- **Signature-based** detection matches known patterns (a byte sequence from known malware). Precise, but blind to new attacks.
- **Anomaly-based** detection learns what normal looks like and flags deviations, such as a printer suddenly uploading gigabytes at 3 a.m. It can catch new attacks but raises more false alarms.

Every detector trades **false positives** (alerts about harmless activity) against **false negatives** (missed attacks). Too many false positives and analysts start ignoring alerts, which is how real attacks slip through. Tuning is ongoing work.

### Encrypting the path

Firewalls control *who* can talk; **TLS** and **VPNs** protect *what* they say, so traffic crossing untrusted networks can't be read or altered. Modern designs increasingly assume the internal network is hostile too and authenticate every request (**zero trust**), which you'll meet in threat modelling.` },
      { type: "exercise", exercise: {
        id: "ns-de-mcq-order", kind: "mcq",
        prompt: "A firewall has rule 1: allow any from 10.0.0.0/8; rule 2: deny tcp port 23 from any. A machine at 10.1.2.3 connects on port 23. What happens?",
        options: ["Denied by rule 2", "Allowed by rule 1, because the first match wins and rule 2 is never reached", "Both rules apply and cancel out", "The firewall asks the user"], answer: 1,
        hints: ["Rules are checked top to bottom. Does rule 1 match?"],
        explanation: "10.1.2.3 is inside 10.0.0.0/8, so rule 1 matches first and allows it. Specific denies must come before broad allows.",
      } },
      { type: "exercise", exercise: {
        id: "ns-de-mcq-stateful", kind: "mcq",
        prompt: "What does a stateful firewall do that a simple packet filter doesn't?",
        options: ["Encrypts traffic", "Tracks connections, allowing replies to traffic that was started from inside and dropping unsolicited packets", "Scans files for viruses", "Assigns IP addresses"], answer: 1,
        hints: ["'State' means memory of what's already happened."],
        explanation: "By remembering open connections, a stateful firewall can let replies in without opening ports to everyone.",
      } },
      { type: "exercise", exercise: {
        id: "ns-de-match-ids", kind: "match",
        prompt: "Match each term to its meaning.",
        pairs: [["Signature-based detection", "Matches known attack patterns"], ["Anomaly-based detection", "Flags deviations from normal behaviour"], ["False positive", "An alert about harmless activity"], ["False negative", "A real attack that raised no alert"]],
        hints: ["'Positive' means an alert was raised."],
        explanation: "Signatures catch the known, anomalies the unusual; every detector trades false alarms against missed attacks.",
      } },
      { type: "exercise", exercise: {
        id: "ns-de-code-firewall", kind: "code", language: "python",
        prompt: "Write `decide(rules, port)`. `rules` is a list of `(action, port)` tuples, where port is an int or `'any'`. Return the action of the first rule that matches the port, or `'deny'` if none matches (default deny).",
        starter: `def decide(rules, port):
    pass
`,
        tests: [
          { name: "first match", expr: "decide([('allow', 443), ('deny', 'any')], 443)", expected: "'allow'" },
          { name: "falls to catch-all", expr: "decide([('allow', 443), ('deny', 'any')], 23)", expected: "'deny'" },
          { name: "order matters", expr: "decide([('allow', 'any'), ('deny', 23)], 23)", expected: "'allow'" },
          { name: "default deny", expr: "decide([('allow', 80)], 22)", expected: "'deny'", hidden: true },
        ],
        hints: ["Loop over the rules in order.", "A rule matches if its port is 'any' or equals the port.", "Return immediately on the first match."],
        solution: `def decide(rules, port):
    for action, rule_port in rules:
        if rule_port == "any" or rule_port == port:
            return action
    return "deny"
`,
        explanation: "First match wins, and anything not explicitly allowed falls through to deny.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "ns-de-cp-dmz", kind: "mcq",
          prompt: "Why put a public web server in a DMZ instead of on the internal network?",
          options: ["It makes the site load faster", "If the web server is compromised, the attacker is still separated from internal systems by another firewall", "DMZs don't need firewalls", "It hides the server from the internet"], answer: 1,
          hints: ["Think about what an attacker can reach after breaking into the server."],
          explanation: "The DMZ limits the blast radius: the most exposed machine can reach only the few internal services it needs.",
        },
        { id: "ns-de-cp-segment", kind: "multi",
          prompt: "A hospital has one flat network for staff laptops, medical devices, guest Wi-Fi and billing. Which changes reduce risk? Choose all that apply.",
          options: ["Put guest Wi-Fi in its own segment with internet access only", "Separate medical devices so only the systems that manage them can reach them", "Give every device access to billing so staff can work anywhere", "Firewall the billing systems so only finance machines and their servers reach them", "Switch the firewalls to default allow"],
          answers: [0, 1, 3],
          hints: ["Each zone should reach only what it needs."],
          explanation: "Segmentation stops a compromised guest phone or laptop from reaching devices and billing. Wider access and default allow do the opposite.",
        },
        { id: "ns-de-cp-alerts", kind: "mcq",
          prompt: "An IDS raises 5,000 alerts a day, almost all harmless. What's the main danger?",
          options: ["The disk fills up", "Analysts become overwhelmed and stop paying attention, so a real attack is missed", "There is no danger; more alerts is safer", "The IDS will start blocking traffic"], answer: 1,
          hints: ["What happens to people who see thousands of false alarms?"],
          explanation: "Alert fatigue turns false positives into false negatives in practice. Tuning detectors is part of defence.",
        },
      ] },
    ],
  },

  /* ---------------- Vulnerability analysis: classes ---------------- */
  {
    id: "va-classes", subjectId: "vulnerability-analysis", moduleId: "vulnerability-classes", version: 1,
    title: "Vulnerability classes: CVE, CWE and CVSS", minutes: 35,
    summary: "How the industry names and ranks weaknesses: CWE categories of weakness, CVE identifiers for specific flaws, CVSS severity scores and their bands, and why severity alone isn't priority.",
    concepts: ["CVE", "CWE", "CVSS", "severity", "attack surface", "patch management"],
    blocks: [
      { type: "text", md: `A **vulnerability** is a weakness that an attacker could use to break a system's security. Thousands are found every year, so the industry uses shared names and scores to talk about them.

### CWE: kinds of weakness

The **Common Weakness Enumeration (CWE)** is a catalogue of *types* of mistake. Some you've met already:

| CWE | Weakness |
|---|---|
| CWE-79 | Cross-site scripting (XSS) |
| CWE-89 | SQL injection |
| CWE-787 | Out-of-bounds write |
| CWE-416 | Use after free |
| CWE-22 | Path traversal (\`../../etc/passwd\`) |
| CWE-352 | Cross-site request forgery |
| CWE-862 | Missing authorisation |

MITRE publishes a yearly "Top 25" of the most dangerous weaknesses. Memory-safety errors, injection and broken access control appear year after year, which tells you where to focus code review and testing.

### CVE: specific flaws

A **CVE** (Common Vulnerabilities and Exposures) identifier names one specific flaw in one product, like CVE-2014-0160, Heartbleed, an out-of-bounds read (CWE-125) in OpenSSL. CWE is the kind of disease; CVE is a particular case.

### CVSS: how severe

The **Common Vulnerability Scoring System** gives each vulnerability a score from 0 to 10 from factors such as:

- **Attack vector**: over the network, or does the attacker need local or physical access?
- **Attack complexity** and **privileges required**: easy and unauthenticated, or hard and needing an account?
- **User interaction**: must a victim click something?
- **Impact** on confidentiality, integrity and availability.

The score maps to a severity band:

| Score | Severity |
|---|---|
| 0.0 | None |
| 0.1–3.9 | Low |
| 4.0–6.9 | Medium |
| 7.0–8.9 | High |
| 9.0–10.0 | Critical |

A remotely exploitable flaw needing no login and no user interaction, with full impact, scores near 10.

### Severity isn't priority

CVSS describes the flaw, not your situation. A critical bug in a service you don't expose to the internet may matter less than a medium one on your login page. Good **patch management** combines severity with exposure, whether exploits are circulating in the wild, and how important the affected system is. Reducing the **attack surface** (turning off unused services, closing ports, removing old features) removes whole groups of vulnerabilities before they're found.

### Finding vulnerabilities responsibly

Vulnerabilities are found by code review, automated scanners, fuzzing, and penetration tests, always on systems you own or have written permission to test. When you find one in someone else's product, **responsible (coordinated) disclosure** means reporting it privately to the vendor and giving them time to fix it before publishing, so users are protected first.` },
      { type: "exercise", exercise: {
        id: "va-cl-match-cwe", kind: "match",
        prompt: "Match each bug to its weakness class.",
        pairs: [["A search box passes user text straight into a SQL query", "SQL injection"], ["A comment field displays user HTML that runs as script", "Cross-site scripting"], ["A file download takes a name like ../../secret.txt", "Path traversal"], ["C code writes past the end of an array", "Out-of-bounds write"]],
        hints: ["Where does the attacker's input end up?"],
        explanation: "Input reaching a query is injection, reaching the page is XSS, reaching a file path is traversal, and writing past a buffer is an out-of-bounds write.",
      } },
      { type: "exercise", exercise: {
        id: "va-cl-mcq-cvecwe", kind: "mcq",
        prompt: "What's the difference between a CWE and a CVE?",
        options: ["They are the same thing", "A CWE is a type of weakness; a CVE identifies one specific vulnerability in a product", "A CVE is a type of weakness; a CWE is a score", "CWEs are only for web applications"], answer: 1,
        hints: ["One is a category, the other a specific case."],
        explanation: "CWE-89 is SQL injection in general; a CVE number names one particular SQL injection bug in one product's version.",
      } },
      { type: "exercise", exercise: {
        id: "va-cl-code-band", kind: "code", language: "python",
        prompt: "Write `severity(score)` mapping a CVSS score to its band: `'None'` for 0.0, `'Low'` below 4.0, `'Medium'` below 7.0, `'High'` below 9.0, otherwise `'Critical'`.",
        starter: `def severity(score):
    pass
`,
        tests: [
          { name: "zero", expr: "severity(0.0)", expected: "'None'" },
          { name: "low", expr: "severity(3.9)", expected: "'Low'" },
          { name: "medium", expr: "severity(4.0)", expected: "'Medium'" },
          { name: "high and critical", expr: "[severity(8.9), severity(9.0), severity(10.0)]", expected: "['High', 'Critical', 'Critical']" },
          { name: "low edge", expr: "severity(0.1)", expected: "'Low'", hidden: true },
        ],
        hints: ["Check the bands from lowest to highest with if/elif.", "Compare with < against where the next band starts."],
        solution: `def severity(score):
    if score == 0:
        return "None"
    if score < 4.0:
        return "Low"
    if score < 7.0:
        return "Medium"
    if score < 9.0:
        return "High"
    return "Critical"
`,
        explanation: "Each band starts where the previous ends, so checking 'less than the next edge' in order puts every score in exactly one band.",
      } },
      { type: "exercise", exercise: {
        id: "va-cl-multi-cvss", kind: "multi",
        prompt: "Which factors make a vulnerability's CVSS score higher? Choose all that apply.",
        options: ["It can be exploited over the network", "It needs no login", "The victim must be tricked into clicking a link", "It lets the attacker read and change all data", "It needs physical access to the machine"],
        answers: [0, 1, 3],
        hints: ["The easier and more damaging the attack, the higher the score."],
        explanation: "Network access, no privileges and high impact raise the score. Needing user interaction or physical access lowers it.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "va-cl-cp-priority", kind: "mcq",
          prompt: "You have two unpatched flaws: a 9.1 Critical in an internal tool reachable only from one admin workstation, and a 6.5 Medium on your public login page with exploits circulating online. Which should usually come first?",
          options: ["The Critical one, always", "The Medium one, because it's exposed to the internet and actively exploited", "Neither", "Whichever is older"], answer: 1,
          hints: ["Severity describes the flaw; priority also depends on exposure and active exploitation."],
          explanation: "Exposure and real-world exploitation can make a lower-scored flaw the more urgent risk.",
        },
        { id: "va-cl-cp-disclosure", kind: "mcq",
          prompt: "While using a public app you notice a flaw that exposes other users' data. What's the responsible course?",
          options: ["Post it publicly straight away", "Report it privately to the company, without accessing more data than needed to describe it, and allow time for a fix", "Download the data to prove it", "Sell it"], answer: 1,
          hints: ["Who needs to be protected first, and what must you not do?"],
          explanation: "Coordinated disclosure protects users: the vendor fixes it before details become public, and you never go beyond what's needed to report it.",
        },
        { id: "va-cl-cp-surface", kind: "mcq",
          prompt: "Which action reduces attack surface?",
          options: ["Adding a new public API endpoint", "Disabling an unused remote-management service and closing its port", "Raising a vulnerability's CVSS score", "Logging in as administrator for daily work"], answer: 1,
          hints: ["Attack surface is everything an attacker can reach and poke at."],
          explanation: "Every service you turn off is one that can't have exploitable flaws.",
        },
      ] },
    ],
  },

  /* ---------------- Defensive security: incident response ---------------- */
  {
    id: "ir-response", subjectId: "defensive-security", moduleId: "incident-response", version: 1,
    title: "Incident response: the lifecycle from preparation to lessons learned", minutes: 35,
    summary: "What a team does when an attack is detected: the NIST lifecycle of preparation, detection and analysis, containment, eradication, recovery and post-incident review, with triage, short- and long-term containment, and why you preserve evidence while you act.",
    concepts: ["incident response", "containment", "eradication", "indicator of compromise", "playbook", "post-incident review"],
    blocks: [
      { type: "text", md: `An **incident** is an event that actually harms, or threatens, the security of systems or data: ransomware spreading, a stolen password used to log in, a database exposed to the internet. **Incident response** is the organised way of dealing with one, so that panic doesn't make it worse.

### The lifecycle

NIST's widely used guide describes four phases, often expanded to six steps:

1. **Preparation**: before anything happens. Know your systems and where the logs are, set up monitoring, write **playbooks** (step-by-step plans for common incidents like phishing or ransomware), agree who decides what, and keep contact details and offline backups ready.
2. **Detection and analysis**: an alert fires or someone reports something odd. Is it real? How serious? **Triage** ranks incidents by impact and urgency. Analysts look for **indicators of compromise (IOCs)**: malicious file hashes, suspicious IP addresses or domains, unusual accounts or scheduled tasks.
3. **Containment**: stop it spreading. **Short-term containment** is fast and blunt: disconnect an infected machine from the network, disable a compromised account. **Long-term containment** keeps the business running while you prepare a proper fix, such as moving services to clean systems.
4. **Eradication**: remove the cause: delete malware, close the hole it came through (patch, fix a misconfiguration), reset every credential the attacker might have.
5. **Recovery**: restore systems from known-good backups, bring them back carefully, and watch closely for signs the attacker is still there.
6. **Post-incident activity**: a **post-incident review** (often called "lessons learned"), held without blame, asks what happened, what worked, what didn't, and what will change. This feeds back into preparation.

### Preserve evidence while you act

Pulling the plug destroys what's in memory, including running malware and network connections that would show what the attacker did. Where possible, capture memory and disk images before wiping, keep logs, and write down every action with the time. That evidence lets you find the root cause, check whether data was stolen, and support legal action. (Digital forensics covers how.)

### Communication

Incidents are as much about people as computers: who tells management, customers and, when personal data is involved, regulators (many laws set deadlines, for example 72 hours under the EU's GDPR). Attackers may be reading your email, so coordinate over a separate channel.

### Why order matters

Eradicating before you understand the scope lets the attacker return through a second foothold you didn't see. Restoring before eradicating restores the infection. Following the lifecycle avoids both.` },
      { type: "exercise", exercise: {
        id: "ir-re-order-phases", kind: "order",
        prompt: "Put the incident response steps in order.",
        items: ["Preparation", "Detection and analysis", "Containment", "Eradication", "Recovery", "Post-incident review"],
        hints: ["Get ready, find it, stop the spread, remove it, restore, learn."],
        explanation: "Each phase depends on the one before: you can't contain what you haven't detected, or safely recover before eradicating.",
      } },
      { type: "exercise", exercise: {
        id: "ir-re-match-phase", kind: "match",
        prompt: "Match each action to its phase.",
        pairs: [["Writing a ransomware playbook", "Preparation"], ["Disabling a stolen account", "Containment"], ["Patching the server the attacker broke into", "Eradication"], ["Restoring files from a clean backup", "Recovery"]],
        hints: ["Before, stopping the spread, removing the cause, or getting back to normal?"],
        explanation: "Playbooks are preparation, disabling access is containment, closing the hole is eradication, and restoring is recovery.",
      } },
      { type: "exercise", exercise: {
        id: "ir-re-multi-ioc", kind: "multi",
        prompt: "Which are indicators of compromise? Choose all that apply.",
        options: ["The hash of a known ransomware file found on a laptop", "Repeated connections to a domain linked to attackers", "A new administrator account nobody created", "A user changing their desktop wallpaper", "A scheduled task that runs an unknown script at 3 a.m."],
        answers: [0, 1, 2, 4],
        hints: ["Which are evidence an attacker has been there?"],
        explanation: "Malicious hashes, attacker domains, unexplained admin accounts and unknown scheduled tasks are classic IOCs; a new wallpaper isn't.",
      } },
      { type: "exercise", exercise: {
        id: "ir-re-mcq-power", kind: "mcq",
        prompt: "A server is found running malware. A colleague wants to switch it off at the wall immediately. What's the main downside?",
        options: ["None at all", "Everything in memory, such as running processes and network connections, is lost, along with evidence of what the attacker did", "The server will be faster afterwards", "It breaks the backups"], answer: 1,
        hints: ["What disappears when power goes?"],
        explanation: "Disconnecting it from the network contains it while keeping memory intact for capture; pulling power loses that evidence.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "ir-re-cp-order", kind: "mcq",
          prompt: "After finding ransomware on one server, a team restores it from backup straight away, and the next day the files are encrypted again. What most likely went wrong?",
          options: ["The backup was too new", "They skipped eradication and scoping: the attacker's way in, or another foothold, was still there", "Ransomware can't be removed", "They should have paid"], answer: 1,
          hints: ["What should happen between containment and recovery?"],
          explanation: "Without finding and removing the cause and every foothold, restored systems are simply re-infected.",
        },
        { id: "ir-re-cp-triage", kind: "mcq",
          prompt: "Which incident should be triaged first?",
          options: ["A blocked phishing email", "Signs that an attacker is copying the customer database right now", "A single failed login", "An expired certificate on a test server"], answer: 1,
          hints: ["Impact and urgency: what's actively causing harm?"],
          explanation: "Active theft of sensitive data has the highest impact and urgency; the others are low risk or already handled.",
        },
        { id: "ir-re-cp-review", kind: "mcq",
          prompt: "What's the purpose of a blameless post-incident review?",
          options: ["To find someone to fire", "To understand what happened and improve defences and processes, with people free to be honest", "To delete the logs", "To announce the incident publicly"], answer: 1,
          hints: ["People hide mistakes when they fear punishment."],
          explanation: "Blame makes people hide what happened; honest reviews produce real improvements that feed back into preparation.",
        },
      ] },
    ],
  },

  /* ---------------- Digital forensics: evidence handling ---------------- */
  {
    id: "df-evidence", subjectId: "digital-forensics", moduleId: "evidence-handling", version: 1,
    title: "Handling digital evidence: integrity, imaging and chain of custody", minutes: 35,
    summary: "How investigators collect digital evidence so it stands up later: the order of volatility, write blockers and forensic images, hashes to prove nothing changed, chain-of-custody records, and analysing copies, never originals.",
    concepts: ["digital forensics", "order of volatility", "forensic image", "write blocker", "hash verification", "chain of custody"],
    blocks: [
      { type: "text", md: `**Digital forensics** is collecting and analysing digital evidence in a way that others can trust, whether for a court case, a disciplinary hearing or an internal incident review. The core principle: **prove the evidence hasn't changed** since you collected it.

### Order of volatility

Some evidence vanishes in seconds, some lasts for years. Collect the most volatile first (RFC 3227):

1. CPU registers and cache
2. Memory (RAM): running processes, network connections, decryption keys
3. Temporary system state: routing and ARP tables, process lists
4. Disk
5. Remote logs and monitoring data
6. Backups and archives

This is why responders avoid switching a machine off: RAM disappears with the power.

### Images, not originals

Investigators never analyse the original drive. They make a **forensic image**: a bit-for-bit copy of the entire disk, including deleted files and unused space, not just the visible files. A **write blocker** (hardware or software) sits between the drive and the investigator's computer and stops anything being written to the original, since even mounting a drive normally changes timestamps.

### Hashes prove integrity

Right after imaging, the investigator computes a cryptographic hash (usually SHA-256) of the original and of the image. Matching hashes show the copy is exact. Later, anyone can hash the image again: if it still matches the recorded value, it hasn't been altered by a single bit. If it doesn't match, it can't be trusted.

Analysis is done on a *copy of the image*, so even a mistake during analysis can't damage the master copy.

### Chain of custody

The **chain of custody** is a written record of every person who handled the evidence, from collection onwards: who had it, when, where it was stored, why it moved, and the hash at each step. Every handover must be signed for by both people, with no gaps. A break in the chain lets someone argue the evidence could have been swapped or tampered with, and it may be thrown out.

### Analysis and reporting

Analysis builds a **timeline** from file timestamps, logs and browser history, recovers deleted files, and looks for indicators of what happened. The report must be reproducible: another examiner, given the same image and your notes, should reach the same findings. Investigators also stay within their legal authority: a warrant, the owner's consent, or the organisation's own policy for its devices.` },
      { type: "exercise", exercise: {
        id: "df-ev-order-volatility", kind: "order",
        prompt: "Order these from most to least volatile.",
        items: ["CPU registers and cache", "RAM", "Running process list and network connections", "Hard disk", "Backup tapes in a safe"],
        hints: ["Which disappears first if you wait, or cut the power?"],
        explanation: "Registers change in nanoseconds, RAM vanishes at power-off, system state changes constantly, disks persist, and archived backups last longest.",
      } },
      { type: "exercise", exercise: {
        id: "df-ev-mcq-blocker", kind: "mcq",
        prompt: "Why use a write blocker when imaging a suspect drive?",
        options: ["To make imaging faster", "To make sure nothing, not even a timestamp, is written to the original evidence", "To encrypt the drive", "To delete malware first"], answer: 1,
        hints: ["Even plugging a drive in normally changes something on it."],
        explanation: "Operating systems write to drives when mounting them. A write blocker guarantees the original stays exactly as found.",
      } },
      { type: "exercise", exercise: {
        id: "df-ev-code-verify", kind: "code", language: "python",
        prompt: "Write `verify(data, recorded)`: compute the SHA-256 hex digest of the bytes `data` and return `True` if it equals the `recorded` hex string, otherwise `False`.",
        starter: `import hashlib

def verify(data, recorded):
    pass
`,
        tests: [
          { name: "matches", expr: "verify(b'evidence', hashlib.sha256(b'evidence').hexdigest())", expected: "True" },
          { name: "one byte changed", expr: "verify(b'evidencf', hashlib.sha256(b'evidence').hexdigest())", expected: "False" },
          { name: "known digest", expr: "verify(b'', 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855')", expected: "True", hidden: true },
        ],
        hints: ["hashlib.sha256(data).hexdigest() gives the hex string.", "Compare it with recorded."],
        solution: `import hashlib

def verify(data, recorded):
    return hashlib.sha256(data).hexdigest() == recorded
`,
        explanation: "A single changed byte gives a completely different digest, so a match is strong evidence the data is unchanged.",
      } },
      { type: "exercise", exercise: {
        id: "df-ev-multi-image", kind: "multi",
        prompt: "Which are good forensic practice? Choose all that apply.",
        options: ["Hash the original and the image right after imaging", "Analyse a working copy of the image, not the master", "Open files on the original drive to have a quick look", "Record every handover of the evidence with times and signatures", "Copy only the visible files to save time"],
        answers: [0, 1, 3],
        hints: ["Which protect the evidence and prove it's unchanged?"],
        explanation: "Hashing, working on copies and recording custody keep evidence trustworthy. Browsing the original changes it, and copying only visible files misses deleted data.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "df-ev-cp-custody", kind: "code", language: "python",
          prompt: "Write `custody_ok(log)`. `log` is a list of handovers `(giver, receiver)` in time order. The chain is unbroken if each handover's giver is the previous handover's receiver. Return `True` if the chain is unbroken (an empty or one-entry log is fine).",
          starter: `def custody_ok(log):
    pass
`,
          tests: [
            { name: "unbroken", expr: "custody_ok([('Officer Lee', 'Lab intake'), ('Lab intake', 'Examiner Roy'), ('Examiner Roy', 'Evidence store')])", expected: "True" },
            { name: "gap", expr: "custody_ok([('Officer Lee', 'Lab intake'), ('Examiner Roy', 'Evidence store')])", expected: "False" },
            { name: "empty", expr: "custody_ok([])", expected: "True", hidden: true },
          ],
          hints: ["Compare each entry with the one before it.", "zip(log, log[1:]) gives consecutive pairs."],
          solution: `def custody_ok(log):
    return all(prev[1] == cur[0] for prev, cur in zip(log, log[1:]))
`,
          explanation: "Every handover must start with whoever last received the evidence; any mismatch is a gap someone could exploit in court.",
        },
        { id: "df-ev-cp-mismatch", kind: "mcq",
          prompt: "Months later, an image's SHA-256 no longer matches the value recorded at collection. What does that mean?",
          options: ["Nothing; hashes drift over time", "The image has changed since collection and can't be trusted as an exact copy", "The original drive is now invalid", "SHA-256 is broken"], answer: 1,
          hints: ["The same data always gives the same hash."],
          explanation: "Hashes are deterministic, so a mismatch means the data changed. That copy can no longer prove what was on the drive.",
        },
        { id: "df-ev-cp-off", kind: "mcq",
          prompt: "Investigators arrive at a running laptop suspected of holding encrypted files. What should usually come first?",
          options: ["Switch it off and take the disk", "Capture RAM, which may hold encryption keys and running processes, before anything else", "Reinstall the operating system", "Browse the files to see what's there"], answer: 1,
          hints: ["Order of volatility."],
          explanation: "RAM is volatile and may hold the keys to the encrypted disk; once power is lost, they're gone.",
        },
      ] },
    ],
  },

  /* ---------------- Security architecture: threat modelling ---------------- */
  {
    id: "tm-stride", subjectId: "security-architecture", moduleId: "threat-modelling", version: 1,
    title: "Threat modelling with data-flow diagrams and STRIDE", minutes: 40,
    summary: "Finding security problems at design time: the four questions of threat modelling, data-flow diagrams and trust boundaries, the six STRIDE categories and the property each one violates, and choosing mitigations.",
    concepts: ["threat modelling", "data-flow diagram", "trust boundary", "STRIDE model", "spoofing", "tampering", "repudiation", "elevation of privilege"],
    blocks: [
      { type: "text", md: `Fixing a security flaw in a design document costs an afternoon; fixing it after launch can cost a rewrite and a breach. **Threat modelling** is a structured way to find problems early. Adam Shostack sums it up as four questions:

1. **What are we working on?** (Draw the system.)
2. **What can go wrong?** (Find threats.)
3. **What are we going to do about it?** (Choose mitigations.)
4. **Did we do a good job?** (Review and update.)

### Draw it: data-flow diagrams

A **data-flow diagram (DFD)** shows how data moves:

- **External entities** (people or systems outside your control): a user, a payment provider.
- **Processes** (your code): the web app, an API.
- **Data stores**: databases, files, caches.
- **Data flows**: arrows between them.

Then draw **trust boundaries**: lines where data crosses between different levels of trust, such as from the internet into your server, or from your app into a third-party service. Most threats live where data crosses a boundary, because that's where you receive input you didn't create.

### What can go wrong: STRIDE

**STRIDE**, developed at Microsoft, gives six categories to check each element against. Each violates one security property:

| Threat | Violates | Example |
|---|---|---|
| **S**poofing | Authentication | Logging in as someone else with a stolen password |
| **T**ampering | Integrity | Changing the price in a request before it reaches the server |
| **R**epudiation | Non-repudiation | A user denies placing an order and there's no log to prove it |
| **I**nformation disclosure | Confidentiality | An error message reveals database details; a bucket is public |
| **D**enial of service | Availability | Flooding a login endpoint until it can't respond |
| **E**levation of privilege | Authorisation | A normal user reaching an admin-only function |

Walk through the diagram element by element, especially every flow crossing a trust boundary, and ask which STRIDE threats apply.

### What to do about it

For each threat, choose to **mitigate** it (add a control), **eliminate** it (remove the feature), **transfer** it (let a payment provider handle card data), or **accept** it (consciously, and written down). Typical mitigations follow the table:

- Spoofing → strong authentication, multi-factor login.
- Tampering → validation on the server, signatures and MACs, TLS.
- Repudiation → tamper-evident audit logs.
- Information disclosure → encryption, access control, generic error messages.
- Denial of service → rate limiting, quotas, autoscaling.
- Elevation of privilege → authorisation checks on every request, least privilege.

### Zero trust

Older designs trusted anything inside the corporate network. **Zero trust** treats every request as potentially hostile, wherever it comes from: authenticate and authorise each one, give each service the least privilege it needs, and assume breach. In threat-modelling terms, it puts a trust boundary around every component.

### Keep it alive

A threat model isn't a one-off document. Revisit it when the design changes: a new integration, a new data store, a new kind of user. Each adds elements and boundaries.` },
      { type: "exercise", exercise: {
        id: "tm-st-match-stride", kind: "match",
        prompt: "Match each STRIDE threat to the property it violates.",
        pairs: [["Spoofing", "Authentication"], ["Tampering", "Integrity"], ["Information disclosure", "Confidentiality"], ["Denial of service", "Availability"], ["Elevation of privilege", "Authorisation"]],
        hints: ["Pretending to be someone, changing data, leaking it, stopping service, gaining powers."],
        explanation: "Each STRIDE category is the attack on one property; the missing one, repudiation, violates non-repudiation.",
      } },
      { type: "exercise", exercise: {
        id: "tm-st-mcq-classify", kind: "mcq",
        prompt: "A shopping app sends the item price from the browser, and the server trusts it. An attacker edits the request to pay $1 for a laptop. Which STRIDE category?",
        options: ["Spoofing", "Tampering", "Repudiation", "Denial of service"], answer: 1,
        hints: ["What's being changed, and which property does that break?"],
        explanation: "Modifying data in transit is tampering. The fix is for the server to look up prices itself instead of trusting the client.",
      } },
      { type: "exercise", exercise: {
        id: "tm-st-multi-boundary", kind: "multi",
        prompt: "A mobile app talks to an API, which reads a database and calls a third-party payment service. Which flows cross trust boundaries? Choose all that apply.",
        options: ["Mobile app → API over the internet", "API → payment service", "Payment service → API (the webhook confirming payment)", "A function calling another function inside the API process"],
        answers: [0, 1, 2],
        hints: ["Where does data move between parties or levels of trust?"],
        explanation: "The phone and the payment provider are outside your control, so flows to and from them cross boundaries. Calls within one process don't.",
      } },
      { type: "exercise", exercise: {
        id: "tm-st-code-stride", kind: "code", language: "python",
        prompt: "Write `stride(threats)`: given a list of STRIDE category names (like `'Spoofing'`), return the string of their initials in STRIDE order with no repeats. For example `['Tampering', 'Spoofing', 'Tampering']` gives `'ST'`.",
        starter: `ORDER = ["Spoofing", "Tampering", "Repudiation", "Information disclosure", "Denial of service", "Elevation of privilege"]

def stride(threats):
    pass
`,
        tests: [
          { name: "sorted, no repeats", expr: "stride(['Tampering', 'Spoofing', 'Tampering'])", expected: "'ST'" },
          { name: "all six", expr: "stride(list(reversed(ORDER)))", expected: "'STRIDE'" },
          { name: "none", expr: "stride([])", expected: "''", hidden: true },
        ],
        hints: ["Loop over ORDER, not over threats.", "Take the first letter of each category that appears in threats."],
        solution: `ORDER = ["Spoofing", "Tampering", "Repudiation", "Information disclosure", "Denial of service", "Elevation of privilege"]

def stride(threats):
    return "".join(name[0] for name in ORDER if name in threats)
`,
        explanation: "Iterating over the fixed order gives the right sequence and naturally ignores duplicates.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "tm-st-cp-mitigate", kind: "match",
          prompt: "Match each threat to a fitting mitigation.",
          pairs: [["Spoofing a user's login", "Multi-factor authentication"], ["Repudiation of a bank transfer", "Tamper-evident audit logs"], ["Denial of service on the login page", "Rate limiting"], ["Elevation of privilege to admin pages", "Authorisation checks on every request"]],
          hints: ["Which control restores the property each threat breaks?"],
          explanation: "MFA strengthens authentication, audit logs give non-repudiation, rate limits protect availability, and server-side checks enforce authorisation.",
        },
        { id: "tm-st-cp-repudiation", kind: "mcq",
          prompt: "A user claims they never deleted a shared project, and the system has no record of who did. Which STRIDE threat wasn't addressed?",
          options: ["Spoofing", "Repudiation", "Denial of service", "Information disclosure"], answer: 1,
          hints: ["Someone can deny an action because there's no proof."],
          explanation: "Without trustworthy logs of who did what, users can deny their actions: a repudiation threat.",
        },
        { id: "tm-st-cp-zerotrust", kind: "mcq",
          prompt: "What's the core idea of zero trust?",
          options: ["Trust everything inside the company network", "Authenticate and authorise every request, wherever it comes from, with least privilege and an assumption of breach", "Use no passwords at all", "Block all network traffic"], answer: 1,
          hints: ["Being 'inside' no longer earns trust."],
          explanation: "Zero trust removes the idea of a trusted inside: every request must prove who it is and that it's allowed.",
        },
      ] },
    ],
  },
];

export const moreSecWalkthroughs: Record<string, Walkthrough> = {
  "ns-de-mcq-order": { approach: ["Check rule 1 against the source address.", "Remember that the first matching rule decides."] },
  "ns-de-mcq-stateful": { approach: ["Think about what 'state' a firewall could remember between packets."] },
  "ns-de-match-ids": { approach: ["Sort detection methods from alert outcomes; 'positive' means an alert fired."] },
  "ns-de-code-firewall": { approach: ["Walk the rules in order.", "Return the action of the first rule whose port matches.", "Fall through to the default."], traps: ["Checking every rule and returning the last match.", "Returning 'allow' by default."] },
  "ns-de-cp-dmz": { approach: ["Imagine the web server is compromised and list what it can then reach."] },
  "ns-de-cp-segment": { approach: ["For each option, ask whether it narrows or widens what each zone can reach."] },
  "ns-de-cp-alerts": { approach: ["Think about how people respond to a flood of false alarms."] },

  "va-cl-match-cwe": { approach: ["Follow the attacker's input to where it ends up."] },
  "va-cl-mcq-cvecwe": { approach: ["Decide which is a category and which a specific case."] },
  "va-cl-code-band": { approach: ["Handle exactly zero first.", "Then compare against each band's upper edge in increasing order."], traps: ["Using <= at the edges, which puts 4.0 in Low."] },
  "va-cl-multi-cvss": { approach: ["For each factor, ask whether it makes the attack easier or more damaging."] },
  "va-cl-cp-priority": { approach: ["Weigh severity against exposure and active exploitation."] },
  "va-cl-cp-disclosure": { approach: ["Ask who must be protected first and what you're allowed to do."] },
  "va-cl-cp-surface": { approach: ["Pick the option that leaves attackers less to reach."] },

  "ir-re-order-phases": { approach: ["Think about what each phase needs from the one before."] },
  "ir-re-match-phase": { approach: ["Decide whether each action prepares, stops the spread, removes the cause or restores."] },
  "ir-re-multi-ioc": { approach: ["Ask of each whether it suggests an attacker has been there."] },
  "ir-re-mcq-power": { approach: ["Think about which evidence lives only in memory."] },
  "ir-re-cp-order": { approach: ["Find the lifecycle phase that was skipped."] },
  "ir-re-cp-triage": { approach: ["Rank by impact and urgency."] },
  "ir-re-cp-review": { approach: ["Think about how fear of blame changes what people report."] },

  "df-ev-order-volatility": { approach: ["Ask how long each would survive if you walked away or cut power."] },
  "df-ev-mcq-blocker": { approach: ["Consider what an operating system does to a drive when it's plugged in."] },
  "df-ev-code-verify": { approach: ["Hash the data with SHA-256 and take the hex digest.", "Compare with the recorded value."] },
  "df-ev-multi-image": { approach: ["Keep the practices that protect the original and prove it's unchanged."] },
  "df-ev-cp-custody": { approach: ["Pair each handover with the next.", "Check that the receiver of one is the giver of the next."], traps: ["Comparing giver with giver instead of receiver with giver."] },
  "df-ev-cp-mismatch": { approach: ["Recall that the same data always hashes to the same value."] },
  "df-ev-cp-off": { approach: ["Apply the order of volatility to a running machine."] },

  "tm-st-match-stride": { approach: ["For each threat, name the property an attacker breaks."] },
  "tm-st-mcq-classify": { approach: ["Identify what the attacker changed and which property that breaks."] },
  "tm-st-multi-boundary": { approach: ["Mark where data moves between parties you don't fully control."] },
  "tm-st-code-stride": { approach: ["Iterate over the fixed STRIDE order.", "Keep the initial of each category present."], traps: ["Iterating over the input, which keeps its order and duplicates."] },
  "tm-st-cp-mitigate": { approach: ["Match each threat to the control that restores the broken property."] },
  "tm-st-cp-repudiation": { approach: ["Ask which property lets you prove who did something."] },
  "tm-st-cp-zerotrust": { approach: ["Think about what being 'inside the network' earns under zero trust."] },
};
