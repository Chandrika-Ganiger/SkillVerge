# SkillVerge — Smart Skill Gap and Job Recommendation System

SkillVerge is a full-stack placement readiness and career intelligence web application that separates **resume-claimed skills** from **assessment-verified proficiency**, calculates weighted skill gaps against target job descriptions, and guides learners through a dynamically pruned study roadmap paired with curated career opportunities.

---

## Key Engineering Features

- **Claim-vs.-Proof Skill Tracking:** PDF resumes are parsed in-memory via PyPDF and matched against a 15-category regex taxonomy (with word-boundary and negative-lookahead rules such as `\bjava\b(?!script)`). Detected skills are stored as unverified resume claims (`is_resume_claimed = TRUE`, `last_assessed_at = NULL`) until verified through testing.
- **Anti-Inflation Strict 100%-Pass Verification:** Topic quizzes cover 4 core domains (`Java & OOP Fundamentals`, `SQL & Relational Databases`, `Web & REST API Architecture`, and `Backend: Spring Boot & APIs`) across 63 difficulty-tiered MCQs (`Beginner`, `Intermediate`, `Advanced`). Answer keys are stripped on `GET`, and demonstrated mastery increments (`+8%` per verified skill on quiz submission; `+5%` on 3-question Learning Path checks) **only when 100% of submitted answers are correct**.
- **Weighted Gap Analysis & Live Recalculation Loop:** Evaluates target job descriptions (plain text or PDF upload) by weighting assessment-verified skills (`0.90–1.00`) above unverified resume claims (`0.65`) and missing competencies (`0.00`). Every verified quiz or module pass triggers backend gap recalculation and automatically prunes skills from the learning roadmap once demonstrated readiness reaches `>= 80%`.
- **Gated Onboarding & Zero Demo Inflation:** New student accounts start at blank optional profile state with `0%` verified readiness; `Skill Gap Analysis` and `Job Recommendations` stay gated until the student uploads a resume.
- **Structured Opportunity Matching:** Ranks 12 curated official career and internship portals by verified skill fit, target role boost (`+8%`), and preferred city boost (`+4%`), with structured eligibility cards (`Courses`, `Branches`, `CGPA / %`, `Location`, `Work Mode`, `Apply By`) and direct HR/portal contact details.
- **Account & Auth Hygiene:** Salted SHA-256 credential hashing, USN/email login, tokenized 24-hour password resets, safe non-sensitive user DTOs, and browser-history (`popstate`) back navigation.

---

## Architecture Overview

```
┌──────────────────────────────────────────────────────────────────┐
│                 React 18 + Vite 5 SPA (Port 5173)                │
│     Profile · Overview · Resume & JD · Gap · Quizzes · Jobs      │
└───────────────────────────────┬──────────────────────────────────┘
                                │ REST / JSON / Multipart (:8080/api)
                                ▼
┌──────────────────────────────────────────────────────────────────┐
│          Java 21 + Spring Boot 3.4 Orchestrator (Port 8080)      │
│    ApiController (16 Routes) · 12 JPA Models · 12 Repositories   │
└───────────────┬────────────────────────────────┬─────────────────┘
                │ Spring Data JPA / HikariCP     │ RestTemplate Multipart
                ▼                                ▼
┌──────────────────────────────┐  ┌────────────────────────────────┐
│   PostgreSQL 16 (Port 5432)  │  │  Python FastAPI + PyPDF (:8000) │
│   skillverge_db (20 Tables)  │  │  15-Skill Regex NLP Service     │
└──────────────────────────────┘  └────────────────────────────────┘
```

---

## Repository Structure

```text
SkillVerge/
├── README.md
├── START_SKILLVERGE.bat                         # Windows 1-click multi-tier launcher
├── .env.example                                 # Environment variable reference
├── .gitignore
├── skillverge-frontend/                         # React 18 + Vite 5 client (port 5173)
│   ├── App.jsx                                  # Application state, routing & 8 core views
│   ├── api.js                                   # REST transport client
│   ├── styles.css                               # Responsive UI layout styles
│   ├── index.html                               # Entry HTML
│   ├── vite.config.js                           # Vite dev/build config
│   ├── package.json
│   └── public/skillverge-logo.png
├── skillverge-backend/                          # Java 21 + Spring Boot 3.4 server (port 8080)
│   ├── build.gradle
│   ├── gradlew / gradlew.bat
│   ├── src/main/resources/application.properties
│   └── src/main/java/com/example/demo/
│       ├── DemoApplication.java
│       ├── controller/ApiController.java        # 16 REST endpoints & scoring engine
│       ├── model/                               # 12 JPA entity classes
│       └── repository/                          # 12 Spring Data JPA repositories
├── skillverge-ai/                               # Python FastAPI NLP microservice (port 8000)
│   ├── main.py                                  # PyPDF extractor & 15-skill regex ontology
│   ├── test_ai.py                               # Portable microservice integration tests
│   └── requirements.txt
└── skillverge-database/                         # Database DDL & reference seeds
    └── schema.sql                               # 20 PostgreSQL 16 tables, 63 MCQs & 12 portals
```

---

## Local Setup & Quickstart

### Prerequisites

- **PostgreSQL 16** running on port `5432`
- **Java 21+** (JDK)
- **Python 3.10+** with `pip`
- **Node.js 18+** with `npm`

### 1. Initialize PostgreSQL Database

Create database `skillverge_db` and load the schema and seed data:

```bash
createdb -U postgres skillverge_db
psql -U postgres -d skillverge_db -f skillverge-database/schema.sql
```

*(Optionally set `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`, `SKILLVERGE_AI_URL`, and `VITE_API_BASE_URL` — see [`.env.example`](.env.example).)*

### 2. Start the 3 Application Tiers

**Python AI/NLP Microservice (Port 8000):**
```bash
cd skillverge-ai
pip install -r requirements.txt
python -m uvicorn main:app --host 127.0.0.1 --port 8000
```

**Java Spring Boot Backend (Port 8080):**
```bash
cd skillverge-backend
./gradlew bootRun        # On Windows PowerShell/CMD: .\gradlew.bat bootRun
```

**React Vite Frontend (Port 5173):**
```bash
cd skillverge-frontend
npm install
npm run dev              # On Windows PowerShell with restricted ExecutionPolicy: npm.cmd run dev
```

On Windows, after `skillverge_db` is initialized and dependencies are installed, you can also run `START_SKILLVERGE.bat` from the repository root to start all services together.

---

## API Reference

### Spring Boot Orchestrator (`/api`)

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/auth/register` | Register student account with salted SHA-256 hash & password rules |
| `POST` | `/api/auth/login` | Authenticate via USN or email; returns safe profile DTO |
| `POST` | `/api/auth/forgot-password` | Generate 24-hour UUID token in `password_reset_tokens` |
| `POST` | `/api/auth/reset-password` | Validate password rules & update hashed password |
| `PUT` | `/api/student/{studentId}/profile` | Save Branch, Target Role, Career Interests, and Preferred City |
| `GET` | `/api/student/{studentId}/skills` | Retrieve student resume-claim flags, mastery levels & timestamps |
| `POST` | `/api/resumes/upload/{studentId}` | Forward PDF to FastAPI `:8000`, persist `Resume` & unverified claims |
| `POST` | `/api/jobs/analyze-gap/{studentId}` | Analyze Resume vs. JD (multipart PDF or JSON text), store gap snapshot |
| `GET` | `/api/jobs/gap-analysis/{studentId}` | Return latest persisted gap analysis recalculated with live skill scores |
| `GET` | `/api/assessments` | List the 4 technical assessment suites |
| `GET` | `/api/assessments/{id}/questions` | Fetch MCQs filtered by `difficulty` with `correctOption` omitted |
| `POST` | `/api/assessments/{id}/submit/{studentId}` | Grade submission; grants `+8%` mastery only on `100%` pass |
| `GET` | `/api/jobs/recommendations/{studentId}` | Return ranked career portals (gated until resume upload) |
| `GET` | `/api/learning/roadmap/{studentId}` | Build prioritized learning queue & prune competencies `>= 80%` |
| `POST` | `/api/learning/status/{studentId}` | Record learning check completion (`+5%`) & refresh gap analysis |

*(Note: `/api/jobs/analyze-gap/{studentId}` exposes both `multipart/form-data` and `application/json` variants, totaling 16 controller route handlers.)*

### Python FastAPI NLP Microservice (`http://127.0.0.1:8000`)

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/` | Health check and taxonomy size (`15` canonical skills) |
| `POST` | `/api/nlp/extract-skills` | Extract technical competencies & email from PDF bytes |
| `POST` | `/api/nlp/extract-job-requirements` | Parse required skills from plain text or PDF job descriptions |
| `POST` | `/api/nlp/compare-resume-job` | Compute skill overlap and deficits between resume and JD |

---

## Verification & Tests

Run automated checks after setup:

```bash
# 1. Production frontend bundle check
cd skillverge-frontend && npm run build

# 2. Spring Boot backend compilation & JUnit test suite
cd skillverge-backend && ./gradlew test

# 3. Python FastAPI NLP integration suite (requires FastAPI service running on :8000)
python skillverge-ai/test_ai.py
```
