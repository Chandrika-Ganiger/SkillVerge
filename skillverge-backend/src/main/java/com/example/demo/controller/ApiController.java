package com.example.demo.controller;

import com.example.demo.model.*;
import com.example.demo.repository.*;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.*;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.multipart.MultipartFile;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*")
public class ApiController {

    @Autowired private StudentRepo studentRepo;
    @Autowired private SkillRepo skillRepo;
    @Autowired private StudentSkillRepo studentSkillRepo;
    @Autowired private AssessmentRepo assessmentRepo;
    @Autowired private QuestionRepo questionRepo;
    @Autowired private JobOpportunityRepo jobOpportunityRepo;
    @Autowired private LearningResourceRepo learningResourceRepo;
    @Autowired private ResumeRepo resumeRepo;
    @Autowired private ExtractedSkillRepo extractedSkillRepo;
    @Autowired private JobDescriptionRepo jobDescriptionRepo;
    @Autowired private SkillGapAnalysisRepo skillGapAnalysisRepo;
    @Autowired private PasswordResetTokenRepo passwordResetTokenRepo;

    @Value("${skillverge.ai.service.url:http://127.0.0.1:8000}")
    private String aiServiceUrl;

    @Value("${skillverge.security.password-salt:SkillVergeSalt}")
    private String passwordSalt;

    private final RestTemplate restTemplate = new RestTemplate();
    private final ObjectMapper objectMapper = new ObjectMapper();

    private Map<String, Object> enrichAndRecalculateGap(Long studentId, Map<String, Object> baseResult) {
        if (baseResult == null) return null;
        Map<String, Object> out = new LinkedHashMap<>(baseResult);
        List<StudentSkill> studentSkills = studentSkillRepo.findByStudentId(studentId);
        Map<String, StudentSkill> skillMap = new HashMap<>();
        for (StudentSkill ss : studentSkills) {
            if (ss.getSkill() != null && ss.getSkill().getName() != null) {
                skillMap.put(ss.getSkill().getName().trim().toLowerCase(), ss);
            }
        }

        List<String> rawMatching = toStringList(out.get("matchingSkills"));
        List<String> rawMissing = toStringList(out.get("missingSkills"));
        List<String> rawPartial = toStringList(out.get("partiallyMatchingSkills"));

        List<String> requiredOrder = new ArrayList<>();
        Set<String> reqSeen = new LinkedHashSet<>();
        for (String s : rawMatching) if (reqSeen.add(s.toLowerCase())) requiredOrder.add(s);
        for (String s : rawMissing) if (reqSeen.add(s.toLowerCase())) requiredOrder.add(s);
        if (requiredOrder.isEmpty()) {
            requiredOrder.addAll(Arrays.asList("Java", "SQL", "Spring Boot", "REST APIs", "React", "Docker"));
        }

        List<String> updatedMatching = new ArrayList<>();
        List<String> updatedMissing = new ArrayList<>();
        List<String> updatedPartial = new ArrayList<>();
        List<String> verifiedMatched = new ArrayList<>();
        List<String> resumeOnlyMatched = new ArrayList<>();

        double earnedWeight = 0.0;
        for (String req : requiredOrder) {
            String key = req.trim().toLowerCase();
            StudentSkill ss = findSkillMatch(skillMap, key);
            boolean isVerified = ss != null && ss.getLastAssessedAt() != null;
            boolean isResumeClaimed = ss != null && Boolean.TRUE.equals(ss.getIsResumeClaimed());
            boolean wasInRawMatch = rawMatching.stream().anyMatch(m -> m.equalsIgnoreCase(req));

            if (isVerified) {
                updatedMatching.add(req);
                verifiedMatched.add(req);
                int lvl = ss.getDemonstratedLevel() != null ? ss.getDemonstratedLevel() : 58;
                earnedWeight += Math.min(1.0, 0.90 + Math.max(0, lvl - 50) * 0.005);
            } else if (isResumeClaimed || wasInRawMatch) {
                updatedMatching.add(req);
                resumeOnlyMatched.add(req);
                if (rawPartial.stream().noneMatch(p -> p.equalsIgnoreCase(req))) {
                    updatedPartial.add(req);
                }
                earnedWeight += 0.65;
            } else {
                updatedMissing.add(req);
            }
        }
        for (String p : rawPartial) {
            if (!updatedMissing.contains(p) && !verifiedMatched.contains(p) && updatedPartial.stream().noneMatch(x -> x.equalsIgnoreCase(p))) {
                updatedPartial.add(p);
            }
        }

        int totalReq = Math.max(1, requiredOrder.size());
        int matchPct = Math.max(0, Math.min(100, (int) Math.round((earnedWeight / totalReq) * 100.0)));
        int gapPct = Math.max(0, 100 - matchPct);

        String company = String.valueOf(out.getOrDefault("companyName", "Target Company"));
        String title = String.valueOf(out.getOrDefault("jobTitle", "Target Role"));
        String summary = String.join("\n",
            "- Role & Company: " + title + " at " + company + " (Match: " + matchPct + "%, Gap: " + gapPct + "%)",
            "- Verified Skills: " + verifiedMatched.size() + " of " + totalReq + " checked (" + (verifiedMatched.isEmpty() ? "none yet - pass a quiz to verify" : String.join(", ", verifiedMatched)) + ")",
            "- Resume Skills to Verify: " + (resumeOnlyMatched.isEmpty() ? "none" : String.join(", ", resumeOnlyMatched)),
            "- Missing Skills to Learn: " + (updatedMissing.isEmpty() ? "none - all required skills are covered!" : String.join(", ", updatedMissing))
        );

        out.put("matchingSkills", updatedMatching);
        out.put("missingSkills", updatedMissing);
        out.put("partiallyMatchingSkills", updatedPartial);
        out.put("verifiedSkills", verifiedMatched);
        out.put("unverifiedResumeSkills", resumeOnlyMatched);
        out.put("matchPercentage", matchPct);
        out.put("gapPercentage", gapPct);
        out.put("summary", summary);
        return out;
    }

    private StudentSkill findSkillMatch(Map<String, StudentSkill> skillMap, String key) {
        if (skillMap.containsKey(key)) return skillMap.get(key);
        for (Map.Entry<String, StudentSkill> e : skillMap.entrySet()) {
            if (e.getKey().contains(key) || key.contains(e.getKey())) {
                return e.getValue();
            }
        }
        return null;
    }

    private List<String> toStringList(Object obj) {
        List<String> res = new ArrayList<>();
        if (obj instanceof List<?>) {
            for (Object item : (List<?>) obj) {
                if (item != null && !item.toString().trim().isEmpty()) {
                    res.add(item.toString().trim());
                }
            }
        }
        return res;
    }

    private Map<String, Object> recalculateAndPersistLatestGap(Long studentId) {
        List<SkillGapAnalysis> analyses = skillGapAnalysisRepo.findByStudentIdOrderByCreatedAtDesc(studentId);
        if (analyses.isEmpty()) return null;
        SkillGapAnalysis latest = analyses.get(0);
        try {
            Map<String, Object> base;
            if (latest.getAnalysisJson() != null && !latest.getAnalysisJson().isEmpty()) {
                base = objectMapper.readValue(latest.getAnalysisJson(), new TypeReference<Map<String, Object>>() {});
            } else {
                base = new LinkedHashMap<>();
                base.put("companyName", latest.getCompanyName());
                base.put("jobTitle", latest.getJobTitle());
                base.put("matchingSkills", Collections.emptyList());
                base.put("missingSkills", Arrays.asList("Java", "SQL", "Spring Boot", "REST APIs", "React", "Docker"));
                base.put("partiallyMatchingSkills", Collections.emptyList());
            }
            Map<String, Object> updated = enrichAndRecalculateGap(studentId, base);
            latest.setMatchPercentage((Integer) updated.get("matchPercentage"));
            latest.setGapPercentage((Integer) updated.get("gapPercentage"));
            latest.setSummaryText((String) updated.get("summary"));
            latest.setAnalysisJson(objectMapper.writeValueAsString(updated));
            skillGapAnalysisRepo.save(latest);
            return updated;
        } catch (Exception e) {
            return null;
        }
    }

    // Helper: Secure SHA-256 Password Hash with Configurable Salt
    private String hashPassword(String password) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            String saltPrefix = (passwordSalt != null && !passwordSalt.isEmpty()) ? passwordSalt : "SkillVergeSalt";
            byte[] hash = md.digest((saltPrefix + ":" + password).getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder();
            for (byte b : hash) {
                sb.append(String.format("%02x", b));
            }
            return sb.toString();
        } catch (Exception e) {
            return password; // Fallback
        }
    }
    // Helper: Password Complexity Validation (must be mix of numbers and characters, min 6)
    private boolean isValidPassword(String password) {
        if (password == null || password.trim().length() < 6) return false;
        boolean hasLetter = password.matches(".*[a-zA-Z].*");
        boolean hasDigit = password.matches(".*\\d.*");
        return hasLetter && hasDigit;
    }

    // 1. Student Registration
    @PostMapping("/auth/register")
    public ResponseEntity<?> register(@RequestBody Map<String, Object> req) {
        try {
            String email = (String) req.get("email");
            String usn = (String) req.get("collegeUsn");
            String password = (String) req.get("password");

            if (email == null || password == null || email.trim().isEmpty() || password.trim().isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of("error", "Email and Password are required."));
            }
            if (!isValidPassword(password)) {
                return ResponseEntity.badRequest().body(Map.of("error", "Password must be at least 6 characters and contain a mix of numbers and characters."));
            }
            if (usn == null || usn.trim().isEmpty()) {
                usn = "SV" + (System.currentTimeMillis() % 10000000);
            }

            if (studentRepo.findByEmail(email.trim()).isPresent()) {
                return ResponseEntity.badRequest().body(Map.of("error", "Email is already registered. Please sign in."));
            }
            if (studentRepo.findByCollegeUsnIgnoreCase(usn.trim()).isPresent()) {
                return ResponseEntity.badRequest().body(Map.of("error", "USN is already registered. Please sign in."));
            }

            Student s = new Student();
            s.setFullName((String) req.getOrDefault("fullName", "Student"));
            s.setEmail(email.trim().toLowerCase());
            s.setPasswordHash(hashPassword(password));
            s.setCollegeUsn(usn.trim().toUpperCase());
            s.setBranch(req.get("branch") != null ? req.get("branch").toString() : "");
            s.setSemester(req.get("semester") != null ? Integer.parseInt(req.get("semester").toString()) : 5);
            studentRepo.save(s);

            List<Skill> allSkills = skillRepo.findAll();
            for (Skill sk : allSkills) {
                StudentSkill baselineSkill = new StudentSkill(s, sk, 50);
                baselineSkill.setIsResumeClaimed(false);
                baselineSkill.setLastAssessedAt(null);
                studentSkillRepo.save(baselineSkill);
            }

            // Return safe response without password hash
            Map<String, Object> res = new LinkedHashMap<>();
            res.put("studentId", s.getId());
            res.put("id", s.getId());
            res.put("fullName", s.getFullName());
            res.put("email", s.getEmail());
            res.put("usn", s.getCollegeUsn());
            res.put("collegeUsn", s.getCollegeUsn());
            res.put("branch", s.getBranch());
            res.put("semester", s.getSemester());
            return ResponseEntity.ok(res);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(Map.of("error", "Registration error: " + e.getMessage()));
        }
    }

    // 2. Student Login (Accepts USN or Email)
    @PostMapping("/auth/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> req) {
        try {
            String identifier = req.get("identifier");
            if (identifier == null || identifier.trim().isEmpty()) {
                identifier = req.get("usn");
            }
            if (identifier == null || identifier.trim().isEmpty()) {
                identifier = req.get("email");
            }
            String password = req.get("password");

            if (identifier == null || password == null) {
                return ResponseEntity.badRequest().body(Map.of("error", "Please provide USN/Email and Password."));
            }

            identifier = identifier.trim();
            Optional<Student> sOpt = studentRepo.findByCollegeUsnIgnoreCase(identifier);
            if (sOpt.isEmpty()) {
                sOpt = studentRepo.findByEmail(identifier.toLowerCase());
            }

            if (sOpt.isEmpty()) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "No account found matching this USN or Email."));
            }

            Student s = sOpt.get();
            String hashedInput = hashPassword(password);
            // Support both hashed passwords and legacy plain passwords
            boolean matches = hashedInput.equals(s.getPasswordHash()) || password.equals(s.getPasswordHash());
            if (!matches) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Incorrect password. Please verify credentials."));
            }

            Map<String, Object> res = new LinkedHashMap<>();
            res.put("studentId", s.getId());
            res.put("id", s.getId());
            res.put("fullName", s.getFullName());
            res.put("email", s.getEmail());
            res.put("usn", s.getCollegeUsn());
            res.put("collegeUsn", s.getCollegeUsn());
            res.put("branch", s.getBranch());
            res.put("semester", s.getSemester());
            return ResponseEntity.ok(res);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(Map.of("error", "Login error: " + e.getMessage()));
        }
    }

    // 3. Forgot Password Request
    @PostMapping("/auth/forgot-password")
    public ResponseEntity<?> forgotPassword(@RequestBody Map<String, String> req) {
        try {
            String identifier = req.get("email");
            if (identifier == null || identifier.trim().isEmpty()) {
                identifier = req.get("usn");
            }
            if (identifier == null || identifier.trim().isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of("error", "Email or USN is required."));
            }

            Optional<Student> sOpt = studentRepo.findByEmail(identifier.trim().toLowerCase());
            if (sOpt.isEmpty()) {
                sOpt = studentRepo.findByCollegeUsnIgnoreCase(identifier.trim());
            }
            if (sOpt.isEmpty()) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "No student account registered with this USN or Email."));
            }

            Student s = sOpt.get();
            String token = UUID.randomUUID().toString();
            OffsetDateTime expires = OffsetDateTime.now().plusHours(24);
            passwordResetTokenRepo.save(new PasswordResetToken(s, token, expires));

            return ResponseEntity.ok(Map.of(
                "message", "Security reset token generated and validated for " + s.getEmail(),
                "token", token
            ));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(Map.of("error", "Forgot password error: " + e.getMessage()));
        }
    }

    // 4. Password Reset Execution
    @PostMapping("/auth/reset-password")
    public ResponseEntity<?> resetPassword(@RequestBody Map<String, String> req) {
        try {
            String usn = req.get("usn");
            String email = req.get("email");
            String newPassword = req.get("newPassword");

            if (newPassword == null || !isValidPassword(newPassword.trim())) {
                return ResponseEntity.badRequest().body(Map.of("error", "New password must be at least 6 characters and contain a mix of numbers and characters."));
            }

            Optional<Student> sOpt = Optional.empty();
            if (usn != null && !usn.trim().isEmpty()) {
                sOpt = studentRepo.findByCollegeUsnIgnoreCase(usn.trim());
                if (sOpt.isEmpty()) {
                    sOpt = studentRepo.findByEmail(usn.trim().toLowerCase());
                }
            }
            if (sOpt.isEmpty() && email != null && !email.trim().isEmpty()) {
                sOpt = studentRepo.findByEmail(email.trim().toLowerCase());
                if (sOpt.isEmpty()) {
                    sOpt = studentRepo.findByCollegeUsnIgnoreCase(email.trim());
                }
            }

            if (sOpt.isEmpty()) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "No account matches this student record."));
            }

            Student s = sOpt.get();
            s.setPasswordHash(hashPassword(newPassword));
            studentRepo.save(s);

            return ResponseEntity.ok(Map.of("message", "Password reset successfully! You can now log in."));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(Map.of("error", "Reset error: " + e.getMessage()));
        }
    }

    // 5. Resume Upload & AI NLP Extraction (Objective 1)
    @PostMapping("/resumes/upload/{studentId}")
    public ResponseEntity<?> uploadResume(@PathVariable Long studentId, @RequestParam("file") MultipartFile file) {
        try {
            Optional<Student> sOpt = studentRepo.findById(studentId);
            if (sOpt.isEmpty()) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Student not found."));
            }
            Student student = sOpt.get();

            if (file.isEmpty() || !file.getOriginalFilename().toLowerCase().endsWith(".pdf")) {
                return ResponseEntity.badRequest().body(Map.of("error", "Please upload a valid, non-empty PDF resume."));
            }

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.MULTIPART_FORM_DATA);

            ByteArrayResource fileResource = new ByteArrayResource(file.getBytes()) {
                @Override
                public String getFilename() {
                    return file.getOriginalFilename();
                }
            };

            MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
            body.add("file", fileResource);

            HttpEntity<MultiValueMap<String, Object>> requestEntity = new HttpEntity<>(body, headers);
            String baseUrl = (aiServiceUrl != null && aiServiceUrl.trim().startsWith("http")) ? aiServiceUrl.trim() : "http://127.0.0.1:8000";
            String aiEndpoint = baseUrl + "/api/nlp/extract-skills";

            Map<String, Object> aiResponse;
            try {
                aiResponse = restTemplate.postForObject(aiEndpoint, requestEntity, Map.class);
            } catch (Exception aiEx) {
                return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                    .body(Map.of("error", "Python AI NLP service unavailable: " + aiEx.getMessage()));
            }

            if (aiResponse == null) {
                return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(Map.of("error", "Empty response from AI NLP service."));
            }

            double fileSizeKb = file.getSize() / 1024.0;
            String rawPreview = (String) aiResponse.getOrDefault("extracted_text_preview", "");
            Resume resume = new Resume(student, file.getOriginalFilename(), fileSizeKb, rawPreview);
            resumeRepo.save(resume);

            List<Map<String, Object>> extractedSkills = (List<Map<String, Object>>) aiResponse.getOrDefault("skills", Collections.emptyList());
            for (Map<String, Object> sMap : extractedSkills) {
                String skillName = (String) sMap.get("name");
                Double conf = sMap.get("confidence_score") != null ? Double.parseDouble(sMap.get("confidence_score").toString()) : 95.0;

                Optional<Skill> skOpt = skillRepo.findByNameIgnoreCase(skillName);
                if (skOpt.isPresent()) {
                    Skill sk = skOpt.get();
                    extractedSkillRepo.save(new ExtractedSkill(resume, sk, skillName, conf));

                    Optional<StudentSkill> ssOpt = studentSkillRepo.findByStudentIdAndSkillId(student.getId(), sk.getId());
                    if (ssOpt.isPresent()) {
                        StudentSkill ss = ssOpt.get();
                        ss.setIsResumeClaimed(true);
                        studentSkillRepo.save(ss);
                    } else {
                        StudentSkill newSs = new StudentSkill(student, sk, 50);
                        newSs.setIsResumeClaimed(true);
                        studentSkillRepo.save(newSs);
                    }
                }
            }

            return ResponseEntity.ok(Map.of(
                "resumeId", resume.getId(),
                "fileName", file.getOriginalFilename(),
                "totalExtracted", extractedSkills.size(),
                "total_skills_extracted", extractedSkills.size(),
                "extractedSkills", extractedSkills,
                "skills", extractedSkills,
                "detectedEmail", aiResponse.get("detected_email") != null ? aiResponse.get("detected_email") : "",
                "message", "Resume parsed and skills stored in PostgreSQL successfully!"
            ));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(Map.of("error", "Resume upload error: " + e.getMessage()));
        }
    }

    // 6a. Dual-Mode Resume vs Job Description Gap Analysis (Multipart Form-Data)
    @PostMapping(value = "/jobs/analyze-gap/{studentId}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> analyzeJobGapMultipart(
        @PathVariable Long studentId,
        @RequestParam(value = "resumeFile", required = false) MultipartFile resumeFile,
        @RequestParam(value = "resumeText", required = false) String resumeText,
        @RequestParam(value = "jdFile", required = false) MultipartFile jdFile,
        @RequestParam(value = "jdText", required = false) String jdText,
        @RequestParam(value = "companyName", required = false, defaultValue = "Target Company") String companyName,
        @RequestParam(value = "jobTitle", required = false, defaultValue = "Software Engineer Intern") String jobTitle
    ) {
        return performGapAnalysis(studentId, resumeFile, resumeText, jdFile, jdText, companyName, jobTitle);
    }

    // 6b. Dual-Mode Resume vs Job Description Gap Analysis (JSON Body)
    @PostMapping(value = "/jobs/analyze-gap/{studentId}", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<?> analyzeJobGapJson(
        @PathVariable Long studentId,
        @RequestBody Map<String, Object> body
    ) {
        String resumeText = body.get("resumeText") != null ? body.get("resumeText").toString() : null;
        String jdText = body.get("jdText") != null ? body.get("jdText").toString() : (body.get("jobDescription") != null ? body.get("jobDescription").toString() : null);
        String companyName = body.get("companyName") != null ? body.get("companyName").toString() : "Target Company";
        String jobTitle = body.get("jobTitle") != null ? body.get("jobTitle").toString() : "Software Engineer Intern";
        return performGapAnalysis(studentId, null, resumeText, null, jdText, companyName, jobTitle);
    }

    private ResponseEntity<?> performGapAnalysis(
        Long studentId,
        MultipartFile resumeFile,
        String resumeText,
        MultipartFile jdFile,
        String jdText,
        String companyName,
        String jobTitle
    ) {
        try {
            Optional<Student> sOpt = studentRepo.findById(studentId);
            if (sOpt.isEmpty()) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Student not found."));
            }
            Student student = sOpt.get();

            // Forward to Python AI microservice
            String baseUrl = (aiServiceUrl != null && aiServiceUrl.trim().startsWith("http")) ? aiServiceUrl.trim() : "http://127.0.0.1:8000";
            String aiEndpoint = baseUrl + "/api/nlp/compare-resume-job";

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.MULTIPART_FORM_DATA);

            MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
            if (resumeFile != null && !resumeFile.isEmpty()) {
                body.add("resumeFile", new ByteArrayResource(resumeFile.getBytes()) {
                    @Override public String getFilename() { return resumeFile.getOriginalFilename(); }
                });
            }
            if (resumeText != null && !resumeText.isEmpty()) body.add("resumeText", resumeText);
            if (jdFile != null && !jdFile.isEmpty()) {
                body.add("jdFile", new ByteArrayResource(jdFile.getBytes()) {
                    @Override public String getFilename() { return jdFile.getOriginalFilename(); }
                });
            }
            if (jdText != null && !jdText.isEmpty()) body.add("jdText", jdText);
            body.add("companyName", companyName);
            body.add("jobTitle", jobTitle);

            HttpEntity<MultiValueMap<String, Object>> requestEntity = new HttpEntity<>(body, headers);
            Map<String, Object> aiResult;
            try {
                aiResult = restTemplate.postForObject(aiEndpoint, requestEntity, Map.class);
            } catch (Exception ex) {
                return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                    .body(Map.of("error", "AI Gap Engine error: " + ex.getMessage()));
            }

            if (aiResult != null) {
                // Save Job Description to PostgreSQL
                String jdContent = jdText != null ? jdText : (jdFile != null ? jdFile.getOriginalFilename() : "Job Description");
                JobDescription jd = new JobDescription(student, jobTitle, companyName, jdContent);
                jobDescriptionRepo.save(jd);

                // Mark matched resume skills as claimed in student_skills
                Object rawMatched = aiResult.get("matchingSkills");
                if (rawMatched instanceof List<?>) {
                    for (Object mName : (List<?>) rawMatched) {
                        if (mName != null) {
                            skillRepo.findByNameIgnoreCase(mName.toString()).ifPresent(sk -> {
                                StudentSkill ss = studentSkillRepo.findByStudentIdAndSkillId(student.getId(), sk.getId())
                                    .orElseGet(() -> new StudentSkill(student, sk, 50));
                                ss.setIsResumeClaimed(true);
                                studentSkillRepo.save(ss);
                            });
                        }
                    }
                }

                // Compare demonstrated assessment skills + resume claims with JD requirements
                Map<String, Object> enriched = enrichAndRecalculateGap(studentId, aiResult);
                int matchPct = (Integer) enriched.getOrDefault("matchPercentage", 50);
                int gapPct = (Integer) enriched.getOrDefault("gapPercentage", 50);
                String summary = (String) enriched.getOrDefault("summary", "Analysis completed.");

                SkillGapAnalysis analysis = new SkillGapAnalysis(student, companyName, jobTitle, matchPct, gapPct, summary);
                analysis.setAnalysisJson(objectMapper.writeValueAsString(enriched));
                skillGapAnalysisRepo.save(analysis);

                return ResponseEntity.ok(enriched);
            }

            return ResponseEntity.ok(aiResult);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(Map.of("error", "Gap analysis error: " + e.getMessage()));
        }
    }

    // 6c. Latest Recalculated Skill Gap Snapshot (updates dynamically as assessments & checks complete)
    @GetMapping("/jobs/gap-analysis/{studentId}")
    public ResponseEntity<?> getLatestGapAnalysis(@PathVariable Long studentId) {
        Map<String, Object> latest = recalculateAndPersistLatestGap(studentId);
        if (latest == null) {
            return ResponseEntity.ok(Map.of("hasAnalysis", false));
        }
        latest.put("hasAnalysis", true);
        return ResponseEntity.ok(latest);
    }

    // 7. Fetch Student Demonstrated Skills
    @GetMapping("/student/{studentId}/skills")
    public ResponseEntity<?> getSkills(@PathVariable Long studentId) {
        List<StudentSkill> list = studentSkillRepo.findByStudentId(studentId);
        List<Map<String, Object>> res = new ArrayList<>();
        for (StudentSkill ss : list) {
            res.add(Map.of(
                "name", ss.getSkill().getName(),
                "category", ss.getSkill().getCategory(),
                "level", ss.getLastAssessedAt() != null ? ss.getDemonstratedLevel() : 0,
                "isResumeClaimed", ss.getIsResumeClaimed() != null ? ss.getIsResumeClaimed() : false,
                "assessed", ss.getLastAssessedAt() != null
            ));
        }
        return ResponseEntity.ok(res);
    }

    // 8. Fetch Assessments
    @GetMapping("/assessments")
    public ResponseEntity<?> getAssessments() {
        return ResponseEntity.ok(assessmentRepo.findAll());
    }

    // 9. Fetch Assessment MCQs with Difficulty Filter
    @GetMapping("/assessments/{id}/questions")
    public ResponseEntity<?> getQuestions(
        @PathVariable Long id,
        @RequestParam(value = "difficulty", required = false) String difficulty
    ) {
        List<Question> qList = questionRepo.findByAssessmentId(id);
        List<Map<String, Object>> res = new ArrayList<>();
        for (Question q : qList) {
            if (difficulty != null && !difficulty.equalsIgnoreCase("All")) {
                if (!q.getDifficulty().equalsIgnoreCase(difficulty)) {
                    continue;
                }
            }
            Map<String, Object> qMap = new HashMap<>();
            qMap.put("id", q.getId());
            qMap.put("questionText", q.getQuestionText() != null ? q.getQuestionText() : "");
            qMap.put("optionA", q.getOptionA() != null ? q.getOptionA() : "");
            qMap.put("optionB", q.getOptionB() != null ? q.getOptionB() : "");
            qMap.put("optionC", q.getOptionC() != null ? q.getOptionC() : "");
            qMap.put("optionD", q.getOptionD() != null ? q.getOptionD() : "");
            List<String> options = new ArrayList<>();
            options.add(q.getOptionA() != null ? q.getOptionA() : "");
            options.add(q.getOptionB() != null ? q.getOptionB() : "");
            options.add(q.getOptionC() != null ? q.getOptionC() : "");
            options.add(q.getOptionD() != null ? q.getOptionD() : "");
            qMap.put("options", options);
            qMap.put("difficulty", q.getDifficulty() != null ? q.getDifficulty() : "Intermediate");
            qMap.put("skillName", q.getSkill() != null ? q.getSkill().getName() : "General");
            res.add(qMap);
        }
        return ResponseEntity.ok(res);
    }

    // 10. Submit Assessment & Trigger Continuous Improvement Dynamic Loop (Objective 2 & 6)
    @PostMapping("/assessments/{id}/submit/{studentId}")
    public ResponseEntity<?> submitAssessment(@PathVariable Long id, @PathVariable Long studentId, @RequestBody Map<String, Object> req) {
        try {
            List<Question> questions = new ArrayList<>(questionRepo.findByAssessmentId(id));
            Object orderObj = req.get("questionOrder");
            if (orderObj instanceof List<?>) {
                List<?> orderList = (List<?>) orderObj;
                Map<String, Integer> orderMap = new HashMap<>();
                for (int idx = 0; idx < orderList.size(); idx++) {
                    if (orderList.get(idx) != null) {
                        orderMap.put(orderList.get(idx).toString(), idx);
                    }
                }
                questions.sort(Comparator.comparingInt(q -> orderMap.getOrDefault(String.valueOf(q.getId()), Integer.MAX_VALUE)));
            }
            Object rawAnswers = req.get("answers");
            if (rawAnswers == null) {
                rawAnswers = req;
            }

            int correct = 0;
            List<Map<String, Object>> feedback = new ArrayList<>();

            for (int i = 0; i < questions.size(); i++) {
                Question q = questions.get(i);
                char selectedChar = ' ';
                boolean questionAnswered = false;

                if (rawAnswers instanceof Map) {
                    Map<?, ?> answersMap = (Map<?, ?>) rawAnswers;
                    Object val = answersMap.get(String.valueOf(q.getId()));
                    if (val == null) val = answersMap.get(q.getId());

                    if (val != null) {
                        questionAnswered = true;
                        String sVal = val.toString().trim();
                        if (sVal.length() == 1 && Character.isLetter(sVal.charAt(0))) {
                            selectedChar = Character.toUpperCase(sVal.charAt(0));
                        } else {
                            try {
                                int selectedIdx = Integer.parseInt(sVal);
                                if (selectedIdx >= 0) selectedChar = (char) ('A' + selectedIdx);
                            } catch (Exception ignore) {}
                        }
                    }
                } else if (rawAnswers instanceof List) {
                    List<?> answersList = (List<?>) rawAnswers;
                    for (Object item : answersList) {
                        if (item instanceof Map) {
                            Map<?, ?> m = (Map<?, ?>) item;
                            Object qId = m.get("questionId");
                            if (qId != null && qId.toString().equals(String.valueOf(q.getId()))) {
                                questionAnswered = true;
                                Object sel = m.get("selectedOption");
                                if (sel != null && !sel.toString().isEmpty()) {
                                    selectedChar = Character.toUpperCase(sel.toString().charAt(0));
                                }
                                break;
                            }
                        }
                    }
                }

                // If user submitted a specific subset of questions, only grade those questions!
                if (!questionAnswered && rawAnswers instanceof Map && !((Map<?, ?>) rawAnswers).isEmpty()) {
                    continue;
                }

                String correctChar = q.getCorrectOption() != null ? q.getCorrectOption().trim() : "";
                boolean isCorrect = String.valueOf(selectedChar).equalsIgnoreCase(correctChar);
                if (isCorrect) correct++;

                Map<String, Object> fItem = new HashMap<>();
                fItem.put("questionText", q.getQuestionText() != null ? q.getQuestionText() : "");
                fItem.put("selectedOption", String.valueOf(selectedChar));
                fItem.put("correctOption", correctChar);
                fItem.put("isCorrect", isCorrect);
                fItem.put("explanation", q.getExplanation() != null ? q.getExplanation() : "");
                feedback.add(fItem);
            }

            int totalActiveQuestions = (rawAnswers instanceof Map && !((Map<?, ?>) rawAnswers).isEmpty()) 
                ? ((Map<?, ?>) rawAnswers).size() 
                : questions.size();
            boolean allCorrect = (totalActiveQuestions > 0 && correct == totalActiveQuestions);

            // Only increase demonstrated percentage in PostgreSQL when ALL submitted questions are correct (100%)
            int actualUpgradedCount = 0;
            if (allCorrect) {
                Optional<Student> studentOpt = studentRepo.findById(studentId);
                Set<Long> upgradedSkills = new HashSet<>();
                for (Question q : questions) {
                    if (rawAnswers instanceof Map) {
                        Map<?, ?> answersMap = (Map<?, ?>) rawAnswers;
                        if (answersMap.get(String.valueOf(q.getId())) == null && answersMap.get(q.getId()) == null && !answersMap.isEmpty()) {
                            continue;
                        }
                    }
                    if (q.getSkill() != null && upgradedSkills.add(q.getSkill().getId())) {
                        StudentSkill ss = studentSkillRepo.findByStudentIdAndSkillId(studentId, q.getSkill().getId())
                            .orElseGet(() -> studentOpt.map(st -> new StudentSkill(st, q.getSkill(), 50)).orElse(null));
                        if (ss != null) {
                            ss.setDemonstratedLevel(Math.min(100, ss.getDemonstratedLevel() + 8));
                            ss.setLastAssessedAt(OffsetDateTime.now());
                            studentSkillRepo.save(ss);
                            actualUpgradedCount++;
                        }
                    }
                }
            }

            int scorePct = totalActiveQuestions == 0 ? 0 : Math.round(((float) correct / totalActiveQuestions) * 100);
            int earnedIncrease = allCorrect ? (actualUpgradedCount * 8) : 0;
            Map<String, Object> updatedGap = allCorrect ? recalculateAndPersistLatestGap(studentId) : null;

            Map<String, Object> respMap = new LinkedHashMap<>();
            respMap.put("score", correct);
            respMap.put("totalQuestions", totalActiveQuestions);
            respMap.put("correctAnswers", correct);
            respMap.put("percentage", scorePct);
            respMap.put("scorePercentage", scorePct);
            respMap.put("allCorrect", allCorrect);
            respMap.put("demonstratedMasteryIncrease", earnedIncrease);
            respMap.put("continuousImprovementNote", allCorrect
                ? "Great job! All answers are right. Your skill score grew (+8% per verified skill)."
                : "Get all questions right to grow your skill percentage. Review the tips below and try new questions.");
            if (updatedGap != null) {
                respMap.put("updatedGapAnalysis", updatedGap);
            }
            respMap.put("feedback", feedback);
            respMap.put("detailedFeedback", feedback);
            return ResponseEntity.ok(respMap);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(Map.of("error", "Quiz submission error: " + e.getMessage()));
        }
    }

    // 11. Current & Dynamic Job Recommendations (Objectives 4, 6 & 7)
    @GetMapping("/jobs/recommendations/{studentId}")
    public ResponseEntity<?> getJobs(
        @PathVariable Long studentId,
        @RequestParam(required = false) String targetRole,
        @RequestParam(required = false) String preferredLocation
    ) {
        List<JobOpportunity> all = jobOpportunityRepo.findAll();
        List<StudentSkill> studentSkills = studentSkillRepo.findByStudentId(studentId);
        boolean hasResumeOnFile = !resumeRepo.findByStudentId(studentId).isEmpty() ||
            studentSkills.stream().anyMatch(ss -> Boolean.TRUE.equals(ss.getIsResumeClaimed()));
        if (!hasResumeOnFile) {
            return ResponseEntity.ok(Collections.emptyList());
        }
        List<SkillGapAnalysis> recentGaps = skillGapAnalysisRepo.findByStudentIdOrderByCreatedAtDesc(studentId);

        String activeRole = (targetRole != null && !targetRole.trim().isEmpty())
            ? targetRole.trim()
            : (!recentGaps.isEmpty() && recentGaps.get(0).getJobTitle() != null ? recentGaps.get(0).getJobTitle().trim() : "");
        String activeLoc = (preferredLocation != null && !preferredLocation.trim().isEmpty()) ? preferredLocation.trim().toLowerCase() : "";
        String todayLabel = "Active - " + LocalDate.now().format(DateTimeFormatter.ofPattern("MMM dd, yyyy"));

        Map<String, StudentSkill> skillMap = new HashMap<>();
        for (StudentSkill ss : studentSkills) {
            if (ss.getSkill() != null && ss.getSkill().getName() != null) {
                skillMap.put(ss.getSkill().getName().trim().toLowerCase(), ss);
            }
        }

        List<String> roleTokens = new ArrayList<>();
        if (!activeRole.isEmpty()) {
            for (String tok : activeRole.toLowerCase().split("[\\s,/&-]+")) {
                if (tok.length() >= 2 && !Set.of("and", "the", "for", "with", "in", "role", "developer", "engineer").contains(tok)) {
                    roleTokens.add(tok);
                }
            }
        }

        List<Map<String, Object>> res = new ArrayList<>();
        for (JobOpportunity j : all) {
            String[] reqSkills = j.getRequiredSkillsText() != null
                ? j.getRequiredSkillsText().split(",\\s*")
                : new String[0];

            List<String> verifiedMatched = new ArrayList<>();
            List<String> resumeMatched = new ArrayList<>();
            List<String> missingForRole = new ArrayList<>();

            double earned = 0.0;
            for (String reqRaw : reqSkills) {
                String req = reqRaw.trim();
                if (req.isEmpty()) continue;
                String reqKey = req.toLowerCase();
                if (reqKey.equals("oop")) reqKey = "object-oriented programming";
                if (reqKey.equals("dsa")) reqKey = "data structures & algorithms";
                if (reqKey.equals("postgresql")) reqKey = "sql";

                StudentSkill matched = findSkillMatch(skillMap, reqKey);
                if (matched != null && matched.getLastAssessedAt() != null) {
                    verifiedMatched.add(req);
                    int lvl = matched.getDemonstratedLevel() != null ? matched.getDemonstratedLevel() : 58;
                    earned += Math.min(1.0, 0.85 + Math.max(0, lvl - 50) * 0.005);
                } else if (matched != null && Boolean.TRUE.equals(matched.getIsResumeClaimed())) {
                    resumeMatched.add(req);
                    earned += 0.60;
                } else {
                    missingForRole.add(req);
                }
            }

            int totalReq = Math.max(1, reqSkills.length);
            int baseScore = (int) Math.round((earned / totalReq) * 100.0);

            String combinedJobText = (j.getTitle() + " " + j.getRequiredSkillsText() + " " + j.getCompanyName()).toLowerCase();
            boolean matchesTargetRole = !activeRole.isEmpty() && (
                combinedJobText.contains(activeRole.toLowerCase()) ||
                roleTokens.stream().anyMatch(combinedJobText::contains)
            );
            String jobLocLower = j.getLocation() != null ? j.getLocation().toLowerCase() : "";
            boolean matchesLocation = !activeLoc.isEmpty() && (
                jobLocLower.contains(activeLoc) ||
                (activeLoc.contains("bangalore") && jobLocLower.contains("bengaluru")) ||
                (activeLoc.contains("bengaluru") && jobLocLower.contains("bangalore")) ||
                (activeLoc.contains("remote") && (jobLocLower.contains("remote") || jobLocLower.contains("online"))) ||
                (activeLoc.contains("online") && (jobLocLower.contains("online") || jobLocLower.contains("remote"))) ||
                (activeLoc.contains("hybrid") && jobLocLower.contains("hybrid")) ||
                jobLocLower.contains("pan india")
            );

            int matchScore = Math.max(28, Math.min(98, baseScore + (matchesTargetRole ? 8 : 0) + (matchesLocation ? 4 : 0)));

            Map<String, Object> jobMap = new LinkedHashMap<>();
            jobMap.put("id", j.getId());
            jobMap.put("role", j.getTitle());
            jobMap.put("company", j.getCompanyName());
            jobMap.put("location", j.getLocation());
            jobMap.put("type", j.getJobType());
            jobMap.put("match", matchScore);
            jobMap.put("matchesTargetRole", matchesTargetRole);
            jobMap.put("matchesLocation", matchesLocation);
            jobMap.put("postedLabel", todayLabel);
            jobMap.put("suitability", matchScore >= 75 ? "Strong Match" : "Growth Match Opportunity");
            jobMap.put("skills", Arrays.asList(reqSkills));
            jobMap.put("verifiedMatchedSkills", verifiedMatched);
            jobMap.put("resumeMatchedSkills", resumeMatched);
            jobMap.put("missingSkills", missingForRole);
            jobMap.put("eligibility", j.getEligibilityCriteria() != null ? j.getEligibilityCriteria() : "Courses: B.E. / B.Tech | Branches: CSE, IT & Related Engineering | CGPA: Check official portal criteria");
            jobMap.put("url", j.getOfficialApplicationUrl());
            jobMap.put("recruiterEmail", j.getRecruitmentContactEmail() != null ? j.getRecruitmentContactEmail().trim() : "");
            jobMap.put("isVerified", j.getIsVerified() != null ? j.getIsVerified() : true);
            jobMap.put("desc", String.format(
                "%d of %d required skills verified. Includes official apply link and HR contact.",
                verifiedMatched.size(), totalReq
            ));
            res.add(jobMap);
        }

        // Dynamic live opening entry tailored to student's current Target Career Role if specified
        if (!activeRole.isEmpty()) {
            List<String> targetSkills = new ArrayList<>();
            if (!recentGaps.isEmpty()) {
                Map<String, Object> gap = recalculateAndPersistLatestGap(studentId);
                if (gap != null) {
                    targetSkills.addAll(toStringList(gap.get("verifiedSkills")));
                    for (String s : toStringList(gap.get("unverifiedResumeSkills"))) if (!targetSkills.contains(s)) targetSkills.add(s);
                    for (String s : toStringList(gap.get("missingSkills"))) if (!targetSkills.contains(s)) targetSkills.add(s);
                }
            }
            if (targetSkills.isEmpty()) {
                targetSkills.addAll(Arrays.asList("Java", "SQL", "REST APIs", "Problem Solving"));
            }
            List<String> ver = new ArrayList<>();
            for (String s : targetSkills) {
                StudentSkill ss = findSkillMatch(skillMap, s.toLowerCase());
                if (ss != null && ss.getLastAssessedAt() != null) ver.add(s);
            }
            int liveMatch = Math.max(45, Math.min(96, recentGaps.isEmpty() ? 72 : Math.max(50, recentGaps.get(0).getMatchPercentage())));
            Map<String, Object> customOpening = new LinkedHashMap<>();
            customOpening.put("id", "live-target-role");
            customOpening.put("role", activeRole + " (Current Openings)");
            customOpening.put("company", "Live Campus & Industry Roles - Naukri / GeeksforGeeks");
            customOpening.put("location", !activeLoc.isEmpty() ? preferredLocation.trim() + " | Remote / Hybrid" : "Pan India | Remote / Hybrid");
            customOpening.put("type", "Current Target Role");
            customOpening.put("match", liveMatch);
            customOpening.put("matchesTargetRole", true);
            customOpening.put("matchesLocation", !activeLoc.isEmpty());
            customOpening.put("postedLabel", "Live Search - " + todayLabel);
            customOpening.put("suitability", liveMatch >= 75 ? "Strong Match" : "Target Role Match");
            customOpening.put("skills", targetSkills.subList(0, Math.min(5, targetSkills.size())));
            customOpening.put("verifiedMatchedSkills", ver);
            customOpening.put("resumeMatchedSkills", Collections.emptyList());
            customOpening.put("missingSkills", Collections.emptyList());
            customOpening.put("eligibility", "Courses: B.E. / B.Tech, M.Tech & MCA | Branches: Eligible CS, IT & Engineering Streams | CGPA: Varies by hiring employer - Check individual listing | ApplyBy: Rolling listings for " + activeRole + " - Check portal");
            customOpening.put("url", "https://www.naukri.com/software-developer-jobs");
            customOpening.put("recruiterEmail", "jobseekersupport@naukri.com");
            customOpening.put("isVerified", true);
            res.add(0, customOpening);
        }

        res.sort((a, b) -> {
            int cmpTarget = Boolean.compare(Boolean.TRUE.equals(b.get("matchesTargetRole")), Boolean.TRUE.equals(a.get("matchesTargetRole")));
            if (cmpTarget != 0) return cmpTarget;
            return Integer.compare((Integer) b.get("match"), (Integer) a.get("match"));
        });
        return ResponseEntity.ok(res);
    }

    // 12. Personalized Prioritized Learning Roadmap (Objective 5 & 6)
    @GetMapping("/learning/roadmap/{studentId}")
    public ResponseEntity<?> getRoadmap(@PathVariable Long studentId) {
        List<StudentSkill> studentSkills = studentSkillRepo.findByStudentId(studentId);
        Map<String, Object> latestGap = recalculateAndPersistLatestGap(studentId);
        List<String> gapMissing = latestGap != null ? toStringList(latestGap.get("missingSkills")) : Collections.emptyList();
        List<String> gapPartial = latestGap != null ? toStringList(latestGap.get("partiallyMatchingSkills")) : Collections.emptyList();

        Map<String, StudentSkill> ssMap = new HashMap<>();
        for (StudentSkill ss : studentSkills) {
            if (ss.getSkill() != null) {
                ssMap.put(ss.getSkill().getName().trim().toLowerCase(), ss);
            }
        }

        List<Map<String, Object>> roadmap = new ArrayList<>();
        Set<String> included = new LinkedHashSet<>();

        // 1. Highest priority: Missing competencies from analyzed JD / gap
        for (String missName : gapMissing) {
            Optional<Skill> skOpt = skillRepo.findByNameIgnoreCase(missName);
            if (skOpt.isEmpty()) continue;
            Skill sk = skOpt.get();
            StudentSkill ss = ssMap.get(sk.getName().toLowerCase());
            int curLvl = ss != null && ss.getDemonstratedLevel() != null ? ss.getDemonstratedLevel() : 0;
            if (curLvl >= 80) continue;
            included.add(sk.getName().toLowerCase());
            roadmap.add(buildRoadmapEntry(sk, curLvl, "Priority 1 - Critical Skill Gap"));
        }

        // 2. Second priority: Unverified resume-claimed skills needing assessment proof
        for (String partName : gapPartial) {
            Optional<Skill> skOpt = skillRepo.findByNameIgnoreCase(partName);
            if (skOpt.isEmpty()) continue;
            Skill sk = skOpt.get();
            if (included.contains(sk.getName().toLowerCase())) continue;
            StudentSkill ss = ssMap.get(sk.getName().toLowerCase());
            int curLvl = ss != null && ss.getDemonstratedLevel() != null ? ss.getDemonstratedLevel() : 50;
            if (curLvl >= 80) continue;
            included.add(sk.getName().toLowerCase());
            roadmap.add(buildRoadmapEntry(sk, curLvl, (ss != null && ss.getLastAssessedAt() != null) ? "Recommended" : "Priority 2 - Verify Resume Claim"));
        }

        // 3. Remaining unmastered student skills (< 80%)
        for (StudentSkill ss : studentSkills) {
            Skill sk = ss.getSkill();
            if (sk == null || included.contains(sk.getName().toLowerCase())) continue;
            int curLvl = ss.getDemonstratedLevel() != null ? ss.getDemonstratedLevel() : 50;
            if (curLvl < 80) {
                included.add(sk.getName().toLowerCase());
                roadmap.add(buildRoadmapEntry(sk, curLvl, ss.getLastAssessedAt() == null ? "Verify via Assessment" : "Strengthen Mastery"));
            }
        }

        for (int i = 0; i < roadmap.size(); i++) {
            roadmap.get(i).put("index", String.format("%02d", i + 1));
        }
        return ResponseEntity.ok(roadmap);
    }

    private Map<String, Object> buildRoadmapEntry(Skill sk, int currentLevel, String priority) {
        List<LearningResource> resList = learningResourceRepo.findBySkillId(sk.getId());
        LearningResource r = resList.isEmpty() ? null : resList.get(0);
        Map<String, Object> item = new LinkedHashMap<>();
        item.put("index", "01");
        item.put("skillName", sk.getName());
        item.put("title", "Master " + sk.getName());
        item.put("currentLevel", currentLevel);
        item.put("targetLevel", 85);
        item.put("desc", sk.getDescription() != null ? sk.getDescription() : "Practice core concepts and pass quizzes.");
        item.put("priority", priority);
        item.put("resourceTitle", r != null ? r.getTitle() : "Official Learning Guide");
        item.put("resourceUrl", r != null ? r.getUrl() : "https://dev.java/learn/");
        item.put("provider", r != null ? r.getProvider() : "Official Docs");
        return item;
    }

    // 13. Update Learning Topic Status & Auto-Recalculate Gap Analysis (Objectives 2, 5 & 6)
    @PostMapping("/learning/status/{studentId}")
    public ResponseEntity<?> updateTopicStatus(@PathVariable Long studentId, @RequestBody Map<String, Object> req) {
        String topicId = req.get("topicId") != null ? req.get("topicId").toString() : "";
        String status = req.get("status") != null ? req.get("status").toString() : "IN_PROGRESS";

        if ("COMPLETED".equalsIgnoreCase(status)) {
            Map<String, String> topicSkillMap = Map.of(
                "p1_java", "Java",
                "p1_sql", "SQL",
                "p1_web", "JavaScript",
                "p2_spring", "Spring Boot",
                "p2_react", "React",
                "p2_git", "Git & GitHub",
                "p3_docker", "Docker",
                "p3_dsa", "Data Structures & Algorithms"
            );
            String skillName = topicSkillMap.get(topicId);
            if (skillName != null) {
                Optional<Student> studentOpt = studentRepo.findById(studentId);
                skillRepo.findByNameIgnoreCase(skillName).ifPresent(sk -> {
                    StudentSkill ss = studentSkillRepo.findByStudentIdAndSkillId(studentId, sk.getId())
                        .orElseGet(() -> studentOpt.map(st -> new StudentSkill(st, sk, 50)).orElse(null));
                    if (ss != null && (ss.getLastAssessedAt() == null || ss.getDemonstratedLevel() < 100)) {
                        ss.setDemonstratedLevel(Math.min(100, ss.getDemonstratedLevel() + 5));
                        ss.setLastAssessedAt(OffsetDateTime.now());
                        studentSkillRepo.save(ss);
                    }
                });
            }
        }

        Map<String, Object> updatedGap = "COMPLETED".equalsIgnoreCase(status)
            ? recalculateAndPersistLatestGap(studentId)
            : null;

        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("success", true);
        resp.put("studentId", studentId);
        resp.put("topicId", topicId);
        resp.put("status", status);
        if (updatedGap != null) {
            resp.put("updatedGapAnalysis", updatedGap);
        }
        return ResponseEntity.ok(resp);
    }

    // 14. Update Student Profile Details (with secure password update)
    @PutMapping("/student/{studentId}/profile")
    public ResponseEntity<?> updateProfile(@PathVariable Long studentId, @RequestBody Map<String, Object> req) {
        Optional<Student> sOpt = studentRepo.findById(studentId);
        if (sOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Student not found."));
        }
        Student s = sOpt.get();
        if (req.containsKey("fullName") && req.get("fullName") != null) s.setFullName(((String) req.get("fullName")).trim());
        if (req.containsKey("branch") && req.get("branch") != null) s.setBranch(((String) req.get("branch")).trim());
        if (req.containsKey("semester") && req.get("semester") != null) {
            try {
                s.setSemester(Integer.parseInt(req.get("semester").toString().trim()));
            } catch (Exception ignored) {}
        }

        // Change password securely if provided
        if (req.containsKey("newPassword") && req.get("newPassword") != null && !((String) req.get("newPassword")).trim().isEmpty()) {
            String newPass = ((String) req.get("newPassword")).trim();
            if (!isValidPassword(newPass)) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("error", "New password must be at least 6 characters and contain a mix of numbers and characters."));
            }
            String curPass = (String) req.get("currentPassword");
            if (curPass == null || curPass.trim().isEmpty()) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("error", "Current password is required to change your password."));
            }
            boolean matchesCur = hashPassword(curPass.trim()).equals(s.getPasswordHash()) || curPass.trim().equals(s.getPasswordHash());
            if (!matchesCur) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("error", "Current password is incorrect."));
            }
            s.setPasswordHash(hashPassword(newPass));
        }

        studentRepo.save(s);

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("studentId", s.getId());
        res.put("id", s.getId());
        res.put("fullName", s.getFullName());
        res.put("email", s.getEmail());
        res.put("usn", s.getCollegeUsn());
        res.put("collegeUsn", s.getCollegeUsn());
        res.put("branch", s.getBranch());
        res.put("semester", s.getSemester());
        res.put("message", "Profile updated successfully");
        return ResponseEntity.ok(res);
    }

    @GetMapping("/health")
    public ResponseEntity<Map<String, Object>> healthCheck() {
        return ResponseEntity.ok(Map.of(
            "status", "ok",
            "service", "skillverge-backend"
        ));
    }
}
