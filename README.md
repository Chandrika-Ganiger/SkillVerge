<div align="center">

<img src="skillverge-frontend/public/skillverge-logo.png" alt="SkillVerge Logo" width="88" />

# SkillVerge

### *From Resume Claims to Verified Proof.*

An engineering readiness and career intelligence platform built to eliminate **keyword inflation**, **partial-credit quiz gaming**, and **unstructured hiring noise** across four decoupled microservices.

<p>
  <a href="https://github.com/Chandrika-Ganiger/SkillVerge/actions/workflows/ci.yml"><img src="https://github.com/Chandrika-Ganiger/SkillVerge/actions/workflows/ci.yml/badge.svg" alt="SkillVerge Full-Stack CI" /></a>
  <a href="https://github.com/Chandrika-Ganiger/SkillVerge/tree/main/skillverge-frontend"><img src="https://img.shields.io/badge/Frontend-React_18_%2B_Vite_5-61DAFB?style=flat-square&logo=react&logoColor=111827" alt="React 18" /></a>
  <a href="https://github.com/Chandrika-Ganiger/SkillVerge/tree/main/skillverge-backend"><img src="https://img.shields.io/badge/Backend-Java_21_%7C_Spring_Boot_3.4-6DB33F?style=flat-square&logo=springboot&logoColor=white" alt="Spring Boot 3.4" /></a>
  <a href="https://github.com/Chandrika-Ganiger/SkillVerge/tree/main/skillverge-ai"><img src="https://img.shields.io/badge/NLP_Engine-Python_FastAPI_%2B_PyPDF-009688?style=flat-square&logo=fastapi&logoColor=white" alt="FastAPI" /></a>
  <a href="https://github.com/Chandrika-Ganiger/SkillVerge/blob/main/skillverge-database/schema.sql"><img src="https://img.shields.io/badge/Database-PostgreSQL_16_(20_Tables)-4169E1?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL 16" /></a>
  <a href="https://github.com/Chandrika-Ganiger/SkillVerge/blob/main/LICENSE"><img src="https://img.shields.io/badge/License-MIT-F59E0B?style=flat-square" alt="MIT License" /></a>
</p>

<p>
  <a href="#the-engineering-thesis">Engineering Thesis</a> ·
  <a href="#system-architecture">Architecture</a> ·
  <a href="#product-storyboard">Product Storyboard</a> ·
  <a href="#architecture-decisions--tradeoffs">Design Decisions</a> ·
  <a href="#automated-quality--ci">Tests & CI</a> ·
  <a href="#quickstart--reference">Quickstart</a>
</p>

</div>

---

## Executive Snapshot

| System Pillar | Engineered Behavior | Verified Proof |
|---|---|---|
| **Claim vs. Proof Ledger** | Separates `is_resume_claimed` from `last_assessed_at` | [`StudentSkill.java`](skillverge-backend/src/main/java/com/example/demo/model/StudentSkill.java) · [`ApiController.java`](skillverge-backend/src/main/java/com/example/demo/controller/ApiController.java) |
| **100% Anti-Cheat Grading** | Partial quiz attempts earn **`+0%`**; keys stripped on `GET` | [`SkillVergeVerificationTests.java`](skillverge-backend/src/test/java/com/example/demo/SkillVergeVerificationTests.java) |
| **In-Memory PDF NLP** | Stateless `PyPDF` parsing + `\bjava\b(?!script)` filter | [`main.py`](skillverge-ai/main.py) · [`test_ai.py`](skillverge-ai/test_ai.py) |
| **Normalized 3NF Schema** | `20` tables, `63` MCQs, `12` portals, `CHECK (0..100)` | [`schema.sql`](skillverge-database/schema.sql) |

<br />

<div align="center">
  <img src="docs/images/overview-dashboard.png" alt="SkillVerge Career Readiness Overview Dashboard" width="94%" />
  <br />
  <sub><b>Live Readiness Dashboard:</b> Real-time telemetry computed strictly from uploaded resumes and verified database assessments — initialized at a clean <code>0%</code> baseline for new accounts.</sub>
</div>

---

## The Engineering Thesis

> **Why do entry-level applicants still fail technical rounds after getting "90% Resume Match" on generic portals?**  
> Because naive ATS scanners equate *mentioning a keyword* with *proven skill*.

Consider a real candidate whose PDF resume mentions **"JavaScript, HTML5, CSS3, SQL"** — without ever having solved an OOP/Java or backend quiz:

| Naive Keyword ATS | SkillVerge Verification Engine |
|---|---|
| Matches `"Java"` inside `"JavaScript"` | `\bjava\b(?!script)` rejects the false match |
| Marks SQL & JS as 100% proficient | Flags JS as **Claimed** (`0.65` weight cap) |
| Bumps score on 3/5 guessed quiz | `3/5` returns explanations with **`+0%`** gain |
| Shows generic prefilled charts | Gates Jobs & Gaps until PDF upload |

---

## System Architecture

SkillVerge separates presentation, domain rules, NLP document parsing, and transactional persistence across four independently deployable tiers:

<div align="center">
  <img src="docs/images/architecture.png" alt="SkillVerge Four-Tier Architecture Diagram" width="94%" />
</div>

<details>
<summary><strong>Explore Interactive Service Topology (Mermaid)</strong></summary>

```mermaid
flowchart LR
    UI["React 18 + Vite 5 SPA<br/>Port 5173<br/>8 Views · Popstate Navigation"]
    API["Spring Boot 3.4 Orchestrator<br/>Port 8080 · Java 21<br/>17 Endpoints · Scoring Engine"]
    AI["FastAPI NLP Microservice<br/>Port 8000 · Python + PyPDF<br/>In-Memory PDF · 15-Skill Regex"]
    DB[("PostgreSQL 16<br/>skillverge_db · Port 5432<br/>20 Normalized Tables")]

    UI -- "REST / Multipart" --> API
    API -- "RestTemplate (PDF bytes / JD)" --> AI
    API -- "Spring Data JPA / HikariCP" --> DB
```

</details>

---

## Product Storyboard

### 1. In-Memory PDF Parsing & Weighted Gap Matrix

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/images/resume-jd-analysis.png" alt="PDF Resume Extraction and JD Input" />
      <p><strong>Step 1 — Resume &amp; JD Extraction</strong><br />
      Uploads stream directly as bytes to Python FastAPI (<code>PyPDF</code>), extracting skills without touching Java disk storage and persisting unverified claims in PostgreSQL.</p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/images/skill-gap-analysis.png" alt="Weighted Smart Skill Gap Analysis" />
      <p><strong>Step 2 — Prioritized Gap Matrix</strong><br />
      Splits deficits cleanly into <code>Priority 1</code> missing requirements and <code>Priority 2</code> unverified resume claims alongside an actionable points-wise assessment summary.</p>
    </td>
  </tr>
</table>

---

### 2. Anti-Gaming Scoring & Strict `100%` Quiz Verification

<div align="center">
  <img src="docs/images/scoring-pipeline.png" alt="Anti-Gaming Skill Verification Pipeline" width="92%" />
  <br /><br />
  <img src="docs/images/assessment-verified.png" alt="Strict 100% Pass Skill Mastery Verification" width="92%" />
</div>

#### Weighted Gap & Scoring Math
Implemented server-side in [`ApiController.java`](skillverge-backend/src/main/java/com/example/demo/controller/ApiController.java):

- **Skill Readiness Weight:** `w(skill) = min(1.00, 0.90 + max(0, level - 50) * 0.005)` when `last_assessed_at != NULL`; unverified claims receive `0.65`; absent skills receive `0.00`.
- **Zero-Inflation Pass Rule:** `GET /api/assessments/{id}/questions` strips `correctOption` and `explanation` fields. Only `100%` accuracy increments `demonstrated_level` (`+8%` per verified quiz skill; `+5%` per 3-question Learning Path module check) and triggers immediate gap recalculation.
- **Job Compatibility (`28%–98%`):** Combines weighted skill overlap (`0.85–1.00` verified vs `0.60` claimed) with target role boost (`+8%`) and preferred city match (`+4%`).

---

### 3. Career Discovery, Auto-Pruning Roadmap & Progress Ledger

<div align="center">
  <img src="docs/images/job-recommendations.png" alt="Structured Career Portals and Work-Mode Filters" width="92%" />
</div>

<br />

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/images/learning-path.png" alt="Personalized Learning Path" />
      <p><strong>Prioritized Study Queue &amp; Pruning</strong><br />
      Maps deficits to curated free tutorials (<code>GeeksforGeeks</code>, <code>SQLBolt</code>, <code>React.dev</code>, <code>freeCodeCamp</code>, <code>Learn Git Branching</code>, <code>takeUforward</code>) and automatically prunes skills once verified mastery reaches <code>&gt;= 80%</code>.</p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/images/learning-progress.png" alt="Live Skill and Learning Progress Ledger" />
      <p><strong>Auditable Progress Telemetry</strong><br />
      Tracks verified readiness growth, completed practice checks, and per-skill baseline vs. verified level without placeholder demo inflation.</p>
    </td>
  </tr>
</table>

---

## Architecture Decisions & Tradeoffs

| Engineering Choice | Rationale & Production Perspective |
|---|---|
| **FastAPI Microservice vs. Java PDFBox** | Isolates PDF byte parsing and regex NLP inside stateless Python (`uvicorn`), keeping JVM REST threads light and allowing future ML embedding upgrades (`spaCy`/`transformers`) without touching Java code. |
| **Dual `is_resume_claimed` + `last_assessed_at` State** | A single percentage column hides provenance. Storing claim flag alongside assessment timestamp preserves full auditability for weighted scoring and UI transparency. |
| **100% All-or-Nothing Mastery Rule** | Linear per-question points encourage brute-force guessing across 3–5 question micro-assessments. All-or-nothing scoring forces conceptual review via explanations while protecting readiness integrity. |
| **Pre-Upload Feature Gating** | Prevents new accounts from seeing misleading empty/synthetic percentages on Job & Gap screens until a real baseline PDF is ingested. |
| **Future Production Hardening Roadmap** | Evolve salted SHA-256 -> adaptive `BCryptPasswordEncoder` + stateless JWT route authorization (`studentId` ownership checks), move reset tokens from JSON to SMTP delivery, and split `ApiController.java` / `App.jsx` into `@Service` classes and `src/` component modules. |

---

## Automated Quality & CI

Verified automatically via GitHub Actions ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) on every push to `main`:

- **Frontend Production Bundle:** `vite build` transforms `1,583` modules cleanly with environment-configurable `VITE_API_BASE_URL`.
- **Spring Boot + PostgreSQL 16 Suite ([`SkillVergeVerificationTests.java`](skillverge-backend/src/test/java/com/example/demo/SkillVergeVerificationTests.java)):** Transactional `@SpringBootTest` + `MockMvc` suite testing answer-key omission on `GET`, weak password `400` rejection, pre-resume job gating, `0%` partial vs `+8%` full-pass mastery upgrades, and `+5%` weighted gap lifting (`33%` unverified claim -> `46%` verified match).
- **Python FastAPI NLP Suite ([`test_ai.py`](skillverge-ai/test_ai.py)):** `5/5` portable checks including an in-memory PDF extractor test, HTTP `400` non-PDF rejection, JD parsing, and negative-lookahead boundary proof (`JavaScript` does not trigger `Java`).

---

## Quickstart & Reference

<details>
<summary><strong>1. Repository Layout &amp; Security Hygiene</strong></summary>

```text
SkillVerge/
├── .github/workflows/ci.yml         # Multi-tier CI (Node, Java/Postgres 16, Python NLP)
├── .env.example                     # Config template (DB, salt, service URLs)
├── .gitignore                       # Blocks keys (.pem/.key/.jks), .env*, caches & docs
├── LICENSE                          # MIT License
├── README.md
├── START_SKILLVERGE.bat             # Windows local multi-service launcher
├── docs/images/                     # Architecture diagrams & UI showcase captures
├── skillverge-frontend/             # React 18 + Vite 5 SPA (:5173) & vercel.json
├── skillverge-backend/              # Java 21 + Spring Boot 3.4 API (:8080) & JUnit 5 suite
├── skillverge-ai/                   # Python FastAPI + PyPDF NLP service (:8000) & 5/5 tests
└── skillverge-database/schema.sql   # 20-table PostgreSQL 16 DDL & reference seeds
```

</details>

<details>
<summary><strong>2. Local Setup &amp; Test Commands</strong></summary>

**Prerequisites:** PostgreSQL 16 (`5432`) · Java 21+ · Python 3.10+ · Node.js 18+

```bash
# 1. Initialize PostgreSQL 16 schema & reference data
createdb -U postgres skillverge_db
psql -U postgres -d skillverge_db -f skillverge-database/schema.sql

# 2. Start Python NLP Microservice (:8000)
cd skillverge-ai && pip install -r requirements.txt
python -m uvicorn main:app --host 127.0.0.1 --port 8000

# 3. Start Spring Boot REST Backend (:8080)
cd skillverge-backend && ./gradlew bootRun          # Windows: .\gradlew.bat bootRun

# 4. Start React Vite Frontend (:5173)
cd skillverge-frontend && npm install && npm run dev # Restricted PowerShell: npm.cmd run dev
```

**Run Automated Tests:**
```bash
cd skillverge-frontend && npm run build
cd skillverge-backend && ./gradlew test
python skillverge-ai/test_ai.py
```

</details>

<details>
<summary><strong>3. Deploying with Vercel &amp; Cloud Hosts</strong></summary>

1. **PostgreSQL 16 + FastAPI (`skillverge-ai`) + Spring Boot (`skillverge-backend`):**
   - Load [`schema.sql`](skillverge-database/schema.sql) into PostgreSQL 16.
   - Host `skillverge-ai/` (`uvicorn main:app --host 0.0.0.0 --port $PORT`) and `skillverge-backend/` (`./gradlew bootJar && java -jar build/libs/*.jar`).
   - Spring Boot automatically binds `$PORT` (`PORT:8080`) and exposes `GET /api/health` for cloud readiness probes.
2. **React Frontend on Vercel (`skillverge-frontend`):**
   - Import `Chandrika-Ganiger/SkillVerge` in Vercel with **Project Name** `skillverge` (lowercase) and **Root Directory** `skillverge-frontend`.
   - [`vercel.json`](skillverge-frontend/vercel.json) configures Vite build output (`dist/`), SPA fallback rewrites, and security headers.
   - Set **`VITE_API_BASE_URL`** in Vercel Environment Variables to `https://<your-spring-boot-host>/api` and deploy.

</details>

<details>
<summary><strong>4. 20-Table Database Schema &amp; 21 REST Endpoints</strong></summary>

**PostgreSQL 16 Schema (`skillverge-database/schema.sql`):**
- **Identity & Auth:** `students`, `student_profiles`, `password_reset_tokens`
- **Resume & Skill Ledger:** `resumes`, `skills` (`15`), `extracted_skills`, `student_skills`
- **Assessments (`63` MCQs):** `assessments` (`4`), `questions`, `student_assessment_attempts`, `student_assessment_answers`
- **Gap & Career Portals:** `job_roles` (`4`), `job_skill_requirements`, `job_descriptions`, `skill_gaps`, `skill_gap_analyses`, `job_opportunities` (`12`)
- **Learning Roadmap:** `learning_resources` (`10`), `learning_roadmaps`, `learning_roadmap_items`

**Spring Boot (`/api` - 17 Routes) & FastAPI (`:8000` - 4 Routes):**
- Auth, Profile & Health: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`, `PUT /api/student/{id}/profile`, `GET /api/student/{id}/skills`, `GET /api/health`
- Resumes & Gaps: `POST /api/resumes/upload/{id}`, `POST /api/jobs/analyze-gap/{id}` (multipart PDF & JSON), `GET /api/jobs/gap-analysis/{id}`
- Assessments, Jobs & Learning: `GET /api/assessments`, `GET /api/assessments/{id}/questions`, `POST /api/assessments/{id}/submit/{studentId}`, `GET /api/jobs/recommendations/{id}`, `GET /api/learning/roadmap/{id}`, `POST /api/learning/status/{id}`
- Python NLP: `GET /`, `POST /api/nlp/extract-skills`, `POST /api/nlp/extract-job-requirements`, `POST /api/nlp/compare-resume-job`

</details>
