import React, { useState, useEffect } from "react";
import {
  LayoutDashboard, FileText, Brain, BriefcaseBusiness, BookOpen,
  TrendingUp, User, LogOut, UploadCloud, CheckCircle2,
  AlertCircle, XCircle, Clock, ArrowUpRight, Search, Filter,
  Sparkles, Key, Lock, Mail, FileCheck2, Menu, X,
  RefreshCw, GraduationCap, ExternalLink, HelpCircle,
  Eye, EyeOff, Save, Code2, Database, LayoutGrid, ServerCog,
  Copy, Check, MapPin
} from "lucide-react";
import * as api from "./api";
import skillvergeLogo from "./skillverge-logo.png";

const navItems = [
  { id: "Profile", label: "Student Profile", icon: User },
  { id: "Dashboard", label: "Overview", icon: LayoutDashboard },
  { id: "Analysis", label: "Resume & JD Analysis", icon: FileText },
  { id: "SkillGap", label: "Skill Gap Analysis", icon: Sparkles },
  { id: "Assessment", label: "Skill Assessment", icon: Brain },
  { id: "Jobs", label: "Job Recommendations", icon: BriefcaseBusiness },
  { id: "LearningPath", label: "Learning Path", icon: BookOpen },
  { id: "Progress", label: "Progress", icon: TrendingUp }
];

function getInitials(name) {
  if (!name) return "SV";
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

// Student Password Complexity: Minimum 6 chars, must contain mix of letters and numbers
function isValidPassword(password) {
  if (!password || password.trim().length < 6) return false;
  const hasLetters = /[a-zA-Z]/.test(password);
  const hasNumbers = /\d/.test(password);
  return hasLetters && hasNumbers;
}

function normalizeExternalUrl(rawUrl) {
  const trimmed = String(rawUrl || "").trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function cleanDisplayText(val) {
  return String(val || "")
    .replace(/Â·/g, " - ")
    .replace(/â€“/g, " to ")
    .replace(/â€”/g, " - ")
    .replace(/â†’/g, "->")
    .replace(/·/g, " - ")
    .replace(/[–—]/g, " to ")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function formatPortalLabel(rawUrl) {
  try {
    const u = new URL(normalizeExternalUrl(rawUrl));
    const pathPart = u.pathname && u.pathname !== "/" ? u.pathname.replace(/\/+$/, "") : "";
    const shortPath = pathPart.length > 26 ? "" : pathPart;
    return `${u.hostname.replace(/^www\./, "")}${shortPath}`;
  } catch {
    return "Official Careers Portal";
  }
}

function renderAssessmentSummaryBox(gap, startedSkillsList = [], accentColor = "#4f46e5") {
  if (!gap) return null;
  const verifiedSet = new Set([
    ...(gap.verifiedSkills || []).map((s) => String(s).toLowerCase()),
    ...startedSkillsList.map((s) => String(s.name || s).toLowerCase())
  ]);
  const verifiedSkills = (gap.verifiedSkills && gap.verifiedSkills.length > 0)
    ? gap.verifiedSkills
    : (gap.matchingSkills || []).filter((s) => verifiedSet.has(String(s).toLowerCase()));
  const unverifiedSkills = (gap.unverifiedResumeSkills && gap.unverifiedResumeSkills.length > 0)
    ? gap.unverifiedResumeSkills
    : (gap.matchingSkills || []).filter((s) => !verifiedSet.has(String(s).toLowerCase()));
  const missingSkills = gap.missingSkills || [];

  const points = [
    {
      label: "Target Role",
      text: `${gap.jobTitle || "Target Role"} at ${gap.companyName || "Target Company"} (Match: ${gap.matchPercentage}%, Skill Gap: ${gap.gapPercentage}%).`
    },
    {
      label: "Verified Skills (Quiz Passed)",
      text: verifiedSkills.length > 0
        ? `${verifiedSkills.length} verified: ${verifiedSkills.join(", ")}.`
        : "None verified yet. Pass a quiz or module check to verify your skills."
    },
    ...(unverifiedSkills.length > 0
      ? [{
          label: "Skills on Resume (Need Quiz Check)",
          text: `${unverifiedSkills.length} listed on your resume: ${unverifiedSkills.join(", ")}.`
        }]
      : []),
    {
      label: "Missing Skills to Learn",
      text: missingSkills.length > 0
        ? `${missingSkills.length} to learn first: ${missingSkills.join(", ")}.`
        : "None - all required job skills are covered."
    },
    {
      label: "Next Step",
      text: missingSkills.length > 0
        ? `Start learning ${missingSkills[0]} in Learning Path, then verify your resume skills via quizzes.`
        : unverifiedSkills.length > 0
          ? `Take a quick quiz to verify ${unverifiedSkills[0]} and raise your match score.`
          : "Your core skills are verified. Apply to matching roles in Job Recommendations."
    }
  ];

  return (
    <div style={{ background: "#f8fafc", borderLeft: `4px solid ${accentColor}`, padding: "14px 18px", borderRadius: "0 10px 10px 0", fontSize: "13px", color: "#334155", lineHeight: "1.6" }}>
      <div style={{ fontWeight: 800, color: "#1e1b4b", marginBottom: "8px", fontSize: "13.5px" }}>
        Assessment Summary
      </div>
      <ul style={{ margin: 0, paddingLeft: "18px", display: "flex", flexDirection: "column", gap: "5px" }}>
        {points.map((pt) => (
          <li key={pt.label}>
            <b style={{ color: "#1e1b4b" }}>{pt.label}: </b>
            <span>{pt.text}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function parseLocationAndMode(rawLocation, jobType) {
  const raw = String(rawLocation || "").trim();
  let locationCity = cleanDisplayText(raw) || "Pan India";
  let workMode = "";

  if (/\||·|Â·/.test(raw)) {
    const parts = raw.split(/\s*(?:\||Â·|·)\s*/).map((p) => cleanDisplayText(p)).filter(Boolean);
    locationCity = parts[0] || "Pan India";
    if (parts.length > 1) {
      const rest = parts.slice(1).join(" - ");
      if (/remote|hybrid|online|on-site|in-office/i.test(rest)) {
        workMode = rest;
      }
    }
  }

  if (!workMode) {
    const combined = `${raw} ${jobType || ""}`.toLowerCase();
    if (combined.includes("remote") && combined.includes("online")) {
      workMode = "Remote / Online";
    } else if (combined.includes("remote") && combined.includes("hybrid")) {
      workMode = "Remote / Hybrid";
    } else if (combined.includes("online") && combined.includes("hybrid")) {
      workMode = "Online / Hybrid";
    } else if (combined.includes("remote")) {
      workMode = "Remote / Online";
    } else if (combined.includes("online")) {
      workMode = "Online / Hybrid";
    } else if (combined.includes("hybrid")) {
      workMode = "Hybrid";
    } else if (combined.includes("fellowship") || combined.includes("program")) {
      workMode = "Online / Remote";
    } else {
      workMode = "Hybrid / On-Site";
    }
  }

  return { locationCity, workMode: cleanDisplayText(workMode) };
}

function parseEligibilityFields(rawElig, deadlineFallback) {
  const raw = cleanDisplayText(rawElig || "");
  const segments = {};
  if (raw.includes("Courses:") || raw.includes("Branches:") || raw.includes("CGPA:")) {
    raw.split("|").forEach((part) => {
      const idx = part.indexOf(":");
      if (idx > 0) {
        const key = part.slice(0, idx).trim().toLowerCase();
        const val = cleanDisplayText(part.slice(idx + 1));
        if (val) segments[key] = val;
      }
    });
  }

  const lowerElig = raw.toLowerCase();
  const courseVal = segments.courses || (
    lowerElig.includes("bachelor or master")
      ? "B.E. / B.Tech / M.Tech & MCA"
      : lowerElig.includes("enrolled") || lowerElig.includes("college")
        ? "Enrolled B.E. / B.Tech Student"
        : lowerElig.includes("graduate") || lowerElig.includes("freshers")
          ? "B.E. / B.Tech Graduates & Freshers"
          : "B.E. / B.Tech & Eligible Tech Degrees"
  );
  const branchesVal = segments.branches || (
    lowerElig.includes("all engineering")
      ? "All Engineering Branches Eligible"
      : lowerElig.includes("ece")
        ? "CSE, ISE, ECE & Related Streams"
        : lowerElig.includes("cse") || lowerElig.includes("cs/it") || lowerElig.includes("software")
          ? "CSE, ISE, IT & Related Technical Fields"
          : "CSE, ISE, IT & Engineering"
  );
  const cgpaVal = segments.cgpa || (
    lowerElig.includes("10th")
      ? "Minimum 60% in 10th, 12th & Engineering (No active backlogs)"
      : lowerElig.includes("6.0") || lowerElig.includes("6.5") || lowerElig.includes("60%")
        ? "Minimum 60% / 6.0+ CGPA (No active backlogs)"
        : "Varies by hiring listing - Check official portal criteria"
  );
  const applyByVal = cleanDisplayText(deadlineFallback || segments.applyby || "Rolling applications - Check closing time on official portal");

  return { courseVal, branchesVal, cgpaVal, applyByVal };
}

// Unified Student-Friendly Guidance Tips by Technical Competency
const skillTipsMap = {
  "Docker": "Learn containerization basics, Dockerfile creation, and running isolated app containers.",
  "Kubernetes": "Understand pod orchestration, services, and deployment configuration YAML files.",
  "Spring Boot": "Build RESTful microservices with Spring Data JPA, controllers, and dependency injection.",
  "REST APIs": "Implement CRUD endpoints, HTTP status codes, request validation, and JSON serialization.",
  "React": "Build reusable components and master hooks (useState, useEffect) for dynamic UIs.",
  "HTML & CSS": "Strengthen responsive Flexbox/Grid layouts, semantic HTML5, and accessible styling.",
  "JavaScript": "Practice modern ES6+ syntax, DOM events, async/await, and REST API fetching.",
  "Git & GitHub": "Practice branching, resolving merge conflicts, and collaborating via pull requests.",
  "Java": "Deepen OOP principles, Collections Framework, exception handling, and concurrency.",
  "SQL": "Master multi-table JOINs, GROUP BY aggregations, window functions, and indexing.",
  "Python": "Build data processing scripts, FastAPI endpoints, and modular object-oriented code.",
  "C++": "Strengthen STL containers, pointers/references, and memory management patterns.",
  "Data Structures & Algorithms": "Solve interview problems on Arrays, HashMaps, Two Pointers, and Binary Trees.",
  "Object-Oriented Programming": "Apply Encapsulation, Inheritance, Polymorphism, Abstraction, and SOLID design.",
  "Problem Solving": "Practice step-by-step debugging, edge-case testing, and algorithmic decomposition.",
  "Machine Learning": "Explore supervised learning pipelines, feature engineering, and model evaluation metrics."
};

function getSkillTip(skill) {
  return skillTipsMap[skill] || `Follow hands-on tutorials and build a mini-project applying ${skill} concepts.`;
}

function PasswordStrengthPills({ password }) {
  const hasLen = (password || "").trim().length >= 6;
  const hasLetters = /[a-zA-Z]/.test(password || "");
  const hasDigits = /\d/.test(password || "");
  const hasMix = hasLetters && hasDigits;

  return (
    <div className="pw-rules">
      <span
        className="pw-rule-pill"
        style={{
          background: hasLen ? "#dcfce7" : "#f1f5f9",
          color: hasLen ? "#15803d" : "#64748b",
          border: `1px solid ${hasLen ? "#86efac" : "#cbd5e1"}`
        }}
      >
        {hasLen ? "✓" : "○"} 6+ characters
      </span>
      <span
        className="pw-rule-pill"
        style={{
          background: hasMix ? "#dcfce7" : "#f1f5f9",
          color: hasMix ? "#15803d" : "#64748b",
          border: `1px solid ${hasMix ? "#86efac" : "#cbd5e1"}`
        }}
      >
        {hasMix ? "✓" : "○"} Mix of letters & numbers
      </span>
    </div>
  );
}

// =============================================================================
// CURATED LEARNING PHASES & VERIFIED CONCEPT CHECKS (INDUSTRY BENCHMARKS)
// =============================================================================
const learningPhases = [
  {
    phase: "Phase 1: Beginner Foundations",
    desc: "Core programming and database concepts to establish your interview baseline.",
    items: [
      {
        title: "Master Core Java & OOP Concepts",
        portal: "GeeksforGeeks Java",
        url: "https://www.geeksforgeeks.org/java/",
        altPortal: "Programiz Java",
        altUrl: "https://www.programiz.com/java-programming",
        desc: "Classes, Objects, Inheritance, Polymorphism, Collections Framework, and Exception Handling.",
        statusKey: "p1_java",
        questions: [
          {
            id: "p1_java_1",
            question: "In Java, which keyword is used by a class to inherit properties and methods from a superclass?",
            options: ["A. implements", "B. extends", "C. inherits", "D. super"],
            correct: "B",
            explanation: "In Java, 'extends' establishes class inheritance, whereas 'implements' is used to implement interfaces."
          },
          {
            id: "p1_java_2",
            question: "Why are Java String objects designed to be immutable?",
            options: [
              "A. So Strings cannot be passed into methods",
              "B. Because Strings avoid heap memory altogether",
              "C. For String Pool reuse, hashcode caching, and thread safety",
              "D. Because Java lacks character arrays"
            ],
            correct: "C",
            explanation: "Immutability ensures String Pool literals can be shared safely across threads and String hash codes remain constant."
          },
          {
            id: "p1_java_3",
            question: "Which OOP concept hides internal field values behind private access and exposes controlled getters/setters?",
            options: ["A. Encapsulation", "B. Recursion", "C. Multithreading", "D. Static Binding"],
            correct: "A",
            explanation: "Encapsulation bundles data and methods together while restricting direct external mutation of fields."
          },
          {
            id: "p1_java_4",
            question: "What is the key difference between == and .equals() when comparing two Java String objects?",
            options: [
              "A. Both compare only memory addresses",
              "B. == compares object references while .equals() compares character content",
              "C. .equals() ignores letter length",
              "D. == works only inside static methods"
            ],
            correct: "B",
            explanation: "The == operator tests reference equality, whereas String.equals() compares the actual characters in the two strings."
          },
          {
            id: "p1_java_5",
            question: "Which exception handling block always executes regardless of whether an exception was thrown or caught?",
            options: ["A. catch", "B. throw", "C. finally", "D. throws"],
            correct: "C",
            explanation: "The finally block executes after try/catch completes so resources like streams can be cleaned up reliably."
          },
          {
            id: "p1_java_6",
            question: "Which Java interface maps unique keys to values with average O(1) lookup time?",
            options: ["A. List", "B. Map (e.g., HashMap)", "C. Queue", "D. Stack"],
            correct: "B",
            explanation: "HashMap implements the Map interface using hashing buckets to provide O(1) average lookup by key."
          }
        ]
      },
      {
        title: "Master SQL & Relational Databases",
        portal: "SQLBolt Interactive SQL",
        url: "https://sqlbolt.com/",
        altPortal: "GeeksforGeeks SQL",
        altUrl: "https://www.geeksforgeeks.org/sql-tutorial/",
        desc: "CRUD queries, multi-table JOINs, GROUP BY, Aggregate functions, and Indexing.",
        statusKey: "p1_sql",
        questions: [
          {
            id: "p1_sql_1",
            question: "Which SQL clause is used to filter aggregated data generated by a GROUP BY query?",
            options: ["A. WHERE", "B. ORDER BY", "C. HAVING", "D. LIMIT"],
            correct: "C",
            explanation: "HAVING filters grouped rows using aggregate conditions (like COUNT(*) > 2), whereas WHERE filters rows before grouping."
          },
          {
            id: "p1_sql_2",
            question: "Which type of JOIN returns all rows from the left table and matched rows (or NULL) from the right table?",
            options: ["A. INNER JOIN", "B. LEFT JOIN", "C. CROSS JOIN", "D. NATURAL DELETE"],
            correct: "B",
            explanation: "LEFT JOIN preserves every row from the left table even when no matching row exists on the right."
          },
          {
            id: "p1_sql_3",
            question: "What does a FOREIGN KEY constraint guarantee in a relational schema?",
            options: [
              "A. Referential integrity linking child values to existing parent primary keys",
              "B. Automatic encryption of string columns",
              "C. Alphabetical sorting of every query",
              "D. Removal of primary keys"
            ],
            correct: "A",
            explanation: "Foreign keys ensure child records cannot reference nonexistent parent records."
          },
          {
            id: "p1_sql_4",
            question: "Which aggregate expression counts every row in a group including rows where a column is NULL?",
            options: ["A. SUM(*)", "B. COUNT(*)", "C. AVG(*)", "D. MAX(*)"],
            correct: "B",
            explanation: "COUNT(*) counts total rows per group regardless of NULL fields, while COUNT(column) ignores NULLs."
          },
          {
            id: "p1_sql_5",
            question: "Why are B-Tree indexes created on frequently queried SQL columns?",
            options: [
              "A. To slow down SELECT queries",
              "B. To speed up lookup and range queries by avoiding full table scans",
              "C. To delete duplicate tables automatically",
              "D. To disable transactions"
            ],
            correct: "B",
            explanation: "Indexes organize sorted lookup keys so the database locates matching rows in logarithmic time."
          },
          {
            id: "p1_sql_6",
            question: "What is the key difference between UNION and UNION ALL when combining two SELECT results?",
            options: [
              "A. UNION removes duplicate rows whereas UNION ALL retains all rows",
              "B. UNION ALL sorts columns alphabetically and deletes NULLs",
              "C. UNION works only on integer columns",
              "D. There is no difference"
            ],
            correct: "A",
            explanation: "UNION deduplicates matching rows across result sets; UNION ALL appends all rows as-is for higher throughput."
          }
        ]
      },
      {
        title: "Web Fundamentals: HTML, CSS & Modern JS",
        portal: "freeCodeCamp Web & JS",
        url: "https://www.freecodecamp.org/learn/",
        altPortal: "MDN Web Docs",
        altUrl: "https://developer.mozilla.org/en-US/docs/Learn",
        desc: "Semantic HTML5, CSS Flexbox/Grid, ES6+ JavaScript syntax and DOM manipulation.",
        statusKey: "p1_web",
        questions: [
          {
            id: "p1_web_1",
            question: "Which JavaScript array method transforms every element in an array and returns a brand-new array without mutating the original?",
            options: ["A. forEach()", "B. filter()", "C. map()", "D. push()"],
            correct: "C",
            explanation: "Array.prototype.map() applies a callback to each element and returns a new array of transformed values."
          },
          {
            id: "p1_web_2",
            question: "Why should semantic HTML elements such as <nav>, <main>, and <button> be preferred over clickable <div> elements?",
            options: [
              "A. Browsers refuse to style <div> elements",
              "B. They provide built-in accessibility, keyboard semantics, and clearer document structure",
              "C. They bypass HTTP requests",
              "D. They execute SQL queries natively"
            ],
            correct: "B",
            explanation: "Semantic tags communicate role and navigation landmarks to screen readers, search engines, and keyboard users."
          },
          {
            id: "p1_web_3",
            question: "In JavaScript, what is the difference between === and ==?",
            options: [
              "A. === checks both value and type strictly without implicit coercion",
              "B. == compares functions while === compares arrays",
              "C. === converts strings to numbers automatically",
              "D. == works only inside async functions"
            ],
            correct: "A",
            explanation: "Strict equality (===) returns false if operand types differ, avoiding unexpected JavaScript type coercion bugs."
          },
          {
            id: "p1_web_4",
            question: "Which CSS Flexbox property aligns items along the main horizontal or vertical axis?",
            options: ["A. justify-content", "B. border-collapse", "C. z-index", "D. list-style"],
            correct: "A",
            explanation: "justify-content controls distribution along the main flex axis, while align-items controls the cross axis."
          },
          {
            id: "p1_web_5",
            question: "What does async / await enable in modern JavaScript?",
            options: [
              "A. Synchronous CPU thread blocking",
              "B. Writing asynchronous Promise workflows with clean sequential control flow",
              "C. Skipping HTTP status codes",
              "D. Encrypting DOM nodes automatically"
            ],
            correct: "B",
            explanation: "await suspends execution inside an async function until a Promise resolves or rejects, improving readability over nested .then() chains."
          },
          {
            id: "p1_web_6",
            question: "Which HTTP header specifies that an API request body contains JSON data?",
            options: ["A. Accept-Language: en", "B. Content-Type: application/json", "C. X-Frame: deny", "D. Cache-Control: json"],
            correct: "B",
            explanation: "Content-Type: application/json tells servers and clients how to parse the HTTP payload."
          }
        ]
      }
    ]
  },
  {
    phase: "Phase 2: Intermediate Frameworks & APIs",
    desc: "Real-world web application frameworks to bridge critical industry gaps.",
    items: [
      {
        title: "Building REST APIs with Java & Spring Boot",
        portal: "GeeksforGeeks Spring Boot",
        url: "https://www.geeksforgeeks.org/spring-boot/",
        altPortal: "Spring.io Guides",
        altUrl: "https://spring.io/guides/gs/rest-service/",
        desc: "Dependency Injection, Controllers, Spring Data JPA, and secure JSON APIs.",
        statusKey: "p2_spring",
        questions: [
          {
            id: "p2_spring_1",
            question: "In Spring Boot, which annotation combines @Controller and @ResponseBody to return JSON data directly in HTTP response bodies?",
            options: ["A. @Service", "B. @RestController", "C. @Repository", "D. @Component"],
            correct: "B",
            explanation: "@RestController automatically serializes controller return values into HTTP JSON responses."
          },
          {
            id: "p2_spring_2",
            question: "Why is constructor injection preferred over field @Autowired in Spring Boot services?",
            options: [
              "A. It prevents Spring Boot from starting",
              "B. It enables immutable final dependencies and clean unit testing without loading a container",
              "C. It automatically opens database connections",
              "D. It converts GET endpoints to POST"
            ],
            correct: "B",
            explanation: "Constructor injection guarantees required dependencies at initialization and lets unit tests pass mocks directly."
          },
          {
            id: "p2_spring_3",
            question: "Which Spring MVC annotation extracts dynamic values from a URL path like /api/students/{id}?",
            options: ["A. @RequestBody", "B. @PathVariable", "C. @ResponseStatus", "D. @Scheduled"],
            correct: "B",
            explanation: "@PathVariable binds URI path segments, whereas @RequestBody deserializes the JSON request body."
          },
          {
            id: "p2_spring_4",
            question: "Which Spring Data interface provides built-in CRUD operations plus pagination and sorting for JPA entities?",
            options: ["A. JpaRepository", "B. RestTemplate", "C. ObjectMapper", "D. FilterChain"],
            correct: "A",
            explanation: "Extending JpaRepository generates database CRUD, paging, and derived query implementations automatically."
          },
          {
            id: "p2_spring_5",
            question: "Which HTTP status code is standard when a POST endpoint successfully creates a new resource?",
            options: ["A. 201 Created", "B. 404 Not Found", "C. 500 Internal Server Error", "D. 304 Not Modified"],
            correct: "A",
            explanation: "201 Created communicates successful creation of a new resource on the server."
          },
          {
            id: "p2_spring_6",
            question: "Which Spring Boot annotation centralizes error handling across all REST controllers?",
            options: ["A. @Bean", "B. @RestControllerAdvice", "C. @Transactional", "D. @CrossOrigin"],
            correct: "B",
            explanation: "@RestControllerAdvice combined with @ExceptionHandler converts thrown exceptions into uniform JSON API errors."
          }
        ]
      },
      {
        title: "Front-End Development with React",
        portal: "React.dev Interactive Learn",
        url: "https://react.dev/learn",
        altPortal: "freeCodeCamp Front-End",
        altUrl: "https://www.freecodecamp.org/learn/",
        desc: "JSX, Components, useState & useEffect Hooks, props, and REST API consumption.",
        statusKey: "p2_react",
        questions: [
          {
            id: "p2_react_1",
            question: "Which React Hook is primarily used to perform side effects like fetching data from an API or setting up subscriptions?",
            options: ["A. useState", "B. useContext", "C. useEffect", "D. useId"],
            correct: "C",
            explanation: "useEffect runs side effects after React commits renders, making it standard for API calls and subscriptions."
          },
          {
            id: "p2_react_2",
            question: "Why should rendered list elements in React include a unique, stable key prop?",
            options: [
              "A. To set font size automatically",
              "B. So React reconciliation can accurately match, insert, or reorder items across renders",
              "C. To bypass browser CORS policies",
              "D. To store component props in PostgreSQL"
            ],
            correct: "B",
            explanation: "Stable keys prevent unintended state reuse and let React update only changed list items efficiently."
          },
          {
            id: "p2_react_3",
            question: "When passing an empty dependency array [] to useEffect(fn, []), when does the effect callback run?",
            options: [
              "A. After every single keystroke",
              "B. Once after initial component mount (with cleanup on unmount)",
              "C. Never",
              "D. Only when props are mutated directly"
            ],
            correct: "B",
            explanation: "An empty dependency array tells React the effect depends on nothing across re-renders, so it runs once on mount."
          },
          {
            id: "p2_react_4",
            question: "How should React state arrays or objects be updated cleanly when calling a state setter?",
            options: [
              "A. Push into the existing array and pass the same reference",
              "B. Return a new immutable copy (e.g., [...prev, newItem]) so React detects the state change",
              "C. Modify document.body.innerHTML directly",
              "D. Clear localStorage before setting state"
            ],
            correct: "B",
            explanation: "React compares state references with Object.is; creating a new copy guarantees re-render detection."
          },
          {
            id: "p2_react_5",
            question: "What does useState return when called inside a functional React component?",
            options: [
              "A. A tuple of [currentStateValue, setterFunction]",
              "B. A Promise resolving to HTML",
              "C. A database entity manager",
              "D. A CSS stylesheet URL"
            ],
            correct: "A",
            explanation: "useState returns a pair containing the current snapshot value and a setter function that triggers re-render."
          },
          {
            id: "p2_react_6",
            question: "Why would two sibling React components lift shared state up to their nearest common parent?",
            options: [
              "A. To share synchronized state cleanly via props without duplicate sources of truth",
              "B. To disable child component rendering",
              "C. To remove all event handlers",
              "D. To compile Java bytecode"
            ],
            correct: "A",
            explanation: "Lifting state keeps siblings synchronized through a single source of truth managed by the common ancestor."
          }
        ]
      },
      {
        title: "Version Control with Git & GitHub",
        portal: "Learn Git Branching",
        url: "https://learngitbranching.js.org/",
        altPortal: "GitHub Skills Labs",
        altUrl: "https://skills.github.com/",
        desc: "Cloning, branching, commits, pull requests, and collaborative code reviews.",
        statusKey: "p2_git",
        questions: [
          {
            id: "p2_git_1",
            question: "Which Git command records staged changes to the repository history with an explanatory message?",
            options: ["A. git add .", "B. git commit -m \"message\"", "C. git push origin main", "D. git status"],
            correct: "B",
            explanation: "git commit creates a snapshot commit in local history from currently staged files."
          },
          {
            id: "p2_git_2",
            question: "Which command creates a new local feature branch and switches your working directory to it?",
            options: ["A. git checkout -b feature-auth", "B. git rm -f main", "C. git log --oneline", "D. git init"],
            correct: "A",
            explanation: "git checkout -b (or git switch -c) creates and immediately checks out a new branch."
          },
          {
            id: "p2_git_3",
            question: "What is the key difference between git fetch and git pull?",
            options: [
              "A. git fetch downloads remote commits without merging them into your active branch; git pull fetches and integrates",
              "B. git pull deletes untracked files automatically",
              "C. git fetch pushes local commits to GitHub",
              "D. They perform identical operations"
            ],
            correct: "A",
            explanation: "git fetch updates remote-tracking references safely before you inspect or merge changes."
          },
          {
            id: "p2_git_4",
            question: "Which command stages modified files for the next commit without creating a commit yet?",
            options: ["A. git add <file>", "B. git merge main", "C. git tag v1", "D. git remote -v"],
            correct: "A",
            explanation: "git add places file changes into the Git staging area (index) ready to be committed."
          },
          {
            id: "p2_git_5",
            question: "In collaborative GitHub workflows, what is the primary purpose of a Pull Request (PR)?",
            options: [
              "A. To bypass automated tests",
              "B. To propose branch changes for teammate code review and CI verification before merging",
              "C. To format hard drives remotely",
              "D. To erase repository commit history"
            ],
            correct: "B",
            explanation: "Pull requests provide structured diffs, review discussions, and automated checks prior to merging into main."
          },
          {
            id: "p2_git_6",
            question: "What should a .gitignore file typically include in a Java / Node.js project?",
            options: [
              "A. Source code .java and .jsx files",
              "B. Build artifacts, dependency caches (node_modules/, target/), and local .env secrets",
              "C. README documentation",
              "D. Database schema documentation"
            ],
            correct: "B",
            explanation: ".gitignore excludes generated binaries, dependency caches, and sensitive environment credentials from Git tracking."
          }
        ]
      }
    ]
  },
  {
    phase: "Phase 3: Industry Deployment & Containerization",
    desc: "Modern containerization and technical interview problem solving.",
    items: [
      {
        title: "Containerization with Docker",
        portal: "GeeksforGeeks Docker",
        url: "https://www.geeksforgeeks.org/docker-tutorial/",
        altPortal: "Docker 101 Tutorial",
        altUrl: "https://www.docker.com/101-tutorial/",
        desc: "Container concepts, writing Dockerfiles, image building, and container execution.",
        statusKey: "p3_docker",
        questions: [
          {
            id: "p3_docker_1",
            question: "In a Dockerfile, which instruction specifies the base container image upon which the environment is built?",
            options: ["A. RUN", "B. ENTRYPOINT", "C. FROM", "D. WORKDIR"],
            correct: "C",
            explanation: "FROM initializes a new build stage from a parent base image such as eclipse-temurin:17-jdk."
          },
          {
            id: "p3_docker_2",
            question: "What is the key difference between a Docker Image and a Docker Container?",
            options: [
              "A. An Image is a read-only packaged blueprint; a Container is a live runnable instance of that image",
              "B. Containers cannot run backend servers",
              "C. Images store live database rows only while running",
              "D. Both terms refer only to virtual machine ISOs"
            ],
            correct: "A",
            explanation: "Multiple isolated containers can be started from one immutable Docker image template."
          },
          {
            id: "p3_docker_3",
            question: "Which command flag maps host port 8080 to container port 8080 when running docker run?",
            options: ["A. -p 8080:8080", "B. -v 8080", "C. --rm 8080", "D. --build 8080"],
            correct: "A",
            explanation: "-p <hostPort>:<containerPort> publishes container network ports to the host machine."
          },
          {
            id: "p3_docker_4",
            question: "Why are Docker Volumes used when running database containers such as PostgreSQL?",
            options: [
              "A. To persist database data safely across container restarts and removals",
              "B. To compress CSS bundles",
              "C. To reduce container CPU core count",
              "D. To turn off port networking"
            ],
            correct: "A",
            explanation: "Named volumes decouple persistent storage lifecycle from ephemeral container writable layers."
          },
          {
            id: "p3_docker_5",
            question: "What does Docker Compose (docker-compose.yml) simplify for full-stack applications?",
            options: [
              "A. Defining and running interconnected multi-container services (frontend, API, DB) declaratively",
              "B. Compiling C++ desktop installers",
              "C. Replacing version control entirely",
              "D. Converting SQL tables into PNG images"
            ],
            correct: "A",
            explanation: "Docker Compose orchestrates service dependencies, networks, and environment variables with one command."
          },
          {
            id: "p3_docker_6",
            question: "Which Dockerfile instruction executes shell commands (like installing packages) while building an image layer?",
            options: ["A. RUN", "B. ENV", "C. COPY", "D. LABEL"],
            correct: "A",
            explanation: "RUN executes build-time commands and commits the result into an image layer, whereas CMD sets default startup execution."
          }
        ]
      },
      {
        title: "Data Structures & Interview Problem Solving",
        portal: "Striver's A2Z DSA (takeUforward)",
        url: "https://takeuforward.org/strivers-a2z-dsa-course/strivers-a2z-dsa-course-sheet-2/",
        altPortal: "NeetCode Practice",
        altUrl: "https://neetcode.io/practice",
        desc: "Arrays, HashMaps, Two Pointers, Trees, and common interview coding patterns.",
        statusKey: "p3_dsa",
        questions: [
          {
            id: "p3_dsa_1",
            question: "What is the average time complexity for searching an element in a balanced Binary Search Tree (BST)?",
            options: ["A. O(1)", "B. O(n)", "C. O(log n)", "D. O(n^2)"],
            correct: "C",
            explanation: "Each node comparison discards half of the remaining subtree, yielding O(log n) search time."
          },
          {
            id: "p3_dsa_2",
            question: "Which data structure achieves O(1) average lookup time to find pair complements in problems like Two Sum?",
            options: ["A. HashMap / HashSet", "B. Singly Linked List", "C. Binary Tree Preorder", "D. Bubble Sort"],
            correct: "A",
            explanation: "Hashing stores visited values by key so complement lookups take O(1) average time instead of nested O(n^2) loops."
          },
          {
            id: "p3_dsa_3",
            question: "Which traversal algorithm uses a FIFO Queue to explore nodes level by level for shortest unweighted graph paths?",
            options: ["A. Breadth-First Search (BFS)", "B. Binary Search", "C. Quicksort", "D. Topological Stack"],
            correct: "A",
            explanation: "BFS processes vertices in order of distance using a Queue, guaranteeing shortest paths in unweighted graphs."
          },
          {
            id: "p3_dsa_4",
            question: "Which problem-solving pattern uses left and right indices on a sorted array to find target sums in O(n) time and O(1) space?",
            options: ["A. Two Pointers", "B. Depth-First Recursion", "C. Matrix Exponentiation", "D. Trie Suffix Tree"],
            correct: "A",
            explanation: "Moving inward from opposite ends of a sorted array eliminates pairs systematically in one linear pass."
          },
          {
            id: "p3_dsa_5",
            question: "Which data structure follows Last-In, First-Out (LIFO) semantics and is ideal for matching balanced parentheses?",
            options: ["A. Stack", "B. Queue", "C. Min-Heap", "D. Hash Table"],
            correct: "A",
            explanation: "Pushing opening brackets onto a stack and popping when matching closing brackets validates nesting cleanly in O(n)."
          },
          {
            id: "p3_dsa_6",
            question: "What requirement must an array satisfy before Binary Search can locate a target value correctly in O(log n) time?",
            options: [
              "A. Elements must be sorted in monotonic order",
              "B. Every number must be positive",
              "C. The array length must be prime",
              "D. Elements must contain duplicates"
            ],
            correct: "A",
            explanation: "Binary Search relies on sorted order to discard half of the search range at every midpoint comparison."
          }
        ]
      }
    ]
  }
];

const recommendedJobsList = [
  {
    id: 1,
    role: "Virtual Tech Internship (Java / Python / Full Stack)",
    company: "Infosys Springboard",
    location: "Pan India | Online / Remote",
    match: 88,
    type: "Internship",
    skills: ["Java", "Spring Boot", "SQL", "REST APIs"],
    eligibility: "Courses: B.E. / B.Tech, BCA, MCA & College Students | Branches: CSE, IT & Technology Streams | CGPA: No fixed CGPA cutoff - Complete required Springboard learning paths | ApplyBy: Cohort-based rolling batches - Check closing date on official portal",
    recruiterEmail: "Springboard-Support@infosys.com",
    url: "https://infyspringboard.onwingspan.com/",
    desc: "Online virtual project internship program on Infosys Springboard for college students."
  },
  {
    id: 2,
    role: "Member Technical Staff (Software Developer)",
    company: "Zoho Corporation Careers",
    location: "Chennai, Tenkasi, Madurai & Bengaluru | Hybrid / On-Site",
    match: 82,
    type: "Full-time",
    skills: ["Java", "SQL", "Problem Solving", "REST APIs"],
    eligibility: "Courses: B.E. / B.Tech, MCA, M.E. / M.Tech & M.Sc | Branches: All Engineering Branches Eligible | CGPA: Skill-first off-campus drives (~60% / 6.5 CGPA on select campus drives; zero active backlogs at joining) | ApplyBy: Rolling off-campus & campus drives - Check official portal",
    recruiterEmail: "",
    url: "https://www.zoho.com/careers/",
    desc: "Direct university & fresher engineering hiring across Zoho India campuses."
  },
  {
    id: 3,
    role: "Full Stack Web Developer Intern",
    company: "Internshala Student Opportunities",
    location: "Bengaluru, Delhi NCR, Mumbai & Pan India | Remote / Hybrid / On-Site",
    match: 78,
    type: "Internship",
    skills: ["React", "JavaScript", "HTML/CSS", "REST APIs"],
    eligibility: "Courses: College Students & Recent Graduates (B.E./B.Tech, BCA, MCA) | Branches: CSE, ISE, IT & Open to Skilled Applicants | CGPA: Employer-specific - Evaluates web portfolio & skills | ApplyBy: Rolling deadlines - Check closing date on each listing",
    recruiterEmail: "",
    url: "https://internshala.com/internships/software-development-internship",
    desc: "Remote, hybrid, and in-office software development internships across India."
  },
  {
    id: 4,
    role: "Graduate Software & Tech Opportunities",
    company: "Unstop Hiring & Campus Challenges",
    location: "Pan India (Bengaluru, Hyderabad, Pune) | Online / Remote / Hybrid",
    match: 74,
    type: "Full-time",
    skills: ["Java", "Python", "Cloud", "Docker"],
    eligibility: "Courses: B.E. / B.Tech, M.Tech & MCA Students / Graduates | Branches: CSE, IT, ECE & Eligible Streams (varies by drive) | CGPA: Varies by hiring employer - Check exact cutoff per listing | ApplyBy: Rolling drives & online challenges - Check closing time per listing",
    recruiterEmail: "support@unstop.com",
    url: "https://unstop.com/jobs",
    desc: "National student hiring challenges, online assessments, and fresher drives."
  },
  {
    id: 5,
    role: "GitHub Student Developer Pack & Campus Programs",
    company: "GitHub Education",
    location: "Global / Pan India | Online / Remote",
    match: 85,
    type: "Student Program",
    skills: ["Git", "GitHub", "Open Source", "Java", "Web"],
    eligibility: "Courses: Enrolled Degree, Diploma & University Students (Age 13+) | Branches: CS, IT, Engineering & All Student Developers | CGPA: No CGPA requirement - Valid institutional email or student ID needed | ApplyBy: Open year-round for verified enrolled students",
    recruiterEmail: "",
    url: "https://education.github.com/pack",
    desc: "Official online student developer program and tooling pack for verified students."
  }
];

export default function App() {
  // ---------------------------------------------------------------------------
  // 1. AUTHENTICATION STATE (WITH LOCALSTORAGE PERSISTENCE)
  // ---------------------------------------------------------------------------
  const [student, setStudent] = useState(() => {
    try {
      const saved = localStorage.getItem("skillverge_student");
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      return null;
    }
  });
  const [savedToast, setSavedToast] = useState(false);
  const [authMode, setAuthModeState] = useState("register"); // 'login', 'register', 'forgot'
  function setAuthMode(nextMode) {
    setAuthModeState((prev) => {
      if (prev === nextMode) return prev;
      try {
        window.history.pushState({ skillvergeAuthMode: nextMode }, "", `#${nextMode}`);
      } catch (e) {}
      return nextMode;
    });
  }
  const [showPassword, setShowPassword] = useState(false);
  const [authForm, setAuthForm] = useState({
    fullName: "",
    collegeUsn: "",
    email: "",
    branch: "",
    password: "",
    confirmPassword: ""
  });
  const [resetStep, setResetStep] = useState(1);
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authSuccess, setAuthSuccess] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  // ---------------------------------------------------------------------------
  // 2. NAVIGATION & GENERAL STATE (WITH BROWSER BACK ARROW SUPPORT)
  // ---------------------------------------------------------------------------
  const [page, setPageState] = useState("Dashboard");
  const pageHistoryRef = React.useRef(["Dashboard"]);
  const skipNextPopRef = React.useRef(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [skills, setSkills] = useState([]);

  function setPage(nextPage, replaceTop = false) {
    setPageState((prev) => {
      if (prev === nextPage) return prev;
      if (replaceTop) {
        pageHistoryRef.current = [nextPage];
        try {
          window.history.replaceState({ skillvergePage: nextPage, depth: 0 }, "", `#${nextPage.toLowerCase()}`);
        } catch (e) {}
      } else {
        pageHistoryRef.current = [...pageHistoryRef.current, nextPage];
        try {
          window.history.pushState(
            { skillvergePage: nextPage, depth: pageHistoryRef.current.length - 1 },
            "",
            `#${nextPage.toLowerCase()}`
          );
        } catch (e) {}
      }
      return nextPage;
    });
  }

  function handleBackNavigation() {
    if (page === "Assessment" && quizStarted && !quizResult) {
      setQuizStarted(false);
      setQuizResult(null);
      if (window.history.state && window.history.state.quizActive) {
        skipNextPopRef.current = true;
        try { window.history.back(); } catch (e) {}
      }
      return;
    }
    if (pageHistoryRef.current.length > 1) {
      const nextStack = pageHistoryRef.current.slice(0, -1);
      const prevPage = nextStack[nextStack.length - 1] || "Dashboard";
      pageHistoryRef.current = nextStack;
      setPageState(prevPage);
      setMobileOpen(false);
      if (window.history.state && Number(window.history.state.depth) > 0) {
        skipNextPopRef.current = true;
        try { window.history.back(); } catch (e) {}
      }
      return;
    }
    setPage("Dashboard", true);
  }

  function getBackLabel() {
    if (page === "Assessment" && quizStarted && !quizResult) {
      return "← Back to Quiz Topics";
    }
    const stack = pageHistoryRef.current;
    if (stack.length > 1) {
      const prevId = stack[stack.length - 2];
      const navMatch = navItems.find((n) => n.id === prevId);
      return `← Back to ${navMatch ? navMatch.label : "Overview"}`;
    }
    return "← Back to Overview";
  }

  // ---------------------------------------------------------------------------
  // 3. RESUME & JD ANALYSIS STATE (DUAL-MODE)
  // ---------------------------------------------------------------------------
  const [resumeMode, setResumeMode] = useState("upload"); // 'upload' or 'text'
  const [resumeFile, setResumeFile] = useState(null);
  const [savedResumeName, setSavedResumeName] = useState("");
  const [resumeText, setResumeText] = useState("");
  const [jdMode, setJdMode] = useState("text"); // 'upload' or 'text'
  const [jdFile, setJdFile] = useState(null);
  const [jdText, setJdText] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [analyzingBoth, setAnalyzingBoth] = useState(false);
  const [gapAnalysis, setGapAnalysis] = useState(null);
  const [resumeSkillsExtracted, setResumeSkillsExtracted] = useState([]);
  const [dashTab, setDashTab] = useState("gapAnalyzer"); // 'gapAnalyzer' or 'roadmap'

  // ---------------------------------------------------------------------------
  // 4. ASSESSMENT STATE (WITH DIFFICULTY & WRONG ANSWER BREAKDOWN)
  // ---------------------------------------------------------------------------
  const [assessments, setAssessments] = useState([]);
  const [selectedAssessmentId, setSelectedAssessmentId] = useState(1);
  const [difficulty, setDifficulty] = useState("All"); // 'All', 'Beginner', 'Intermediate', 'Advanced'
  const [questions, setQuestions] = useState([]);
  const [quizStarted, setQuizStarted] = useState(false);
  const [currentQIdx, setCurrentQIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [quizResult, setQuizResult] = useState(null);
  const [submittingQuiz, setSubmittingQuiz] = useState(false);

  // ---------------------------------------------------------------------------
  // 5. JOBS & LEARNING ROADMAP STATE
  // ---------------------------------------------------------------------------
  const [jobs, setJobs] = useState([]);
  const [jobSearch, setJobSearch] = useState("");
  const [jobFilterType, setJobFilterType] = useState("All");
  const [jobFilterLocation, setJobFilterLocation] = useState("All");
  const [jobFilterWorkMode, setJobFilterWorkMode] = useState("All");
  const [roadmap, setRoadmap] = useState([]);
  const [topicStatus, setTopicStatus] = useState(() => {
    try {
      const savedUser = localStorage.getItem("skillverge_student");
      if (savedUser) {
        const parsed = JSON.parse(savedUser);
        const sId = parsed.studentId || parsed.id;
        if (sId) {
          const saved = localStorage.getItem(`skillverge_topic_status_${sId}`);
          return saved ? JSON.parse(saved) : {};
        }
      }
      return {};
    } catch (e) {
      return {};
    }
  });
  const [hasPersistedActivity, setHasPersistedActivity] = useState(() => {
    try {
      const savedUser = localStorage.getItem("skillverge_student");
      if (savedUser) {
        const parsed = JSON.parse(savedUser);
        const sId = parsed.studentId || parsed.id;
        if (sId) {
          return localStorage.getItem(`skillverge_activity_${sId}`) === "true";
        }
      }
      return false;
    } catch (e) {
      return false;
    }
  });
  const [hasPersistedResume, setHasPersistedResume] = useState(() => {
    try {
      const savedUser = localStorage.getItem("skillverge_student");
      if (savedUser) {
        const parsed = JSON.parse(savedUser);
        const sId = parsed.studentId || parsed.id;
        if (sId) {
          return localStorage.getItem(`skillverge_resume_uploaded_${sId}`) === "true";
        }
      }
      return false;
    } catch (e) {
      return false;
    }
  });
  const [uploadingResume, setUploadingResume] = useState(false);
  const [analysisError, setAnalysisError] = useState("");
  const [activePracticeModule, setActivePracticeModule] = useState(null);
  const [practiceQuestions, setPracticeQuestions] = useState([]);
  const [practiceAnswers, setPracticeAnswers] = useState({});
  const [practiceFeedback, setPracticeFeedback] = useState(null);
  const [jobsLastUpdated, setJobsLastUpdated] = useState(() =>
    new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
  );
  const [refreshingJobs, setRefreshingJobs] = useState(false);
  const [copiedEmailKey, setCopiedEmailKey] = useState(null);

  async function handleCopyEmail(key, email) {
    const cleanEmail = String(email || "careers@skillverge.io").trim();
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(cleanEmail);
      } else {
        throw new Error("Clipboard unavailable");
      }
    } catch {
      const helper = document.createElement("textarea");
      helper.value = cleanEmail;
      helper.setAttribute("readonly", "");
      helper.style.position = "fixed";
      helper.style.opacity = "0";
      document.body.appendChild(helper);
      helper.select();
      document.execCommand("copy");
      document.body.removeChild(helper);
    }
    setCopiedEmailKey(key);
    setTimeout(() => {
      setCopiedEmailKey((prev) => (prev === key ? null : prev));
    }, 2000);
  }

  async function refreshCurrentJobs(sIdOverride = null, roleOverride = null, locOverride = null) {
    const activeSid = sIdOverride || student?.studentId || student?.id;
    if (!activeSid) return;
    setRefreshingJobs(true);
    try {
      const roleVal = roleOverride !== null ? roleOverride : (profileForm.targetRole || student?.targetRole || gapAnalysis?.jobTitle || "");
      const locVal = locOverride !== null ? locOverride : (profileForm.preferredLocation || student?.preferredLocation || "");
      const jb = await api.fetchJobRecommendations(activeSid, roleVal, locVal);
      if (Array.isArray(jb)) {
        setJobs(jb);
        setJobsLastUpdated(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
      }
    } catch (e) {
    } finally {
      setRefreshingJobs(false);
    }
  }

  // ---------------------------------------------------------------------------
  // 5.5 STUDENT PROFILE STATE
  // ---------------------------------------------------------------------------
  const [profileForm, setProfileForm] = useState({
    fullName: "",
    branch: "",
    targetRole: "",
    preferredLocation: "",
    careerInterests: ""
  });
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState("");
  const [profileError, setProfileError] = useState("");

  useEffect(() => {
    try {
      window.history.replaceState({ skillvergePage: "Dashboard", skillvergeAuthMode: "register", depth: 0 }, "", "#dashboard");
    } catch (e) {}

    function onPopState(e) {
      if (skipNextPopRef.current) {
        skipNextPopRef.current = false;
        return;
      }
      const st = e.state;
      if (!st) return;
      if (st.skillvergeAuthMode) {
        setAuthModeState(st.skillvergeAuthMode);
      }
      if (st.skillvergePage) {
        if (st.skillvergePage === "Assessment" && !st.quizActive) {
          setQuizStarted(false);
        }
        const target = st.skillvergePage;
        const idx = pageHistoryRef.current.lastIndexOf(target);
        if (idx >= 0) {
          pageHistoryRef.current = pageHistoryRef.current.slice(0, idx + 1);
        } else {
          pageHistoryRef.current = [...pageHistoryRef.current, target];
        }
        setPageState(target);
        setMobileOpen(false);
      }
    }

    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (page === "Jobs" && student && hasUploadedResume) {
      refreshCurrentJobs();
    }
  }, [page]);

  // ---------------------------------------------------------------------------
  // 6. INITIAL DATA LOAD
  // ---------------------------------------------------------------------------
  useEffect(() => {
    if (student) {
      const sId = student.studentId || student.id;
      let extras = {};
      try {
        localStorage.setItem("skillverge_student", JSON.stringify(student));
        const savedExtras = localStorage.getItem(`skillverge_profile_extras_${sId}`);
        if (savedExtras) extras = JSON.parse(savedExtras);
      } catch (e) {}
      setProfileForm({
        fullName: student.fullName || "",
        branch: student.branch || "",
        targetRole: extras.targetRole || student.targetRole || "",
        preferredLocation: extras.preferredLocation || student.preferredLocation || "",
        careerInterests: extras.careerInterests || student.careerInterests || ""
      });
      loadStudentData(sId);
    } else {
      try {
        localStorage.removeItem("skillverge_student");
      } catch (e) {}
    }
  }, [student]);

  function markStudentActivity(studentId) {
    setHasPersistedActivity(true);
    try {
      if (studentId) localStorage.setItem(`skillverge_activity_${studentId}`, "true");
    } catch (e) {}
  }

  function markResumeUploaded(studentId, fileName) {
    setHasPersistedResume(true);
    if (fileName) setSavedResumeName(fileName);
    try {
      if (studentId) {
        localStorage.setItem(`skillverge_resume_uploaded_${studentId}`, "true");
        if (fileName) localStorage.setItem(`skillverge_resume_name_${studentId}`, fileName);
      }
    } catch (e) {}
  }

  async function loadStudentData(studentId, initQuestions = true) {
    try {
      let rolePref = profileForm.targetRole || student?.targetRole || "";
      let locPref = profileForm.preferredLocation || student?.preferredLocation || "";
      try {
        const rawExtras = localStorage.getItem(`skillverge_profile_extras_${studentId}`);
        if (rawExtras) {
          const parsedExtras = JSON.parse(rawExtras);
          if (!rolePref && parsedExtras.targetRole) rolePref = parsedExtras.targetRole;
          if (!locPref && parsedExtras.preferredLocation) locPref = parsedExtras.preferredLocation;
        }
      } catch (e) {}
      const [sk, assess, jb, rd, latestGap] = await Promise.all([
        api.fetchStudentSkills(studentId),
        api.fetchAssessments(),
        api.fetchJobRecommendations(studentId, rolePref, locPref),
        api.fetchLearningRoadmap(studentId),
        api.fetchLatestGapAnalysis(studentId)
      ]);
      const hasServerResume = Boolean(
        latestGap ||
        (sk || []).some(s => Boolean(s.isResumeClaimed)) ||
        localStorage.getItem(`skillverge_resume_uploaded_${studentId}`) === "true"
      );
      setSkills(sk || []);
      setAssessments(assess || []);
      setJobs(hasServerResume ? (jb || []) : []);
      setJobsLastUpdated(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
      setRoadmap(rd || []);
      if (latestGap) {
        setGapAnalysis(latestGap);
        try { localStorage.setItem(`skillverge_gap_analysis_${studentId}`, JSON.stringify(latestGap)); } catch (e) {}
      }
      if (initQuestions) {
        loadRotatingQuizBatch(selectedAssessmentId || 1, difficulty === "All" ? "Beginner" : difficulty, studentId, false);
      }

      // Restore verified topic status & activity strictly for THIS student ID
      try {
        const savedStatus = localStorage.getItem(`skillverge_topic_status_${studentId}`);
        setTopicStatus(savedStatus ? JSON.parse(savedStatus) : {});
        const savedActivity = localStorage.getItem(`skillverge_activity_${studentId}`) === "true";
        setHasPersistedActivity(savedActivity);
        const savedResume = localStorage.getItem(`skillverge_resume_uploaded_${studentId}`) === "true";
        setHasPersistedResume(savedResume);
        const storedFileName = localStorage.getItem(`skillverge_resume_name_${studentId}`) || "";
        if (storedFileName) setSavedResumeName(storedFileName);
        if (!latestGap) {
          const savedGap = localStorage.getItem(`skillverge_gap_analysis_${studentId}`);
          if (savedGap) setGapAnalysis(JSON.parse(savedGap));
        }
      } catch (e) {
        setTopicStatus({});
        setHasPersistedActivity(false);
        setHasPersistedResume(false);
        setSavedResumeName("");
      }
    } catch (err) {
      console.error("Error loading student data:", err);
    }
  }

  // ---------------------------------------------------------------------------
  // 7. AUTH HANDLERS
  // ---------------------------------------------------------------------------
  async function handleRegister(e) {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError("");
    setAuthSuccess("");

    // 1. Validate Name (first name or full name, anything taken)
    const name = authForm.fullName ? authForm.fullName.trim() : "";
    if (!name) {
      setAuthError("Please enter your name.");
      setAuthLoading(false);
      return;
    }

    // 2. Validate Email (proper email format)
    const email = authForm.email ? authForm.email.trim() : "";
    const emailPattern = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/;
    if (!email || !emailPattern.test(email)) {
      setAuthError("Please enter a proper email address (e.g. student@example.com).");
      setAuthLoading(false);
      return;
    }

    // 3. Validate Password (min 6 characters, mix of numbers and characters)
    const password = authForm.password ? authForm.password : "";
    if (!isValidPassword(password)) {
      setAuthError("Password must be at least 6 characters and contain a mix of numbers and characters (e.g. Skill2026).");
      setAuthLoading(false);
      return;
    }

    try {
      const generatedUsn = "SV" + Math.floor(100000 + Math.random() * 900000);
      const payload = {
        fullName: name,
        collegeUsn: generatedUsn,
        email: email.toLowerCase(),
        password: password,
        branch: ""
      };
      const res = await api.registerStudent(payload);
      // Freshly registered user starts cleanly with no prior activity or demonstrated skills
      setSkills([]);
      setJobs([]);
      setRoadmap([]);
      setTopicStatus({});
      setHasPersistedActivity(false);
      setHasPersistedResume(false);
      setSavedResumeName("");
      setQuizResult(null);
      setGapAnalysis(null);
      setResumeFile(null);
      setResumeText("");
      setJdText("");
      setResumeSkillsExtracted([]);
      setQuizStarted(false);
      setAnswers({});
      setStudent(res);
      setPage("Dashboard");
    } catch (err) {
      setAuthError(err.message || "Registration failed. Try logging in.");
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleLogin(e) {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError("");
    setAuthSuccess("");

    try {
      const identifier = authForm.email ? authForm.email.trim() : authForm.collegeUsn;
      const res = await api.loginStudent(identifier, authForm.password);
      setStudent(res);
      setPage("Dashboard");
    } catch (err) {
      setAuthError(err.message || "Invalid credentials.");
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleForgotPassword(e) {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError("");
    setAuthSuccess("");
    try {
      const identifier = authForm.email ? authForm.email.trim() : authForm.collegeUsn ? authForm.collegeUsn.trim() : "";
      if (!identifier) {
        setAuthError("Please enter your Student ID / USN or Email.");
        setAuthLoading(false);
        return;
      }
      const res = await api.requestPasswordReset(identifier);
      setResetStep(2);
      setAuthSuccess("Account verified! Enter your new password below.");
    } catch (err) {
      setAuthError(err.message || "Account not found. Please verify your USN or Email.");
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleExecuteReset(e) {
    e.preventDefault();
    if (!isValidPassword(newPassword)) {
      setAuthError("New password must be at least 6 characters and contain a mix of numbers and characters (e.g. Skill2026).");
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setAuthError("New passwords do not match.");
      return;
    }
    setAuthLoading(true);
    setAuthError("");
    try {
      const identifier = authForm.email ? authForm.email.trim() : authForm.collegeUsn ? authForm.collegeUsn.trim() : "";
      await api.resetPassword(authForm.collegeUsn, identifier, newPassword);
      setAuthSuccess("Password has been reset successfully! You can now log in.");
      setAuthMode("login");
      setResetStep(1);
      setNewPassword("");
      setConfirmNewPassword("");
      setAuthForm(prev => ({ ...prev, password: "", confirmPassword: "" }));
    } catch (err) {
      setAuthError(err.message || "Failed to reset password.");
    } finally {
      setAuthLoading(false);
    }
  }

  function handleLogout() {
    setStudent(null);
    try {
      localStorage.removeItem("skillverge_student");
    } catch (e) {}
    setSkills([]);
    setJobs([]);
    setJobFilterType("All");
    setJobFilterLocation("All");
    setJobFilterWorkMode("All");
    setRoadmap([]);
    setTopicStatus({});
    setHasPersistedActivity(false);
    setHasPersistedResume(false);
    setSavedResumeName("");
    setGapAnalysis(null);
    setResumeFile(null);
    setResumeText("");
    setJdFile(null);
    setJdText("");
    setResumeSkillsExtracted([]);
    setAnalysisError("");
    setQuizStarted(false);
    setAnswers({});
    setQuizResult(null);
    setActivePracticeModule(null);
    setPage("Dashboard");
    setAuthMode("register");
    setAuthForm({
      fullName: "",
      collegeUsn: "",
      email: "",
      branch: "",
      password: "",
      confirmPassword: ""
    });
    setAuthError("");
    setAuthSuccess("");
  }

  // ---------------------------------------------------------------------------
  // 8. DUAL-MODE RESUME & JD ANALYSIS HANDLER
  // ---------------------------------------------------------------------------
  async function handleResumeFileSelect(file) {
    if (!file) return;
    setAnalysisError("");
    setResumeFile(file);
    if (!student) return;
    const sId = student.studentId || student.id;
    setUploadingResume(true);
    try {
      const upRes = await api.uploadResumePdf(sId, file);
      if (upRes && upRes.extractedSkills) {
        setResumeSkillsExtracted(upRes.extractedSkills);
      }
      markResumeUploaded(sId, file.name);
      markStudentActivity(sId);
      await loadStudentData(sId);
    } catch (err) {
      setAnalysisError("Resume upload error: " + (err.message || "Please check your PDF file."));
    } finally {
      setUploadingResume(false);
    }
  }

  async function handleAnalyzeResumeAndJob() {
    if (!student) return;
    setAnalysisError("");
    const claimedNames = skills.filter(s => Boolean(s.isResumeClaimed)).map(s => s.name);
    const hasStoredResumeFallback = hasUploadedResume && claimedNames.length > 0;
    const hasResume = (resumeMode === "upload" && resumeFile) || (resumeMode === "text" && resumeText.trim().length > 15) || hasStoredResumeFallback;
    const hasJd = (jdMode === "upload" && jdFile) || (jdMode === "text" && jdText.trim().length > 15);

    if (!hasResume) {
      setAnalysisError("Please provide your resume by uploading a PDF or pasting your resume text (min 15 characters).");
      return;
    }
    if (!hasJd) {
      setAnalysisError("Please provide the target company Job Description by uploading a PDF or pasting the text (min 15 characters).");
      return;
    }

    const sId = student.studentId || student.id;
    setAnalyzingBoth(true);
    try {
      if (resumeMode === "upload" && resumeFile) {
        const upRes = await api.uploadResumePdf(sId, resumeFile);
        if (upRes && upRes.extractedSkills) {
          setResumeSkillsExtracted(upRes.extractedSkills);
        }
      }

      const fallbackText = hasStoredResumeFallback ? `Student verified & uploaded resume skills: ${claimedNames.join(", ")}.` : null;
      const analysis = await api.analyzeResumeAndJob(sId, {
        resumeFile: resumeMode === "upload" ? resumeFile : null,
        resumeText: resumeMode === "text" ? resumeText : (!resumeFile ? fallbackText : null),
        jdFile: jdMode === "upload" ? jdFile : null,
        jdText: jdMode === "text" ? jdText : null,
        companyName,
        jobTitle
      });

      if (analysis) {
        setGapAnalysis(analysis);
        try { localStorage.setItem(`skillverge_gap_analysis_${sId}`, JSON.stringify(analysis)); } catch (e) {}
        markResumeUploaded(sId, resumeFile?.name || savedResumeName);
        markStudentActivity(sId);
        setPage("SkillGap");
        await loadStudentData(sId);
      }
    } catch (err) {
      setAnalysisError("Analysis error: " + err.message);
    } finally {
      setAnalyzingBoth(false);
    }
  }

  async function handleDashboardGapAnalyze() {
    if (!student) return;
    const sId = student.studentId || student.id;
    setAnalyzingBoth(true);
    try {
      if (resumeMode === "upload" && resumeFile) {
        const upRes = await api.uploadResumePdf(sId, resumeFile);
        if (upRes && upRes.extractedSkills) {
          setResumeSkillsExtracted(upRes.extractedSkills);
        }
      }
      const defaultResume = "Education: B.E. Computer Science. Skills: Java, SQL, Object-Oriented Programming, HTML & CSS, JavaScript, Git & GitHub, Problem Solving. Projects: Web applications in Java and SQL.";
      const defaultJd = "Job Requirements: We are seeking a Junior Software Engineer proficient in Java, SQL, Spring Boot, and REST APIs. Experience with React, Git, and Docker containerization is a plus. Strong problem-solving and computer science fundamentals required.";
      const analysis = await api.analyzeResumeAndJob(sId, {
        resumeFile: resumeMode === "upload" ? resumeFile : null,
        resumeText: resumeMode === "text" && resumeText.trim().length > 10 ? resumeText : defaultResume,
        jdFile: jdMode === "upload" ? jdFile : null,
        jdText: jdMode === "text" && jdText.trim().length > 10 ? jdText : defaultJd,
        companyName: companyName || "Target Company",
        jobTitle: jobTitle || "Software Engineer Intern"
      });

      if (analysis) {
        setGapAnalysis(analysis);
        try { localStorage.setItem(`skillverge_gap_analysis_${sId}`, JSON.stringify(analysis)); } catch (e) {}
        markResumeUploaded(sId);
        markStudentActivity(sId);
        await loadStudentData(sId);
      }
    } catch (err) {
      setAnalysisError("Gap Analysis error: " + err.message);
    } finally {
      setAnalyzingBoth(false);
    }
  }

  // ---------------------------------------------------------------------------
  // 9. ASSESSMENT HANDLERS (WITH DIFFICULTY FILTER & EXPLANATIONS)
  // ---------------------------------------------------------------------------
  function saveQuizDraft() {
    const sId = student?.studentId || student?.id;
    if (sId) {
      try {
        localStorage.setItem(`skillverge_quiz_draft_${sId}_${selectedAssessmentId}`, JSON.stringify(answers));
      } catch (e) {}
    }
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2500);
  }

  function getSeenQuestionIds(sId) {
    if (!sId) return [];
    try {
      const raw = localStorage.getItem(`skillverge_seen_q_${sId}`);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function markQuestionIdsSeen(sId, qIds) {
    if (!sId || !Array.isArray(qIds) || qIds.length === 0) return;
    try {
      const existing = getSeenQuestionIds(sId);
      const merged = Array.from(new Set([...existing, ...qIds]));
      localStorage.setItem(`skillverge_seen_q_${sId}`, JSON.stringify(merged));
    } catch (e) {}
  }

  function selectQuestionBatch(diffQuestions, allTopicQuestions, sId, batchSize = 5, currentIds = []) {
    const diffList = Array.isArray(diffQuestions) ? diffQuestions : [];
    const topicList = Array.isArray(allTopicQuestions) && allTopicQuestions.length > 0 ? allTopicQuestions : diffList;
    const seenSet = new Set(getSeenQuestionIds(sId));
    const currentSet = new Set(currentIds || []);

    const unseenInDiff = diffList.filter(q => !seenSet.has(q.id) && !currentSet.has(q.id));
    const unseenElsewhere = topicList.filter(q => !seenSet.has(q.id) && !currentSet.has(q.id) && !diffList.some(d => d.id === q.id));
    const unseenCombined = [...unseenInDiff, ...unseenElsewhere];

    if (unseenCombined.length >= batchSize) {
      return unseenCombined.slice(0, batchSize);
    }

    const picked = [...unseenCombined];
    const pickedSet = new Set(picked.map(q => q.id));
    const fallbackPool = [...diffList, ...topicList].filter(q => !pickedSet.has(q.id) && !currentSet.has(q.id));
    for (const q of fallbackPool) {
      if (picked.length >= batchSize) break;
      picked.push(q);
      pickedSet.add(q.id);
    }

    if (picked.length < batchSize) {
      const extraPool = [...diffList, ...topicList].filter(q => !pickedSet.has(q.id));
      for (const q of extraPool) {
        if (picked.length >= batchSize) break;
        picked.push(q);
        pickedSet.add(q.id);
      }
    }
    return picked;
  }

  async function loadRotatingQuizBatch(assessmentId, diffLabel, sId, excludeCurrent = false) {
    const apiDiff = diffLabel === "All" ? "Beginner" : diffLabel;
    const [diffQ, allQ] = await Promise.all([
      api.fetchQuestions(assessmentId, apiDiff),
      api.fetchQuestions(assessmentId, null)
    ]);
    const currentIds = excludeCurrent ? questions.map(q => q.id) : [];
    const batch = selectQuestionBatch(diffQ, allQ, sId, 5, currentIds);
    setQuestions(batch);
    setAnswers({});
    setCurrentQIdx(0);
    setQuizResult(null);
    return batch;
  }

  async function startAssessment(assessmentId, diffFilter = "All") {
    setSelectedAssessmentId(assessmentId);
    setDifficulty(diffFilter);
    setQuizResult(null);
    setCurrentQIdx(0);
    try {
      const sId = student?.studentId || student?.id;
      await loadRotatingQuizBatch(assessmentId, diffFilter, sId, false);
      setQuizStarted(true);
    } catch (err) {
      alert("Error loading questions: " + err.message);
    }
  }

  const handleSubmitQuiz = handleQuizSubmit;

  async function handleQuizSubmit() {
    const sId = student.studentId || student.id;
    setSubmittingQuiz(true);
    try {
      const activeAnswers = {};
      questions.forEach(q => {
        if (answers[q.id] !== undefined) {
          activeAnswers[q.id] = answers[q.id];
        }
      });
      const res = await api.submitAssessmentAnswers(
        selectedAssessmentId,
        sId,
        activeAnswers,
        questions.map(q => q.id)
      );
      setQuizResult(res);
      if (res && res.updatedGapAnalysis) {
        setGapAnalysis(res.updatedGapAnalysis);
        try { localStorage.setItem(`skillverge_gap_analysis_${sId}`, JSON.stringify(res.updatedGapAnalysis)); } catch (e) {}
      }
      markQuestionIdsSeen(sId, questions.map(q => q.id));
      markStudentActivity(sId);
      try {
        localStorage.removeItem(`skillverge_quiz_draft_${sId}_${selectedAssessmentId}`);
      } catch (e) {}
      await loadStudentData(sId, false);
    } catch (err) {
      alert("Submission error: " + err.message);
    } finally {
      setSubmittingQuiz(false);
    }
  }

  // ---------------------------------------------------------------------------
  // 10. LEARNING TOPIC PROGRESS & KNOWLEDGE VERIFICATION
  // ---------------------------------------------------------------------------
  function handleStartTopic(topicId) {
    const sId = student?.studentId || student?.id;
    setTopicStatus(prev => {
      const updated = { ...prev, [topicId]: "IN_PROGRESS" };
      try {
        if (sId) localStorage.setItem(`skillverge_topic_status_${sId}`, JSON.stringify(updated));
      } catch (e) {}
      return updated;
    });
    if (sId) {
      api.updateLearningTopicStatus(sId, topicId, "IN_PROGRESS");
    }
  }

  async function handleCompleteTopic(topicId) {
    const sId = student?.studentId || student?.id;
    const alreadyDone = topicStatus[topicId] === "COMPLETED";
    setTopicStatus(prev => {
      const updated = { ...prev, [topicId]: "COMPLETED" };
      try {
        if (sId) localStorage.setItem(`skillverge_topic_status_${sId}`, JSON.stringify(updated));
      } catch (e) {}
      return updated;
    });
    if (sId) {
      markStudentActivity(sId);
      if (!alreadyDone) {
        const res = await api.updateLearningTopicStatus(sId, topicId, "COMPLETED");
        if (res && res.updatedGapAnalysis) {
          setGapAnalysis(res.updatedGapAnalysis);
          try { localStorage.setItem(`skillverge_gap_analysis_${sId}`, JSON.stringify(res.updatedGapAnalysis)); } catch (e) {}
        }
        const [updatedSkills, updatedJobs, updatedRoadmap] = await Promise.all([
          api.fetchStudentSkills(sId),
          api.fetchJobRecommendations(sId, profileForm.targetRole || student?.targetRole || "", profileForm.preferredLocation || student?.preferredLocation || ""),
          api.fetchLearningRoadmap(sId)
        ]);
        if (updatedSkills) setSkills(updatedSkills);
        if (updatedJobs) {
          setJobs(updatedJobs);
          setJobsLastUpdated(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
        }
        if (updatedRoadmap) setRoadmap(updatedRoadmap);
      }
    }
  }

  function toggleTopicStatus(topicId) {
    const current = topicStatus[topicId] || "NOT_STARTED";
    if (current === "NOT_STARTED") {
      handleStartTopic(topicId);
    }
  }

  function openPracticeCheck(item, advanceBatch = false) {
    const sId = student?.studentId || student?.id || "guest";
    const pool = Array.isArray(item?.questions) && item.questions.length > 0 ? item.questions : [];
    let cursorMap = {};
    try {
      const raw = localStorage.getItem(`skillverge_practice_cursor_${sId}`);
      cursorMap = raw ? JSON.parse(raw) : {};
    } catch (e) {}

    const prevCursor = Number(cursorMap[item.statusKey] || 0);
    const shouldAdvance = advanceBatch || topicStatus[item.statusKey] === "COMPLETED";
    const nextCursor = shouldAdvance && pool.length > 3 ? (prevCursor + 3) % pool.length : prevCursor % Math.max(1, pool.length);

    if (shouldAdvance) {
      cursorMap[item.statusKey] = nextCursor;
      try {
        localStorage.setItem(`skillverge_practice_cursor_${sId}`, JSON.stringify(cursorMap));
      } catch (e) {}
    }

    const picked = [];
    for (let i = 0; i < Math.min(3, pool.length); i++) {
      picked.push(pool[(nextCursor + i) % pool.length]);
    }

    setActivePracticeModule(item);
    setPracticeQuestions(picked);
    setPracticeAnswers({});
    setPracticeFeedback(null);
  }

  function handlePracticeSubmit() {
    if (!activePracticeModule || practiceQuestions.length === 0) return;
    if (Object.keys(practiceAnswers).length < practiceQuestions.length) return;

    let correctCount = 0;
    const details = practiceQuestions.map((q) => {
      const chosen = practiceAnswers[q.id] || "";
      const isRight = chosen.startsWith(q.correct);
      if (isRight) correctCount += 1;
      return {
        id: q.id,
        question: q.question,
        isCorrect: isRight,
        correctOption: q.correct,
        explanation: q.explanation
      };
    });

    const allCorrect = correctCount === practiceQuestions.length;
    if (allCorrect) {
      setPracticeFeedback({
        isCorrect: true,
        correctCount,
        totalQuestions: practiceQuestions.length,
        message: `All ${correctCount} of ${practiceQuestions.length} Correct! Module Verified.`,
        details
      });
      handleCompleteTopic(activePracticeModule.statusKey);
    } else {
      setPracticeFeedback({
        isCorrect: false,
        correctCount,
        totalQuestions: practiceQuestions.length,
        message: `${correctCount} of ${practiceQuestions.length} Correct — Answer all ${practiceQuestions.length} questions correctly to earn +5% and complete this module.`,
        details
      });
      if ((topicStatus[activePracticeModule.statusKey] || "NOT_STARTED") === "NOT_STARTED") {
        handleStartTopic(activePracticeModule.statusKey);
      }
    }
  }

  async function handleSaveProfile(e) {
    e.preventDefault();
    setProfileSaving(true);
    setProfileMsg("");
    setProfileError("");
    try {
      const sId = student.studentId || student.id;
      const res = await api.updateStudentProfile(sId, {
        fullName: profileForm.fullName,
        branch: profileForm.branch,
        targetRole: profileForm.targetRole,
        preferredLocation: profileForm.preferredLocation,
        careerInterests: profileForm.careerInterests
      });
      if (res && res.error) throw new Error(res.error);
      try {
        localStorage.setItem(`skillverge_profile_extras_${sId}`, JSON.stringify({
          targetRole: profileForm.targetRole,
          preferredLocation: profileForm.preferredLocation,
          careerInterests: profileForm.careerInterests
        }));
      } catch (e) {}
      setStudent(prev => ({
        ...prev,
        fullName: res.fullName !== undefined ? res.fullName : profileForm.fullName,
        branch: res.branch !== undefined ? res.branch : profileForm.branch,
        targetRole: profileForm.targetRole,
        preferredLocation: profileForm.preferredLocation,
        careerInterests: profileForm.careerInterests
      }));
      await refreshCurrentJobs(sId, profileForm.targetRole, profileForm.preferredLocation);
      setProfileMsg("Profile details updated successfully in verified database! ✓");
      setTimeout(() => setProfileMsg(""), 4000);
    } catch (err) {
      setProfileError(err.message || "Failed to update profile.");
    } finally {
      setProfileSaving(false);
    }
  }

  const hasUploadedResume = Boolean(
    resumeFile !== null ||
    resumeSkillsExtracted.length > 0 ||
    gapAnalysis !== null ||
    hasPersistedResume ||
    skills.some(s => Boolean(s.isResumeClaimed))
  );

  const moduleKeywords = {
    p1_java: ["java", "oop"],
    p1_sql: ["sql", "database"],
    p1_web: ["html", "css", "javascript", "js", "web"],
    p2_spring: ["spring", "spring boot", "rest", "api"],
    p2_react: ["react", "frontend", "front-end"],
    p2_git: ["git", "github"],
    p3_docker: ["docker", "container", "cloud", "devops"],
    p3_dsa: ["data structures", "algorithms", "dsa", "problem"]
  };

  const activeLearningPhases = (() => {
    if (!hasUploadedResume) return [];
    const targetGapNames = gapAnalysis
      ? [...(gapAnalysis.missingSkills || []), ...(gapAnalysis.partiallyMatchingSkills || [])].map(s => String(s).toLowerCase())
      : [];
    if (targetGapNames.length > 0) {
      const filtered = learningPhases
        .map(sec => ({
          ...sec,
          items: sec.items.filter(it => {
            const kws = moduleKeywords[it.statusKey] || [];
            return targetGapNames.some(gn => kws.some(kw => gn.includes(kw) || kw.includes(gn)));
          })
        }))
        .filter(sec => sec.items.length > 0);
      if (filtered.length > 0) return filtered;
    }
    return learningPhases;
  })();

  const activeLearningItems = activeLearningPhases.flatMap(p => p.items);
  const totalModulesCount = activeLearningItems.length;
  const completedCount = activeLearningItems.filter(it => topicStatus[it.statusKey] === "COMPLETED").length;
  const learningProgressPct = totalModulesCount > 0 ? Math.round((completedCount / totalModulesCount) * 100) : 0;
  const completedSkillNames = new Set(
    learningPhases.flatMap(p => p.items)
      .filter(it => topicStatus[it.statusKey] === "COMPLETED")
      .map(it => {
        if (it.statusKey === "p1_java") return "Java";
        if (it.statusKey === "p1_sql") return "SQL";
        if (it.statusKey === "p1_web") return "JavaScript";
        if (it.statusKey === "p2_spring") return "Spring Boot";
        if (it.statusKey === "p2_react") return "React";
        if (it.statusKey === "p2_git") return "Git & GitHub";
        if (it.statusKey === "p3_docker") return "Docker";
        if (it.statusKey === "p3_dsa") return "Data Structures & Algorithms";
        return it.title;
      })
  );
  const startedSkills = skills.filter(s => Boolean(s.assessed || completedSkillNames.has(s.name)));
  const avgSkill = startedSkills.length ? Math.round(startedSkills.reduce((a, s) => a + s.level, 0) / startedSkills.length) : 0;
  const hasDemonstratedSkills = Boolean(
    startedSkills.length > 0 ||
    (quizResult && (quizResult.allCorrect || (quizResult.totalQuestions > 0 && quizResult.score === quizResult.totalQuestions))) ||
    completedCount > 0
  );

  const allTopicDefs = [
    { id: 1, name: "Programming: Core Java & OOP", icon: Code2, color: "#4f46e5", keywords: ["java", "oop", "object-oriented", "programming", "python", "data structures", "dsa"] },
    { id: 2, name: "Database: SQL & Relational Models", icon: Database, color: "#0284c7", keywords: ["sql", "database", "postgres", "postgresql", "mysql", "rdbms"] },
    { id: 3, name: "Front-End: React, HTML & Web", icon: LayoutGrid, color: "#7c3aed", keywords: ["react", "html", "css", "javascript", "js", "frontend", "front-end", "web"] },
    { id: 4, name: "Backend: Spring Boot & APIs", icon: ServerCog, color: "#059669", keywords: ["spring", "spring boot", "rest", "api", "backend", "docker", "microservices"] }
  ];

  const assessmentSkillPool = [
    ...(gapAnalysis?.missingSkills || []),
    ...(gapAnalysis?.partiallyMatchingSkills || []),
    ...(gapAnalysis?.matchingSkills || []),
    ...resumeSkillsExtracted.map(s => s?.name || s),
    ...skills.filter(s => Boolean(s.isResumeClaimed)).map(s => s.name)
  ].map(s => String(s || "").toLowerCase()).filter(Boolean);

  const matchedAssessmentTopics = assessmentSkillPool.length > 0
    ? allTopicDefs.filter(t => assessmentSkillPool.some(sk => t.keywords.some(kw => sk.includes(kw) || kw.includes(sk))))
    : [];

  const tailoredAssessmentTopics = matchedAssessmentTopics.length > 0 ? matchedAssessmentTopics : allTopicDefs;

  useEffect(() => {
    if (!hasUploadedResume || tailoredAssessmentTopics.length === 0) return;
    if (!tailoredAssessmentTopics.some(t => t.id === selectedAssessmentId)) {
      const nextId = tailoredAssessmentTopics[0].id;
      const sId = student?.studentId || student?.id;
      setSelectedAssessmentId(nextId);
      loadRotatingQuizBatch(nextId, difficulty === "All" ? "Beginner" : difficulty, sId, false);
    }
  }, [hasUploadedResume, gapAnalysis, resumeSkillsExtracted, skills]);

  // ---------------------------------------------------------------------------
  // 11. AUTHENTICATION VIEW (STUDENT-FRIENDLY & WELCOMING PORTAL)
  // ---------------------------------------------------------------------------
  if (!student) {
    return (
      <div className="auth-shell">
        <div className="auth-card">
          {/* FRIENDLY STUDENT BRAND HEADER */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "12px", marginBottom: "16px" }}>
            <div
              style={{
                width: "52px",
                height: "52px",
                borderRadius: "14px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                overflow: "hidden",
                flexShrink: 0,
                filter: "drop-shadow(0 6px 14px rgba(79, 70, 229, 0.24))"
              }}
            >
              <img src={skillvergeLogo} alt="SkillVerge logo" style={{ width: "100%", height: "100%", objectFit: "contain", display: "block" }} />
            </div>
            <h1 style={{ fontSize: "28px", fontWeight: 800, color: "#1e1b4b", margin: 0, letterSpacing: "-0.03em" }}>
              SkillVerge
            </h1>
          </div>

          {/* MODE SUBTITLE */}
          {authMode === "register" && (
            <div style={{ margin: "0 0 22px" }}>
              <p style={{ fontSize: "14px", fontWeight: 700, color: "#1e1b4b", margin: 0, lineHeight: "1.4" }}>
                Start your career growth journey
              </p>
            </div>
          )}

          {authMode === "login" && (
            <div style={{ margin: "0 0 22px" }}>
              <p style={{ fontSize: "14px", fontWeight: 700, color: "#1e1b4b", margin: "0 0 4px" }}>
                Welcome back, future engineer
              </p>
              <p style={{ fontSize: "13px", color: "#64748b", margin: 0 }}>
                Sign in to continue tracking your skills and career readiness.
              </p>
            </div>
          )}

          {authMode === "forgot" && (
            <div style={{ marginBottom: "20px" }}>
              <div
                style={{
                  width: "56px",
                  height: "56px",
                  borderRadius: "16px",
                  background: "#eef2ff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  margin: "0 auto 12px"
                }}
              >
                <Lock size={26} color="#4f46e5" />
              </div>
              <h3 style={{ fontSize: "17px", fontWeight: 700, color: "#1e1b4b", margin: "0 0 6px" }}>
                {resetStep === 1 ? "Trouble logging in?" : "Set New Password"}
              </h3>
              <p style={{ fontSize: "13px", color: "#64748b", margin: 0, lineHeight: "1.45" }}>
                {resetStep === 1
                  ? "Enter your registered email and we will verify your account to reset your password."
                  : "Enter your new password using a mix of letters and numbers."}
              </p>
            </div>
          )}

          {/* ALERTS */}
          {authError && (
            <div
              style={{
                background: "#fef2f2",
                border: "1px solid #fecaca",
                color: "#b91c1c",
                padding: "10px 12px",
                borderRadius: "10px",
                fontSize: "12.5px",
                fontWeight: 600,
                marginBottom: "14px",
                textAlign: "left",
                display: "flex",
                alignItems: "center",
                gap: "8px",
                lineHeight: "1.45"
              }}
            >
              <AlertCircle size={16} style={{ flexShrink: 0 }} />
              <span>{authError}</span>
            </div>
          )}

          {authSuccess && (
            <div
              style={{
                background: "#ecfdf5",
                border: "1px solid #a7f3d0",
                color: "#065f46",
                padding: "10px 12px",
                borderRadius: "10px",
                fontSize: "12.5px",
                fontWeight: 600,
                marginBottom: "14px",
                textAlign: "left",
                display: "flex",
                alignItems: "center",
                gap: "8px",
                lineHeight: "1.45"
              }}
            >
              <CheckCircle2 size={16} style={{ flexShrink: 0 }} />
              <span>{authSuccess}</span>
            </div>
          )}

          {/* FORMS */}
          {authMode === "forgot" ? (
            resetStep === 1 ? (
              <form onSubmit={handleForgotPassword}>
                <input
                  type="text"
                  required
                  className="auth-input"
                  style={{ marginBottom: "14px" }}
                  placeholder="Registered Email (e.g. student@example.com)"
                  value={authForm.email}
                  onChange={(e) =>
                    setAuthForm({ ...authForm, email: e.target.value })
                  }
                />
                <button
                  type="submit"
                  className="primary"
                  style={{ width: "100%", height: "44px" }}
                  disabled={authLoading}
                >
                  {authLoading ? "Verifying..." : "Find Account & Continue"}
                </button>
                <div style={{ display: "flex", alignItems: "center", margin: "18px 0 14px", color: "#94a3b8" }}>
                  <div style={{ flex: 1, height: "1px", background: "#e2e8f0" }} />
                  <span style={{ margin: "0 14px", fontSize: "12px", fontWeight: 700 }}>OR</span>
                  <div style={{ flex: 1, height: "1px", background: "#e2e8f0" }} />
                </div>
                <div style={{ display: "flex", justifyContent: "center", gap: "16px", flexWrap: "wrap" }}>
                  <button
                    type="button"
                    className="text-button"
                    style={{ fontSize: "13px", color: "#475569" }}
                    onClick={() => {
                      setAuthMode("login");
                      setResetStep(1);
                      setAuthError("");
                      setAuthSuccess("");
                    }}
                  >
                    ← Back to Log In
                  </button>
                  <button
                    type="button"
                    className="text-button"
                    style={{ fontSize: "13px" }}
                    onClick={() => {
                      setAuthMode("register");
                      setAuthError("");
                      setAuthSuccess("");
                    }}
                  >
                    Create new account
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleExecuteReset}>
                <div style={{ position: "relative" }}>
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    className="auth-input"
                    style={{ paddingRight: "52px" }}
                    placeholder="New Password (mix of numbers & letters)"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{
                      position: "absolute",
                      right: "12px",
                      top: "50%",
                      transform: "translateY(-50%)",
                      border: "none",
                      background: "none",
                      color: "#4f46e5",
                      cursor: "pointer",
                      fontSize: "12px",
                      fontWeight: 700,
                      padding: 0
                    }}
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
                <PasswordStrengthPills password={newPassword} />
                <input
                  type="password"
                  required
                  className="auth-input"
                  style={{ marginBottom: "14px" }}
                  placeholder="Confirm New Password"
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                />
                <button
                  type="submit"
                  className="primary"
                  style={{ width: "100%", height: "44px" }}
                  disabled={authLoading}
                >
                  {authLoading ? "Saving..." : "Save New Password"}
                </button>
                <div style={{ display: "flex", alignItems: "center", margin: "18px 0 14px", color: "#94a3b8" }}>
                  <div style={{ flex: 1, height: "1px", background: "#e2e8f0" }} />
                  <span style={{ margin: "0 14px", fontSize: "12px", fontWeight: 700 }}>OR</span>
                  <div style={{ flex: 1, height: "1px", background: "#e2e8f0" }} />
                </div>
                <button
                  type="button"
                  className="text-button"
                  style={{ fontSize: "13px" }}
                  onClick={() => {
                    setAuthMode("login");
                    setResetStep(1);
                    setAuthError("");
                    setAuthSuccess("");
                  }}
                >
                  Back to Log In
                </button>
              </form>
            )
          ) : authMode === "register" ? (
            /* REGISTER FORM (Name, Email, Password — No USN) */
            <form noValidate onSubmit={handleRegister}>
              <input
                type="text"
                required
                className="auth-input"
                style={{ marginBottom: "10px" }}
                placeholder="Name"
                value={authForm.fullName}
                onChange={(e) =>
                  setAuthForm({ ...authForm, fullName: e.target.value })
                }
              />

              <input
                type="email"
                required
                className="auth-input"
                style={{ marginBottom: "10px" }}
                placeholder="Email address"
                value={authForm.email}
                onChange={(e) =>
                  setAuthForm({ ...authForm, email: e.target.value })
                }
              />

              <div style={{ position: "relative" }}>
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  className="auth-input"
                  style={{ paddingRight: "52px" }}
                  placeholder="Password (mix of numbers & letters)"
                  value={authForm.password}
                  onChange={(e) =>
                    setAuthForm({ ...authForm, password: e.target.value })
                  }
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: "absolute",
                    right: "12px",
                    top: "50%",
                    transform: "translateY(-50%)",
                    border: "none",
                    background: "none",
                    color: "#4f46e5",
                    cursor: "pointer",
                    fontSize: "12px",
                    fontWeight: 700,
                    padding: 0
                  }}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
              <PasswordStrengthPills password={authForm.password} />

              <button
                type="submit"
                className="primary"
                style={{ width: "100%", height: "44px", fontSize: "14px" }}
                disabled={authLoading}
              >
                {authLoading ? "Creating account..." : "Sign Up"}
              </button>
            </form>
          ) : (
            /* LOGIN FORM */
            <form noValidate onSubmit={handleLogin}>
              <input
                type="text"
                required
                className="auth-input"
                style={{ marginBottom: "10px" }}
                placeholder="Email"
                value={authForm.email}
                onChange={(e) =>
                  setAuthForm({ ...authForm, email: e.target.value })
                }
              />

              <div style={{ position: "relative", marginBottom: "14px" }}>
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  className="auth-input"
                  style={{ paddingRight: "52px" }}
                  placeholder="Password"
                  value={authForm.password}
                  onChange={(e) =>
                    setAuthForm({ ...authForm, password: e.target.value })
                  }
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: "absolute",
                    right: "12px",
                    top: "50%",
                    transform: "translateY(-50%)",
                    border: "none",
                    background: "none",
                    color: "#4f46e5",
                    cursor: "pointer",
                    fontSize: "12px",
                    fontWeight: 700,
                    padding: 0
                  }}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>

              <button
                type="submit"
                className="primary"
                style={{ width: "100%", height: "44px", fontSize: "14px" }}
                disabled={authLoading}
              >
                {authLoading ? "Logging in..." : "Log In"}
              </button>

              <div style={{ display: "flex", alignItems: "center", margin: "18px 0 14px", color: "#94a3b8" }}>
                <div style={{ flex: 1, height: "1px", background: "#e2e8f0" }} />
                <span style={{ margin: "0 14px", fontSize: "12px", fontWeight: 700 }}>OR</span>
                <div style={{ flex: 1, height: "1px", background: "#e2e8f0" }} />
              </div>

              <button
                type="button"
                className="text-button"
                style={{ fontSize: "13px", color: "#334155" }}
                onClick={() => {
                  setAuthMode("forgot");
                  setResetStep(1);
                  setAuthError("");
                  setAuthSuccess("");
                }}
              >
                Forgot password?
              </button>
            </form>
          )}
        </div>

        {/* CARD 2: SWITCHER CARD */}
        <div className="auth-switch-card">
          {authMode === "register" ? (
            <>
              Already have an account?{" "}
              <button
                type="button"
                className="text-button"
                style={{ fontSize: "13.5px" }}
                onClick={() => {
                  setAuthMode("login");
                  setAuthError("");
                  setAuthSuccess("");
                }}
              >
                Log in
              </button>
            </>
          ) : authMode === "login" ? (
            <>
              New to SkillVerge?{" "}
              <button
                type="button"
                className="text-button"
                style={{ fontSize: "13.5px" }}
                onClick={() => {
                  setAuthMode("register");
                  setAuthError("");
                  setAuthSuccess("");
                }}
              >
                Sign up
              </button>
            </>
          ) : (
            <>
              Remembered your password?{" "}
              <button
                type="button"
                className="text-button"
                style={{ fontSize: "13.5px" }}
                onClick={() => {
                  setAuthMode("login");
                  setResetStep(1);
                  setAuthError("");
                  setAuthSuccess("");
                }}
              >
                Log in
              </button>
            </>
          )}
        </div>

        <div style={{ textAlign: "center", fontSize: "12px", color: "#64748b", marginTop: "22px" }}>
          © 2026 SkillVerge · Smart Skill Gap & Job Recommendation System
        </div>
      </div>
    );
  }

  // 12. AUTHENTICATED APPLICATION SHELL (MATCHING PPT SLIDES 9-12)
  // ---------------------------------------------------------------------------
  const currentMatchPct = gapAnalysis ? gapAnalysis.matchPercentage : 75;
  const currentGapPct = gapAnalysis ? gapAnalysis.gapPercentage : 25;

  return (
    <div className="app-shell">
      {/* SIDEBAR NAVIGATION (SLIDES 9-12 DESIGN) */}
      <aside className={`sidebar ${mobileOpen ? "show" : ""}`}>
        <div className="brand">
          <div
            style={{
              width: "42px",
              height: "42px",
              borderRadius: "12px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              overflow: "hidden",
              flexShrink: 0,
              filter: "drop-shadow(0 4px 10px rgba(79, 70, 229, 0.22))"
            }}
          >
            <img src={skillvergeLogo} alt="SkillVerge logo" style={{ width: "100%", height: "100%", objectFit: "contain", display: "block" }} />
          </div>
          <div>
            <b>SkillVerge</b>
            <small>CAREER COMPANION</small>
          </div>
          <button className="close-nav" onClick={() => setMobileOpen(false)}><X size={18} /></button>
        </div>

        <nav>
          {navItems
            .filter((item) => hasUploadedResume || (item.id !== "SkillGap" && item.id !== "Jobs"))
            .map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  className={`nav-item ${page === item.id ? "active" : ""}`}
                  onClick={() => { setPage(item.id); setMobileOpen(false); }}
                >
                  <Icon size={17} />
                  <span>{item.label}</span>
                </button>
              );
            })}
        </nav>

        <div className="sidebar-bottom">
          <div className="profile">
            <div
              style={{ display: "flex", alignItems: "center", gap: "9px", flex: 1, minWidth: 0, cursor: "pointer" }}
              onClick={() => { setPage("Profile"); setMobileOpen(false); }}
              title="Open Active Student Profile"
            >
              <div className="avatar">
                {getInitials(student.fullName)}
                <i className="top-avatar-dot" />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <b style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{student.fullName}</b>
                <small>
                  <span style={{ color: "#10b981", fontWeight: 700 }}>Active</span>{student.branch ? ` · ${student.branch}` : ""}
                </small>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Logout"
              aria-label="Logout"
              className="icon-button"
              style={{ color: "#94a3b8" }}
            >
              <LogOut size={14} />
            </button>
          </div>
        </div>
      </aside>

      {/* MAIN VIEW AREA */}
      <main className="main">
        <div className="mobile-floating-bar">
          <button className="mobile-menu" onClick={() => setMobileOpen(true)} aria-label="Open menu">
            <Menu size={20} />
          </button>
          <img src={skillvergeLogo} alt="SkillVerge" style={{ width: "26px", height: "26px", objectFit: "contain" }} />
          <b style={{ fontSize: "15px", color: "var(--text-heading)" }}>SkillVerge</b>
        </div>

        <div className="content">

          {/* ================================================================= */}
          {/* PAGE 1: OVERVIEW DASHBOARD (SLIDE 9 IN PPT)                       */}
          {/* ================================================================= */}
          {page === "Dashboard" && (
            <div>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">YOUR CAREER, IN FOCUS</div>
                  <h1>Ready to level up your skills, {student.fullName ? student.fullName.split(" ")[0] : "Student"}?</h1>
                  <p>Track your real strengths, close skill gaps early, and prepare with confidence.</p>
                </div>
              </div>

              {/* HERO SNAPSHOT BANNER */}
              <section className="hero-card" style={{ marginBottom: "20px" }}>
                <div className="hero-copy">
                  <div className="hero-tag"><Sparkles size={14} /> YOUR CAREER SNAPSHOT</div>
                  <h2>Small steps today.<br /><em>Stronger opportunities tomorrow.</em></h2>
                  <p>
                    Understand what you know, discover what to improve, and move closer to the role you want.
                  </p>

                </div>
                <div className="hero-art">
                  <div className="orbit orbit-one" /><div className="orbit orbit-two" />
                  <div className="art-center"><GraduationCap size={44} /></div>
                  <div className="float-card float-a"><Sparkles size={16} /><span><b>{startedSkills.length > 0 ? `${avgSkill}%` : "0%"}</b><small>{startedSkills.length > 0 ? "Verified readiness" : "Not started yet"}</small></span></div>
                  {hasUploadedResume ? (
                    <div className="float-card float-b"><TrendingUp size={16} /><span><b>{completedCount} Verified</b><small>Modules completed</small></span></div>
                  ) : (
                    <div className="float-card float-b"><UploadCloud size={16} /><span><b>Upload Resume</b><small>Required for analysis</small></span></div>
                  )}
                </div>
              </section>

              {/* STAT CARDS */}
              <div
                className="stat-grid"
                style={{
                  marginBottom: "24px",
                  gridTemplateColumns: hasUploadedResume ? undefined : "repeat(auto-fit, minmax(260px, 1fr))"
                }}
              >
                <div className="stat-card">
                  <div className="stat-icon violet"><FileText size={18} /></div>
                  <div className="stat-label">Resume Status</div>
                  <div className="stat-value">{hasUploadedResume ? (resumeFile ? "Uploaded" : "Analyzed") : "Pending Upload"}</div>
                  <div className="stat-sub">
                    {(() => {
                      const extractedCount = resumeSkillsExtracted.length > 0
                        ? resumeSkillsExtracted.length
                        : skills.filter(s => Boolean(s.isResumeClaimed)).length;
                      const activeFileName = resumeFile?.name || savedResumeName;
                      if (extractedCount > 0) {
                        return `${extractedCount} skills extracted${activeFileName ? ` · ${activeFileName}` : ""}`;
                      }
                      if (activeFileName) return activeFileName;
                      if (gapAnalysis) return "Comparison saved";
                      if (hasUploadedResume) return "Resume stored";
                      return "Upload resume to unlock SkillVerge";
                    })()}
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon blue"><Sparkles size={18} /></div>
                  <div className="stat-label">Skill Readiness</div>
                  <div className="stat-value">{startedSkills.length > 0 ? `${avgSkill}%` : "Not Started"}</div>
                  <div className="stat-sub">
                    {startedSkills.length > 0
                      ? `${startedSkills.length} verified skill(s)`
                      : hasUploadedResume
                        ? "Take an assessment or learning check"
                        : "Upload resume & verify skills"}
                  </div>
                </div>
                {hasUploadedResume && (
                  <div className="stat-card">
                    <div className="stat-icon orange"><BriefcaseBusiness size={18} /></div>
                    <div className="stat-label">Matching Roles</div>
                    <div className="stat-value">{(jobs && jobs.length > 0 ? jobs.length : recommendedJobsList.length)} Available</div>
                    <div className="stat-sub">{jobs && jobs[0] ? `Top match: ${jobs[0].match}%` : "Student jobs & internships"}</div>
                  </div>
                )}
                {hasUploadedResume && (
                  <div className="stat-card">
                    <div className="stat-icon green"><BookOpen size={18} /></div>
                    <div className="stat-label">Learning Modules</div>
                    <div className="stat-value">{completedCount > 0 ? `${completedCount} Completed` : "Not Started"}</div>
                    <div className="stat-sub">{completedCount > 0 ? `+${completedCount * 5}% score earned` : "Pass checks to complete modules"}</div>
                  </div>
                )}
              </div>

              {/* INTERACTIVE 4-STEP STUDENT JOURNEY TRACKER (UNLOCKED AFTER RESUME UPLOAD) */}
              {hasUploadedResume && (() => {
                const step1Done = hasUploadedResume;
                const step2Done = Boolean(gapAnalysis);
                const step3Done = startedSkills.length > 0 || completedCount > 0;
                const step4Ready = step1Done && step3Done;
                const doneSteps = [step1Done, step2Done, step3Done, step4Ready].filter(Boolean).length;
                const stepsList = [
                  {
                    num: 1,
                    title: "Upload Resume",
                    desc: "Extract your current skills in seconds.",
                    done: step1Done,
                    actionLabel: step1Done ? "View Resume" : "Upload PDF",
                    page: "Analysis"
                  },
                  {
                    num: 2,
                    title: "Compare Target Job",
                    desc: "Spot missing skills for roles you want.",
                    done: step2Done,
                    actionLabel: step2Done ? "View Gaps" : "Compare Now",
                    page: step2Done ? "SkillGap" : "Analysis"
                  },
                  {
                    num: 3,
                    title: "Pass a Quiz or Check",
                    desc: "Prove your skills and grow your score.",
                    done: step3Done,
                    actionLabel: step3Done ? "Take Another" : "Start Quiz",
                    page: "Assessment"
                  },
                  {
                    num: 4,
                    title: "Apply to Matched Roles",
                    desc: "Use verified apply links and HR contacts.",
                    done: step4Ready,
                    actionLabel: "Explore Jobs",
                    page: "Jobs"
                  }
                ];
                return (
                  <div className="panel" style={{ padding: "20px 22px", marginBottom: "24px", borderRadius: "16px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px", marginBottom: "14px" }}>
                      <div>
                        <b style={{ fontSize: "16px", color: "#1e1b4b" }}>Your Career Roadmap Checklist</b>
                        <p style={{ fontSize: "12.5px", color: "#64748b", margin: "2px 0 0" }}>
                          Follow these 4 simple steps from resume upload to job application
                        </p>
                      </div>
                      <span style={{ fontSize: "12px", fontWeight: 700, background: doneSteps === 4 ? "#dcfce7" : "#eef2ff", color: doneSteps === 4 ? "#15803d" : "#4f46e5", padding: "5px 12px", borderRadius: "999px" }}>
                        {doneSteps} of 4 Steps Done
                      </span>
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "12px" }}>
                      {stepsList.map(st => (
                        <div
                          key={st.num}
                          className="journey-step-card"
                          onClick={() => setPage(st.page)}
                          style={{
                            background: st.done ? "#f0fdf4" : "#f8fafc",
                            border: st.done ? "1px solid #bbf7d0" : "1px solid #e2e8f0",
                            borderRadius: "12px",
                            padding: "14px",
                            cursor: "pointer",
                            display: "flex",
                            flexDirection: "column",
                            justifyContent: "space-between",
                            gap: "10px",
                            transition: "all 0.18s ease"
                          }}
                        >
                          <div>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                              <span style={{
                                width: "24px",
                                height: "24px",
                                borderRadius: "50%",
                                background: st.done ? "#16a34a" : "#4f46e5",
                                color: "#ffffff",
                                fontSize: "11.5px",
                                fontWeight: 800,
                                display: "inline-flex",
                                alignItems: "center",
                                justifyContent: "center"
                              }}>
                                {st.done ? "✓" : st.num}
                              </span>
                              <span style={{ fontSize: "10.5px", fontWeight: 700, color: st.done ? "#15803d" : "#64748b" }}>
                                {st.done ? "Done" : "Step " + st.num}
                              </span>
                            </div>
                            <b style={{ fontSize: "13.5px", color: "#1e1b4b", display: "block", marginBottom: "3px" }}>{st.title}</b>
                            <p style={{ fontSize: "11.5px", color: "#64748b", margin: 0, lineHeight: "1.4" }}>{st.desc}</p>
                          </div>
                          <span style={{ fontSize: "12px", fontWeight: 700, color: st.done ? "#15803d" : "#4f46e5" }}>
                            {st.actionLabel} ➔
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}

              {/* FIRST-TIME STUDENT PROMPT: ASK TO UPLOAD RESUME */}
              {!hasUploadedResume && (
                <div style={{ background: "#ffffff", border: "1.5px dashed #6366f1", borderRadius: "14px", padding: "26px 24px", marginBottom: "24px", boxShadow: "0 4px 18px rgba(79, 70, 229, 0.06)" }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "18px" }}>
                    <div style={{ display: "flex", alignItems: "flex-start", gap: "16px", flex: "1 1 360px" }}>
                      <div style={{ width: "48px", height: "48px", borderRadius: "12px", background: "#eef2ff", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                        <UploadCloud size={24} color="#4f46e5" />
                      </div>
                      <div>
                        <span style={{ fontSize: "11px", fontWeight: 800, color: "#4f46e5", letterSpacing: "0.7px", textTransform: "uppercase" }}>
                          Step 1 - Upload Your Resume
                        </span>
                        <h3 style={{ fontSize: "17px", fontWeight: 800, color: "#1e1b4b", margin: "4px 0 6px" }}>
                          Upload your resume to unlock SkillVerge
                        </h3>
                        <p style={{ fontSize: "13px", color: "#64748b", margin: 0, lineHeight: "1.55" }}>
                          Upload a PDF resume or paste your resume text first to view your skill gaps, tailored study modules, and matching jobs.
                        </p>
                      </div>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                      <label className="primary" style={{ cursor: uploadingResume ? "wait" : "pointer", display: "inline-flex", alignItems: "center", gap: "7px" }}>
                        <UploadCloud size={16} />
                        {uploadingResume ? "Uploading Resume..." : "Upload Resume (.PDF)"}
                        <input
                          type="file"
                          accept=".pdf"
                          disabled={uploadingResume}
                          style={{ display: "none" }}
                          onChange={(e) => {
                            if (e.target.files?.[0]) handleResumeFileSelect(e.target.files[0]);
                          }}
                        />
                      </label>
                      <button className="outline" onClick={() => setPage("Analysis")}>
                        Open Resume &amp; JD Analyzer ➔
                      </button>
                    </div>
                  </div>
                  {analysisError && (
                    <div style={{ marginTop: "12px", color: "#b91c1c", fontSize: "12.5px", fontWeight: 600 }}>
                      {analysisError}
                    </div>
                  )}
                </div>
              )}

              {/* SMART NEXT STUDY FOCUS BANNER (WHEN GAP ANALYSIS HAS SKILLS TO LEARN) */}
              {gapAnalysis && (gapAnalysis.missingSkills || []).length > 0 && (
                <div style={{
                  background: "linear-gradient(120deg, #eef2ff 0%, #f0f9ff 100%)",
                  border: "1px solid #c7d2fe",
                  borderRadius: "14px",
                  padding: "16px 20px",
                  marginBottom: "24px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: "12px"
                }}>
                  <div>
                    <span style={{ fontSize: "10.5px", fontWeight: 800, color: "#4f46e5", letterSpacing: "0.7px", textTransform: "uppercase" }}>
                      Recommended Next Step
                    </span>
                    <div style={{ fontSize: "14.5px", fontWeight: 700, color: "#1e1b4b", marginTop: "2px" }}>
                      Focus on <b>{gapAnalysis.missingSkills[0]}</b> next to boost your match for {gapAnalysis.companyName || "your target job"} ({gapAnalysis.matchPercentage}% now)
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                    <button className="primary" style={{ height: "36px", minHeight: "36px", fontSize: "12px", padding: "0 14px" }} onClick={() => setPage("LearningPath")}>
                      Study Now ➔
                    </button>
                    <button className="outline" style={{ height: "36px", minHeight: "36px", fontSize: "12px", padding: "0 14px" }} onClick={() => setPage("Assessment")}>
                      Take Quiz ➔
                    </button>
                  </div>
                </div>
              )}

              {/* CLEAN ACTION COMPARTMENT CARDS (SHOWN ONCE RESUME IS PROVIDED) */}
              {hasUploadedResume && (
              <div style={{ marginBottom: "28px" }}>
                <h3 style={{ fontSize: "17px", fontWeight: 800, color: "#1e1b4b", marginBottom: "14px" }}>
                  Career Acceleration Modules
                </h3>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "18px" }}>
                  {/* COMPARTMENT 1 */}
                  <div className="panel action-card" style={{ padding: "22px", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                    <div>
                      <div style={{ width: "44px", height: "44px", borderRadius: "12px", background: "#eef2ff", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "14px" }}>
                        <FileText size={21} color="#4f46e5" />
                      </div>
                      <h4 style={{ fontSize: "16px", fontWeight: 700, color: "#1e1b4b", margin: "0 0 8px" }}>Resume & Job Match</h4>
                      <p style={{ fontSize: "13px", color: "#64748b", margin: "0 0 18px", lineHeight: "1.5" }}>
                        Upload your resume and compare it with a target job side by side.
                      </p>
                    </div>
                    <button className="primary" style={{ width: "100%" }} onClick={() => setPage("Analysis")}>
                      Open Analyzer ➔
                    </button>
                  </div>

                  {/* COMPARTMENT 2 */}
                  <div className="panel action-card" style={{ padding: "22px", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                    <div>
                      <div style={{ width: "44px", height: "44px", borderRadius: "12px", background: "#ecfdf5", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "14px" }}>
                        <Brain size={21} color="#059669" />
                      </div>
                      <h4 style={{ fontSize: "16px", fontWeight: 700, color: "#1e1b4b", margin: "0 0 8px" }}>Skill Assessment Quiz</h4>
                      <p style={{ fontSize: "13px", color: "#64748b", margin: "0 0 18px", lineHeight: "1.5" }}>
                        Practice course questions matched to your goals (+8% when all answers are right).
                      </p>
                    </div>
                    <button className="btn-success" style={{ width: "100%" }} onClick={() => setPage("Assessment")}>
                      Take Assessment ➔
                    </button>
                  </div>

                  {/* COMPARTMENT 3 (ONLY SHOWN ONCE RESUME IS UPLOADED) */}
                  <div className="panel action-card" style={{ padding: "22px", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                    <div>
                      <div style={{ width: "44px", height: "44px", borderRadius: "12px", background: "#f0f9ff", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "14px" }}>
                        <BookOpen size={21} color="#0284c7" />
                      </div>
                      <h4 style={{ fontSize: "16px", fontWeight: 700, color: "#1e1b4b", margin: "0 0 8px" }}>Personalized Learning</h4>
                      <p style={{ fontSize: "13px", color: "#64748b", margin: "0 0 18px", lineHeight: "1.5" }}>
                        Follow step-by-step study topics built from your skill gaps.
                      </p>
                    </div>
                    <button className="btn-sky" style={{ width: "100%" }} onClick={() => setPage("LearningPath")}>
                      View Roadmap ➔
                    </button>
                  </div>

                  {/* COMPARTMENT 4 (ONLY SHOWN ONCE RESUME IS UPLOADED) */}
                  <div className="panel action-card" style={{ padding: "22px", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                    <div>
                      <div style={{ width: "44px", height: "44px", borderRadius: "12px", background: "#fff7ed", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "14px" }}>
                        <BriefcaseBusiness size={21} color="#ea580c" />
                      </div>
                      <h4 style={{ fontSize: "16px", fontWeight: 700, color: "#1e1b4b", margin: "0 0 8px" }}>Job Recommendations</h4>
                      <p style={{ fontSize: "13px", color: "#64748b", margin: "0 0 18px", lineHeight: "1.5" }}>
                        See student jobs and internships matched to your skills and quiz scores.
                      </p>
                    </div>
                    <button className="btn-amber" style={{ width: "100%" }} onClick={() => setPage("Jobs")}>
                      Explore Jobs ➔
                    </button>
                  </div>
                </div>
              </div>
              )}

              {/* DEMONSTRATED SKILL PROFILE PANEL (ONLY SHOWN AFTER VERIFIED QUIZ OR LEARNING CHECK) */}
              {hasDemonstratedSkills && startedSkills.length > 0 ? (
                <section className="panel">
                  <div className="panel-head">
                    <div>
                      <h3>Your Demonstrated Skill Profile</h3>
                      <p>Only skills verified through assessments or learning checks are shown</p>
                    </div>
                    <button className="text-button" onClick={() => setPage("Progress")}>View Progress Tracker ↗</button>
                  </div>

                  <div className="skill-list" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "14px" }}>
                    {startedSkills.slice(0, 8).map(s => (
                      <div className="skill-row" key={s.name} style={{ background: "#f8fafc", padding: "12px 14px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
                        <div className="skill-name">
                          <b>{s.name}</b>
                          <small>{s.category}</small>
                        </div>
                        <div className="bar"><span style={{ width: `${s.level}%` }} /></div>
                        <b className="skill-percent">{s.level}%</b>
                      </div>
                    ))}
                  </div>
                </section>
              ) : hasUploadedResume ? (
                <div style={{ background: "#ffffff", border: "1.5px dashed #cbd5e1", borderRadius: "14px", padding: "28px 24px", textAlign: "center", marginBottom: "24px" }}>
                  <div style={{ width: "48px", height: "48px", borderRadius: "50%", background: "#f5f3ff", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 12px" }}>
                    <Sparkles size={24} color="#6366f1" />
                  </div>
                  <h4 style={{ fontSize: "16px", fontWeight: 700, color: "#1e1b4b", margin: "0 0 6px" }}>
                    Resume Received! Next Steps
                  </h4>
                  <p style={{ fontSize: "13px", color: "#64748b", maxWidth: "540px", margin: "0 auto 18px", lineHeight: "1.5" }}>
                    Compare against a Job Description to discover skill gaps, or take a Skill Assessment Quiz to verify your technical strengths.
                  </p>
                  <div style={{ display: "flex", justifyContent: "center", gap: "12px", flexWrap: "wrap" }}>
                    <button className="primary" style={{ fontSize: "12px", height: "36px", padding: "0 16px" }} onClick={() => setPage("Analysis")}>
                      Compare with Job Description ➔
                    </button>
                    <button className="outline" style={{ fontSize: "12px", height: "36px", padding: "0 16px" }} onClick={() => setPage("Assessment")}>
                      Take Skill Assessment ➔
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          )}

          {/* ================================================================= */}
          {/* PAGE 2: RESUME & JOB DESCRIPTION ANALYSIS                         */}
          {/* ================================================================= */}
          {page === "Analysis" && (
            <div>
              <button
                className="back-btn"
                onClick={handleBackNavigation}
              >
                {getBackLabel()}
              </button>

              <div className="page-heading">
                <div>
                  <h1>Resume & Job Description Analysis</h1>
                  <p>Upload your resume and compare it with any job description.</p>
                </div>
              </div>

              {/* SIDE-BY-SIDE INPUT SECTION (RESPONSIVE & STUDENT-FRIENDLY) */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(310px, 1fr))", gap: "20px", marginBottom: "20px" }}>
                {/* LEFT COLUMN: RESUME INPUT */}
                <section className="panel" style={{ padding: "20px", borderRadius: "12px" }}>
                  <div className="panel-head" style={{ marginBottom: "14px" }}>
                    <div>
                      <h3 style={{ fontSize: "16px", fontWeight: 700, color: "#1e1b4b" }}>Your Resume</h3>
                      <p style={{ fontSize: "12px", color: "#64748b" }}>Upload your resume as PDF or paste its text</p>
                    </div>
                  </div>

                  <div className="mode-tabs" style={{ marginBottom: "14px" }}>
                    <button className={`mode-tab ${resumeMode === "upload" ? "active" : ""}`} onClick={() => setResumeMode("upload")}>
                      Upload PDF
                    </button>
                    <button className={`mode-tab ${resumeMode === "text" ? "active" : ""}`} onClick={() => setResumeMode("text")}>
                      Paste Text
                    </button>
                  </div>

                  {resumeMode === "upload" ? (
                    <label className="dropzone" style={{ minHeight: "180px", cursor: "pointer", border: "2px dashed #cbd5e1", borderRadius: "10px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "20px", background: "#f8fafc" }}>
                      <UploadCloud size={32} color="#6855d9" style={{ marginBottom: "8px" }} />
                      <b style={{ fontSize: "14px", color: "#1e1b4b" }}>
                        {resumeFile ? resumeFile.name : (savedResumeName ? `${savedResumeName} (On file)` : "Select Resume (.PDF)")}
                      </b>
                      <small style={{ color: "#64748b", marginTop: "4px" }}>
                        {uploadingResume
                          ? "Uploading & extracting skills..."
                          : resumeFile
                            ? `${(resumeFile.size / 1024).toFixed(1)} KB selected`
                            : savedResumeName
                              ? "Stored resume ready · click to replace PDF"
                              : "Click to browse and upload PDF"}
                      </small>
                      <input type="file" accept=".pdf" onChange={(e) => e.target.files?.[0] && handleResumeFileSelect(e.target.files[0])} />
                    </label>
                  ) : (
                    <textarea
                      className="text-input-area"
                      style={{ minHeight: "180px", width: "100%", padding: "12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "12px", boxSizing: "border-box" }}
                      placeholder="Paste your resume content here (Education, Skills, Projects, Experience)..."
                      value={resumeText}
                      onChange={(e) => setResumeText(e.target.value)}
                    />
                  )}
                  {(resumeSkillsExtracted.length > 0 || skills.some(s => Boolean(s.isResumeClaimed))) && (() => {
                    const extractedList = resumeSkillsExtracted.length > 0
                      ? resumeSkillsExtracted.map(s => s?.name || s)
                      : skills.filter(s => Boolean(s.isResumeClaimed)).map(s => s.name);
                    return (
                      <div className="success-box" style={{ marginTop: "12px", display: "block" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "8px" }}>
                          <CheckCircle2 size={16} />
                          <span>Extracted <b>{extractedList.length}</b> skills from your resume:</span>
                        </div>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                          {extractedList.map(skName => (
                            <span key={skName} style={{ fontSize: "11px", fontWeight: 600, background: "#ffffff", color: "#065f46", border: "1px solid #a7f3d0", padding: "3px 9px", borderRadius: "999px" }}>
                              {skName}
                            </span>
                          ))}
                        </div>
                      </div>
                    );
                  })()}
                </section>

                {/* RIGHT COLUMN: JOB DESCRIPTION INPUT */}
                <section className="panel" style={{ padding: "20px", borderRadius: "12px" }}>
                  <div className="panel-head" style={{ marginBottom: "14px" }}>
                    <div>
                      <h3 style={{ fontSize: "16px", fontWeight: 700, color: "#1e1b4b" }}>Target Job Description</h3>
                      <p style={{ fontSize: "12px", color: "#64748b" }}>Provide the job description text or upload JD PDF</p>
                    </div>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "12px" }}>
                    <input
                      type="text"
                      placeholder="Company Name (e.g., Infosys, TCS)"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      style={{ padding: "9px 12px", borderRadius: "6px", border: "1px solid #cbd5e1", fontSize: "12px" }}
                    />
                    <input
                      type="text"
                      placeholder="Target Role (e.g., Full Stack Developer)"
                      value={jobTitle}
                      onChange={(e) => setJobTitle(e.target.value)}
                      style={{ padding: "9px 12px", borderRadius: "6px", border: "1px solid #cbd5e1", fontSize: "12px" }}
                    />
                  </div>

                  <div className="mode-tabs" style={{ marginBottom: "14px" }}>
                    <button className={`mode-tab ${jdMode === "text" ? "active" : ""}`} onClick={() => setJdMode("text")}>
                      Paste JD Text
                    </button>
                    <button className={`mode-tab ${jdMode === "upload" ? "active" : ""}`} onClick={() => setJdMode("upload")}>
                      Upload JD PDF
                    </button>
                  </div>

                  {jdMode === "upload" ? (
                    <label className="dropzone" style={{ minHeight: "180px", cursor: "pointer", border: "2px dashed #cbd5e1", borderRadius: "10px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "20px", background: "#f8fafc" }}>
                      <UploadCloud size={32} color="#6855d9" style={{ marginBottom: "8px" }} />
                      <b style={{ fontSize: "14px", color: "#1e1b4b" }}>{jdFile ? jdFile.name : "Select Job Description (.PDF)"}</b>
                      <small style={{ color: "#64748b", marginTop: "4px" }}>{jdFile ? `${(jdFile.size / 1024).toFixed(1)} KB selected` : "Click to browse and upload JD PDF"}</small>
                      <input type="file" accept=".pdf" onChange={(e) => setJdFile(e.target.files?.[0])} />
                    </label>
                  ) : (
                    <textarea
                      className="text-input-area"
                      style={{ minHeight: "180px", width: "100%", padding: "12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "12px", boxSizing: "border-box" }}
                      placeholder="Paste company job description text here..."
                      value={jdText}
                      onChange={(e) => setJdText(e.target.value)}
                    />
                  )}
                </section>
              </div>

              {analysisError && (
                <div style={{ background: "#fef2f2", border: "1px solid #fecaca", color: "#b91c1c", padding: "12px 16px", borderRadius: "10px", fontSize: "13px", fontWeight: 600, maxWidth: "680px", margin: "0 auto 18px", display: "flex", alignItems: "center", gap: "8px" }}>
                  <AlertCircle size={17} style={{ flexShrink: 0 }} />
                  <span>{analysisError}</span>
                </div>
              )}

              {/* ACTION TRIGGER BUTTON */}
              <div style={{ textAlign: "center", marginBottom: "28px" }}>
                <button
                  className="primary"
                  style={{ height: "48px", padding: "0 36px", fontSize: "14px", borderRadius: "12px", fontWeight: 700 }}
                  disabled={analyzingBoth}
                  onClick={handleAnalyzeResumeAndJob}
                >
                  <Sparkles size={18} /> {analyzingBoth ? "AI Analyzing Skills & Requirements..." : "Analyze Skill Match & Gap"}
                </button>
              </div>

              {/* DIFFERENT STUDENT-FRIENDLY UI/UX RESULTS DESIGN */}
              {gapAnalysis && (
                <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "14px", padding: "24px", boxShadow: "0 4px 20px rgba(0,0,0,0.04)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #f1f5f9", paddingBottom: "16px", marginBottom: "20px" }}>
                    <div>
                      <h3 style={{ fontSize: "18px", fontWeight: 800, color: "#1e1b4b", margin: "0 0 4px" }}>
                        Skill Gap Analysis Result: {gapAnalysis.jobTitle || jobTitle || "Target Role"}
                      </h3>
                      <p style={{ fontSize: "13px", color: "#64748b", margin: 0 }}>
                        Company: <b>{gapAnalysis.companyName || companyName || "Target Company"}</b>
                      </p>
                    </div>
                    <button className="primary" style={{ height: "38px", fontSize: "12px" }} onClick={() => setPage("SkillGap")}>
                      View Prioritized Breakdown ➔
                    </button>
                  </div>

                  {/* METRIC CARDS */}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px", marginBottom: "20px" }}>
                    <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: "10px", padding: "18px", textAlign: "center" }}>
                      <span style={{ fontSize: "12px", fontWeight: 700, color: "#166534", textTransform: "uppercase", letterSpacing: "0.5px" }}>Overall Match Score</span>
                      <div style={{ fontSize: "36px", fontWeight: 800, color: "#15803d", margin: "6px 0" }}>{gapAnalysis.matchPercentage}%</div>
                      <p style={{ fontSize: "12px", color: "#166534", margin: 0 }}>Demonstrated skills align with role requirements</p>
                    </div>
                    <div style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: "10px", padding: "18px", textAlign: "center" }}>
                      <span style={{ fontSize: "12px", fontWeight: 700, color: "#991b1b", textTransform: "uppercase", letterSpacing: "0.5px" }}>Identified Skill Gap</span>
                      <div style={{ fontSize: "36px", fontWeight: 800, color: "#b91c1c", margin: "6px 0" }}>{gapAnalysis.gapPercentage}%</div>
                      <p style={{ fontSize: "12px", color: "#991b1b", margin: 0 }}>Missing or partially aligned competencies</p>
                    </div>
                  </div>

                  {/* POINTS-WISE SUMMARY CALLOUT */}
                  <div style={{ marginBottom: "20px" }}>
                    {renderAssessmentSummaryBox(gapAnalysis, startedSkills, "#6855d9")}
                  </div>

                  {/* 3 COLORFUL SKILL TAG COMPARTMENTS */}
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "16px" }}>
                    <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "16px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "10px" }}>
                        <CheckCircle2 size={16} color="#16a34a" />
                        <b style={{ fontSize: "13px", color: "#15803d" }}>Matching Skills ({gapAnalysis.matchingSkills.length})</b>
                      </div>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                        {gapAnalysis.matchingSkills.map(s => (
                          <span key={s} style={{ background: "#ecfdf5", color: "#065f46", border: "1px solid #a7f3d0", padding: "4px 10px", borderRadius: "20px", fontSize: "11px", fontWeight: 600 }}>
                            ✓ {s}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "16px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "10px" }}>
                        <AlertCircle size={16} color="#dc2626" />
                        <b style={{ fontSize: "13px", color: "#b91c1c" }}>Missing Skills to Learn ({gapAnalysis.missingSkills.length})</b>
                      </div>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                        {gapAnalysis.missingSkills.map(s => (
                          <span key={s} style={{ background: "#fef2f2", color: "#991b1b", border: "1px solid #fecaca", padding: "4px 10px", borderRadius: "20px", fontSize: "11px", fontWeight: 600 }}>
                            ✕ {s}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "16px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "10px" }}>
                        <RefreshCw size={16} color="#d97706" />
                        <b style={{ fontSize: "13px", color: "#b45309" }}>Skills to Revise ({gapAnalysis.partiallyMatchingSkills.length})</b>
                      </div>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                        {gapAnalysis.partiallyMatchingSkills.map(s => (
                          <span key={s} style={{ background: "#fffbeb", color: "#92400e", border: "1px solid #fde68a", padding: "4px 10px", borderRadius: "20px", fontSize: "11px", fontWeight: 600 }}>
                            ⟳ {s}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ================================================================= */}
          {/* PAGE 3: SMART SKILL GAP ANALYSIS (NEAT, CLEAN & PRIORITIZED)       */}
          {/* ================================================================= */}
          {page === "SkillGap" && (
            <div>
              <button
                className="back-btn"
                onClick={handleBackNavigation}
              >
                {getBackLabel()}
              </button>

              <div className="page-heading">
                <div>
                  <h1>Smart Skill Gap Analysis</h1>
                  <p>See which skills to learn next, what to revise, and what you already know.</p>
                </div>
                {hasUploadedResume && (
                  <button className="primary" onClick={() => setPage("LearningPath")}>
                    <BookOpen size={16} /> Open Learning Roadmap
                  </button>
                )}
              </div>

              {!hasUploadedResume ? (
                <div className="panel" style={{ padding: "44px 28px", textAlign: "center", borderRadius: "16px", border: "1.5px dashed #cbd5e1", background: "#ffffff" }}>
                  <div style={{ width: "56px", height: "56px", borderRadius: "14px", background: "#eef2ff", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 14px" }}>
                    <Sparkles size={26} color="#4f46e5" />
                  </div>
                  <h3 style={{ fontSize: "18px", fontWeight: 800, color: "#1e1b4b", margin: "0 0 8px" }}>
                    Upload Your Resume First
                  </h3>
                  <p style={{ fontSize: "13.5px", color: "#64748b", maxWidth: "540px", margin: "0 auto 22px", lineHeight: "1.55" }}>
                    We do not show skill gaps before reading your resume. Upload your PDF resume or analyze it with a target job first.
                  </p>
                  <div style={{ display: "flex", justifyContent: "center", gap: "12px", flexWrap: "wrap" }}>
                    <label className="primary" style={{ cursor: uploadingResume ? "wait" : "pointer", display: "inline-flex", alignItems: "center", gap: "7px" }}>
                      <UploadCloud size={16} />
                      {uploadingResume ? "Uploading Resume..." : "Upload Resume (.PDF)"}
                      <input
                        type="file"
                        accept=".pdf"
                        disabled={uploadingResume}
                        style={{ display: "none" }}
                        onChange={(e) => {
                          if (e.target.files?.[0]) handleResumeFileSelect(e.target.files[0]);
                        }}
                      />
                    </label>
                    <button className="outline" onClick={() => setPage("Analysis")}>
                      Open Resume &amp; JD Analyzer ➔
                    </button>
                  </div>
                </div>
              ) : !gapAnalysis ? (
                <div className="panel" style={{ padding: "36px 28px", textAlign: "center", borderRadius: "16px", border: "1.5px dashed #cbd5e1", background: "#ffffff" }}>
                  <div style={{ width: "54px", height: "54px", borderRadius: "14px", background: "#eef2ff", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 14px" }}>
                    <Sparkles size={26} color="#4f46e5" />
                  </div>
                  <h3 style={{ fontSize: "18px", fontWeight: 800, color: "#1e1b4b", margin: "0 0 8px" }}>
                    No Skill Gap Analysis Run Yet
                  </h3>
                  <p style={{ fontSize: "13.5px", color: "#64748b", maxWidth: "560px", margin: "0 auto 22px", lineHeight: "1.55" }}>
                    We won&apos;t assume or mark skills as completed until you compare your resume against a job description. Upload or paste your Resume &amp; Target JD to uncover your priority gaps and verified matches.
                  </p>
                  <div style={{ display: "flex", justifyContent: "center", gap: "12px", flexWrap: "wrap" }}>
                    <button className="primary" onClick={() => setPage("Analysis")}>
                      Analyze My Resume &amp; JD ➔
                    </button>
                    {hasUploadedResume && (
                      <button className="outline" onClick={() => setPage("LearningPath")}>
                        Explore Learning Path ➔
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
                  {/* 0. OVERALL MATCH %, GAP % & AI SUMMARY */}
                  <div className="panel" style={{ padding: "22px", borderRadius: "14px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px", marginBottom: "16px" }}>
                      <div>
                        <h3 style={{ fontSize: "16.5px", fontWeight: 800, color: "#1e1b4b", margin: 0 }}>
                          {gapAnalysis.jobTitle || jobTitle || "Target Role"} · {gapAnalysis.companyName || companyName || "Target Company"}
                        </h3>
                      </div>
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "14px", marginBottom: "16px" }}>
                      <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: "10px", padding: "16px", textAlign: "center" }}>
                        <span style={{ fontSize: "11.5px", fontWeight: 700, color: "#166534", textTransform: "uppercase", letterSpacing: "0.5px" }}>Overall Match Score</span>
                        <div style={{ fontSize: "32px", fontWeight: 800, color: "#15803d", margin: "4px 0" }}>{gapAnalysis.matchPercentage}%</div>
                        <p style={{ fontSize: "12px", color: "#166534", margin: 0 }}>Aligned with role requirements</p>
                      </div>
                      <div style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: "10px", padding: "16px", textAlign: "center" }}>
                        <span style={{ fontSize: "11.5px", fontWeight: 700, color: "#991b1b", textTransform: "uppercase", letterSpacing: "0.5px" }}>Identified Skill Gap</span>
                        <div style={{ fontSize: "32px", fontWeight: 800, color: "#b91c1c", margin: "4px 0" }}>{gapAnalysis.gapPercentage}%</div>
                        <p style={{ fontSize: "12px", color: "#991b1b", margin: 0 }}>Missing or partial competencies</p>
                      </div>
                    </div>
                    {renderAssessmentSummaryBox(gapAnalysis, startedSkills, "#6366f1")}
                  </div>
                  {/* 1. HIGHLIGHTED PRIORITY COMPARTMENT (PROMINENT AT STARTING) */}
                  <div style={{ background: "linear-gradient(180deg, #fbfaff 0%, #ffffff 100%)", border: "1px solid #d8b4fe", borderRadius: "14px", padding: "24px", borderLeft: "6px solid #6855d9", boxShadow: "0 6px 20px rgba(104,85,217,0.08)" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px", flexWrap: "wrap" }}>
                      <span style={{ background: "#6855d9", color: "#fff", padding: "4px 14px", borderRadius: "20px", fontSize: "11px", fontWeight: 700, letterSpacing: "0.5px" }}>
                        PRIORITY · FIRST ONE
                      </span>
                      <b style={{ fontSize: "16px", color: "#1e1b4b" }}>Top Skills to Learn First</b>
                    </div>
                    <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 18px", lineHeight: "1.5" }}>
                      Skills missing for {gapAnalysis.companyName || "this role"}. Learn these first to raise your match score.
                    </p>

                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "14px" }}>
                      {(gapAnalysis.missingSkills || []).map(skill => (
                        <div key={skill} style={{ background: "#f5f3ff", border: "1px solid #ddd6fe", borderRadius: "10px", padding: "14px", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                          <div>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                              <b style={{ fontSize: "14px", color: "#4c1d95" }}>{skill}</b>
                              <span style={{ fontSize: "10px", background: "#ede9fe", color: "#6855d9", padding: "3px 8px", borderRadius: "6px", fontWeight: 700 }}>
                                Priority
                              </span>
                            </div>
                            <p style={{ fontSize: "12px", color: "#5b21b6", margin: "0 0 12px", lineHeight: "1.45" }}>
                              {getSkillTip(skill)}
                            </p>
                          </div>
                          <button
                            className="primary"
                            style={{ minHeight: "34px", height: "34px", fontSize: "11.5px", padding: "0 14px", borderRadius: "8px", width: "fit-content" }}
                            onClick={() => setPage("LearningPath")}
                          >
                            Start on Roadmap ➔
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 2. SECOND COMPARTMENT (REVISION FOCUS) */}
                  <div style={{ background: "#ffffff", border: "1px solid #bae6fd", borderRadius: "14px", padding: "24px", borderLeft: "6px solid #0284c7" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px", flexWrap: "wrap" }}>
                      <span style={{ background: "#0284c7", color: "#fff", padding: "4px 14px", borderRadius: "20px", fontSize: "11px", fontWeight: 700, letterSpacing: "0.5px" }}>
                        SECOND · REVISION FOCUS
                      </span>
                      <b style={{ fontSize: "16px", color: "#0c4a6e" }}>Skills to Revise &amp; Verify</b>
                    </div>
                    <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 18px", lineHeight: "1.5" }}>
                      Practice these skills and pass a quick quiz to prove them.
                    </p>

                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "14px" }}>
                      {(gapAnalysis.partiallyMatchingSkills || []).map(skill => (
                        <div key={skill} style={{ background: "#f0f9ff", border: "1px solid #bae6fd", borderRadius: "10px", padding: "14px", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                          <div>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                              <b style={{ fontSize: "14px", color: "#0369a1" }}>{skill}</b>
                              <span style={{ fontSize: "10px", background: "#e0f2fe", color: "#0284c7", padding: "3px 8px", borderRadius: "6px", fontWeight: 700 }}>
                                Second Focus
                              </span>
                            </div>
                            <p style={{ fontSize: "12px", color: "#075985", margin: "0 0 12px", lineHeight: "1.45" }}>
                              {getSkillTip(skill)}
                            </p>
                          </div>
                          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                            <button
                              className="outline"
                              style={{ minHeight: "34px", height: "34px", fontSize: "11.5px", padding: "0 14px", borderRadius: "8px" }}
                              onClick={() => setPage("LearningPath")}
                            >
                              Review Concepts ➔
                            </button>
                            <button
                              className="primary"
                              style={{ minHeight: "34px", height: "34px", fontSize: "11.5px", padding: "0 14px", borderRadius: "8px" }}
                              onClick={() => setPage("Assessment")}
                            >
                              Verify via Quiz ➔
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 3. DEMONSTRATED STRENGTHS COMPARTMENT */}
                  <div style={{ background: "#ffffff", border: "1px solid #bbf7d0", borderRadius: "14px", padding: "24px", borderLeft: "6px solid #16a34a" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px", flexWrap: "wrap" }}>
                      <span style={{ background: "#16a34a", color: "#fff", padding: "4px 14px", borderRadius: "20px", fontSize: "11px", fontWeight: 700, letterSpacing: "0.5px" }}>
                        ✓ MATCHED SKILLS
                      </span>
                      <b style={{ fontSize: "16px", color: "#14532d" }}>Verified &amp; Matched Skills</b>
                    </div>
                    <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 18px", lineHeight: "1.5" }}>
                      Skills passed in quizzes or learning checks count as verified and boost your match score automatically.
                    </p>

                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "14px" }}>
                      {(gapAnalysis.matchingSkills || []).map(skill => {
                        const verifiedList = gapAnalysis.verifiedSkills || [];
                        const isAssessmentVerified = verifiedList.some(v => v.toLowerCase() === skill.toLowerCase()) ||
                          startedSkills.some(ss => ss.name.toLowerCase() === skill.toLowerCase());
                        return (
                          <div key={skill} style={{ background: isAssessmentVerified ? "#f0fdf4" : "#fffbeb", border: isAssessmentVerified ? "1px solid #bbf7d0" : "1px solid #fde68a", borderRadius: "10px", padding: "14px" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px", gap: "6px" }}>
                              <b style={{ fontSize: "14px", color: isAssessmentVerified ? "#15803d" : "#92400e" }}>
                                {isAssessmentVerified ? `✓ ${skill}` : skill}
                              </b>
                              <span style={{
                                fontSize: "10px",
                                background: isAssessmentVerified ? "#dcfce7" : "#fef3c7",
                                color: isAssessmentVerified ? "#166534" : "#b45309",
                                padding: "3px 8px",
                                borderRadius: "6px",
                                fontWeight: 700
                              }}>
                                {isAssessmentVerified ? "Verified" : "On Resume · Take Quiz"}
                              </span>
                            </div>
                            <p style={{ fontSize: "11px", color: isAssessmentVerified ? "#166534" : "#78350f", margin: 0, lineHeight: "1.4" }}>
                              {isAssessmentVerified
                                ? "Verified through your quiz or learning check."
                                : "Listed on your resume. Pass a quick quiz or module check to verify it."}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {page === "Assessment" && (
            <div>
              <button
                className="back-btn"
                onClick={handleBackNavigation}
              >
                {getBackLabel()}
              </button>

              <div className="page-heading">
                <div>
                  <h1>Skill Assessment & Practice</h1>
                  <p>Pick your level and topic. Get all answers right to grow your skill score (+8%).</p>
                </div>
              </div>

              {!hasUploadedResume ? (
                <div style={{ background: "#ffffff", border: "1.5px dashed #cbd5e1", borderRadius: "14px", padding: "44px 28px", textAlign: "center" }}>
                  <div style={{ width: "56px", height: "56px", borderRadius: "50%", background: "#ecfdf5", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 14px" }}>
                    <Brain size={26} color="#059669" />
                  </div>
                  <h3 style={{ fontSize: "18px", fontWeight: 800, color: "#1e1b4b", margin: "0 0 8px" }}>
                    Upload Your Resume & Target Skills First
                  </h3>
                  <p style={{ fontSize: "13.5px", color: "#64748b", maxWidth: "540px", margin: "0 auto 22px", lineHeight: "1.55" }}>
                    Upload your resume and compare it with a job description first so your quiz topics match your goals.
                  </p>
                  <div style={{ display: "flex", justifyContent: "center", gap: "12px", flexWrap: "wrap" }}>
                    <label className="primary" style={{ cursor: uploadingResume ? "wait" : "pointer", display: "inline-flex", alignItems: "center", gap: "7px" }}>
                      <UploadCloud size={16} />
                      {uploadingResume ? "Uploading Resume..." : "Upload Resume (.PDF)"}
                      <input
                        type="file"
                        accept=".pdf"
                        disabled={uploadingResume}
                        style={{ display: "none" }}
                        onChange={(e) => {
                          if (e.target.files?.[0]) handleResumeFileSelect(e.target.files[0]);
                        }}
                      />
                    </label>
                    <button className="outline" onClick={() => setPage("Analysis")}>
                      Open Resume &amp; JD Analyzer ➔
                    </button>
                  </div>
                </div>
              ) : (
                <>
              {/* DIFFICULTY SELECTOR AT STARTING */}
              <div style={{ background: "#ffffff", padding: "16px 20px", borderRadius: "12px", border: "1px solid #e2e8f0", marginBottom: "20px", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "12px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                  <span style={{ fontSize: "13px", fontWeight: 700, color: "#1e1b4b" }}>1. Choose Difficulty Level:</span>
                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                    {[
                      { label: "Beginner", apiVal: "Beginner" },
                      { label: "Intermediate", apiVal: "Intermediate" },
                      { label: "Advanced", apiVal: "Advanced" }
                    ].map(diff => {
                      const isActive = difficulty === diff.label || (difficulty === "All" && diff.label === "Beginner");
                      return (
                        <button
                          key={diff.label}
                          style={{
                            padding: "7px 16px",
                            borderRadius: "20px",
                            border: isActive ? "1px solid #4f46e5" : "1px solid #e2e8f0",
                            fontSize: "12.5px",
                            fontWeight: 600,
                            cursor: "pointer",
                            background: isActive ? "#4f46e5" : "#f8fafc",
                            color: isActive ? "#ffffff" : "#475569"
                          }}
                          onClick={async () => {
                            const sId = student?.studentId || student?.id;
                            setDifficulty(diff.label);
                            setQuizStarted(false);
                            setCurrentQIdx(0);
                            setAnswers({});
                            setQuizResult(null);
                            await loadRotatingQuizBatch(selectedAssessmentId, diff.apiVal, sId, false);
                          }}
                        >
                          {diff.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* TOPIC COMPARTMENTS SELECTOR BELOW DIFFICULTY LEVEL */}
              <div style={{ marginBottom: "20px" }}>
                <div style={{ fontSize: "13px", fontWeight: 700, color: "#1e1b4b", marginBottom: "8px" }}>
                  {matchedAssessmentTopics.length > 0
                    ? "2. Select Skill Topic (Matched to Your Resume & Target Role):"
                    : "2. Select Skill Topic to Assess:"}
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "12px" }}>
                  {tailoredAssessmentTopics.map(topic => {
                    const TopicIcon = topic.icon;
                    return (
                    <button
                      key={topic.id}
                      style={{
                        padding: "14px",
                        borderRadius: "10px",
                        border: selectedAssessmentId === topic.id ? "2px solid #6855d9" : "1px solid #cbd5e1",
                        background: selectedAssessmentId === topic.id ? "#f5f3ff" : "#ffffff",
                        textAlign: "left",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: "10px",
                        transition: "all 0.16s ease"
                      }}
                      onClick={async () => {
                        const sId = student?.studentId || student?.id;
                        setSelectedAssessmentId(topic.id);
                        setQuizStarted(false);
                        setCurrentQIdx(0);
                        setAnswers({});
                        setQuizResult(null);
                        await loadRotatingQuizBatch(topic.id, difficulty, sId, false);
                      }}
                    >
                      <span style={{ width: "36px", height: "36px", borderRadius: "9px", background: selectedAssessmentId === topic.id ? "#ede9fe" : "#f1f5f9", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                        <TopicIcon size={18} color={topic.color || "#4f46e5"} />
                      </span>
                      <div>
                        <b style={{ fontSize: "13px", color: selectedAssessmentId === topic.id ? "#4f46e5" : "#1e1b4b" }}>{topic.name}</b>
                        <small style={{ display: "block", color: "#64748b", fontSize: "11.5px" }}>Multiple Choice Questions</small>
                      </div>
                    </button>
                    );
                  })}
                </div>

                {!quizStarted && (
                  <div style={{ marginTop: "18px", display: "flex", justifyContent: "flex-end" }}>
                    <button
                      className="primary"
                      style={{ height: "44px", padding: "0 26px", fontSize: "14px", fontWeight: 700, borderRadius: "10px" }}
                      onClick={async () => {
                        const sId = student?.studentId || student?.id;
                        const hadResult = Boolean(quizResult);
                        setCurrentQIdx(0);
                        setAnswers({});
                        setQuizResult(null);
                        await loadRotatingQuizBatch(selectedAssessmentId, difficulty, sId, hadResult);
                        setQuizStarted(true);
                        try {
                          window.history.pushState(
                            { skillvergePage: "Assessment", depth: pageHistoryRef.current.length, quizActive: true },
                            "",
                            "#assessment-quiz"
                          );
                        } catch (e) {}
                      }}
                    >
                      Start Quiz Now ➔
                    </button>
                  </div>
                )}
              </div>

              {/* ANSWER SAVED CONFIRMATION TOAST */}
              {savedToast && (
                <div style={{ background: "#ecfdf5", border: "1px solid #a7f3d0", color: "#065f46", padding: "10px 16px", borderRadius: "10px", fontSize: "13px", display: "flex", alignItems: "center", gap: "8px", marginBottom: "16px" }}>
                  <CheckCircle2 size={16} color="#059669" />
                  <span><b>Progress Saved!</b> Your response has been saved to your session.</span>
                </div>
              )}

              {/* QUIZ INTERFACE */}
              {quizStarted && questions.length > 0 && !quizResult && (
                <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "14px", padding: "24px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px", borderBottom: "1px solid #f1f5f9", paddingBottom: "12px" }}>
                    <span style={{ fontSize: "13.5px", fontWeight: 700, color: "#4f46e5" }}>
                      Question {currentQIdx + 1} of {questions.length} · {Object.keys(answers).length} answered
                    </span>
                    <span style={{ fontSize: "11.5px", background: "#f1f5f9", color: "#475569", padding: "4px 10px", borderRadius: "12px", fontWeight: 600 }}>
                      Level: {questions[currentQIdx]?.difficulty || (difficulty === "All" ? "Beginner" : difficulty)}
                    </span>
                  </div>

                  <h3 style={{ fontSize: "16px", fontWeight: 700, color: "#1e1b4b", marginBottom: "20px", lineHeight: "1.5" }}>
                    {questions[currentQIdx]?.questionText}
                  </h3>

                  <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginBottom: "24px" }}>
                    {(() => {
                      const curQ = questions[currentQIdx];
                      const optA = curQ?.optionA || (Array.isArray(curQ?.options) ? curQ.options[0] : "") || "";
                      const optB = curQ?.optionB || (Array.isArray(curQ?.options) ? curQ.options[1] : "") || "";
                      const optC = curQ?.optionC || (Array.isArray(curQ?.options) ? curQ.options[2] : "") || "";
                      const optD = curQ?.optionD || (Array.isArray(curQ?.options) ? curQ.options[3] : "") || "";
                      return [
                        { key: "A", text: optA },
                        { key: "B", text: optB },
                        { key: "C", text: optC },
                        { key: "D", text: optD }
                      ].map(opt => (
                        <label
                          key={opt.key}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "12px",
                            padding: "12px 16px",
                            borderRadius: "8px",
                            border: answers[curQ?.id] === opt.key ? "2px solid #6855d9" : "1px solid #cbd5e1",
                            background: answers[curQ?.id] === opt.key ? "#f5f3ff" : "#ffffff",
                            cursor: "pointer"
                          }}
                        >
                          <input
                            type="radio"
                            name={`q_${curQ?.id}`}
                            checked={answers[curQ?.id] === opt.key}
                            onChange={() => setAnswers({ ...answers, [curQ?.id]: opt.key })}
                          />
                          <span style={{ fontSize: "13px", color: "#334155" }}>
                            <b>{opt.key}.</b> {opt.text}
                          </span>
                        </label>
                      ));
                    })()}
                  </div>

                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
                    <div style={{ display: "flex", gap: "8px" }}>
                      <button
                        className="outline"
                        disabled={currentQIdx === 0}
                        onClick={() => setCurrentQIdx(prev => Math.max(0, prev - 1))}
                      >
                        Previous
                      </button>
                      <button
                        className="outline"
                        style={{ color: "#4f46e5", borderColor: "#c7d2fe" }}
                        onClick={saveQuizDraft}
                      >
                        <Save size={14} /> Save Progress
                      </button>
                    </div>

                    <div style={{ display: "flex", gap: "8px" }}>
                      {currentQIdx < questions.length - 1 && (
                        <button
                          className="outline"
                          onClick={() => {
                            saveQuizDraft();
                            setCurrentQIdx(prev => prev + 1);
                          }}
                        >
                          Save & Next ➔
                        </button>
                      )}
                      <button
                        className="btn-success"
                        disabled={submittingQuiz || questions.filter(q => answers[q.id] !== undefined).length < questions.length}
                        style={{ opacity: (submittingQuiz || questions.filter(q => answers[q.id] !== undefined).length < questions.length) ? 0.6 : 1 }}
                        onClick={handleQuizSubmit}
                      >
                        <CheckCircle2 size={15} />
                        {submittingQuiz
                          ? "Saving to Database..."
                          : questions.filter(q => answers[q.id] !== undefined).length < questions.length
                            ? `Answer All ${questions.length} Questions (${questions.filter(q => answers[q.id] !== undefined).length}/${questions.length})`
                            : "Submit & Save Quiz"}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* QUIZ RESULT SUMMARY WITH ALL-CORRECT VERIFICATION RULE */}
              {quizResult && (() => {
                const isPerfectQuiz = Boolean(quizResult.allCorrect || (quizResult.totalQuestions > 0 && quizResult.score === quizResult.totalQuestions));
                const gainedPct = quizResult.demonstratedMasteryIncrease !== undefined
                  ? quizResult.demonstratedMasteryIncrease
                  : (isPerfectQuiz ? quizResult.score * 8 : 0);
                return (
                <div style={{ background: "#ffffff", border: isPerfectQuiz ? "1px solid #bbf7d0" : "1px solid #fde68a", borderRadius: "14px", padding: "24px" }}>
                  <div style={{ textAlign: "center", marginBottom: "20px" }}>
                    <div style={{ width: "56px", height: "56px", borderRadius: "50%", background: isPerfectQuiz ? "#ecfdf5" : "#fef3c7", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 12px" }}>
                      {isPerfectQuiz ? <CheckCircle2 size={32} color="#16a34a" /> : <AlertCircle size={32} color="#d97706" />}
                    </div>
                    <h2 style={{ fontSize: "22px", fontWeight: 800, color: isPerfectQuiz ? "#166534" : "#92400e", margin: "0 0 6px" }}>
                      {isPerfectQuiz ? "All Answers Correct — Skill Mastery Verified!" : "Quiz Submitted — Review & Try Another Set"}
                    </h2>
                    <p style={{ fontSize: "14px", color: isPerfectQuiz ? "#15803d" : "#b45309", margin: "0 0 12px" }}>
                      Score: <b>{quizResult.score} / {quizResult.totalQuestions} ({quizResult.totalQuestions > 0 ? Math.round((quizResult.score / quizResult.totalQuestions) * 100) : 0}%)</b>
                    </p>
                    <span style={{
                      background: isPerfectQuiz ? "#dcfce7" : "#fef3c7",
                      color: isPerfectQuiz ? "#166534" : "#92400e",
                      border: isPerfectQuiz ? "1px solid #86efac" : "1px solid #fcd34d",
                      padding: "6px 16px",
                      borderRadius: "20px",
                      fontSize: "12px",
                      fontWeight: 700,
                      display: "inline-block"
                    }}>
                      {isPerfectQuiz
                        ? `Demonstrated Skill Increase: +${gainedPct}% Updated in PostgreSQL`
                        : `0% Increase — Answer all ${quizResult.totalQuestions} questions correctly to earn +8% mastery per competency`}
                    </span>
                  </div>

                  {/* QUESTION-BY-QUESTION FEEDBACK */}
                  <h4 style={{ fontSize: "14px", fontWeight: 700, color: "#1e1b4b", marginBottom: "12px" }}>Detailed Concept Feedback:</h4>
                  <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginBottom: "20px" }}>
                    {(quizResult.detailedFeedback || quizResult.feedback) && (quizResult.detailedFeedback || quizResult.feedback).map((fb, idx) => (
                      <div key={idx} style={{ background: fb.isCorrect ? "#f0fdf4" : "#fef2f2", border: `1px solid ${fb.isCorrect ? "#bbf7d0" : "#fecaca"}`, borderRadius: "8px", padding: "12px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "4px" }}>
                          {fb.isCorrect ? <CheckCircle2 size={16} color="#16a34a" /> : <AlertCircle size={16} color="#dc2626" />}
                          <b style={{ fontSize: "12px", color: fb.isCorrect ? "#166534" : "#991b1b" }}>
                            Question {idx + 1}: {fb.isCorrect ? "Correct" : "Incorrect"}
                          </b>
                        </div>
                        {fb.questionText && (
                          <div style={{ fontSize: "12px", fontWeight: 600, color: "#1e1b4b", marginBottom: "4px" }}>
                            {fb.questionText}
                          </div>
                        )}
                        <p style={{ fontSize: "11px", color: "#334155", margin: 0, lineHeight: "1.4" }}>
                          <b>Explanation: </b>{fb.explanation}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div style={{ display: "flex", justifyContent: "center", gap: "12px", flexWrap: "wrap" }}>
                    <button
                      className="primary"
                      onClick={async () => {
                        const sId = student?.studentId || student?.id;
                        setCurrentQIdx(0);
                        setAnswers({});
                        setQuizResult(null);
                        await loadRotatingQuizBatch(selectedAssessmentId, difficulty, sId, true);
                        setQuizStarted(true);
                      }}
                    >
                      Try Different Questions ➔
                    </button>
                    <button
                      className="outline"
                      onClick={async () => {
                        const sId = student?.studentId || student?.id;
                        setQuizStarted(false);
                        setCurrentQIdx(0);
                        setAnswers({});
                        setQuizResult(null);
                        await loadRotatingQuizBatch(selectedAssessmentId, difficulty, sId, true);
                      }}
                    >
                      Choose Another Topic
                    </button>
                  </div>
                </div>
                );
              })()}
                </>
              )}
            </div>
          )}

          {page === "Jobs" && (
            <div>
              <button
                className="back-btn"
                onClick={handleBackNavigation}
              >
                {getBackLabel()}
              </button>

              <div className="page-heading">
                <div>
                  <h1>Job Recommendations</h1>
                  <p>Jobs and internships matched to your skills.</p>
                </div>
              </div>

              {!hasUploadedResume ? (
                <div style={{ background: "#ffffff", border: "1.5px dashed #cbd5e1", borderRadius: "14px", padding: "44px 28px", textAlign: "center" }}>
                  <div style={{ width: "56px", height: "56px", borderRadius: "50%", background: "#fff7ed", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 14px" }}>
                    <BriefcaseBusiness size={26} color="#ea580c" />
                  </div>
                  <h3 style={{ fontSize: "18px", fontWeight: 800, color: "#1e1b4b", margin: "0 0 8px" }}>
                    Upload Your Resume to See Matching Roles
                  </h3>
                  <p style={{ fontSize: "13.5px", color: "#64748b", maxWidth: "520px", margin: "0 auto 22px", lineHeight: "1.55" }}>
                    We haven&apos;t received your resume yet, so matching job roles and percentage fit scores cannot be shown. Upload your resume first to unlock tailored recommendations.
                  </p>
                  <div style={{ display: "flex", justifyContent: "center", gap: "12px", flexWrap: "wrap" }}>
                    <label className="primary" style={{ cursor: uploadingResume ? "wait" : "pointer", display: "inline-flex", alignItems: "center", gap: "7px" }}>
                      <UploadCloud size={16} />
                      {uploadingResume ? "Uploading Resume..." : "Upload Resume (.PDF)"}
                      <input
                        type="file"
                        accept=".pdf"
                        disabled={uploadingResume}
                        style={{ display: "none" }}
                        onChange={(e) => {
                          if (e.target.files?.[0]) handleResumeFileSelect(e.target.files[0]);
                        }}
                      />
                    </label>
                    <button className="outline" onClick={() => setPage("Analysis")}>
                      Open Resume &amp; JD Analyzer ➔
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {/* FILTER & LIVE UPDATE BAR */}
                  <div style={{ background: "#ffffff", padding: "12px 18px", borderRadius: "12px", border: "1px solid #e2e8f0", marginBottom: "22px", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "12px" }}>
                    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
                      <span style={{ fontSize: "12.5px", fontWeight: 700, color: "#475569", marginRight: "4px" }}>Filter Opportunities:</span>
                      {["All", "Strong Match (>=75%)", "Internships", "Full-Time"].map(f => (
                        <button
                          key={f}
                          style={{
                            padding: "6px 14px",
                            borderRadius: "18px",
                            border: "none",
                            fontSize: "12px",
                            fontWeight: 600,
                            cursor: "pointer",
                            background: jobFilterType === f ? "#4f46e5" : "#f1f5f9",
                            color: jobFilterType === f ? "#ffffff" : "#475569"
                          }}
                          onClick={() => setJobFilterType(f)}
                        >
                          {f}
                        </button>
                      ))}

                      <select
                        aria-label="Filter by location"
                        value={jobFilterLocation}
                        onChange={(e) => setJobFilterLocation(e.target.value)}
                        style={{
                          padding: "6px 12px",
                          borderRadius: "18px",
                          border: "1px solid #cbd5e1",
                          fontSize: "12px",
                          fontWeight: 600,
                          background: jobFilterLocation !== "All" ? "#eef2ff" : "#f8fafc",
                          color: jobFilterLocation !== "All" ? "#4338ca" : "#334155",
                          cursor: "pointer"
                        }}
                      >
                        <option value="All">All Locations</option>
                        {(profileForm.preferredLocation || student?.preferredLocation) && (
                          <option value="__PREFERRED__">
                            Preferred: {profileForm.preferredLocation || student?.preferredLocation}
                          </option>
                        )}
                        <option value="Bengaluru">Bengaluru (Bangalore)</option>
                        <option value="Hyderabad">Hyderabad</option>
                        <option value="Chennai">Chennai</option>
                        <option value="Pune">Pune</option>
                        <option value="Mumbai">Mumbai</option>
                        <option value="Delhi NCR">Delhi NCR / Noida</option>
                        <option value="Kochi">Kochi</option>
                        <option value="Worldwide">Worldwide</option>
                        <option value="Pan India">Pan India</option>
                      </select>

                      <select
                        aria-label="Filter by work mode"
                        value={jobFilterWorkMode}
                        onChange={(e) => setJobFilterWorkMode(e.target.value)}
                        style={{
                          padding: "6px 12px",
                          borderRadius: "18px",
                          border: "1px solid #cbd5e1",
                          fontSize: "12px",
                          fontWeight: 600,
                          background: jobFilterWorkMode !== "All" ? "#ecfdf5" : "#f8fafc",
                          color: jobFilterWorkMode !== "All" ? "#047857" : "#334155",
                          cursor: "pointer"
                        }}
                      >
                        <option value="All">All Work Modes</option>
                        <option value="Remote">Remote</option>
                        <option value="Hybrid">Hybrid</option>
                        <option value="Online">Online</option>
                      </select>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                      {(profileForm.targetRole || student?.targetRole || gapAnalysis?.jobTitle) && (
                        <span style={{ fontSize: "11.5px", fontWeight: 700, color: "#4f46e5", background: "#eef2ff", padding: "4px 10px", borderRadius: "999px" }}>
                          Role: {profileForm.targetRole || student?.targetRole || gapAnalysis?.jobTitle}
                        </span>
                      )}
                      {(profileForm.preferredLocation || student?.preferredLocation) && (
                        <span style={{ fontSize: "11.5px", fontWeight: 700, color: "#0369a1", background: "#e0f2fe", padding: "4px 10px", borderRadius: "999px", display: "inline-flex", alignItems: "center", gap: "4px" }}>
                          <MapPin size={11} /> {profileForm.preferredLocation || student?.preferredLocation}
                        </span>
                      )}
                      <span style={{ fontSize: "11px", color: "#64748b", fontWeight: 600 }}>
                        Updated {jobsLastUpdated}
                      </span>
                      <button
                        type="button"
                        className="outline"
                        disabled={refreshingJobs}
                        onClick={() => refreshCurrentJobs()}
                        style={{ minHeight: "32px", height: "32px", padding: "0 12px", fontSize: "11.5px" }}
                      >
                        <RefreshCw size={13} /> {refreshingJobs ? "Updating..." : "Refresh Openings"}
                      </button>
                    </div>
                  </div>

                  {/* DYNAMIC JOB CARDS GRID (SPACIOUS, STRUCTURED & READABLE LAYOUT) */}
                  {(() => {
                    const filteredJobsList = (jobs && jobs.length > 0 ? jobs : recommendedJobsList).filter(j => {
                      if (jobFilterType === "Strong Match (>=75%)" && j.match < 75) return false;
                      if (jobFilterType === "Internships" && !(j.type || "").toLowerCase().includes("intern") && !(j.type || "").toLowerCase().includes("program")) return false;
                      if (jobFilterType === "Full-Time" && !(j.type || "").toLowerCase().includes("full-time") && !(j.type || "").toLowerCase().includes("trainee") && !(j.type || "").toLowerCase().includes("target")) return false;
                      const parsedMeta = parseLocationAndMode(j.location, j.type);
                      if (jobFilterWorkMode !== "All") {
                        const modeLower = parsedMeta.workMode.toLowerCase();
                        if (!modeLower.includes(jobFilterWorkMode.toLowerCase())) return false;
                      }
                      if (jobFilterLocation !== "All") {
                        const locLower = `${j.location || ""} ${parsedMeta.locationCity}`.toLowerCase();
                        const targetLoc = jobFilterLocation === "__PREFERRED__"
                          ? (profileForm.preferredLocation || student?.preferredLocation || "").toLowerCase()
                          : jobFilterLocation.toLowerCase();
                        if (targetLoc) {
                          const matchesPref =
                            locLower.includes(targetLoc) ||
                            (targetLoc.includes("bangalore") && locLower.includes("bengaluru")) ||
                            (targetLoc.includes("bengaluru") && locLower.includes("bangalore")) ||
                            (targetLoc.includes("delhi") && (locLower.includes("delhi") || locLower.includes("noida") || locLower.includes("gurgaon") || locLower.includes("gurugram"))) ||
                            (targetLoc.includes("remote") && (locLower.includes("remote") || locLower.includes("online"))) ||
                            (targetLoc.includes("online") && (locLower.includes("online") || locLower.includes("remote"))) ||
                            (jobFilterLocation === "__PREFERRED__" && Boolean(j.matchesLocation)) ||
                            locLower.includes("pan india") ||
                            locLower.includes("worldwide");
                          if (!matchesPref) return false;
                        }
                      }
                      return true;
                    });
                    if (filteredJobsList.length === 0) {
                      return (
                        <div className="panel" style={{ padding: "36px 24px", textAlign: "center" }}>
                          <MapPin size={28} color="#4f46e5" style={{ marginBottom: "10px" }} />
                          <h3 style={{ fontSize: "16px", fontWeight: 700, color: "#1e1b4b", margin: "0 0 6px" }}>No openings match that filter</h3>
                          <p style={{ fontSize: "13px", color: "#64748b", margin: "0 0 16px" }}>Reset your opportunity, location, or work mode filter to view all verified student roles.</p>
                          <button
                            type="button"
                            className="primary"
                            onClick={() => {
                              setJobFilterType("All");
                              setJobFilterLocation("All");
                              setJobFilterWorkMode("All");
                            }}
                          >
                            Show All Opportunities
                          </button>
                        </div>
                      );
                    }
                    return (
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(420px, 1fr))", gap: "22px" }}>
                    {filteredJobsList
                    .map(job => {
                      const verifiedList = job.verifiedMatchedSkills || [];
                      const { locationCity, workMode } = parseLocationAndMode(job.location, job.type);
                      const isRemoteOrOnline = /remote|online/i.test(workMode);
                      const { courseVal, branchesVal, cgpaVal, applyByVal } = parseEligibilityFields(job.eligibility, job.deadline);
                      const cleanContactEmail = String(job.recruiterEmail || "").trim();
                      const hasDirectEmail = Boolean(cleanContactEmail && cleanContactEmail.toLowerCase() !== "careers@skillverge.io");
                      return (
                      <div key={job.id} className="panel job-card" style={{ padding: "24px", display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "18px", border: job.matchesTargetRole ? "1.5px solid #c7d2fe" : undefined }}>
                        <div>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px", marginBottom: "8px" }}>
                            <div style={{ minWidth: 0 }}>
                              <b style={{ fontSize: "17px", color: "#1e1b4b", display: "block", lineHeight: "1.35" }}>{job.role}</b>
                              <p style={{ fontSize: "13px", color: "#64748b", margin: "4px 0 0" }}>{job.company}</p>
                            </div>
                            <span style={{ fontSize: "12px", fontWeight: 800, background: job.match >= 75 ? "#ecfdf5" : "#fef3c7", color: job.match >= 75 ? "#047857" : "#b45309", padding: "5px 11px", borderRadius: "8px", whiteSpace: "nowrap", flexShrink: 0 }}>
                              {job.match}% Match
                            </span>
                          </div>

                          <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", marginBottom: "14px" }}>
                            <span style={{ fontSize: "11px", fontWeight: 700, color: "#4f46e5", background: "#eef2ff", padding: "3px 9px", borderRadius: "6px" }}>
                              {job.type || "Student Opening"}
                            </span>
                            <span style={{
                              fontSize: "11px",
                              fontWeight: 700,
                              color: isRemoteOrOnline ? "#047857" : "#4338ca",
                              background: isRemoteOrOnline ? "#ecfdf5" : "#e0e7ff",
                              padding: "3px 9px",
                              borderRadius: "6px"
                            }}>
                              {workMode}
                            </span>
                            {job.matchesTargetRole && (
                              <span style={{ fontSize: "11px", fontWeight: 700, color: "#059669", background: "#ecfdf5", padding: "3px 9px", borderRadius: "6px" }}>
                                Matches Target Role
                              </span>
                            )}
                            {job.matchesLocation && (
                              <span style={{ fontSize: "11px", fontWeight: 700, color: "#0369a1", background: "#e0f2fe", padding: "3px 9px", borderRadius: "6px", display: "inline-flex", alignItems: "center", gap: "4px" }}>
                                <MapPin size={11} /> Matches Location
                              </span>
                            )}
                            {job.postedLabel && (
                              <span style={{ fontSize: "11px", fontWeight: 600, color: "#64748b" }}>
                                {job.postedLabel}
                              </span>
                            )}
                          </div>

                          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginBottom: "16px" }}>
                            {(job.skills || []).map(s => {
                              const isVerifiedSkill = verifiedList.some(v => v.toLowerCase() === s.toLowerCase());
                              return (
                                <span key={s} style={{
                                  background: isVerifiedSkill ? "#ecfdf5" : "#f1f5f9",
                                  color: isVerifiedSkill ? "#15803d" : "#334155",
                                  border: isVerifiedSkill ? "1px solid #bbf7d0" : "1px solid transparent",
                                  padding: "4px 10px",
                                  borderRadius: "6px",
                                  fontSize: "11.5px",
                                  fontWeight: 600
                                }}>
                                  {isVerifiedSkill ? `✓ ${s}` : s}
                                </span>
                              );
                            })}
                          </div>

                          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                            <div style={{ background: "#f8fafc", padding: "14px 16px", borderRadius: "12px", border: "1px solid #e2e8f0" }}>
                              <div style={{ fontSize: "10.5px", fontWeight: 800, color: "#4f46e5", textTransform: "uppercase", letterSpacing: "0.7px", marginBottom: "8px" }}>
                                Job &amp; Eligibility Details
                              </div>
                              <div style={{ display: "grid", gridTemplateColumns: "98px 1fr", rowGap: "7px", columnGap: "10px", fontSize: "12.5px", lineHeight: "1.5" }}>
                                <span style={{ color: "#64748b", fontWeight: 600 }}>Location</span>
                                <span style={{ color: "#1e1b4b", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: "5px" }}>
                                  <MapPin size={13} color="#4f46e5" style={{ flexShrink: 0 }} />
                                  <span>{locationCity}</span>
                                </span>

                                <span style={{ color: "#64748b", fontWeight: 600 }}>Work Mode</span>
                                <span style={{ color: isRemoteOrOnline ? "#047857" : "#4338ca", fontWeight: 700 }}>{workMode}</span>

                                <span style={{ color: "#64748b", fontWeight: 600 }}>Courses</span>
                                <span style={{ color: "#1e1b4b", fontWeight: 600 }}>{courseVal}</span>

                                <span style={{ color: "#64748b", fontWeight: 600 }}>Branches</span>
                                <span style={{ color: "#334155" }}>{branchesVal}</span>

                                <span style={{ color: "#64748b", fontWeight: 600 }}>CGPA / %</span>
                                <span style={{ color: "#334155" }}>{cgpaVal}</span>

                                <span style={{ color: "#64748b", fontWeight: 600 }}>Apply By</span>
                                <span style={{ color: "#0f766e", fontWeight: 600 }}>{applyByVal}</span>

                                <span style={{ color: "#64748b", fontWeight: 600 }}>HR / Website</span>
                                {hasDirectEmail ? (
                                  <div style={{ display: "inline-flex", alignItems: "center", gap: "8px", flexWrap: "wrap", minWidth: 0 }}>
                                    <a
                                      href={`mailto:${cleanContactEmail}`}
                                      style={{ color: "#4f46e5", fontWeight: 600, textDecoration: "none", wordBreak: "break-word" }}
                                    >
                                      {cleanContactEmail}
                                    </a>
                                    <button
                                      type="button"
                                      onClick={() => handleCopyEmail(job.id, cleanContactEmail)}
                                      title="Copy contact email"
                                      style={{
                                        display: "inline-flex",
                                        alignItems: "center",
                                        gap: "4px",
                                        padding: "2px 8px",
                                        borderRadius: "6px",
                                        border: "1px solid #cbd5e1",
                                        background: copiedEmailKey === job.id ? "#ecfdf5" : "#ffffff",
                                        color: copiedEmailKey === job.id ? "#047857" : "#475569",
                                        fontSize: "11px",
                                        fontWeight: 600,
                                        cursor: "pointer"
                                      }}
                                    >
                                      {copiedEmailKey === job.id ? <Check size={11} /> : <Copy size={11} />}
                                      {copiedEmailKey === job.id ? "Copied" : "Copy"}
                                    </button>
                                  </div>
                                ) : (
                                  <div style={{ display: "inline-flex", alignItems: "center", gap: "8px", flexWrap: "wrap", minWidth: 0 }}>
                                    <a
                                      href={normalizeExternalUrl(job.url)}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      style={{ color: "#4f46e5", fontWeight: 600, textDecoration: "none", wordBreak: "break-word" }}
                                    >
                                      {formatPortalLabel(job.url)}
                                    </a>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>

                        <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", borderTop: "1px solid #f1f5f9", paddingTop: "12px" }}>
                          <a
                            href={normalizeExternalUrl(job.url)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="primary"
                            style={{ height: "34px", padding: "0 14px", fontSize: "12px", borderRadius: "6px", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: "5px", cursor: "pointer" }}
                          >
                            Explore &amp; Apply <ExternalLink size={13} />
                          </a>
                        </div>
                      </div>
                      );
                    })}
                  </div>
                    );
                  })()}
                </>
              )}
            </div>
          )}

          {/* ================================================================= */}
          {/* PAGE 6: PERSONALIZED LEARNING PATH (NO WEEKS, FAMOUS & FRIENDLY)   */}
          {/* ================================================================= */}
          {page === "LearningPath" && (
            <div>
              <button
                className="back-btn"
                onClick={handleBackNavigation}
              >
                {getBackLabel()}
              </button>

              <div className="page-heading">
                <div>
                  <h1>Personalized Learning Path</h1>
                  <p>Learn step by step and pass short quizzes to grow your skills.</p>
                </div>
              </div>

              {!hasUploadedResume ? (
                <div style={{ background: "#ffffff", border: "1.5px dashed #cbd5e1", borderRadius: "14px", padding: "44px 28px", textAlign: "center" }}>
                  <div style={{ width: "56px", height: "56px", borderRadius: "50%", background: "#f0f9ff", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 14px" }}>
                    <BookOpen size={26} color="#0284c7" />
                  </div>
                  <h3 style={{ fontSize: "18px", fontWeight: 800, color: "#1e1b4b", margin: "0 0 8px" }}>
                    Upload Your Resume to Generate Learning Modules
                  </h3>
                  <p style={{ fontSize: "13.5px", color: "#64748b", maxWidth: "540px", margin: "0 auto 22px", lineHeight: "1.55" }}>
                    SkillVerge decides which learning modules you need after analyzing your resume. Upload your PDF resume or run Resume &amp; JD Analysis first to unlock your personalized learning roadmap.
                  </p>
                  <div style={{ display: "flex", justifyContent: "center", gap: "12px", flexWrap: "wrap" }}>
                    <label className="primary" style={{ cursor: uploadingResume ? "wait" : "pointer", display: "inline-flex", alignItems: "center", gap: "7px" }}>
                      <UploadCloud size={16} />
                      {uploadingResume ? "Uploading Resume..." : "Upload Resume (.PDF)"}
                      <input
                        type="file"
                        accept=".pdf"
                        disabled={uploadingResume}
                        style={{ display: "none" }}
                        onChange={(e) => {
                          if (e.target.files?.[0]) handleResumeFileSelect(e.target.files[0]);
                        }}
                      />
                    </label>
                    <button className="outline" onClick={() => setPage("Analysis")}>
                      Open Resume &amp; JD Analyzer ➔
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {/* LEARNING PROGRESS SUMMARY BAR */}
                  <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "12px", padding: "18px 20px", marginBottom: "20px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px", flexWrap: "wrap", gap: "10px" }}>
                      <div>
                        <span style={{ fontSize: "12px", fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>Curriculum Progress</span>
                        <div style={{ fontSize: "18px", fontWeight: 800, color: "#1e1b4b" }}>
                          {completedCount} {completedCount === 1 ? "Module" : "Modules"} Verified
                        </div>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <span style={{
                          fontSize: "11.5px",
                          fontWeight: 700,
                          color: completedCount > 0 ? "#15803d" : "#64748b",
                          background: completedCount > 0 ? "#dcfce7" : "#f1f5f9",
                          padding: "5px 11px",
                          borderRadius: "8px"
                        }}>
                          {completedCount > 0 ? `+${completedCount * 5}% Practical Mastery Earned` : "0% Progress · Complete modules to unlock"}
                        </span>
                      </div>
                    </div>
                    <div style={{ width: "100%", height: "8px", background: "#f1f5f9", borderRadius: "4px", overflow: "hidden", marginBottom: "10px" }}>
                      <div style={{ width: `${learningProgressPct}%`, height: "100%", background: "linear-gradient(90deg, #6855d9 0%, #10b981 100%)", borderRadius: "4px", transition: "width 0.3s ease" }} />
                    </div>
                    <div style={{ fontSize: "12px", color: "#475569", background: "#f8fafc", padding: "8px 12px", borderRadius: "6px", border: "1px solid #e2e8f0" }}>
                      <b>How it works: </b>Answer all 3 questions right in <b>"Take Practice Check"</b> to complete a module (+5%). Every check asks new questions.
                    </div>
                  </div>

                  {/* LIVE PRIORITIZED RECOMMENDATIONS FROM ASSESSMENTS & GAPS */}
                  {roadmap && roadmap.length > 0 && (
                    <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "12px", padding: "18px 20px", marginBottom: "20px" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px", marginBottom: "12px" }}>
                        <div>
                          <b style={{ fontSize: "15px", color: "#1e1b4b" }}>Prioritized Study Queue</b>
                          <p style={{ fontSize: "12px", color: "#64748b", margin: "2px 0 0" }}>
                            Ordered by your latest skill gaps, quiz results, and learning progress
                          </p>
                        </div>
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "10px" }}>
                        {roadmap.slice(0, 6).map(r => (
                          <div key={r.index + r.title} style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "9px", padding: "12px", display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "8px" }}>
                            <div>
                              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "6px", marginBottom: "4px" }}>
                                <span style={{ fontSize: "10px", fontWeight: 700, background: r.priority?.includes("Priority 1") ? "#fef2f2" : "#eef2ff", color: r.priority?.includes("Priority 1") ? "#b91c1c" : "#4f46e5", padding: "2px 7px", borderRadius: "999px" }}>
                                  #{r.index} · {r.priority}
                                </span>
                                <span style={{ fontSize: "11px", fontWeight: 700, color: "#475569" }}>
                                  {r.currentLevel}% / {r.targetLevel}%
                                </span>
                              </div>
                              <b style={{ fontSize: "13px", color: "#1e1b4b" }}>{r.title}</b>
                            </div>
                            <a
                              href={normalizeExternalUrl(r.resourceUrl)}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{ fontSize: "11.5px", color: "#4f46e5", fontWeight: 600, textDecoration: "none", display: "inline-flex", alignItems: "center", gap: "4px", cursor: "pointer" }}
                            >
                              {r.resourceTitle} <ExternalLink size={11} />
                            </a>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* CLEAR PHASES (DYNAMICALLY TAILORED TO RESUME & GAP ANALYSIS) */}
                  <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
                    {activeLearningPhases.map((sec, sIdx) => (
                  <div key={sIdx} style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "12px", padding: "20px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
                      <BookOpen size={18} color="#4f46e5" />
                      <h3 style={{ fontSize: "16px", fontWeight: 700, color: "#1e1b4b", margin: 0 }}>{sec.phase}</h3>
                    </div>
                    <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 16px" }}>{sec.desc}</p>

                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "12px" }}>
                      {sec.items.map(item => {
                        const status = topicStatus[item.statusKey] || "NOT_STARTED";
                        return (
                          <div key={item.title} style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "14px", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                            <div>
                              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "6px" }}>
                                <b style={{ fontSize: "13px", color: "#1e1b4b" }}>{item.title}</b>
                                <span style={{ fontSize: "9px", background: "#ede9fe", color: "#6855d9", padding: "2px 6px", borderRadius: "4px", fontWeight: 700 }}>
                                  {item.portal.split(" ")[0]}
                                </span>
                              </div>
                              <p style={{ fontSize: "11px", color: "#475569", margin: "0 0 10px", lineHeight: "1.4" }}>{item.desc}</p>
                            </div>

                            <div style={{ borderTop: "1px solid #f1f5f9", paddingTop: "10px" }}>
                              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px", gap: "8px", flexWrap: "wrap" }}>
                                <span style={{
                                  fontSize: "11px",
                                  fontWeight: 700,
                                  padding: "3px 8px",
                                  borderRadius: "4px",
                                  background: status === "COMPLETED" ? "#dcfce7" : status === "IN_PROGRESS" ? "#fef3c7" : "#e2e8f0",
                                  color: status === "COMPLETED" ? "#15803d" : status === "IN_PROGRESS" ? "#b45309" : "#475569"
                                }}>
                                  {status === "COMPLETED" ? "✓ Completed & Verified (+5%)" : status === "IN_PROGRESS" ? "In Progress" : "○ Not Started"}
                                </span>

                                <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                                  <a
                                    href={normalizeExternalUrl(item.url)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={() => {
                                      if ((topicStatus[item.statusKey] || "NOT_STARTED") === "NOT_STARTED") {
                                        handleStartTopic(item.statusKey);
                                      }
                                    }}
                                    className="text-button"
                                    style={{ fontSize: "11.5px", padding: "3px 6px", textDecoration: "none", cursor: "pointer" }}
                                  >
                                    {item.portal} <ExternalLink size={11} style={{ marginLeft: "2px" }} />
                                  </a>
                                  {item.altUrl && (
                                    <a
                                      href={normalizeExternalUrl(item.altUrl)}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      onClick={() => {
                                        if ((topicStatus[item.statusKey] || "NOT_STARTED") === "NOT_STARTED") {
                                          handleStartTopic(item.statusKey);
                                        }
                                      }}
                                      style={{ fontSize: "11px", color: "#64748b", fontWeight: 600, textDecoration: "none", display: "inline-flex", alignItems: "center", gap: "3px", cursor: "pointer" }}
                                    >
                                      {item.altPortal} <ExternalLink size={10} />
                                    </a>
                                  )}
                                </div>
                              </div>

                              <div style={{ display: "flex", gap: "6px" }}>
                                {status === "NOT_STARTED" && (
                                  <button
                                    className="primary"
                                    style={{ flex: 1, fontSize: "11px", height: "30px", justifyContent: "center" }}
                                    onClick={() => handleStartTopic(item.statusKey)}
                                  >
                                    ○ Start Learning
                                  </button>
                                )}
                                {status === "IN_PROGRESS" && (
                                  <button
                                    className="primary"
                                    style={{ flex: 1, fontSize: "11px", height: "32px", justifyContent: "center", background: "#d97706" }}
                                    onClick={() => openPracticeCheck(item)}
                                  >
                                    Take Practice Check to Complete ➔
                                  </button>
                                )}
                                {status === "COMPLETED" && (
                                  <button
                                    style={{ flex: 1, background: "#f0fdf4", border: "1px solid #bbf7d0", color: "#166534", borderRadius: "6px", fontSize: "11px", height: "30px", fontWeight: 700, cursor: "pointer" }}
                                    onClick={() => openPracticeCheck(item)}
                                  >
                                    Review Practice Check
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
                </>
              )}

              {/* PRACTICE CHECK MODAL */}
              {activePracticeModule && (
                <div style={{
                  position: "fixed",
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  background: "rgba(15, 23, 42, 0.65)",
                  backdropFilter: "blur(4px)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  zIndex: 9999,
                  padding: "16px"
                }}>
                  <div style={{
                    background: "#ffffff",
                    borderRadius: "14px",
                    maxWidth: "580px",
                    width: "100%",
                    maxHeight: "90vh",
                    overflowY: "auto",
                    boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
                    border: "1px solid #e2e8f0",
                    padding: "24px"
                  }}>
                    {/* MODAL HEADER */}
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "16px", borderBottom: "1px solid #f1f5f9", paddingBottom: "12px" }}>
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "4px" }}>
                          <span style={{ fontSize: "10px", fontWeight: 800, background: "#ede9fe", color: "#6855d9", padding: "2px 8px", borderRadius: "4px", textTransform: "uppercase" }}>
                            Module Practice Check
                          </span>
                          <span style={{ fontSize: "11px", color: "#64748b" }}>
                            Status: {topicStatus[activePracticeModule.statusKey] === "COMPLETED" ? "✓ Verified Completed" : "In Progress"}
                          </span>
                        </div>
                        <h3 style={{ fontSize: "17px", fontWeight: 800, color: "#1e1b4b", margin: 0 }}>
                          {activePracticeModule.title}
                        </h3>
                      </div>
                      <button
                        onClick={() => setActivePracticeModule(null)}
                        style={{ background: "#f1f5f9", border: "none", borderRadius: "50%", width: "32px", height: "32px", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "#64748b" }}
                      >
                        <X size={18} />
                      </button>
                    </div>

                    <p style={{ fontSize: "13px", color: "#475569", margin: "0 0 16px", lineHeight: "1.5" }}>
                      Answer all <b>{practiceQuestions.length} questions</b> right to complete this module (+5%).
                    </p>

                    {/* MULTI-QUESTION COURSE CHECK */}
                    <div style={{ display: "flex", flexDirection: "column", gap: "16px", marginBottom: "20px" }}>
                      {practiceQuestions.map((pq, qIdx) => {
                        const chosenOpt = practiceAnswers[pq.id] || "";
                        return (
                          <div key={pq.id} style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "14px" }}>
                            <div style={{ fontSize: "11px", fontWeight: 700, color: "#6855d9", textTransform: "uppercase", marginBottom: "5px" }}>
                              Question {qIdx + 1} of {practiceQuestions.length}
                            </div>
                            <div style={{ fontSize: "13.5px", fontWeight: 700, color: "#1e1b4b", lineHeight: "1.45", marginBottom: "10px" }}>
                              {pq.question}
                            </div>

                            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                              {pq.options.map((opt, oIdx) => {
                                const isSelected = chosenOpt === opt;
                                return (
                                  <div
                                    key={oIdx}
                                    onClick={() => {
                                      if (!practiceFeedback) {
                                        setPracticeAnswers(prev => ({ ...prev, [pq.id]: opt }));
                                      }
                                    }}
                                    style={{
                                      display: "flex",
                                      alignItems: "center",
                                      gap: "10px",
                                      padding: "10px 13px",
                                      borderRadius: "8px",
                                      border: isSelected ? "2px solid #6855d9" : "1px solid #cbd5e1",
                                      background: isSelected ? "#f5f3ff" : "#ffffff",
                                      cursor: practiceFeedback ? "default" : "pointer",
                                      transition: "all 0.15s ease"
                                    }}
                                  >
                                    <input
                                      type="radio"
                                      name={`practice_${pq.id}`}
                                      checked={isSelected}
                                      onChange={() => {
                                        if (!practiceFeedback) {
                                          setPracticeAnswers(prev => ({ ...prev, [pq.id]: opt }));
                                        }
                                      }}
                                      style={{ width: "15px", height: "15px", accentColor: "#6855d9", cursor: practiceFeedback ? "default" : "pointer" }}
                                    />
                                    <span style={{ fontSize: "12.5px", fontWeight: isSelected ? 700 : 500, color: isSelected ? "#1e1b4b" : "#334155" }}>
                                      {opt}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* FEEDBACK BANNER */}
                    {practiceFeedback && (
                      <div style={{
                        padding: "14px",
                        borderRadius: "8px",
                        marginBottom: "18px",
                        background: practiceFeedback.isCorrect ? "#f0fdf4" : "#fef2f2",
                        border: practiceFeedback.isCorrect ? "1px solid #bbf7d0" : "1px solid #fecaca",
                        color: practiceFeedback.isCorrect ? "#166534" : "#991b1b"
                      }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 800, fontSize: "14px", marginBottom: "8px" }}>
                          {practiceFeedback.isCorrect ? <CheckCircle2 size={18} color="#16a34a" /> : <AlertCircle size={18} color="#dc2626" />}
                          {practiceFeedback.message}
                        </div>
                        <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                          {(practiceFeedback.details || []).map((d, dIdx) => (
                            <div key={d.id || dIdx} style={{ fontSize: "11.5px", padding: "6px 8px", borderRadius: "6px", background: d.isCorrect ? "#dcfce7" : "#fee2e2", color: d.isCorrect ? "#166534" : "#991b1b", lineHeight: "1.4" }}>
                              <b>Q{dIdx + 1} ({d.isCorrect ? "Correct" : `Expected ${d.correctOption}`}): </b>
                              {d.explanation}
                            </div>
                          ))}
                        </div>
                        {practiceFeedback.isCorrect && (
                          <div style={{ marginTop: "8px", fontSize: "12px", fontWeight: 700, color: "#15803d" }}>
                            Status updated to Completed (+5% mastery added to your progress tracker).
                          </div>
                        )}
                      </div>
                    )}

                    {/* FOOTER ACTIONS */}
                    <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", borderTop: "1px solid #f1f5f9", paddingTop: "14px", flexWrap: "wrap" }}>
                      <button
                        onClick={() => setActivePracticeModule(null)}
                        style={{
                          background: "#f1f5f9",
                          border: "1px solid #cbd5e1",
                          borderRadius: "6px",
                          padding: "8px 16px",
                          fontSize: "13px",
                          fontWeight: 600,
                          color: "#475569",
                          cursor: "pointer"
                        }}
                      >
                        {practiceFeedback?.isCorrect ? "Done & Close" : "Cancel"}
                      </button>

                      {practiceFeedback ? (
                        <button
                          onClick={() => openPracticeCheck(activePracticeModule, true)}
                          className="primary"
                          style={{ padding: "8px 18px", fontSize: "13px", borderRadius: "6px" }}
                        >
                          {practiceFeedback.isCorrect ? "Practice Different Questions ➔" : "Try Different Questions ➔"}
                        </button>
                      ) : (
                        <button
                          onClick={handlePracticeSubmit}
                          disabled={Object.keys(practiceAnswers).length < practiceQuestions.length}
                          className="primary"
                          style={{
                            padding: "8px 20px",
                            fontSize: "13px",
                            borderRadius: "6px",
                            opacity: Object.keys(practiceAnswers).length < practiceQuestions.length ? 0.6 : 1,
                            cursor: Object.keys(practiceAnswers).length < practiceQuestions.length ? "not-allowed" : "pointer"
                          }}
                        >
                          {Object.keys(practiceAnswers).length < practiceQuestions.length
                            ? `Answer All ${practiceQuestions.length} (${Object.keys(practiceAnswers).length}/${practiceQuestions.length})`
                            : "Submit All & Verify ➔"}
                        </button>
                      )}
                    </div>
                </div>
              </div>
            )}
            </div>
          )}

          {/* ================================================================= */}
          {/* PAGE 7: PROGRESS TRACKER (BEFORE VS AFTER % INCREASE)             */}
          {/* ================================================================= */}
          {page === "Progress" && (() => {
            const completedTopics = Object.values(topicStatus).filter(s => s === "COMPLETED").length;
            const inProgressTopics = Object.values(topicStatus).filter(s => s === "IN_PROGRESS").length;
            const perfectQuizPassed = Boolean(quizResult && (quizResult.allCorrect || (quizResult.totalQuestions > 0 && quizResult.score === quizResult.totalQuestions)));
            const hasVerifiedGrowth = completedTopics > 0 || startedSkills.length > 0 || perfectQuizPassed;

            const skillLevelGains = startedSkills.reduce((sum, s) => sum + Math.max(0, (s.level || 50) - 50), 0);
            const learningPoints = completedTopics * 5;
            const currentLevel = hasVerifiedGrowth ? (startedSkills.length > 0 ? avgSkill : 0) : 0;
            const percentIncrease = skillLevelGains > 0
              ? skillLevelGains
              : ((perfectQuizPassed ? (quizResult.demonstratedMasteryIncrease || (quizResult.score || 0) * 8) : 0) + learningPoints);

            const allItems = learningPhases.flatMap(p => p.items);
            const baseTrackedSkills = [
              { name: "Java Programming", skillKey: "Java", moduleKeys: ["p1_java"], cat: "Core Programming" },
              { name: "Object-Oriented Programming", skillKey: "Object-Oriented Programming", moduleKeys: ["p1_java"], cat: "OOP Architecture" },
              { name: "SQL & Databases", skillKey: "SQL", moduleKeys: ["p1_sql"], cat: "Database Models" },
              { name: "Spring Boot & REST APIs", skillKey: "Spring Boot", moduleKeys: ["p2_spring"], cat: "Backend Frameworks" },
              { name: "React & Web Development", skillKey: "React", moduleKeys: ["p1_web", "p2_react"], cat: "Front-End UI" },
              { name: "Data Structures & Algorithms", skillKey: "Data Structures & Algorithms", moduleKeys: ["p3_dsa"], cat: "Problem Solving" },
              { name: "Docker & Containerization", skillKey: "Docker", moduleKeys: ["p3_docker"], cat: "DevOps & Deployment" }
            ];
            const extraStartedSkills = startedSkills
              .filter(sk => !baseTrackedSkills.some(ts => ts.skillKey.toLowerCase() === sk.name.toLowerCase()))
              .map(sk => ({ name: sk.name, skillKey: sk.name, moduleKeys: [], cat: sk.category || "Core Skill" }));
            const trackedSkills = [...baseTrackedSkills, ...extraStartedSkills];

            return (
              <div>
                <button
                  className="back-btn"
                  onClick={handleBackNavigation}
                >
                  {getBackLabel()}
                </button>

                <div className="page-heading">
                  <div>
                    <h1 style={{ fontSize: "24px", fontWeight: 800, color: "#1e1b4b", margin: "0 0 4px" }}>Skill & Learning Progress</h1>
                    <p style={{ margin: 0, fontSize: "13.5px", color: "#64748b" }}>
                      Skills remain marked "Not Started" with 0% progress until you verify them via quizzes or practice checks.
                    </p>
                  </div>
                </div>

                {/* HONEST SUMMARY STATS (NO COMPLETED OR UNLOCKED COUNTS WHEN NOT STARTED) */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "16px", marginBottom: "24px" }}>
                  {hasUploadedResume && (
                    <div className="panel" style={{ padding: "18px", textAlign: "center", borderRadius: "12px", background: "#f8fafc" }}>
                      <small style={{ fontSize: "11px", fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>Learning Modules</small>
                      <div style={{ fontSize: "30px", fontWeight: 800, color: completedCount > 0 ? "#1e1b4b" : "#64748b", margin: "6px 0" }}>
                        {completedCount} Completed
                      </div>
                      <p style={{ fontSize: "12px", color: "#64748b", margin: 0 }}>
                        {completedCount > 0 ? "Verified modules completed" : inProgressTopics > 0 ? `${inProgressTopics} in progress (pass check to complete)` : "Not started yet"}
                      </p>
                    </div>
                  )}

                  <div
                    className="panel"
                    style={{
                      padding: "18px",
                      textAlign: "center",
                      borderRadius: "12px",
                      background: hasVerifiedGrowth ? "#f0fdf4" : "#f8fafc",
                      border: hasVerifiedGrowth ? "1px solid #bbf7d0" : "1px solid #e2e8f0"
                    }}
                  >
                    <small style={{ fontSize: "11px", fontWeight: 700, color: hasVerifiedGrowth ? "#166534" : "#64748b", textTransform: "uppercase" }}>
                      Verified Readiness
                    </small>
                    <div style={{ fontSize: "30px", fontWeight: 800, color: hasVerifiedGrowth ? "#15803d" : "#64748b", margin: "6px 0" }}>
                      {hasVerifiedGrowth ? `${currentLevel}%` : "0%"}
                    </div>
                    <p style={{ fontSize: "12px", color: hasVerifiedGrowth ? "#166534" : "#64748b", margin: 0 }}>
                      {hasVerifiedGrowth ? `${startedSkills.length} skill(s) verified` : "No skills verified yet"}
                    </p>
                  </div>

                  <div
                    className="panel"
                    style={{
                      padding: "18px",
                      textAlign: "center",
                      borderRadius: "12px",
                      background: percentIncrease > 0 ? "#eff6ff" : "#f8fafc",
                      border: percentIncrease > 0 ? "1px solid #bfdbfe" : "1px solid #e2e8f0"
                    }}
                  >
                    <small style={{ fontSize: "11px", fontWeight: 700, color: percentIncrease > 0 ? "#1e40af" : "#64748b", textTransform: "uppercase" }}>
                      Demonstrated Increase
                    </small>
                    <div style={{ fontSize: "30px", fontWeight: 800, color: percentIncrease > 0 ? "#2563eb" : "#64748b", margin: "6px 0" }}>
                      +{percentIncrease}%
                    </div>
                    <p style={{ fontSize: "12px", color: percentIncrease > 0 ? "#1e40af" : "#64748b", margin: 0 }}>
                      {percentIncrease > 0 ? "Level-up growth achieved" : "Complete quizzes or checks to earn growth"}
                    </p>
                  </div>
                </div>

                {/* IF FRESH BEGINNER WITH NO COMPLETED WORK YET */}
                {!hasVerifiedGrowth && (
                  <div style={{ background: "#ffffff", border: "1.5px dashed #cbd5e1", borderRadius: "14px", padding: "26px 24px", marginBottom: "24px", textAlign: "center" }}>
                    <div style={{ width: "48px", height: "48px", borderRadius: "50%", background: "#f5f3ff", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 12px" }}>
                      <Sparkles size={24} color="#6855d9" />
                    </div>
                    <h3 style={{ fontSize: "16px", fontWeight: 700, color: "#1e1b4b", margin: "0 0 6px" }}>No Completed Skills or Modules Yet</h3>
                    <p style={{ fontSize: "13px", color: "#64748b", maxWidth: "560px", margin: "0 auto 18px", lineHeight: "1.5" }}>
                      {hasUploadedResume
                        ? "Pass a 3-question learning check (+5% per module) or get all quiz answers right (+8%) to see your progress here."
                        : "Upload your resume first to see your tailored quizzes and study modules."}
                    </p>
                    <div style={{ display: "flex", justifyContent: "center", gap: "12px", flexWrap: "wrap" }}>
                      {hasUploadedResume ? (
                        <>
                          <button className="primary" onClick={() => setPage("LearningPath")}>Start Learning Path ➔</button>
                          <button className="outline" onClick={() => setPage("Assessment")}>Take Skill Assessment ➔</button>
                        </>
                      ) : (
                        <button className="primary" onClick={() => setPage("Analysis")}>Upload Resume Now ➔</button>
                      )}
                    </div>
                  </div>
                )}

                {/* SKILL-BY-SKILL VERIFIED STATUS (ONLY SHOWN ONCE STUDENT HAS STARTED / VERIFIED SKILLS) */}
                {hasVerifiedGrowth && (
                  <div className="panel" style={{ padding: "22px", borderRadius: "14px", marginBottom: "20px" }}>
                    <div className="panel-head" style={{ marginBottom: "16px" }}>
                      <div>
                        <h3>Skill Readiness Breakdown</h3>
                        <p>Showing verified and in-progress skills from your assessments, resume, and learning checks</p>
                      </div>
                    </div>

                    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                      {trackedSkills
                        .filter(s => {
                          const dbSkill = skills.find(sk => sk.name.toLowerCase() === s.skillKey.toLowerCase());
                          const isModCompleted = s.moduleKeys.some(k => topicStatus[k] === "COMPLETED");
                          const isModInProgress = s.moduleKeys.some(k => topicStatus[k] === "IN_PROGRESS");
                          const isAssessed = Boolean(dbSkill?.assessed);
                          return isModCompleted || isAssessed || isModInProgress;
                        })
                        .map(s => {
                          const dbSkill = skills.find(sk => sk.name.toLowerCase() === s.skillKey.toLowerCase());
                          const isModCompleted = s.moduleKeys.some(k => topicStatus[k] === "COMPLETED");
                          const isModInProgress = s.moduleKeys.some(k => topicStatus[k] === "IN_PROGRESS");
                          const isAssessed = Boolean(dbSkill?.assessed);
                          const isVerified = Boolean(isModCompleted || isAssessed);

                          const verifiedLevel = isVerified
                            ? Math.min(100, Math.max(dbSkill?.level || 50, isModCompleted ? 55 : 50))
                            : 0;

                          return (
                            <div key={s.name} style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "14px" }}>
                              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px", flexWrap: "wrap", gap: "8px" }}>
                                <div>
                                  <b style={{ fontSize: "13.5px", color: isVerified ? "#1e1b4b" : "#475569" }}>{s.name}</b>
                                  <small style={{ color: "#64748b", marginLeft: "8px", fontSize: "11px" }}>{s.cat}</small>
                                </div>
                                <span style={{
                                  fontSize: "11px",
                                  fontWeight: 700,
                                  color: isVerified ? "#15803d" : "#b45309",
                                  background: isVerified ? "#dcfce7" : "#fef3c7",
                                  border: isVerified ? "1px solid #bbf7d0" : "1px solid #fde68a",
                                  padding: "3px 10px",
                                  borderRadius: "999px"
                                }}>
                                  {isVerified ? `✓ Verified (${verifiedLevel}%)` : "In Progress · Pass Check"}
                                </span>
                              </div>

                              <div style={{ display: "flex", alignItems: "center", gap: "12px", fontSize: "12px" }}>
                                <span style={{ width: "86px", color: "#64748b", fontWeight: 500 }}>
                                  {isVerified ? "Baseline: 50%" : "Check pending"}
                                </span>
                                <div style={{ flex: 1, height: "8px", background: "#e2e8f0", borderRadius: "999px", overflow: "hidden" }}>
                                  <div
                                    style={{
                                      width: `${verifiedLevel}%`,
                                      height: "100%",
                                      background: "linear-gradient(90deg, #6366f1 0%, #10b981 100%)",
                                      borderRadius: "999px",
                                      transition: "width 0.3s ease"
                                    }}
                                  />
                                </div>
                                <span style={{ width: "74px", fontWeight: 700, color: isVerified ? "#15803d" : "#b45309", textAlign: "right" }}>
                                  {verifiedLevel}%
                                </span>
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  </div>
                )}

                {/* VERIFIED LEARNING MODULES CHECKLIST (ONLY SHOWN AFTER RESUME UPLOAD & STARTED ACTIVITY) */}
                {hasUploadedResume && totalModulesCount > 0 && hasVerifiedGrowth && (
                  <div className="panel" style={{ padding: "22px", borderRadius: "14px", marginBottom: "20px" }}>
                    <div className="panel-head" style={{ marginBottom: "16px" }}>
                      <div>
                        <h3>Learning Modules Status ({completedCount} Completed)</h3>
                        <p>Only modules passed via practice checks show as completed</p>
                      </div>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "10px" }}>
                      {activeLearningItems.map(item => {
                        const st = topicStatus[item.statusKey] || "NOT_STARTED";
                        return (
                          <div
                            key={item.statusKey}
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              background: st === "COMPLETED" ? "#f0fdf4" : st === "IN_PROGRESS" ? "#fffbeb" : "#f8fafc",
                              border: st === "COMPLETED" ? "1px solid #bbf7d0" : st === "IN_PROGRESS" ? "1px solid #fde68a" : "1px solid #e2e8f0",
                              padding: "11px 14px",
                              borderRadius: "10px"
                            }}
                          >
                            <div>
                              <b style={{ fontSize: "12.5px", color: st === "COMPLETED" ? "#166534" : st === "IN_PROGRESS" ? "#92400e" : "#475569" }}>
                                {item.title}
                              </b>
                              <div style={{ fontSize: "11px", color: "#64748b" }}>{item.portal.split(" ")[0]}</div>
                            </div>
                            <span style={{
                              fontSize: "11px",
                              fontWeight: 700,
                              padding: "4px 9px",
                              borderRadius: "6px",
                              background: st === "COMPLETED" ? "#dcfce7" : st === "IN_PROGRESS" ? "#fef3c7" : "#f1f5f9",
                              color: st === "COMPLETED" ? "#15803d" : st === "IN_PROGRESS" ? "#b45309" : "#64748b"
                            }}>
                              {st === "COMPLETED" ? "✓ Completed (+5%)" : st === "IN_PROGRESS" ? "In Progress" : "○ Not Started"}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

              </div>
            );
          })()}

          {page === "Profile" && (
            <div>
              <button
                className="back-btn"
                onClick={handleBackNavigation}
              >
                {getBackLabel()}
              </button>

              <div className="page-heading">
                <div>
                  <div className="eyebrow">STUDENT PROFILE</div>
                  <h1>Student Profile</h1>
                  <p>Manage your academic profile, target career roles, and placement preferences.</p>
                </div>
              </div>

              {profileMsg && (
                <div style={{ background: "#ecfdf5", border: "1px solid #a7f3d0", color: "#065f46", padding: "12px 16px", borderRadius: "8px", marginBottom: "16px", fontSize: "13px", fontWeight: 600, display: "flex", alignItems: "center", gap: "8px" }}>
                  <CheckCircle2 size={16} color="#059669" /> {profileMsg}
                </div>
              )}

              {profileError && (
                <div style={{ background: "#fef2f2", border: "1px solid #fecaca", color: "#991b1b", padding: "12px 16px", borderRadius: "8px", marginBottom: "16px", fontSize: "13px", fontWeight: 600, display: "flex", alignItems: "center", gap: "8px" }}>
                  <AlertCircle size={16} color="#dc2626" /> {profileError}
                </div>
              )}

              <div className="profile-card-grid">
                {/* Academic & Career Details */}
                <div className="panel" style={{ padding: "24px" }}>
                  <div className="panel-head" style={{ marginBottom: "18px" }}>
                    <div>
                      <h3 style={{ fontSize: "16px", fontWeight: 700, margin: "0 0 4px" }}>Academic & Career Profile</h3>
                      <p style={{ margin: 0, fontSize: "12px", color: "#64748b" }}>Edit your engineering details and placement preferences</p>
                    </div>
                  </div>

                  <form onSubmit={handleSaveProfile}>
                    <div style={{ marginBottom: "14px" }}>
                      <label style={{ fontSize: "12px", fontWeight: 600, color: "#334155", display: "block", marginBottom: "4px" }}>Name</label>
                      <input
                        type="text"
                        value={profileForm.fullName}
                        onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
                        required
                        style={{ width: "100%", padding: "9px 12px", borderRadius: "6px", border: "1px solid #cbd5e1", fontSize: "13px" }}
                      />
                    </div>

                    <div style={{ marginBottom: "14px" }}>
                      <label style={{ fontSize: "12px", fontWeight: 600, color: "#334155", display: "block", marginBottom: "4px" }}>Email</label>
                      <input
                        type="text"
                        disabled
                        value={student.email}
                        style={{ width: "100%", padding: "9px 12px", borderRadius: "6px", border: "1px solid #e2e8f0", background: "#f8fafc", color: "#64748b", fontSize: "12px", fontWeight: 600 }}
                      />
                    </div>

                    <div style={{ marginBottom: "14px" }}>
                      <label style={{ fontSize: "12px", fontWeight: 600, color: "#334155", display: "block", marginBottom: "4px" }}>Branch / Department</label>
                      <input
                        type="text"
                        value={profileForm.branch}
                        onChange={(e) => setProfileForm({ ...profileForm, branch: e.target.value })}
                        placeholder="Enter your branch / department"
                        style={{ width: "100%", padding: "9px 12px", borderRadius: "6px", border: "1px solid #cbd5e1", fontSize: "13px" }}
                      />
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "14px" }}>
                      <div>
                        <label style={{ fontSize: "12px", fontWeight: 600, color: "#334155", display: "block", marginBottom: "4px" }}>Target Career Role</label>
                        <input
                          type="text"
                          value={profileForm.targetRole}
                          onChange={(e) => setProfileForm({ ...profileForm, targetRole: e.target.value })}
                          placeholder="Enter your target career role"
                          style={{ width: "100%", padding: "9px 12px", borderRadius: "6px", border: "1px solid #cbd5e1", fontSize: "13px" }}
                        />
                      </div>

                      <div>
                        <label style={{ fontSize: "12px", fontWeight: 600, color: "#334155", display: "block", marginBottom: "4px" }}>Preferred Job Location</label>
                        <select
                          value={profileForm.preferredLocation}
                          onChange={(e) => setProfileForm({ ...profileForm, preferredLocation: e.target.value })}
                          style={{ width: "100%", padding: "9px 12px", borderRadius: "6px", border: "1px solid #cbd5e1", fontSize: "12px", background: "#fff", color: profileForm.preferredLocation ? "#1e1b4b" : "#94a3b8" }}
                        >
                          <option value="">Select preferred location</option>
                          <option value="Bangalore">Bengaluru (Bangalore)</option>
                          <option value="Hyderabad">Hyderabad</option>
                          <option value="Chennai">Chennai</option>
                          <option value="Pune">Pune</option>
                          <option value="Mumbai">Mumbai</option>
                          <option value="Navi Mumbai">Navi Mumbai</option>
                          <option value="Delhi NCR">Delhi NCR</option>
                          <option value="Gurugram">Gurugram (Gurgaon)</option>
                          <option value="Noida">Noida</option>
                          <option value="Kolkata">Kolkata</option>
                          <option value="Ahmedabad">Ahmedabad</option>
                          <option value="Kochi">Kochi</option>
                          <option value="Thiruvananthapuram">Thiruvananthapuram</option>
                          <option value="Coimbatore">Coimbatore</option>
                          <option value="Mysuru">Mysuru</option>
                          <option value="Mangaluru">Mangaluru</option>
                          <option value="Hubballi-Dharwad">Hubballi-Dharwad</option>
                          <option value="Jaipur">Jaipur</option>
                          <option value="Chandigarh">Chandigarh</option>
                          <option value="Indore">Indore</option>
                          <option value="Bhubaneswar">Bhubaneswar</option>
                          <option value="Visakhapatnam">Visakhapatnam</option>
                          <option value="Nagpur">Nagpur</option>
                          <option value="Remote / Anywhere">Remote / Work From Home (Online)</option>
                          <option value="Online / Virtual">Online / Virtual</option>
                          <option value="Hybrid">Hybrid</option>
                          <option value="Pan India">Pan India</option>
                          <option value="International / Global">International / Global</option>
                        </select>
                      </div>
                    </div>

                    <div style={{ marginBottom: "18px" }}>
                      <label style={{ fontSize: "12px", fontWeight: 600, color: "#334155", display: "block", marginBottom: "4px" }}>Technical Interests</label>
                      <input
                        type="text"
                        value={profileForm.careerInterests}
                        onChange={(e) => setProfileForm({ ...profileForm, careerInterests: e.target.value })}
                        placeholder="Enter your technical interests"
                        style={{ width: "100%", padding: "9px 12px", borderRadius: "6px", border: "1px solid #cbd5e1", fontSize: "13px" }}
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={profileSaving}
                      className="primary"
                    >
                      {profileSaving ? "Saving..." : "Save Profile Details"}
                    </button>
                  </form>
                </div>
              </div>
            </div>
          )}
        </div>

        <footer>
          © 2026 SkillVerge · Smart Skill Gap and Job Recommendation Platform
          <span>Career Intelligence Platform</span>
        </footer>
      </main>
    </div>
  );
}
