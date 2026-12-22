# SkillVerge – Smart Skill Gap and Job Recommendation System

**Course:** Societal Based Mini Project (24CSE57)  
**Academic Year:** 2026–2027 (Semester V, Section A)  
**Department:** Department of Computer Science & Engineering  
**Institution:** New Horizon College of Engineering (NHCE), Bangalore  

### Project Team & Mentorship
- **Chandana K B** (`1NH24CS048`) – Sem V, CSE
- **Chandrika A Ganiger** (`1NH24CS049`) – Sem V, CSE
- **Faculty Guide:** Dr. Santosh Kumar B, Associate Professor, Dept. of CSE, NHCE

---

## 1. Executive Summary & Review 1 Objectives

SkillVerge is an intelligent student career intelligence platform engineered to bridge the critical gap between academic curriculum competencies and dynamic corporate technical requirements. The application addresses the seven core societal and technical objectives established in the Review 1 milestone:

1. **Resume Analysis:** Ingest multi-page student resumes (PDF), extract raw unstructured text in-memory, and perform Natural Language Processing (NLP) taxonomy regex matching to identify declared skills and contact details without treating claims as verified proficiency.
2. **Skill Assessment:** Administer objective, topic-wise technical assessments (5 MCQs per domain) stored in PostgreSQL to evaluate demonstrated proficiency.
3. **Skill Gap Identification:** Mathematically analyze demonstrated skill levels against benchmark corporate job roles, categorizing student readiness into `STRONG`, `PARTIAL`, or `CRITICAL_GAP`.
4. **Job Recommendation:** Recommend validated technical roles based on algorithmic skill matching, categorizing opportunities into **Suitable Opportunities** ($\ge 75\%$) and **Aspirational Opportunities** ($< 75\%$).
5. **Personalized Learning Path:** Generate dynamic, prioritized learning modules focusing strictly on competencies below $80\%$ mastery, integrating official, free technical documentation and tutorials.
6. **Continuous Improvement (Dynamic Feedback Loop):** Automatically update student demonstrated skill levels upon quiz completion ($+8\%$ per correct answer, capped at $100\%$), immediately recalculating job compatibility and pruning rectified gaps from the roadmap.
7. **Verified Job Information:** Provide verified corporate career portal links (LinkedIn, Naukri, Wellfound) and recruitment contact points.

---

## 2. System Architecture & Tech Stack

```
   ┌─────────────────────────────────────────────────────────────┐
   │                      React.js Frontend                      │
   │               (Vite, Lucide Icons, Port 5173)               │
   └──────────────────────────────┬──────────────────────────────┘
                                  │ HTTP / JSON REST
                                  ▼
   ┌─────────────────────────────────────────────────────────────┐
   │                  Java Spring Boot 3 Backend                 │
   │           (Java 21/25, Spring Data JPA, Port 8080)          │
   └───────────────┬─────────────────────────────┬───────────────┘
                   │ JDBC                        │ HTTP Multipart
                   ▼                             ▼
   ┌──────────────────────────────┐   ┌──────────────────────────┐
   │    PostgreSQL 16 Database    │   │  Python FastAPI Microsvc │
   │   (skillverge_db, Port 5432) │   │  (PyPDF + NLP, Port 8000)│
   └──────────────────────────────┘   └──────────────────────────┘
```

- **Frontend:** React 18, Vite, Lucide-React, Modern CSS3 Flex/Grid UI.
- **Backend:** Java 21 / 25, Spring Boot 3.4.x, Spring Web, Spring Data JPA, HikariCP.
- **AI Microservice:** Python 3.12+, FastAPI, Uvicorn, PyPDF, Regular Expressions (`re`).
- **Database:** PostgreSQL 16 (18 Relational 3NF Tables with Indexes & Cascading Constraints).

---

## 3. Directory Structure

```
SkillVerge/
├── skillverge-frontend/       # React.js SPA (Vite)
│   ├── App.jsx                # Main Application Shell & 6 Core Modules
│   ├── api.js                 # Unified REST API Client (Port 8080)
│   ├── styles.css             # High-Contrast Academic Dashboard Styles
│   ├── index.html             # HTML5 Entry Point
│   └── package.json           # Frontend Dependencies
│
├── skillverge-backend/        # Java Spring Boot 3 REST API
│   ├── src/main/java/com/example/demo/
│   │   ├── DemoApplication.java
│   │   ├── controller/ApiController.java       # Unified REST Endpoints
│   │   ├── model/                             # 9 JPA Relational Entities
│   │   └── repository/                        # 9 Spring Data JPA Interfaces
│   ├── src/main/resources/application.properties
│   └── build.gradle                           # Java 21 Compatibility Config
│
├── skillverge-ai/             # Python NLP Microservice
│   ├── main.py                # FastAPI Engine (15-Skill Ontology & PyPDF)
│   ├── test_ai.py             # Automated Microservice Test Suite (4/4 Passed)
│   └── requirements.txt       # fastapi, uvicorn, pypdf, python-multipart
│
└── skillverge-database/       # Database DDL & Seed Scripts
    └── schema.sql             # 18 Relational Tables, Indexes & Seed Data
```

---

## 4. Setup & Execution Instructions

### Step 1: PostgreSQL 16 Setup
Ensure PostgreSQL is active on port `5432` with database `skillverge_db`:
```powershell
# Open PostgreSQL shell and run schema.sql
& "C:\Program Files\PostgreSQL\16\bin\psql.exe" -U postgres -d skillverge_db -f "C:\Users\Asus\OneDrive\Desktop\SkillVerge\skillverge-database\schema.sql"
```

### Step 2: Launch Python AI/NLP Microservice (Port 8000)
```powershell
cd "C:\Users\Asus\OneDrive\Desktop\SkillVerge\skillverge-ai"
pip install -r requirements.txt
python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```
*Health Check:* `http://127.0.0.1:8000/`

### Step 3: Launch Java Spring Boot Backend (Port 8080)
```powershell
cd "C:\Users\Asus\OneDrive\Desktop\SkillVerge\skillverge-backend"
.\gradlew.bat bootRun
```
*Health Check:* `http://localhost:8080/api/assessments`

### Step 4: Launch React Frontend (Port 5173)
```powershell
cd "C:\Users\Asus\OneDrive\Desktop\SkillVerge\skillverge-frontend"
npm.cmd run dev
```
*Web Application:* `http://localhost:5173/`

---

## 5. API Reference & Schemas

| Method | Endpoint | Description | Request / Body | Response Sample |
|---|---|---|---|---|
| `POST` | `/api/auth/register` | Register student & hash password (SHA-256) | `{ fullName, email, password, collegeUsn, branch, semester }` | `{ studentId: 2, fullName: "Chandana K B" }` |
| `POST` | `/api/auth/login` | Login using USN or Email with hashed verification | `{ usn/email/identifier, password }` | `{ studentId: 2, fullName: "..." }` |
| `POST` | `/api/auth/forgot-password` | Generate secure 24-hr password reset token | `{ email }` | `{ message: "...", token: "uuid-token" }` |
| `POST` | `/api/auth/reset-password` | Reset password using verified token | `{ email/usn, newPassword }` | `{ message: "Password reset successfully!" }` |
| `POST` | `/api/resumes/upload/{id}` | Multipart PDF Resume NLP parsing | Multipart `file` (.pdf) | `{ resumeId: 2, totalExtracted: 8, extractedSkills: [...] }` |
| `POST` | `/api/jobs/analyze-gap/{id}` | Dual-mode Resume vs JD Gap Engine | Multipart files OR JSON `{ resumeText, jdText, companyName, jobTitle }` | `{ matchPercentage: 75, gapPercentage: 25, comparisonTable: [...], summary: "..." }` |
| `GET` | `/api/student/{id}/skills` | Fetch student demonstrated competencies | None | `[ { name: "Java", level: 98, isResumeClaimed: true } ]` |
| `GET` | `/api/assessments` | Fetch all assessment categories | None | `[ { id: 1, title: "Java Core & OOP" } ]` |
| `GET` | `/api/assessments/{id}/questions` | Fetch MCQs with difficulty filter (answers masked) | Query param `?difficulty=Beginner` | `[ { id: 1, questionText: "...", options: ["A", "B", "C", "D"], difficulty: "Beginner" } ]` |
| `POST` | `/api/assessments/{id}/submit/{studentId}` | Evaluate MCQs & increase demonstrated skill (+8%) | `{ answers: { "0": 1, ... } }` or `{ answers: [ { questionId: 1, selectedOption: "B" } ] }` | `{ score: 5, totalQuestions: 5, scorePercentage: 100, feedback: [...] }` |
| `GET` | `/api/jobs/recommendations/{id}` | Algorithmic job match & suitability (Suitable $\ge 75\%$ vs Aspirational $< 75\%$) | None | `[ { role: "Java Developer Intern", match: 88, suitability: "Suitable Opportunity" } ]` |
| `GET` | `/api/learning/roadmap/{id}` | Dynamic roadmap for gaps (< 80%) | None | `[ { title: "Master SQL Fundamentals", priority: "High priority", resourceUrl: "..." } ]` |
| `POST` | `/api/learning/status/{id}` | Interactive learning topic status mutator | `{ topicId: 1, status: "IN_PROGRESS" }` | `{ success: true, status: "IN_PROGRESS" }` |

---

## 6. Demonstration & Viva Guide for NHCE Review Panel

### Key Viva Questions & Model Answers

**Q1. How does SkillVerge differentiate between claimed skills and demonstrated skills?**  
*Answer:* A critical architectural design principle of SkillVerge is that resume extraction does not equal certified proficiency. When a student uploads a PDF resume, the Python AI microservice detects skills via regex and records them in PostgreSQL with `is_resume_claimed = true`. However, the `demonstrated_level` remains at the baseline (50%) until the student completes technical assessments. Only upon answering questions correctly does the Spring Boot backend increase `demonstrated_level` in `student_skills` (+8% per correct answer), ensuring verified competency.

**Q2. How is inter-service communication handled between Spring Boot, FastAPI, and React?**  
*Answer:* The React frontend communicates exclusively through unified REST endpoints hosted by the Spring Boot main backend on port `8080`. When a resume PDF is uploaded, Spring Boot acts as an orchestrator: it forwards the multipart binary stream to FastAPI on port `8000` via Spring's `RestTemplate`, retrieves the parsed JSON skills and email, persists the `Resume` and `ExtractedSkill` entities directly into PostgreSQL 16 on port `5432`, and returns the consolidated response to the React frontend.

**Q3. How does the continuous improvement / dynamic feedback loop operate mathematically?**  
*Answer:* When a student completes an assessment (e.g. Java Core, scoring 5/5):
1. The backend evaluates each submitted option against `correct_option` from the `questions` table.
2. For each correct question, `student_skills.demonstrated_level` for that skill is incremented by 8% (capped at 100%) and stamped with `last_assessed_at = OffsetDateTime.now()`.
3. Java proficiency increases from 50% to 82%.
4. When the student views `/api/learning/roadmap/{id}`, skills with demonstrated level $\ge 80\%$ are automatically omitted, dynamically narrowing the student's learning roadmap.
5. In `/api/jobs/recommendations/{id}`, matching scores for Java-related roles increase, updating suitability status from Aspirational to Suitable.

**Q4. What database normalization standards were applied in PostgreSQL?**  
*Answer:* The schema implements 18 third-normal-form (3NF) tables eliminating redundancy:
- Composite foreign key constraints (`ON DELETE CASCADE`) maintain referential integrity.
- `student_skills` maintains a unique constraint on `(student_id, skill_id)`.
- `questions` table isolates question data, correct options, and detailed technical explanations from student attempts.
- `extracted_skills` maintains a relationship between the uploaded `resumes` table and the master `skills` taxonomy.

---
© 2026 SkillVerge · Department of Computer Science & Engineering, New Horizon College of Engineering