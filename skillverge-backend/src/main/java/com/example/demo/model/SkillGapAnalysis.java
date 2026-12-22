package com.example.demo.model;

import jakarta.persistence.*;
import java.time.OffsetDateTime;

@Entity
@Table(name = "skill_gap_analyses")
public class SkillGapAnalysis {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "student_id", nullable = false)
    private Student student;

    private String companyName;
    private String jobTitle;
    private Integer matchPercentage;
    private Integer gapPercentage;

    @Column(columnDefinition = "TEXT")
    private String summaryText;

    @Column(columnDefinition = "TEXT")
    private String analysisJson;

    private OffsetDateTime createdAt = OffsetDateTime.now();

    public SkillGapAnalysis() {}

    public SkillGapAnalysis(Student student, String companyName, String jobTitle, Integer matchPct, Integer gapPct, String summaryText) {
        this.student = student;
        this.companyName = companyName;
        this.jobTitle = jobTitle;
        this.matchPercentage = matchPct;
        this.gapPercentage = gapPct;
        this.summaryText = summaryText;
    }

    public Long getId() { return id; }
    public Student getStudent() { return student; }
    public String getCompanyName() { return companyName; }
    public String getJobTitle() { return jobTitle; }
    public Integer getMatchPercentage() { return matchPercentage; }
    public void setMatchPercentage(Integer matchPercentage) { this.matchPercentage = matchPercentage; }
    public Integer getGapPercentage() { return gapPercentage; }
    public void setGapPercentage(Integer gapPercentage) { this.gapPercentage = gapPercentage; }
    public String getSummaryText() { return summaryText; }
    public void setSummaryText(String summaryText) { this.summaryText = summaryText; }
    public String getAnalysisJson() { return analysisJson; }
    public void setAnalysisJson(String json) { this.analysisJson = json; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
}
