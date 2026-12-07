import type { Discipline, DisciplineId } from "./types";

/**
 * Generic recommended paths per discipline. These are Pawprint's own
 * structure, not any university's official curriculum.
 */
export const DISCIPLINES: Discipline[] = [
  {
    id: "cs", name: "Computer Science", short: "CS",
    description: "The theory and practice of computation: algorithms, data structures, systems and the mathematical foundations underneath them.",
    levels: [
      { level: 1, title: "Year 1 · Foundations", subjectIds: ["prog-fund", "discrete-math", "digital-logic"] },
      { level: 2, title: "Year 2 · Core", subjectIds: ["data-structures", "algorithms", "computer-architecture", "operating-systems", "database-systems", "computer-networks"] },
      { level: 3, title: "Year 3 · Theory and languages", subjectIds: ["theory-computation", "computational-complexity", "programming-languages", "oop", "functional-programming"] },
      { level: 4, title: "Year 4 · Advanced systems", subjectIds: ["compilers", "distributed-systems", "parallel-computing"] },
    ],
  },
  {
    id: "ce", name: "Computer Engineering", short: "CE",
    description: "Where hardware meets software: digital logic, processor design, embedded systems and the programs that run closest to the machine.",
    levels: [
      { level: 1, title: "Year 1 · Foundations", subjectIds: ["digital-logic", "electric-circuits", "prog-fund", "discrete-math"] },
      { level: 2, title: "Year 2 · Machines", subjectIds: ["computer-architecture", "low-level-programming", "data-structures", "operating-systems", "computer-networks"] },
      { level: 3, title: "Year 3 · Hardware design", subjectIds: ["hdl-fpga", "embedded-systems", "memory-systems"] },
      { level: 4, title: "Year 4 · Integration", subjectIds: ["hw-sw-integration", "parallel-computing"] },
    ],
  },
  {
    id: "se", name: "Software Engineering", short: "SE",
    description: "Building software that works and keeps working: design, testing, collaboration, architecture and maintenance.",
    levels: [
      { level: 1, title: "Year 1 · Foundations", subjectIds: ["prog-fund", "version-control", "security-principles"] },
      { level: 2, title: "Year 2 · Building software", subjectIds: ["data-structures", "oop", "functional-programming", "software-testing", "software-design", "database-systems", "requirements-methods"] },
      { level: 3, title: "Year 3 · Systems", subjectIds: ["algorithms", "software-architecture", "secure-programming", "deployment-maintenance"] },
      { level: 4, title: "Year 4 · Scale", subjectIds: ["distributed-systems", "data-engineering"] },
    ],
  },
  {
    id: "ai", name: "Artificial Intelligence", short: "AI",
    description: "Systems that learn and reason: the mathematics of learning, classical AI, machine learning, deep learning and responsible deployment.",
    levels: [
      { level: 1, title: "Year 1 · Foundations", subjectIds: ["prog-fund", "linear-algebra-ml", "probability-statistics", "discrete-math"] },
      { level: 2, title: "Year 2 · Learning and search", subjectIds: ["data-structures", "algorithms", "optimization", "machine-learning", "search-ai"] },
      { level: 3, title: "Year 3 · Deep learning", subjectIds: ["deep-learning", "responsible-ai"] },
      { level: 4, title: "Year 4 · Specialisation", subjectIds: ["nlp", "computer-vision", "reinforcement-learning"] },
    ],
  },
  {
    id: "cyber", name: "Cybersecurity", short: "Cyber",
    description: "Protecting systems and data: security principles, cryptography, secure software, networks and defensive operations — practised only in isolated training environments.",
    levels: [
      { level: 1, title: "Year 1 · Foundations", subjectIds: ["security-principles", "prog-fund", "discrete-math"] },
      { level: 2, title: "Year 2 · Systems and crypto", subjectIds: ["computer-networks", "operating-systems", "cryptography", "auth", "low-level-programming"] },
      { level: 3, title: "Year 3 · Defence", subjectIds: ["secure-programming", "network-security", "web-security", "vulnerability-analysis", "defensive-security"] },
      { level: 4, title: "Year 4 · Architecture", subjectIds: ["security-architecture", "digital-forensics"] },
    ],
  },
  {
    id: "ds", name: "Data Science", short: "DS",
    description: "Turning data into understanding: statistics, programming, data handling, visualisation and machine learning.",
    levels: [
      { level: 1, title: "Year 1 · Foundations", subjectIds: ["prog-fund", "probability-statistics", "linear-algebra-ml", "python-data"] },
      { level: 2, title: "Year 2 · Working with data", subjectIds: ["data-structures", "database-systems", "data-wrangling", "data-visualization", "machine-learning"] },
      { level: 3, title: "Year 3 · Modelling", subjectIds: ["time-series", "data-engineering", "responsible-ai"] },
    ],
  },
];

export const DISCIPLINE_BY_ID = Object.fromEntries(DISCIPLINES.map((d) => [d.id, d])) as Record<DisciplineId, Discipline>;
