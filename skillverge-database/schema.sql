-- ============================================================================
-- SkillVerge - Complete Database Schema & Seed Data
-- Database: PostgreSQL 16
-- ============================================================================

-- Clean up existing tables if any (in correct reverse dependency order)
DROP TABLE IF EXISTS skill_gap_analyses CASCADE;
DROP TABLE IF EXISTS password_reset_tokens CASCADE;
DROP TABLE IF EXISTS learning_roadmap_items CASCADE;
DROP TABLE IF EXISTS learning_roadmaps CASCADE;
DROP TABLE IF EXISTS learning_resources CASCADE;
DROP TABLE IF EXISTS job_opportunities CASCADE;
DROP TABLE IF EXISTS skill_gaps CASCADE;
DROP TABLE IF EXISTS student_skills CASCADE;
DROP TABLE IF EXISTS student_assessment_answers CASCADE;
DROP TABLE IF EXISTS student_assessment_attempts CASCADE;
DROP TABLE IF EXISTS questions CASCADE;
DROP TABLE IF EXISTS assessments CASCADE;
DROP TABLE IF EXISTS job_skill_requirements CASCADE;
DROP TABLE IF EXISTS job_roles CASCADE;
DROP TABLE IF EXISTS job_descriptions CASCADE;
DROP TABLE IF EXISTS extracted_skills CASCADE;
DROP TABLE IF EXISTS skills CASCADE;
DROP TABLE IF EXISTS resumes CASCADE;
DROP TABLE IF EXISTS student_profiles CASCADE;
DROP TABLE IF EXISTS students CASCADE;

-- 1. STUDENTS TABLE
CREATE TABLE students (
    id BIGSERIAL PRIMARY KEY,
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(180) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    college_usn VARCHAR(30) UNIQUE,
    college_name VARCHAR(200) DEFAULT 'New Horizon College of Engineering',
    branch VARCHAR(100) DEFAULT 'Computer Science and Engineering',
    semester INTEGER DEFAULT 5,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. STUDENT PROFILES TABLE
CREATE TABLE student_profiles (
    id BIGSERIAL PRIMARY KEY,
    student_id BIGINT UNIQUE REFERENCES students(id) ON DELETE CASCADE,
    phone VARCHAR(20),
    career_goals TEXT,
    current_cgpa NUMERIC(4,2),
    graduation_year INTEGER DEFAULT 2026,
    bio TEXT,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. RESUMES TABLE
CREATE TABLE resumes (
    id BIGSERIAL PRIMARY KEY,
    student_id BIGINT REFERENCES students(id) ON DELETE CASCADE,
    file_name VARCHAR(255) NOT NULL,
    file_size_kb NUMERIC(10,2),
    file_type VARCHAR(50) DEFAULT 'application/pdf',
    raw_text TEXT,
    file_path VARCHAR(500),
    uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. SKILLS TAXONOMY TABLE
CREATE TABLE skills (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,
    category VARCHAR(60) NOT NULL,
    description TEXT
);

-- 5. EXTRACTED SKILLS TABLE (from Resume via NLP)
CREATE TABLE extracted_skills (
    id BIGSERIAL PRIMARY KEY,
    resume_id BIGINT REFERENCES resumes(id) ON DELETE CASCADE,
    skill_id BIGINT REFERENCES skills(id) ON DELETE CASCADE,
    skill_name VARCHAR(100) NOT NULL,
    confidence_score NUMERIC(5,2) DEFAULT 90.0,
    is_verified_by_student BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 6. JOB DESCRIPTIONS UPLOADED BY STUDENT
CREATE TABLE job_descriptions (
    id BIGSERIAL PRIMARY KEY,
    student_id BIGINT REFERENCES students(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    company_name VARCHAR(150),
    file_name VARCHAR(255),
    raw_text TEXT,
    extracted_requirements TEXT,
    uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 7. BENCHMARK JOB ROLES
CREATE TABLE job_roles (
    id BIGSERIAL PRIMARY KEY,
    title VARCHAR(150) UNIQUE NOT NULL,
    category VARCHAR(100) NOT NULL,
    min_experience_months INTEGER DEFAULT 0,
    description TEXT
);

-- 8. JOB ROLE BENCHMARK SKILL REQUIREMENTS
CREATE TABLE job_skill_requirements (
    id BIGSERIAL PRIMARY KEY,
    job_role_id BIGINT REFERENCES job_roles(id) ON DELETE CASCADE,
    skill_id BIGINT REFERENCES skills(id) ON DELETE CASCADE,
    required_proficiency_level INTEGER NOT NULL CHECK (required_proficiency_level BETWEEN 1 AND 100),
    is_mandatory BOOLEAN DEFAULT TRUE,
    UNIQUE(job_role_id, skill_id)
);

-- 9. ASSESSMENTS TABLE (Topic-wise)
CREATE TABLE assessments (
    id BIGSERIAL PRIMARY KEY,
    title VARCHAR(150) NOT NULL,
    category VARCHAR(100) NOT NULL,
    description TEXT,
    total_questions INTEGER DEFAULT 5,
    duration_minutes INTEGER DEFAULT 10,
    passing_score_pct INTEGER DEFAULT 60
);

-- 10. QUESTIONS TABLE
CREATE TABLE questions (
    id BIGSERIAL PRIMARY KEY,
    assessment_id BIGINT REFERENCES assessments(id) ON DELETE CASCADE,
    skill_id BIGINT REFERENCES skills(id) ON DELETE CASCADE,
    question_text TEXT NOT NULL,
    option_a TEXT NOT NULL,
    option_b TEXT NOT NULL,
    option_c TEXT NOT NULL,
    option_d TEXT NOT NULL,
    correct_option CHAR(1) NOT NULL CHECK (correct_option IN ('A','B','C','D')),
    explanation TEXT NOT NULL,
    difficulty VARCHAR(30) DEFAULT 'Beginner'
);

-- 11. STUDENT ASSESSMENT ATTEMPTS
CREATE TABLE student_assessment_attempts (
    id BIGSERIAL PRIMARY KEY,
    student_id BIGINT REFERENCES students(id) ON DELETE CASCADE,
    assessment_id BIGINT REFERENCES assessments(id) ON DELETE CASCADE,
    total_questions INTEGER NOT NULL,
    correct_answers INTEGER NOT NULL,
    score_percentage NUMERIC(5,2) NOT NULL,
    is_passed BOOLEAN NOT NULL,
    attempted_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 12. STUDENT ASSESSMENT ANSWERS (Detailed Feedback)
CREATE TABLE student_assessment_answers (
    id BIGSERIAL PRIMARY KEY,
    attempt_id BIGINT REFERENCES student_assessment_attempts(id) ON DELETE CASCADE,
    question_id BIGINT REFERENCES questions(id) ON DELETE CASCADE,
    selected_option CHAR(1) NOT NULL,
    is_correct BOOLEAN NOT NULL
);

-- 13. STUDENT DEMONSTRATED SKILLS (Dynamic Level: 0 to 100)
CREATE TABLE student_skills (
    id BIGSERIAL PRIMARY KEY,
    student_id BIGINT REFERENCES students(id) ON DELETE CASCADE,
    skill_id BIGINT REFERENCES skills(id) ON DELETE CASCADE,
    is_resume_claimed BOOLEAN DEFAULT TRUE,
    demonstrated_level INTEGER DEFAULT 50 CHECK (demonstrated_level BETWEEN 0 AND 100),
    last_assessed_at TIMESTAMP WITH TIME ZONE,
    UNIQUE(student_id, skill_id)
);

-- 14. SKILL GAP ANALYSIS TABLE
CREATE TABLE skill_gaps (
    id BIGSERIAL PRIMARY KEY,
    student_id BIGINT REFERENCES students(id) ON DELETE CASCADE,
    job_role_id BIGINT REFERENCES job_roles(id) ON DELETE CASCADE,
    skill_id BIGINT REFERENCES skills(id) ON DELETE CASCADE,
    required_level INTEGER NOT NULL,
    demonstrated_level INTEGER NOT NULL,
    gap_status VARCHAR(30) NOT NULL CHECK (gap_status IN ('STRONG', 'PARTIAL', 'CRITICAL_GAP')),
    gap_priority VARCHAR(20) DEFAULT 'HIGH' CHECK (gap_priority IN ('HIGH', 'MEDIUM', 'LOW')),
    explanation TEXT,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(student_id, job_role_id, skill_id)
);

-- 15. JOB OPPORTUNITIES TABLE (Official Application Info)
CREATE TABLE job_opportunities (
    id BIGSERIAL PRIMARY KEY,
    job_role_id BIGINT REFERENCES job_roles(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    company_name VARCHAR(150) NOT NULL,
    location VARCHAR(100) NOT NULL,
    job_type VARCHAR(50) DEFAULT 'Internship',
    required_skills_text TEXT NOT NULL,
    eligibility_criteria TEXT NOT NULL,
    official_application_url VARCHAR(500) NOT NULL,
    recruitment_contact_email VARCHAR(180),
    is_verified BOOLEAN DEFAULT TRUE,
    posted_date DATE DEFAULT CURRENT_DATE
);

-- 16. LEARNING RESOURCES TABLE
CREATE TABLE learning_resources (
    id BIGSERIAL PRIMARY KEY,
    skill_id BIGINT REFERENCES skills(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    resource_type VARCHAR(50) DEFAULT 'Official Documentation',
    url VARCHAR(500) NOT NULL,
    duration_hours NUMERIC(4,1) DEFAULT 5.0,
    provider VARCHAR(100) NOT NULL,
    is_free BOOLEAN DEFAULT TRUE
);

-- 17. PERSONALIZED LEARNING ROADMAPS
CREATE TABLE learning_roadmaps (
    id BIGSERIAL PRIMARY KEY,
    student_id BIGINT REFERENCES students(id) ON DELETE CASCADE,
    target_job_role_id BIGINT REFERENCES job_roles(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 18. LEARNING ROADMAP ITEMS
CREATE TABLE learning_roadmap_items (
    id BIGSERIAL PRIMARY KEY,
    roadmap_id BIGINT REFERENCES learning_roadmaps(id) ON DELETE CASCADE,
    skill_id BIGINT REFERENCES skills(id) ON DELETE CASCADE,
    resource_id BIGINT REFERENCES learning_resources(id) ON DELETE SET NULL,
    sequence_order INTEGER NOT NULL,
    priority VARCHAR(20) DEFAULT 'High priority',
    status VARCHAR(30) DEFAULT 'NOT_STARTED' CHECK (status IN ('NOT_STARTED', 'IN_PROGRESS', 'COMPLETED')),
    completed_at TIMESTAMP WITH TIME ZONE
);

-- ============================================================================
-- VERIFIED SEED DATA
-- ============================================================================

-- Skills Taxonomy
INSERT INTO skills (id, name, category, description) VALUES
(1, 'Java', 'Programming', 'Core Java, OOP principles, Collections framework, Exception Handling, Streams'),
(2, 'SQL', 'Database', 'Relational database queries, JOINs, Group By, Indexes, Schema Design'),
(3, 'HTML & CSS', 'Frontend', 'Semantic HTML5, CSS3 layouts, Flexbox, Grid, Responsive Design'),
(4, 'JavaScript', 'Frontend', 'Modern ES6+, DOM manipulation, asynchronous programming, Promises'),
(5, 'React', 'Frontend', 'Component lifecycle, hooks (useState, useEffect, useMemo), state management'),
(6, 'Data Structures & Algorithms', 'CS Fundamentals', 'Arrays, Strings, HashMaps, Stacks, Queues, Binary Trees, Searching & Sorting'),
(7, 'Spring Boot', 'Backend', 'RESTful API controllers, Spring Data JPA, dependency injection, service architecture'),
(8, 'Python', 'Programming', 'Python fundamentals, data processing, FastAPI microservices, scripting'),
(9, 'REST APIs', 'Backend', 'HTTP methods, status codes, payload design, headers, JSON serialization'),
(10, 'Git & GitHub', 'Tools', 'Version control, branching, committing, pull requests, merge conflict resolution'),
(11, 'Object-Oriented Programming', 'CS Fundamentals', 'Encapsulation, Inheritance, Polymorphism, Abstraction, SOLID principles'),
(12, 'Problem Solving', 'Soft Skills', 'Analytical thinking, debugging logic, edge-case consideration'),
(13, 'Docker', 'DevOps', 'Containerization concepts, writing Dockerfiles, image building, multi-container compose'),
(14, 'C++', 'Programming', 'Modern C++, STL containers, pointers, memory management'),
(15, 'Machine Learning', 'AI/ML', 'Supervised and unsupervised models, feature engineering, evaluation metrics');

-- Benchmark Job Roles
INSERT INTO job_roles (id, title, category, min_experience_months, description) VALUES
(1, 'Java Developer Intern', 'Backend Development', 0, 'Develop backend services, write SQL queries, and implement core business logic in Java.'),
(2, 'Frontend Developer Intern', 'Frontend Development', 0, 'Build interactive, responsive web user interfaces using React.js, modern CSS, and JavaScript.'),
(3, 'Graduate Software Engineer', 'Full-Stack Software Engineering', 0, 'Entry-level engineering role involving Java, Spring Boot, React, and relational database systems.'),
(4, 'Backend Engineering Intern', 'Cloud & API Engineering', 0, 'Focus on designing robust REST APIs, microservices communication, and database performance.');

-- Benchmark Skill Requirements per Role
INSERT INTO job_skill_requirements (job_role_id, skill_id, required_proficiency_level, is_mandatory) VALUES
-- Java Developer Intern
(1, 1, 75, TRUE),
(1, 2, 60, TRUE),
(1, 11, 70, TRUE),
(1, 6, 65, TRUE),
(1, 9, 55, FALSE),
-- Frontend Developer Intern
(2, 3, 80, TRUE),
(2, 4, 75, TRUE),
(2, 5, 70, TRUE),
(2, 10, 60, FALSE),
-- Graduate Software Engineer
(3, 1, 70, TRUE),
(3, 6, 70, TRUE),
(3, 2, 65, TRUE),
(3, 7, 50, FALSE),
(3, 10, 60, TRUE),
-- Backend Engineering Intern
(4, 1, 75, TRUE),
(4, 7, 65, TRUE),
(4, 9, 70, TRUE),
(4, 2, 65, TRUE);

-- Topic-wise Assessments
INSERT INTO assessments (id, title, category, description, total_questions, duration_minutes, passing_score_pct) VALUES
(1, 'Java & OOP Fundamentals', 'Backend', 'Evaluates core Java concepts, inheritance, polymorphism, and collections.', 7, 12, 60),
(2, 'SQL & Relational Databases', 'Database', 'Evaluates SQL query formulation, joins, aggregation, and constraints.', 7, 12, 60),
(3, 'Web & REST API Architecture', 'Full-Stack', 'Evaluates HTTP methods, REST architectural principles, and JSON handling.', 7, 12, 60),
(4, 'Backend: Spring Boot & APIs', 'Backend', 'Evaluates Spring Boot dependency injection, JPA persistence, and microservice API design.', 6, 12, 60);

-- Questions with Detailed Explanations
INSERT INTO questions (id, assessment_id, skill_id, question_text, option_a, option_b, option_c, option_d, correct_option, explanation, difficulty) VALUES
-- Java Questions
(1, 1, 1, 'Which OOP concept allows a Java subclass to inherit fields and methods from a superclass?', 'Encapsulation', 'Inheritance', 'Polymorphism', 'Abstraction', 'B', 'Inheritance allows a subclass to acquire all non-private properties and behaviors from a parent class using the "extends" keyword.', 'Beginner'),
(2, 1, 1, 'What is the default value of an uninitialized boolean instance variable in a Java class?', 'true', 'false', 'null', '0', 'B', 'In Java, primitive boolean instance variables are automatically initialized to false by the JVM.', 'Beginner'),
(3, 1, 1, 'Which Java collection class guarantees that elements are maintained in insertion order?', 'HashSet', 'TreeSet', 'LinkedHashSet', 'PriorityQueue', 'C', 'LinkedHashSet uses a doubly-linked list running through its entries to preserve the order in which elements were inserted.', 'Intermediate'),
(4, 1, 11, 'Which principle of OOP is demonstrated when method overriding allows different runtime behaviors?', 'Encapsulation', 'Compile-time Polymorphism', 'Runtime Polymorphism (Dynamic Method Dispatch)', 'Information Hiding', 'C', 'Method overriding is resolved dynamically at runtime based on the actual object instance, representing Runtime Polymorphism.', 'Intermediate'),
(5, 1, 1, 'Which keyword in Java prevents a class from being inherited or a method from being overridden?', 'static', 'finally', 'final', 'abstract', 'C', 'The "final" keyword prevents inheritance when applied to a class, and prevents overriding when applied to a method.', 'Beginner'),

-- SQL Questions
(6, 2, 2, 'Which SQL clause is used to filter records resulting from an aggregate function like COUNT() or AVG()?', 'WHERE', 'HAVING', 'GROUP BY', 'ORDER BY', 'B', 'The HAVING clause was added to SQL specifically because the WHERE keyword cannot be used with aggregate functions.', 'Intermediate'),
(7, 2, 2, 'Which type of JOIN returns all records from the left table and matched records from the right table?', 'INNER JOIN', 'LEFT OUTER JOIN', 'RIGHT OUTER JOIN', 'FULL JOIN', 'B', 'A LEFT JOIN returns all rows from the left table, with NULLs in right table columns when there is no matching record.', 'Beginner'),
(8, 2, 2, 'Which SQL constraint uniquely identifies each record in a database table and disallows NULL values?', 'UNIQUE', 'FOREIGN KEY', 'PRIMARY KEY', 'CHECK', 'C', 'A PRIMARY KEY uniquely identifies each tuple in a relational table and strictly enforces NOT NULL.', 'Beginner'),
(9, 2, 2, 'What does the SQL command TRUNCATE TABLE do compared to DELETE FROM?', 'Deletes specific filtered rows', 'Removes all rows faster by deallocating pages and cannot have a WHERE clause', 'Drops the table schema completely', 'Backs up the database', 'B', 'TRUNCATE removes all rows rapidly without row-by-row logging and does not accept a WHERE filter.', 'Intermediate'),
(10, 2, 2, 'Which SQL statement retrieves distinct non-duplicate values from a column?', 'SELECT UNIQUE col', 'SELECT DISTINCT col', 'SELECT FILTER col', 'SELECT DIFFERENT col', 'B', 'SELECT DISTINCT eliminates duplicate rows from the returned result set.', 'Beginner'),

-- REST & Web Questions
(11, 3, 9, 'Which HTTP method should be used according to REST standards to create a new resource on the server?', 'GET', 'PUT', 'POST', 'PATCH', 'C', 'HTTP POST is the standard method used to submit an entity to the specified resource, causing creation.', 'Beginner'),
(12, 3, 9, 'Which HTTP status code signifies that a requested resource was successfully created on the server?', '200 OK', '201 Created', '204 No Content', '301 Moved Permanently', 'B', 'HTTP 201 Created indicates that the request succeeded and led to the creation of a new resource.', 'Beginner'),
(13, 3, 9, 'What is the primary characteristic of an idempotent HTTP method in REST architecture?', 'It runs faster than other methods', 'Making the same request multiple times produces the identical side-effect on the server as making it once', 'It always returns an empty body', 'It requires an authorization token', 'B', 'Methods like GET, PUT, and DELETE are idempotent because repeated identical calls leave the server in the same state.', 'Intermediate'),
(14, 3, 5, 'In React, which hook is primarily used to handle side-effects such as data fetching or subscriptions?', 'useState', 'useEffect', 'useMemo', 'useRef', 'B', 'useEffect tells React that your component needs to perform a side effect after rendering (such as API calls).', 'Beginner'),
(15, 3, 7, 'In Spring Boot, which annotation marks a Java class as a RESTful web controller returning JSON responses?', '@Controller', '@RestController', '@Service', '@Component', 'B', '@RestController combines @Controller and @ResponseBody, ensuring handler return values are automatically serialized to JSON.', 'Beginner'),
(16, 1, 1, 'In Java concurrency, which keyword ensures visibility of variable updates across multiple threads without acquiring a mutual-exclusion lock?', 'synchronized', 'volatile', 'transient', 'atomic', 'B', 'The volatile keyword instructs the JVM to read and write the variable directly from main memory, guaranteeing visibility across threads.', 'Advanced'),
(17, 1, 1, 'Which functional interface in java.util.function represents a function that accepts one argument and produces a result?', 'Consumer<T>', 'Supplier<T>', 'Function<T, R>', 'Predicate<T>', 'C', 'Function<T, R> defines the abstract method R apply(T t) to transform an input of type T into output of type R.', 'Advanced'),
(18, 2, 2, 'In PostgreSQL, which window function assigns a unique sequential integer to each row within a partition without gaps?', 'RANK()', 'DENSE_RANK()', 'ROW_NUMBER()', 'NTILE()', 'C', 'ROW_NUMBER() always returns unique consecutive numbers (1, 2, 3...) within each partition, even when rows have identical ordering values.', 'Advanced'),
(19, 2, 2, 'Which SQL transaction isolation level completely prevents phantom reads according to the SQL standard?', 'READ UNCOMMITTED', 'READ COMMITTED', 'REPEATABLE READ', 'SERIALIZABLE', 'D', 'SERIALIZABLE is the strictest isolation level, executing transactions such that the outcome matches a serial schedule and prevents dirty, non-repeatable, and phantom reads.', 'Advanced'),
(20, 3, 5, 'In React optimization, which hook memoizes a computed value between re-renders until its dependency array changes?', 'useCallback', 'useMemo', 'useRef', 'useReducer', 'B', 'useMemo caches the returned result of an expensive computation and only recomputes it when one of its listed dependencies changes.', 'Advanced'),
(21, 3, 4, 'In JavaScript, which task queue has higher execution priority immediately after the synchronous call stack clears?', 'Macrotask queue (setTimeout)', 'Microtask queue (Promise.then)', 'Rendering animation frame', 'DOM I/O event callback', 'B', 'The event loop always drains the entire microtask queue (such as Promise callbacks and queueMicrotask) before moving to the next macrotask.', 'Advanced'),
(22, 4, 7, 'Which Spring Boot annotation enables automatic configuration, component scanning, and configuration properties on the main class?', '@EnableWebMvc', '@SpringBootApplication', '@ConfigurationProperties', '@ComponentScanOnly', 'B', '@SpringBootApplication is a convenience meta-annotation combining @Configuration, @EnableAutoConfiguration, and @ComponentScan.', 'Beginner'),
(23, 4, 9, 'Which Spring MVC annotation binds a URL template variable (e.g., /api/students/{id}) to a controller method parameter?', '@RequestParam', '@RequestBody', '@PathVariable', '@RequestHeader', 'C', '@PathVariable extracts dynamic values embedded directly inside the URI path, whereas @RequestParam reads query string parameters.', 'Beginner'),
(24, 4, 7, 'Which Spring Data interface provides built-in CRUD operations along with pagination and sorting support for JPA entities?', 'CrudRepository', 'JpaRepository', 'PagingRepository', 'EntityManagerFactory', 'B', 'JpaRepository extends ListCrudRepository and ListPagingAndSortingRepository, adding JPA-specific batch deletes and flushing methods.', 'Intermediate'),
(25, 4, 9, 'In Spring Boot, which HTTP response status code should be returned when validating an invalid JSON request payload fails?', '200 OK', '201 Created', '400 Bad Request', '503 Service Unavailable', 'C', 'HTTP 400 Bad Request signals a client-side validation or malformed syntax error so the frontend can display actionable field feedback.', 'Intermediate'),
(26, 4, 7, 'In Spring transaction management, what is the default propagation behavior of @Transactional if a transaction already exists?', 'REQUIRES_NEW', 'REQUIRED', 'SUPPORTS', 'MANDATORY', 'B', 'Propagation.REQUIRED joins the currently active transaction if one exists, or opens a brand-new transaction otherwise.', 'Advanced'),
(27, 4, 9, 'Which pattern prevents cascading failures in distributed microservices when a downstream dependency becomes unresponsive?', 'Singleton Pattern', 'Circuit Breaker Pattern', 'Builder Pattern', 'Factory Method', 'B', 'A Circuit Breaker monitors failed downstream calls and trips open to fail fast or serve fallbacks, protecting upstream services from thread exhaustion.', 'Advanced'),
(28, 1, 1, 'Which method signature serves as the standard entry point for executing a Java application?', 'public void start()', 'public static void main(String[] args)', 'private static int main()', 'void main(String args)', 'B', 'The JVM starts executing a standalone Java program from public static void main(String[] args).', 'Beginner'),
(29, 1, 1, 'In Java, why are String objects considered immutable?', 'Because Strings cannot be printed', 'Once created, a String object character sequence cannot be modified in place', 'Because Strings only hold numbers', 'Because Strings bypass heap allocation', 'B', 'Any modification returns a new String instance, leaving the original object unchanged for thread safety and String Pool reuse.', 'Beginner'),
(30, 1, 11, 'Which Java OOP pillar bundles data and behavior while restricting direct external field access using private modifiers?', 'Encapsulation', 'Inheritance', 'Method Overloading', 'Recursion', 'A', 'Encapsulation protects internal state by hiding fields via private visibility and exposing controlled methods.', 'Beginner'),
(31, 1, 1, 'What is the key difference between == and .equals() when comparing two Java String objects?', 'Both always compare characters', '== compares object references while .equals() compares content', '.equals() compares memory addresses', '== only works on integers', 'B', 'The == operator checks whether two references point to the exact same object in memory, whereas String.equals() compares characters.', 'Intermediate'),
(32, 1, 1, 'Which block in Java exception handling always executes regardless of whether an exception was thrown or caught?', 'catch', 'throw', 'finally', 'try', 'C', 'The finally block is designed for cleanup tasks such as closing streams or database resources reliably.', 'Intermediate'),
(33, 1, 11, 'Which keyword allows a subclass in Java to explicitly invoke a constructor or overridden method of its parent class?', 'this', 'super', 'static', 'instanceof', 'B', 'The super keyword references the immediate superclass constructor or members.', 'Intermediate'),
(34, 1, 1, 'Which Java Streams operation is terminal and triggers evaluation of a lazy stream pipeline?', 'filter()', 'map()', 'collect()', 'sorted()', 'C', 'Intermediate operations like filter, map, and sorted are lazy; terminal operations like collect() trigger execution.', 'Advanced'),
(35, 1, 1, 'Why must hashCode() remain consistent with equals() when storing custom objects as keys in a HashMap?', 'To serialize faster', 'Equal objects must produce identical bucket hash codes so lookups succeed', 'To sort keys alphabetically', 'To avoid checked exceptions', 'B', 'HashMap locates buckets via hashCode() before checking equals(); violating the contract breaks key retrieval.', 'Advanced'),
(36, 1, 1, 'Which Java collection supports thread-safe concurrent reads and bucket-level locking without blocking the whole map?', 'ArrayList', 'ConcurrentHashMap', 'LinkedList', 'HashSet', 'B', 'ConcurrentHashMap enables high-throughput thread-safe operations without full-map synchronization locks.', 'Advanced'),
(37, 2, 2, 'Which SQL keyword sorts returned query rows in ascending or descending order?', 'GROUP BY', 'ORDER BY', 'HAVING', 'SORT', 'B', 'ORDER BY sorts result rows using ASC (default) or DESC.', 'Beginner'),
(38, 2, 2, 'What does a FOREIGN KEY constraint enforce between two relational tables?', 'Encrypts text columns', 'Referential integrity linking child rows to valid parent primary key values', 'Indexes every varchar automatically', 'Prevents duplicate rows globally', 'B', 'A FOREIGN KEY guarantees relationships between child and parent tables remain consistent.', 'Beginner'),
(39, 2, 2, 'Which SQL command inserts new data rows into an existing table?', 'ADD ROW', 'INSERT INTO', 'UPDATE SET', 'CREATE ROW', 'B', 'INSERT INTO specifies the target table and column values for new records.', 'Beginner'),
(40, 2, 2, 'Which SQL aggregate function counts all rows in a group including rows with NULL column values?', 'COUNT(column_name)', 'SUM(*)', 'COUNT(*)', 'TOTAL(*)', 'C', 'COUNT(*) counts every row in the group regardless of NULLs, whereas COUNT(col) skips NULL values.', 'Intermediate'),
(41, 2, 2, 'What is the primary purpose of creating a B-Tree index on a frequently queried SQL column?', 'To compress backups', 'To speed up SELECT lookups at a small write/storage cost', 'To remove foreign keys', 'To replace primary keys', 'B', 'Indexes let the database engine locate matching rows in logarithmic time instead of scanning the full table.', 'Intermediate'),
(42, 2, 2, 'Which SQL operator combines the results of two SELECT queries while removing duplicate rows?', 'JOIN', 'UNION', 'UNION ALL', 'MERGE', 'B', 'UNION merges result sets and deduplicates identical rows, while UNION ALL keeps duplicates.', 'Intermediate'),
(43, 2, 2, 'What does a SQL Common Table Expression (WITH cte AS (...)) provide?', 'Permanent disk storage', 'A readable named temporary result set scoped to a single query', 'Automatic cluster replication', 'Binary transaction logging', 'B', 'CTEs organize complex multi-step SQL queries cleanly and support recursive queries.', 'Advanced'),
(44, 2, 2, 'Unlike GROUP BY, what does a SQL window function OVER (...) preserve in query results?', 'Only one summary row per table', 'All individual rows alongside computed partition metrics', 'Only distinct numbers', 'Exclusive table write locks', 'B', 'Window functions evaluate calculations across related rows without collapsing individual detail rows.', 'Advanced'),
(45, 2, 2, 'In ACID database transactions, what does Atomicity guarantee?', 'Queries always use indexes', 'All operations succeed together or roll back cleanly as one unit', 'Passwords stay encrypted', 'Latency stays fixed', 'B', 'Atomicity prevents partial updates from persisting if any step in a transaction fails.', 'Advanced'),
(46, 3, 5, 'Which React Hook adds reactive local state inside a functional component?', 'useEffect', 'useState', 'useRef', 'useId', 'B', 'useState returns the current state value and an updater setter function that triggers re-renders.', 'Beginner'),
(47, 3, 3, 'Which CSS layout model arranges items cleanly along a single horizontal row or vertical column axis?', 'Flexbox', 'SQL Join', 'Z-index', 'Float Clear', 'A', 'CSS Flexbox handles one-dimensional alignment, spacing, and wrapping cleanly.', 'Beginner'),
(48, 3, 5, 'Why should lists in React provide a unique, stable key prop on each rendered item?', 'To apply margins', 'To help React track which list items changed, moved, or were removed efficiently', 'To bypass CORS headers', 'To store state in localStorage', 'B', 'Stable keys let React reconciliation match elements accurately across renders.', 'Intermediate'),
(49, 3, 4, 'What does async / await simplify in modern JavaScript?', 'Drawing SVG paths', 'Writing asynchronous Promise code with sequential readability', 'Creating SQL tables', 'Formatting CSS grids', 'B', 'await pauses inside an async function until a Promise settles without deep callback chaining.', 'Intermediate'),
(50, 3, 3, 'Which CSS Grid declaration divides available width into 3 equal flexible columns?', 'flex-direction: column', 'grid-template-columns: repeat(3, 1fr)', 'display: inline', 'overflow: hidden', 'B', 'repeat(3, 1fr) distributes width evenly across three fractional grid tracks.', 'Intermediate'),
(51, 3, 9, 'Which HTTP header tells an API endpoint or client that the payload body is JSON?', 'Content-Type: application/json', 'Cache-Control: json', 'X-Style: json', 'Allow-Origin: json', 'A', 'Content-Type: application/json indicates the media format for serialization and parsing.', 'Intermediate'),
(52, 3, 5, 'When passing an empty dependency array [] to React useEffect(fn, []), when does fn run?', 'On every state update', 'Once after initial mount (plus cleanup on unmount)', 'Never', 'Only on scroll events', 'B', 'An empty dependency array executes the effect once after mount.', 'Advanced'),
(53, 3, 5, 'What optimization problem does React useCallback help solve when passing handlers to child components?', 'Slow SQL joins', 'Avoiding new function reference creation on unrelated parent re-renders', 'Duplicate element IDs', 'Blocking fonts', 'B', 'useCallback memoizes a callback identity until one of its listed dependencies changes.', 'Advanced'),
(54, 3, 4, 'What causes a browser to send a CORS preflight OPTIONS request before an API call?', 'A simple GET with no headers', 'Cross-origin requests using methods like PUT/DELETE or JSON Content-Type/custom headers', 'Loading local CSS files', 'Clicking internal links', 'B', 'Browsers verify server CORS permissions with OPTIONS preflight before non-simple cross-origin calls.', 'Advanced'),
(55, 4, 7, 'Which Spring stereotype annotation marks a class holding business logic in the service layer?', '@Service', '@Entity', '@Table', '@RestController', 'A', '@Service identifies service-layer beans managed by Spring dependency injection.', 'Beginner'),
(56, 4, 7, 'Which configuration file commonly sets Spring Boot server port, datasource URL, and JPA options?', 'index.html', 'application.properties or application.yml', 'Dockerfile.json', 'manifest.css', 'B', 'Spring Boot automatically loads settings from application.properties or application.yml.', 'Beginner'),
(57, 4, 9, 'Which HTTP status code indicates an unexpected unhandled server error?', '200 OK', '404 Not Found', '500 Internal Server Error', '401 Unauthorized', 'C', '5xx status codes represent server errors; 500 indicates an unhandled runtime failure.', 'Beginner'),
(58, 4, 7, 'In Spring MVC, which annotation binds incoming HTTP JSON body data onto a Java parameter?', '@PathVariable', '@RequestBody', '@QueryParam', '@ResponseStatus', 'B', '@RequestBody deserializes incoming JSON payloads into Java objects via Jackson.', 'Intermediate'),
(59, 4, 7, 'Why is constructor injection preferred over field @Autowired in Spring Boot services?', 'It disables testing', 'It supports final immutable fields and easy unit testing without the Spring container', 'It skips validation', 'It converts GET to POST', 'B', 'Constructor injection guarantees required dependencies at construction and simplifies unit testing.', 'Intermediate'),
(60, 4, 9, 'Which HTTP method applies partial modifications to an existing REST resource?', 'PATCH', 'GET', 'TRACE', 'HEAD', 'A', 'PATCH performs partial updates rather than replacing the full resource like PUT.', 'Intermediate'),
(61, 4, 7, 'What causes Hibernate N+1 query issues when reading parent entities and lazy child lists?', 'Missing @Id', 'Running 1 parent query followed by N extra lazy queries inside loops', 'Using PostgreSQL', 'Returning HTTP 201', 'B', 'Lazy associations accessed in loops issue N additional SELECTs; JOIN FETCH or @EntityGraph resolves it.', 'Advanced'),
(62, 4, 7, 'Which Spring annotation centralizes global exception handling across all REST controllers?', '@RestControllerAdvice', '@Bean', '@Scheduled', '@CrossOrigin', 'A', '@RestControllerAdvice with @ExceptionHandler catches controller exceptions uniformly.', 'Advanced'),
(63, 4, 9, 'How should stateless REST APIs authenticate callers cleanly across multiple backend instances?', 'In-memory sticky sessions only', 'Signed Bearer tokens (e.g., JWT) verified per request', 'Hardcoding IDs in CSS', 'Disabling TLS', 'B', 'Stateless signed tokens let any backend node validate identity without shared session state.', 'Advanced');

-- Official Verified Job Opportunities (Verified Working Live URLs)
INSERT INTO job_opportunities (id, job_role_id, title, company_name, location, job_type, required_skills_text, eligibility_criteria, official_application_url, recruitment_contact_email, is_verified) VALUES
(1, 1, 'Virtual Tech Internship (Java / Python / Full Stack)', 'Infosys Springboard', 'Pan India | Online / Remote', 'Internship', 'Java, SQL, OOP, Data Structures', 'Courses: B.E. / B.Tech, BCA, MCA & College Students | Branches: CSE, IT & Technology Streams | CGPA: No fixed CGPA cutoff - Complete required Springboard learning paths | ApplyBy: Cohort-based rolling batches - Check closing date on official portal', 'https://infyspringboard.onwingspan.com/', 'Springboard-Support@infosys.com', TRUE),
(2, 2, 'Full Stack Web Developer Intern', 'Internshala Student Opportunities', 'Bengaluru, Delhi NCR, Mumbai & Pan India | Remote / Hybrid / On-Site', 'Internship', 'HTML5, CSS3, JavaScript, React', 'Courses: College Students & Recent Graduates (B.E./B.Tech, BCA, MCA) | Branches: CSE, ISE, IT & Open to Skilled Applicants | CGPA: Employer-specific - Evaluates web portfolio & skills | ApplyBy: Rolling deadlines - Check closing date on each listing', 'https://internshala.com/internships/software-development-internship', '', TRUE),
(3, 3, 'Graduate Software & Tech Opportunities', 'Unstop Hiring & Campus Challenges', 'Pan India (Bengaluru, Hyderabad, Pune) | Online / Remote / Hybrid', 'Full-time', 'Java, SQL, DSA, Problem Solving', 'Courses: B.E. / B.Tech, M.Tech & MCA Students / Graduates | Branches: CSE, IT, ECE & Eligible Streams (varies by drive) | CGPA: Varies by hiring employer - Check exact cutoff per listing | ApplyBy: Rolling drives & online challenges - Check closing time per listing', 'https://unstop.com/jobs', 'support@unstop.com', TRUE),
(4, 4, 'Member Technical Staff (Software Developer)', 'Zoho Corporation Careers', 'Chennai, Tenkasi, Madurai & Bengaluru | Hybrid / On-Site', 'Full-time', 'Core Java, Spring Boot, REST APIs, PostgreSQL', 'Courses: B.E. / B.Tech, MCA, M.E. / M.Tech & M.Sc | Branches: All Engineering Branches Eligible | CGPA: Skill-first off-campus drives (~60% / 6.5 CGPA on select campus drives; zero active backlogs at joining) | ApplyBy: Rolling off-campus & campus drives - Check official portal', 'https://www.zoho.com/careers/', '', TRUE),
(5, 3, 'GitHub Student Developer Pack & Campus Programs', 'GitHub Education', 'Global / Pan India | Online / Remote', 'Student Program', 'Git & GitHub, Java, HTML & CSS, Problem Solving', 'Courses: Enrolled Degree, Diploma & University Students (Age 13+) | Branches: CS, IT, Engineering & All Student Developers | CGPA: No CGPA requirement - Valid institutional email or student ID needed | ApplyBy: Open year-round for verified enrolled students', 'https://education.github.com/pack', '', TRUE),
(6, 1, 'Software Engineering Intern / STEP', 'Google Careers (Students)', 'Bengaluru, Hyderabad & Pune | Hybrid / On-Site', 'Internship', 'Data Structures & Algorithms, Python, Java, Problem Solving', 'Courses: Enrolled B.E. / B.Tech (STEP: 2nd Year UG / 3rd Year Dual Degree) | Branches: Computer Science, IT & Related Technical Fields | CGPA: No fixed CGPA cutoff listed - Evaluates DSA & coding skills | ApplyBy: Seasonal university hiring windows - Check closing date on portal', 'https://www.google.com/about/careers/applications/', '', TRUE),
(7, 3, 'Software Engineer Intern', 'Microsoft University Hiring', 'Hyderabad, Bengaluru & Noida | Hybrid / On-Site', 'Internship', 'Java, C++, REST APIs, Problem Solving', 'Courses: Pre-final Year B.E. / B.Tech, M.E. / M.Tech & MCA (1+ term remaining) | Branches: CSE, IT, ECE & Related Technical Fields | CGPA: Strong academic standing (typically 7.0+ CGPA expected, no active backlogs) | ApplyBy: Seasonal university hiring windows - Check closing date on portal', 'https://careers.microsoft.com/v2/global/en/home.html', '', TRUE),
(8, 1, 'SDE Intern (Software Development)', 'Amazon University Talent', 'Bengaluru, Chennai, Hyderabad, Delhi, Mumbai & Pune | On-Site (In-Person)', 'Internship', 'Java, Data Structures & Algorithms, Object-Oriented Programming, SQL', 'Courses: Enrolled B.E. / B.Tech, M.E. / M.Tech & MCA (Age 18+) | Branches: Computer Science, Computer Engineering & Related Fields | CGPA: No public percentage cutoff listed - Evaluates DSA & OOP skills | ApplyBy: Rolling cohort windows - Check closing date on Amazon Jobs', 'https://www.amazon.jobs/', '', TRUE),
(9, 4, 'Associate Systems Engineer', 'IBM Careers India', 'Bengaluru, Hyderabad, Chennai, Pune, Mumbai, Delhi NCR & Kochi | Hybrid', 'Full-time', 'Java, Spring Boot, Docker, REST APIs', 'Courses: B.E. / B.Tech, M.E. / M.Tech, MCA, M.Sc. & BCA | Branches: CSE, IT, AI/ML, Data Science & Circuit Branches | CGPA: Typically 60% to 65% / 6.0 to 6.5 CGPA in 10th, 12th & Degree (No active backlogs) | ApplyBy: Rolling requisitions - Check closing date on IBM Careers', 'https://www.ibm.com/careers', '', TRUE),
(10, 3, 'Associate Software Engineer (ASE)', 'Accenture India Campus', 'Bengaluru, Hyderabad, Chennai, Mumbai, Pune, Gurugram, Kolkata & Kochi | Hybrid / On-Site', 'Full-time', 'Java, SQL, HTML & CSS, JavaScript', 'Courses: B.E. / B.Tech, M.E. / M.Tech, MCA & M.Sc. (CS/IT) | Branches: All Engineering Branches Eligible | CGPA: Typically min 60% in 10th & 12th, 60% to 65% / 6.5 CGPA in degree (No active backlogs) | ApplyBy: Rolling campus & off-campus drives - Check closing date on portal', 'https://www.accenture.com/in-en/careers', '', TRUE),
(11, 2, 'Frontend & Full Stack Developer Jobs', 'GeeksforGeeks Job Portal', 'Bengaluru, Delhi NCR / Noida, Hyderabad & Pune | Remote / Hybrid / On-Site', 'Full-time', 'React, JavaScript, HTML & CSS, REST APIs', 'Courses: B.E. / B.Tech, MCA & Skilled Tech Freshers | Branches: CSE, IT & All Technical Backgrounds | CGPA: Varies by hiring employer - Skill & coding project based | ApplyBy: Rolling employer job postings - Check closing date per listing', 'https://www.geeksforgeeks.org/jobs', 'support@geeksforgeeks.org', TRUE),
(12, 3, 'Junior Software & AI/Full-Stack Developer', 'Naukri Freshers & Tech Openings', 'Pan India (Bengaluru, Hyderabad, Pune, Chennai, Mumbai & Delhi NCR) | Remote / Hybrid / On-Site', 'Full-time', 'Python, Machine Learning, SQL, REST APIs, Docker', 'Courses: B.E. / B.Tech, BCA, MCA & Fresh Graduates | Branches: CSE, IT, ECE & Eligible Technical Streams | CGPA: Varies by hiring company - Check individual job listing | ApplyBy: Rolling employer listings - Check closing date per job', 'https://www.naukri.com/software-developer-jobs', 'jobseekersupport@naukri.com', TRUE);

-- Curated Free Student-Favorite Learning Resources (Verified HTTP 200 URLs)
INSERT INTO learning_resources (id, skill_id, title, resource_type, url, duration_hours, provider, is_free) VALUES
(1, 1, 'GeeksforGeeks Java Programming & OOP', 'Interactive Guide', 'https://www.geeksforgeeks.org/java/', 12.0, 'GeeksforGeeks', TRUE),
(2, 2, 'SQLBolt Interactive SQL Lessons', 'Interactive Practice', 'https://sqlbolt.com/', 6.0, 'SQLBolt', TRUE),
(3, 6, 'Striver A2Z DSA Course & Sheet (takeUforward)', 'Structured Practice', 'https://takeuforward.org/strivers-a2z-dsa-course/strivers-a2z-dsa-course-sheet-2/', 15.0, 'takeUforward', TRUE),
(4, 7, 'GeeksforGeeks Spring Boot & REST APIs', 'Hands-On Guide', 'https://www.geeksforgeeks.org/spring-boot/', 8.0, 'GeeksforGeeks', TRUE),
(5, 5, 'React.dev Interactive Learn Tutorial', 'Interactive Tutorial', 'https://react.dev/learn', 10.0, 'React.dev', TRUE),
(6, 9, 'GeeksforGeeks Java & REST API Architecture', 'Hands-On Guide', 'https://www.geeksforgeeks.org/spring-boot/', 6.0, 'GeeksforGeeks', TRUE),
(7, 13, 'GeeksforGeeks Docker & Container Guide', 'Hands-On Guide', 'https://www.geeksforgeeks.org/docker-tutorial/', 6.0, 'GeeksforGeeks', TRUE),
(8, 10, 'Learn Git Branching Interactive Sandbox', 'Interactive Lab', 'https://learngitbranching.js.org/', 4.0, 'Learn Git Branching', TRUE),
(9, 3, 'freeCodeCamp Responsive Web Design', 'Full Course', 'https://www.freecodecamp.org/learn/', 10.0, 'freeCodeCamp', TRUE),
(10, 4, 'freeCodeCamp JavaScript Algorithms & DOM', 'Full Course', 'https://www.freecodecamp.org/learn/', 10.0, 'freeCodeCamp', TRUE);

-- Reset Sequences to ensure serial IDs work smoothly for new inserts
SELECT setval('students_id_seq', (SELECT COALESCE(MAX(id), 1) FROM students));
SELECT setval('skills_id_seq', (SELECT COALESCE(MAX(id), 1) FROM skills));
SELECT setval('job_roles_id_seq', (SELECT COALESCE(MAX(id), 1) FROM job_roles));
SELECT setval('assessments_id_seq', (SELECT COALESCE(MAX(id), 1) FROM assessments));
SELECT setval('questions_id_seq', (SELECT COALESCE(MAX(id), 1) FROM questions));
SELECT setval('job_opportunities_id_seq', (SELECT COALESCE(MAX(id), 1) FROM job_opportunities));
SELECT setval('learning_resources_id_seq', (SELECT COALESCE(MAX(id), 1) FROM learning_resources));


-- ============================================================================
-- 19. PASSWORD RESET TOKENS (Secure tokenized password recovery)
-- ============================================================================
CREATE TABLE IF NOT EXISTS password_reset_tokens (
    id BIGSERIAL PRIMARY KEY,
    student_id BIGINT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    token VARCHAR(255) NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    used BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- 20. SKILL GAP ANALYSES (Snapshots of resume vs job description comparisons)
-- ============================================================================
CREATE TABLE IF NOT EXISTS skill_gap_analyses (
    id BIGSERIAL PRIMARY KEY,
    student_id BIGINT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    company_name VARCHAR(255),
    job_title VARCHAR(255),
    match_percentage INT,
    gap_percentage INT,
    summary_text TEXT,
    analysis_json TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
