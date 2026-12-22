<div align="center">

<img src="skillverge-frontend/public/skillverge-logo.png" alt="SkillVerge Logo" width="88" />

# SkillVerge

### Smart Skill Gap & Career Readiness Platform

**Separating resume claims from verified engineering proficiency — backed by PDF NLP, anti-inflation assessments, and assessment-aware job matching.**

[![React 18](https://img.shields.io/badge/Frontend-React_18_%2B_Vite_5-61DAFB?style=for-the-badge&logo=react&logoColor=111827)](#architecture)
[![Java 21 & Spring Boot 3.4](https://img.shields.io/badge/Backend-Java_21_%7C_Spring_Boot_3.4-6DB33F?style=for-the-badge&logo=springboot&logoColor=white)](#architecture)
[![Python FastAPI & PyPDF](https://img.shields.io/badge/AI_%2F_NLP-FastAPI_%2B_PyPDF-009688?style=for-the-badge&logo=fastapi&logoColor=white)](#architecture)
[![PostgreSQL 16](https://img.shields.io/badge/Database-PostgreSQL_16_(20_Tables)-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)](#database-design)

[Overview](#why-skillverge) · [Architecture](#architecture) · [Visual Walkthrough](#visual-product-walkthrough) · [Scoring Engine](#core-verification--scoring-engine) · [Quickstart](#quickstart) · [API & Schema](#database-design)

<br />

<img src="docs/images/overview-dashboard.png" alt="SkillVerge Student Career Readiness Overview" width="92%" />

</div>

---

## Why SkillVerge?

Conventional placement portals match resume text against job keywords at face value — equating a buzzword typed once on a CV with real hands-on skill.

| Traditional Portal Gap | SkillVerge Solution |
|---|---|
| **Claims Treated as Proof** — Listing `"Java"` assumes proficiency | Separates `is_resume_claimed` from `last_assessed_at` verified skills |
| **Partial-Credit Quiz Inflation** — Guessing half a test boosts readiness | Enforces **100% pass accuracy** (`+8%` quiz / `+5%` module check; `0%` partial) |
| **Prefilled Vanity Metrics** — New users see synthetic dashboards | **Zero-baseline start** (`0%`), gated Gap & Job tabs until resume upload, auto-pruned at `>= 80%` |
| **Unstructured Job Posts** — Hard to scan degree, branch & mode cutoffs | Structured cards separating **Courses, Branches, CGPA, City, Work Mode & Apply By** |

---

## Architecture

SkillVerge runs as a decoupled four-tier architecture isolating browser views, scoring orchestration, in-memory PDF NLP extraction, and normalized relational persistence:

<div align="center">
  <img src="docs/images/architecture.png" alt="SkillVerge Four-Tier System Architecture" width="92%" />
</div>

<details>
<summary><strong>View Service Topology & Request Flow (Mermaid Diagram)</strong></summary>

```mermaid
flowchart LR
    UI["React 18 + Vite 5 SPA<br/>Port 5173<br/>8 Views · Popstate Navigation"]
    API["Spring Boot 3.4 REST API<br/>Port 8080 · Java 21<br/>16 Endpoints · Weighted Scoring"]
    AI["FastAPI NLP Microservice<br/>Port 8000 · Python + PyPDF<br/>In-Memory PDF · 15-Skill Regex"]
    DB[("PostgreSQL 16<br/>skillverge_db · Port 5432<br/>20 Normalized Tables")]

    UI -- "REST / Multipart" --> API
    API -- "RestTemplate (PDF bytes / JD)" --> AI
    API -- "Spring Data JPA / HikariCP" --> DB
```

</details>

---

## Visual Product Walkthrough

### 1. In-Memory PDF Resume Parsing & Target JD Comparison
Upload a PDF resume or paste text alongside any target job description. The Python FastAPI service decodes PDF bytes strictly in memory (`PyPDF`), runs 15 word-boundary regex matchers (including negative lookaheads like `\bjava\b(?!script)`), and records extracted skills strictly as **claims awaiting proof**.

<div align="center">
  <img src="docs/images/resume-jd-analysis.png" alt="Resume PDF NLP Extraction and Target JD Comparison" width="90%" />
</div>

---

### 2. Assessment-Aware Skill Gap Analysis
Compares the target role against the student's live skill ledger, weighting proven skills higher than unverified resume claims and splitting deficits into **Priority 1 (Missing Skills to Learn First)** and **Priority 2 (Resume Claims to Verify)** alongside a concise assessment summary.

<div align="center">
  <img src="docs/images/skill-gap-analysis.png" alt="Smart Skill Gap Analysis Matrix and Priority Breakdown" width="90%" />
</div>

---

### 3. Anti-Gaming Scoring & 100%-Pass Skill Verification
Topic assessments cover 4 domains (`Java & OOP`, `SQL & Relational Databases`, `Web & REST APIs`, `Spring Boot & APIs`) across **63 difficulty-tiered MCQs** (`Beginner`, `Intermediate`, `Advanced`). Answer keys are stripped on `GET`, and scores increase **only when 100% of active questions are solved accurately**.

<div align="center">
  <img src="docs/images/scoring-pipeline.png" alt="Anti-Gaming Skill Verification Pipeline" width="90%" />
  <br /><br />
  <img src="docs/images/assessment-verified.png" alt="Strict 100% Pass Skill Mastery Verification" width="90%" />
</div>

---

### 4. Structured Career Portals, Eligibility & Work-Mode Filtering
Matches verified skill fit against 12 curated official career portals with filters for **Location** and **Work Mode** (`Remote`, `Hybrid`, `Online`, `On-Site`), displaying clean **Courses, Branches, CGPA / %, Apply By, Official Contact Copy, and direct Apply links**.

<div align="center">
  <img src="docs/images/job-recommendations.png" alt="Job Recommendations with Structured Eligibility and Filters" width="90%" />
</div>

---

### 5. Prioritized Learning Path & Live Progress Ledger
Curated study queues order critical missing skills first with free student resources (`GeeksforGeeks`, `SQLBolt`, `freeCodeCamp`, `React.dev`, `Learn Git Branching`, `takeUforward`). Passing interactive 3-question checks adds `+5%` verified mastery, refreshes gap/job scores automatically, and prunes mastered topics once readiness hits `>= 80%`.

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/images/learning-path.png" alt="Personalized Learning Path" />
      <br /><sub><b>Personalized Learning Path & Priority Queue</b></sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/images/learning-progress.png" alt="Verified Skill & Learning Progress Ledger" />
      <br /><sub><b>Live Verified Progress Tracker</b></sub>
    </td>
  </tr>
</table>

---

## Core Verification & Scoring Engine

Every calculation runs server-side inside [`ApiController.java`](skillverge-backend/src/main/java/com/example/demo/controller/ApiController.java):

- **Skill Gap Weighting:**
  - Verified skill (`last_assessed_at != NULL`): `min(1.00, 0.90 + max(0, level - 50) * 0.005)`
  - Unverified resume claim (`is_resume_claimed == TRUE` only): `0.65`
  - Missing skill: `0.00`
- **Job Compatibility (`28%–98%`):** Aggregates verified (`0.85–1.00`) and claimed (`0.60`) skill fit plus target role alignment (`+8%`) and preferred city match (`+4%`).
- **Security Controls:** Salted SHA-256 credentials with configurable `SKILLVERGE_PASSWORD_SALT`, masked `correctOption` on `GET`, mixed alphanumeric password validation, and hidden secrets via [`.gitignore`](.gitignore).

---

## Repository Structure

```text
SkillVerge/
├── .env.example                                   # Safe config & environment template
├── .gitignore                                     # Blocks secrets, .env*, keys & build artifacts
├── README.md
├── START_SKILLVERGE.bat                           # One-click Windows multi-tier launcher
├── docs/images/                                   # Architecture diagrams & UI screenshots
├── skillverge-frontend/                           # React 18 + Vite 5 client (:5173)
│   ├── App.jsx                                    # App shell, navigation & 8 UI modules
│   ├── api.js                                     # Fetch client (VITE_API_BASE_URL)
│   ├── styles.css
│   ├── index.html & main.jsx
│   ├── vite.config.js & package.json
│   └── public/skillverge-logo.png
├── skillverge-backend/                            # Java 21 + Spring Boot 3.4 REST API (:8080)
│   ├── build.gradle & gradlew(.bat)
│   ├── src/main/resources/application.properties
│   ├── src/test/java/com/example/demo/
│   └── src/main/java/com/example/demo/
│       ├── DemoApplication.java
│       ├── controller/ApiController.java          # 16 REST routes & scoring math
│       ├── model/                                 # 12 JPA entities
│       └── repository/                            # 12 Spring Data JPA repositories
├── skillverge-ai/                                 # Python FastAPI NLP engine (:8000)
│   ├── main.py                                    # PyPDF extractor & 15-skill taxonomy
│   ├── test_ai.py                                 # Portable in-memory PDF test suite
│   └── requirements.txt
└── skillverge-database/
    └── schema.sql                                 # 20 PostgreSQL 16 tables, 63 MCQs & 12 portals
```

---

## Quickstart

### Prerequisites
**PostgreSQL 16** (`5432`) · **Java 21+** · **Python 3.10+** · **Node.js 18+**

### 1. Initialize PostgreSQL
```bash
createdb -U postgres skillverge_db
psql -U postgres -d skillverge_db -f skillverge-database/schema.sql
```
> See [`.env.example`](.env.example) to configure custom `SPRING_DATASOURCE_*`, `SKILLVERGE_PASSWORD_SALT`, `SKILLVERGE_AI_URL`, or `VITE_API_BASE_URL` values in a gitignored `.env`.

### 2. Start Services
```bash
# Terminal 1 — Python FastAPI NLP Microservice (:8000)
cd skillverge-ai && pip install -r requirements.txt
python -m uvicorn main:app --host 127.0.0.1 --port 8000

# Terminal 2 — Java Spring Boot Backend (:8080)
cd skillverge-backend && ./gradlew bootRun          # Windows: .\gradlew.bat bootRun

# Terminal 3 — React + Vite Frontend (:5173)
cd skillverge-frontend && npm install && npm run dev # PowerShell restricted: npm.cmd run dev
```

*(On Windows, run **`START_SKILLVERGE.bat`** once PostgreSQL and dependencies are ready to launch all services at `http://localhost:5173/`.)*

---

## Database Design

<details>
<summary><strong>View 20 Normalized Tables in PostgreSQL 16 (schema.sql)</strong></summary>

- **Identity & Auth:** `students`, `student_profiles`, `password_reset_tokens`
- **Resume & NLP Telemetry:** `resumes`, `skills` (`15` canonical skills), `extracted_skills`, `student_skills`
- **Assessments (`63` MCQs):** `assessments` (`4` domains), `questions`, `student_assessment_attempts`, `student_assessment_answers`
- **Gap & Career Matching:** `job_roles` (`4` roles), `job_skill_requirements`, `job_descriptions`, `skill_gaps`, `skill_gap_analyses`, `job_opportunities` (`12` verified portals)
- **Guided Learning:** `learning_resources` (`10` curated free tutorials), `learning_roadmaps`, `learning_roadmap_items`

</details>

---

## API Reference

<details>
<summary><strong>View Spring Boot Endpoints (16 Routes) & FastAPI NLP Endpoints (4 Routes)</strong></summary>

### Spring Boot Orchestrator (`/api`)

| Method | Endpoint | Responsibility |
|---|---|---|
| `POST` | `/api/auth/register` | Register student with alphanumeric check & salted SHA-256 hash |
| `POST` | `/api/auth/login` | Authenticate by USN or email; returns safe profile DTO |
| `POST` | `/api/auth/forgot-password` | Generate 24-hour UUID token in `password_reset_tokens` |
| `POST` | `/api/auth/reset-password` | Validate password rules & update hashed password |
| `PUT` | `/api/student/{studentId}/profile` | Save Branch, Target Role, Career Interests, and Preferred City |
| `GET` | `/api/student/{studentId}/skills` | Return resume claims, mastery levels & verification timestamps |
| `POST` | `/api/resumes/upload/{studentId}` | Forward PDF to FastAPI `:8000`, save `Resume` & unverified claims |
| `POST` | `/api/jobs/analyze-gap/{studentId}` | Compare Resume vs. JD (multipart PDF & JSON text handlers) |
| `GET` | `/api/jobs/gap-analysis/{studentId}` | Return latest snapshot recalculated with live verified mastery |
| `GET` | `/api/assessments` | List the 4 technical assessment suites |
| `GET` | `/api/assessments/{id}/questions` | Serve difficulty-filtered MCQs with `correctOption` omitted |
| `POST` | `/api/assessments/{id}/submit/{studentId}` | Grade submission; grants `+8%` mastery strictly on `100%` pass |
| `GET` | `/api/jobs/recommendations/{studentId}` | Return ranked career portals (gated until resume upload) |
| `GET` | `/api/learning/roadmap/{studentId}` | Build priority queue (`Priority 1` missing first) & prune `>= 80%` |
| `POST` | `/api/learning/status/{studentId}` | Record module check pass (`+5%`) & refresh gap compatibility |

### Python FastAPI NLP Service (`http://127.0.0.1:8000`)

| Method | Endpoint | Responsibility |
|---|---|---|
| `GET` | `/` | Service health & taxonomy size (`15`) |
| `POST` | `/api/nlp/extract-skills` | Extract skills & contact email from uploaded PDF bytes |
| `POST` | `/api/nlp/extract-job-requirements` | Parse required skills from plain text or PDF JD |
| `POST` | `/api/nlp/compare-resume-job` | Compute resume-vs-JD skill overlap & deficits |

</details>

---

## Verification & Automated Tests

```bash
cd skillverge-frontend && npm run build      # Frontend production bundle
cd skillverge-backend && ./gradlew test       # Spring Boot compile & JUnit context check
python skillverge-ai/test_ai.py               # FastAPI 4/4 integration suite (port :8000)
```

---

## Engineering Tradeoffs & Planned Enhancements

- **Security Hardening:** Migrate salted SHA-256 hashing to adaptive `BCryptPasswordEncoder`, emit signed JWT bearer tokens to prevent IDOR across `/api/student/{id}` routes, and deliver password-reset tokens via SMTP instead of HTTP JSON responses.
- **Modular Refactoring:** Decompose `App.jsx` into feature modules under `src/` and extract typed Spring `@Service` classes + validated DTOs (`@Valid`) out of `ApiController.java`.
- **Expanded Automated Coverage & Containers:** Add JUnit unit tests for gap weighting/grading edge cases, Vitest/React Testing Library UI suites, and a multi-service `docker-compose.yml`.
