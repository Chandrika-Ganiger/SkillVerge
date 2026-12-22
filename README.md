<div align="center">

<img src="skillverge-frontend/public/skillverge-logo.png" alt="SkillVerge Logo" width="84" />

# SkillVerge

### Smart Skill Gap & Career Readiness Platform

**Turn resume claims into verified engineering proof — without inflated scores or cluttered job noise.**

[![React 18](https://img.shields.io/badge/Frontend-React_18_%2B_Vite_5-61DAFB?style=for-the-badge&logo=react&logoColor=111827)](#architecture)
[![Spring Boot 3.4](https://img.shields.io/badge/Backend-Java_21_%7C_Spring_Boot_3.4-6DB33F?style=for-the-badge&logo=springboot&logoColor=white)](#architecture)
[![FastAPI NLP](https://img.shields.io/badge/AI_%2F_NLP-Python_FastAPI_%2B_PyPDF-009688?style=for-the-badge&logo=fastapi&logoColor=white)](#architecture)
[![PostgreSQL 16](https://img.shields.io/badge/Database-PostgreSQL_16_(20_Tables)-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)](#database-design)

[Why SkillVerge](#why-skillverge) · [Architecture](#architecture) · [Core Engine](#core-verification--scoring-engine) · [Quickstart](#quickstart) · [API Reference](#api-reference)

</div>

---

## Why SkillVerge?

Most student career portals match keywords on a resume against job posts at face value — treating a keyword typed once on a CV the same as deep problem-solving ability.

**SkillVerge solves three broken habits in entry-level hiring preparation:**

| Problem in Traditional Portals | How SkillVerge Fixes It |
|---|---|
| **Claims = Proof** — Listing `"Java"` on a CV marks you proficient | Separates `is_resume_claimed` from `last_assessed_at` verified skills |
| **Partial-Credit Quiz Inflation** — Guessing half a quiz bumps readiness | Strict **100%-accuracy pass gate** (`+8%` quiz / `+5%` module check; `0%` on partial) |
| **Static Study Links & Fake Charts** — New users see noisy prefilled dashboards | **Zero-baseline onboarding**; analytics stay gated until PDF upload & auto-prune at `>= 80%` |
| **Wall-of-Text Job Posts** — Hard to spot degree, branch & mode cutoffs | Structured cards separating **Courses, Branches, CGPA, City, Work Mode & Apply By** |

---

## Architecture

SkillVerge splits responsibilities cleanly across four decoupled tiers so document parsing, strict grading, persistent telemetry, and UI interactions evolve independently:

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

### Closed-Loop Verification Flow

```mermaid
flowchart TD
    A["1. Register & Set Profile<br/>Branch · Role · City · 0% Baseline"] --> B["2. Upload PDF Resume<br/>Unlocks Gap & Job Modules"]
    B --> C["3. In-Memory NLP Extraction<br/>Marks Skills as Claimed (Unverified)"]
    C --> D["4. Compare vs Target JD<br/>Text or PDF Upload -> Weighted Match %"]
    D --> E["5. Take Difficulty-Tiered Quiz<br/>63 MCQs across 4 Suites · Answers Masked"]
    E --> F{"100% Accuracy?"}
    F -- "No (Partial Score)" --> G["+0% Mastery Gain<br/>Show Explanations & Retry"]
    F -- "Yes (Full Pass)" --> H["+8% Quiz / +5% Module Check<br/>Stamp last_assessed_at"]
    H --> I["Auto-Recalculate Gap, Prune Roadmap >= 80% & Re-Rank Jobs"]
```

---

## Core Verification & Scoring Engine

Every score and recommendation in SkillVerge is computed server-side inside [`ApiController.java`](skillverge-backend/src/main/java/com/example/demo/controller/ApiController.java) and [`main.py`](skillverge-ai/main.py):

- **Negative-Lookahead Skill Extraction:** Patterns use word boundaries and negative lookaheads (for example, `\bjava\b(?!script)`) so JavaScript resumes never falsely credit Core Java.
- **Assessment-Aware Gap Weighting:**
  - Verified competencies (`last_assessed_at != NULL`): weighted **`0.90` to `1.00`** based on demonstrated proficiency.
  - Unverified resume claims (`is_resume_claimed == TRUE` only): weighted **`0.65`**.
  - Missing skills: weighted **`0.00`**.
- **Anti-Inflation Strict Grading:** `GET /api/assessments/{id}/questions` strips `correctOption` before returning questions. Only a `100%` pass commits verified mastery growth (`+8%` per assessed skill in quizzes, `+5%` per 3-question Learning Path check).
- **Dynamic Job Compatibility (`28%–98%`):** Combines verified/claimed skill overlap (`0.85–1.00` vs `0.60`) with target role alignment (`+8%`) and preferred city match (`+4%`), paired with `Remote`, `Hybrid`, and `On-Site` filters across 12 verified official portals.
- **Auto-Pruning Study Queue:** Missing job skills (`Priority 1`) appear ahead of unverified resume claims (`Priority 2`) with curated free tutorials; any competency reaching `>= 80%` automatically drops out of the active queue.

---

## Repository Structure

```text
SkillVerge/
├── .env.example                                   # Safe environment variable template
├── .gitignore                                     # Excludes keys, .env*, caches & large binaries
├── README.md
├── START_SKILLVERGE.bat                           # One-click Windows multi-tier launcher
├── skillverge-frontend/                           # React 18 + Vite 5 client (:5173)
│   ├── App.jsx                                    # State orchestration & 8 modular views
│   ├── api.js                                     # Fetch client configurable via VITE_API_BASE_URL
│   ├── styles.css                                 # Responsive dashboard styling
│   ├── index.html & main.jsx
│   ├── vite.config.js & package.json
│   └── public/skillverge-logo.png
├── skillverge-backend/                            # Java 21 + Spring Boot 3.4 REST API (:8080)
│   ├── build.gradle & gradlew(.bat)
│   ├── src/main/resources/application.properties  # Env-configurable DB, AI URL & salt
│   ├── src/test/java/com/example/demo/
│   └── src/main/java/com/example/demo/
│       ├── DemoApplication.java
│       ├── controller/ApiController.java          # 16 REST routes, hashing & scoring math
│       ├── model/                                 # 12 JPA entities
│       └── repository/                            # 12 Spring Data JPA interfaces
├── skillverge-ai/                                 # Python FastAPI NLP engine (:8000)
│   ├── main.py                                    # PyPDF extractor & 15-skill taxonomy
│   ├── test_ai.py                                 # Portable in-memory PDF integration suite
│   └── requirements.txt
└── skillverge-database/
    └── schema.sql                                 # 20 PostgreSQL 16 tables, 63 MCQs & 12 portals
```

---

## Quickstart

### Prerequisites

- **PostgreSQL 16** (`5432`) · **Java 21+** · **Python 3.10+** · **Node.js 18+**

### 1. Database Setup

```bash
createdb -U postgres skillverge_db
psql -U postgres -d skillverge_db -f skillverge-database/schema.sql
```

> Copy values from [`.env.example`](.env.example) into your shell or `.env` (already ignored by Git) to customize database credentials, `SKILLVERGE_PASSWORD_SALT`, or service URLs.

### 2. Run the Three Services

```bash
# Terminal 1 — Python FastAPI NLP Microservice (:8000)
cd skillverge-ai
pip install -r requirements.txt
python -m uvicorn main:app --host 127.0.0.1 --port 8000

# Terminal 2 — Java Spring Boot Backend (:8080)
cd skillverge-backend
./gradlew bootRun          # Windows: .\gradlew.bat bootRun

# Terminal 3 — React + Vite Frontend (:5173)
cd skillverge-frontend
npm install
npm run dev                # Windows PowerShell (restricted policy): npm.cmd run dev
```

On Windows, after `skillverge_db` is initialized and packages are installed, double-click **`START_SKILLVERGE.bat`** to start all services and launch `http://localhost:5173/`.

---

## Database Design

`skillverge-database/schema.sql` enforces relational integrity across **20 normalized tables** (`BIGSERIAL` keys, `ON DELETE CASCADE`, `UNIQUE(student_id, skill_id)`, `CHECK` bounds on `0..100` mastery levels and `A..D` MCQ options):

<details>
<summary><strong>View 20-Table & Seed Summary</strong></summary>

- **Identity & Auth:** `students`, `student_profiles`, `password_reset_tokens`
- **Resume & NLP Telemetry:** `resumes`, `skills` (`15` skills), `extracted_skills`, `student_skills`
- **Assessments (`63` MCQs):** `assessments` (`4` domains), `questions`, `student_assessment_attempts`, `student_assessment_answers`
- **Gap & Career Matching:** `job_roles` (`4` roles), `job_skill_requirements`, `job_descriptions`, `skill_gaps`, `skill_gap_analyses`, `job_opportunities` (`12` verified portals)
- **Guided Learning:** `learning_resources` (`10` curated free guides), `learning_roadmaps`, `learning_roadmap_items`

</details>

---

## API Reference

<details>
<summary><strong>View Spring Boot REST Endpoints (16 Routes) & FastAPI NLP Endpoints (4 Routes)</strong></summary>

### Spring Boot Orchestrator (`/api`)

| Method | Endpoint | Responsibility |
|---|---|---|
| `POST` | `/api/auth/register` | Register student with password complexity check & salted SHA-256 hash |
| `POST` | `/api/auth/login` | Authenticate by USN or email; returns safe profile DTO |
| `POST` | `/api/auth/forgot-password` | Generate 24-hour UUID reset token in `password_reset_tokens` |
| `POST` | `/api/auth/reset-password` | Validate password rules & store new salted hash |
| `PUT` | `/api/student/{studentId}/profile` | Save Branch, Target Role, Career Interests, and Preferred City |
| `GET` | `/api/student/{studentId}/skills` | Return resume claim flags, mastery percentages & verified timestamps |
| `POST` | `/api/resumes/upload/{studentId}` | Forward PDF to FastAPI `:8000`, persist `Resume` & unverified claims |
| `POST` | `/api/jobs/analyze-gap/{studentId}` | Compare Resume vs. JD (multipart PDF & JSON text handlers) |
| `GET` | `/api/jobs/gap-analysis/{studentId}` | Return latest persisted snapshot recalculated against live skill levels |
| `GET` | `/api/assessments` | List all 4 technical assessment suites |
| `GET` | `/api/assessments/{id}/questions` | Fetch difficulty-filtered MCQs with `correctOption` omitted |
| `POST` | `/api/assessments/{id}/submit/{studentId}` | Grade answers; grants `+8%` mastery strictly on `100%` pass |
| `GET` | `/api/jobs/recommendations/{studentId}` | Return ranked official portals (gated until resume upload) |
| `GET` | `/api/learning/roadmap/{studentId}` | Prioritize missing & unverified skills while pruning `>= 80%` |
| `POST` | `/api/learning/status/{studentId}` | Persist module check completion (`+5%`) & refresh gap scores |

### Python FastAPI NLP Service (`http://127.0.0.1:8000`)

| Method | Endpoint | Responsibility |
|---|---|---|
| `GET` | `/` | Health check & taxonomy count (`15`) |
| `POST` | `/api/nlp/extract-skills` | Extract skills & contact email in-memory from uploaded PDF |
| `POST` | `/api/nlp/extract-job-requirements` | Extract required skills from plain-text or PDF job descriptions |
| `POST` | `/api/nlp/compare-resume-job` | Compute resume-vs-JD overlap and missing competencies |

</details>

---

## Verification & Automated Tests

```bash
# 1. Frontend production bundle
cd skillverge-frontend && npm run build

# 2. Spring Boot compilation & JUnit context suite
cd skillverge-backend && ./gradlew test

# 3. Portable Python NLP suite (with FastAPI running on :8000)
python skillverge-ai/test_ai.py
```

---

## Security Practices

- Secrets, `.env*` overrides, keystores, certificates, and `application-local/prod/secret` files are excluded in [`.gitignore`](.gitignore).
- Passwords are validated for mixed alphanumeric complexity (`>= 6` chars) and hashed with SHA-256 plus configurable salt (`SKILLVERGE_PASSWORD_SALT`) before storage.
- Quiz endpoints strip `correctOption` prior to client delivery, and all mastery/gap calculations execute server-side in Spring Boot.
