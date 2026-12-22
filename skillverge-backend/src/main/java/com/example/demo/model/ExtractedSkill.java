package com.example.demo.model;

import jakarta.persistence.*;
import java.time.OffsetDateTime;

@Entity
@Table(name = "extracted_skills")
public class ExtractedSkill {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "resume_id", nullable = false)
    private Resume resume;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "skill_id", nullable = false)
    private Skill skill;

    @Column(nullable = false)
    private String skillName;

    private Double confidenceScore = 95.0;
    private Boolean isVerifiedByStudent = true;
    private OffsetDateTime createdAt = OffsetDateTime.now();

    public ExtractedSkill() {}

    public ExtractedSkill(Resume resume, Skill skill, String skillName, Double confidenceScore) {
        this.resume = resume;
        this.skill = skill;
        this.skillName = skillName;
        this.confidenceScore = confidenceScore;
    }

    public Long getId() { return id; }
    public Resume getResume() { return resume; }
    public Skill getSkill() { return skill; }
    public String getSkillName() { return skillName; }
    public Double getConfidenceScore() { return confidenceScore; }
    public Boolean getIsVerifiedByStudent() { return isVerifiedByStudent; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
}