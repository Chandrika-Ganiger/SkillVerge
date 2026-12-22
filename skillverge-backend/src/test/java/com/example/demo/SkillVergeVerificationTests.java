package com.example.demo;

import com.example.demo.model.Question;
import com.example.demo.model.Skill;
import com.example.demo.model.SkillGapAnalysis;
import com.example.demo.model.Student;
import com.example.demo.model.StudentSkill;
import com.example.demo.repository.QuestionRepo;
import com.example.demo.repository.SkillGapAnalysisRepo;
import com.example.demo.repository.SkillRepo;
import com.example.demo.repository.StudentRepo;
import com.example.demo.repository.StudentSkillRepo;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class SkillVergeVerificationTests {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private QuestionRepo questionRepo;
    @Autowired private StudentRepo studentRepo;
    @Autowired private SkillRepo skillRepo;
    @Autowired private StudentSkillRepo studentSkillRepo;
    @Autowired private SkillGapAnalysisRepo skillGapAnalysisRepo;

    @Test
    void assessmentQuestionsEndpointNeverExposesAnswerKeys() throws Exception {
        MvcResult result = mockMvc.perform(get("/api/assessments/1/questions").param("difficulty", "Beginner"))
            .andExpect(status().isOk())
            .andReturn();

        JsonNode arr = objectMapper.readTree(result.getResponse().getContentAsString());
        assertTrue(arr.isArray() && arr.size() > 0, "Expected seeded Beginner Java questions");
        for (JsonNode q : arr) {
            assertFalse(q.has("correctOption"), "Answer key must not be exposed on GET");
            assertFalse(q.has("explanation"), "Explanation must not be leaked before submission");
            assertTrue(q.has("options") && q.get("options").size() == 4);
        }
    }

    @Test
    void weakPasswordsAreRejectedAtRegistration() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"fullName\":\"Test User\",\"email\":\"weak1@example.com\",\"password\":\"12345\"}"))
            .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"fullName\":\"Test User\",\"email\":\"weak2@example.com\",\"password\":\"abcdef\"}"))
            .andExpect(status().isBadRequest());
    }

    @Test
    void newStudentStartsGatedAndOnly100PercentQuizPassIncreasesMastery() throws Exception {
        String email = "junit_" + UUID.randomUUID().toString().substring(0, 8) + "@skillverge.test";
        MvcResult regRes = mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"fullName\":\"JUnit Student\",\"email\":\"" + email + "\",\"password\":\"Pass123\"}"))
            .andExpect(status().isOk())
            .andReturn();

        long studentId = objectMapper.readTree(regRes.getResponse().getContentAsString()).get("studentId").asLong();

        // New students remain gated from jobs (empty array) until a resume is uploaded
        mockMvc.perform(get("/api/jobs/recommendations/" + studentId))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.length()").value(0));

        List<Question> javaQuestions = questionRepo.findByAssessmentId(1L);
        assertFalse(javaQuestions.isEmpty(), "Seeded assessment 1 questions required");
        List<Question> batch = javaQuestions.subList(0, Math.min(3, javaQuestions.size()));

        // Partial / wrong submission must award +0% mastery increase
        Map<String, String> wrongAnswers = new LinkedHashMap<>();
        for (Question q : batch) {
            String wrongOpt = "A".equalsIgnoreCase(q.getCorrectOption()) ? "B" : "A";
            wrongAnswers.put(String.valueOf(q.getId()), wrongOpt);
        }
        String wrongPayload = objectMapper.writeValueAsString(Map.of("answers", wrongAnswers));

        mockMvc.perform(post("/api/assessments/1/submit/" + studentId)
                .contentType(MediaType.APPLICATION_JSON)
                .content(wrongPayload))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.allCorrect").value(false))
            .andExpect(jsonPath("$.demonstratedMasteryIncrease").value(0));

        // 100%-correct submission must stamp verified timestamp and increase mastery (+8% per distinct skill)
        Map<String, String> rightAnswers = new LinkedHashMap<>();
        Set<Long> distinctSkillIds = new HashSet<>();
        for (Question q : batch) {
            rightAnswers.put(String.valueOf(q.getId()), q.getCorrectOption());
            if (q.getSkill() != null) distinctSkillIds.add(q.getSkill().getId());
        }
        String rightPayload = objectMapper.writeValueAsString(Map.of("answers", rightAnswers));

        mockMvc.perform(post("/api/assessments/1/submit/" + studentId)
                .contentType(MediaType.APPLICATION_JSON)
                .content(rightPayload))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.allCorrect").value(true))
            .andExpect(jsonPath("$.scorePercentage").value(100))
            .andExpect(jsonPath("$.demonstratedMasteryIncrease").value(distinctSkillIds.size() * 8));

        assertTrue(studentSkillRepo.findByStudentId(studentId).stream()
            .anyMatch(ss -> ss.getLastAssessedAt() != null && ss.getDemonstratedLevel() == 58));
    }

    @Test
    void learningModuleVerificationRaisesWeightedGapMatchAboveUnverifiedClaim() throws Exception {
        String email = "gap_" + UUID.randomUUID().toString().substring(0, 8) + "@skillverge.test";
        MvcResult regRes = mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"fullName\":\"Gap Student\",\"email\":\"" + email + "\",\"password\":\"Pass123\"}"))
            .andExpect(status().isOk())
            .andReturn();
        long studentId = objectMapper.readTree(regRes.getResponse().getContentAsString()).get("studentId").asLong();

        Student student = studentRepo.findById(studentId).orElseThrow();
        Skill javaSkill = skillRepo.findByNameIgnoreCase("Java").orElseThrow();

        // Mark Java strictly as an unverified resume claim (lastAssessedAt == null -> 0.65 weight)
        StudentSkill claimedJava = studentSkillRepo.findByStudentIdAndSkillId(studentId, javaSkill.getId())
            .orElseGet(() -> new StudentSkill(student, javaSkill, 50));
        claimedJava.setDemonstratedLevel(50);
        claimedJava.setIsResumeClaimed(true);
        claimedJava.setLastAssessedAt(null);
        studentSkillRepo.save(claimedJava);

        Map<String, Object> snapshot = new LinkedHashMap<>();
        snapshot.put("companyName", "Example Corp");
        snapshot.put("jobTitle", "Backend Intern");
        snapshot.put("matchingSkills", List.of("Java"));
        snapshot.put("missingSkills", List.of("Docker"));
        snapshot.put("partiallyMatchingSkills", List.of("Java"));

        SkillGapAnalysis saved = new SkillGapAnalysis(student, "Example Corp", "Backend Intern", 33, 67, "Initial");
        saved.setAnalysisJson(objectMapper.writeValueAsString(snapshot));
        skillGapAnalysisRepo.save(saved);

        // Before verification: 0.65 / 2 = 32.5% -> 33% Match
        mockMvc.perform(get("/api/jobs/gap-analysis/" + studentId))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.matchPercentage").value(33))
            .andExpect(jsonPath("$.gapPercentage").value(67));

        // Passing the Learning Path module check (+5% -> level 55, verified) lifts weight from 0.65 to 0.925 -> 46% Match
        mockMvc.perform(post("/api/learning/status/" + studentId)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"topicId\":\"p1_java\",\"status\":\"COMPLETED\"}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.success").value(true))
            .andExpect(jsonPath("$.updatedGapAnalysis.matchPercentage").value(46))
            .andExpect(jsonPath("$.updatedGapAnalysis.verifiedSkills[0]").value("Java"));
    }

    @Test
    void healthEndpointReturnsOk() throws Exception {
        mockMvc.perform(get("/api/health"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("ok"))
            .andExpect(jsonPath("$.service").value("skillverge-backend"));
    }
}
