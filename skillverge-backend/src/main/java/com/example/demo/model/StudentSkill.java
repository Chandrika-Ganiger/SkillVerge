package com.example.demo.model;

import jakarta.persistence.*;
import java.time.OffsetDateTime;

@Entity
@Table(name = "student_skills")
public class StudentSkill {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "student_id", nullable = false)
    private Student student;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "skill_id", nullable = false)
    private Skill skill;

    private Integer demonstratedLevel = 50;
    private Boolean isResumeClaimed = true;
    private OffsetDateTime lastAssessedAt = OffsetDateTime.now();

    public StudentSkill() {}

    public StudentSkill(Student student, Skill skill, Integer level) {
        this.student = student;
        this.skill = skill;
        this.demonstratedLevel = level;
    }

    public Long getId() { return id; }
    public Student getStudent() { return student; }
    public Skill getSkill() { return skill; }
    public Integer getDemonstratedLevel() { return demonstratedLevel; }
    public void setDemonstratedLevel(Integer level) { this.demonstratedLevel = level; }
    public Boolean getIsResumeClaimed() { return isResumeClaimed; }
    public void setIsResumeClaimed(Boolean isResumeClaimed) { this.isResumeClaimed = isResumeClaimed; }
    public OffsetDateTime getLastAssessedAt() { return lastAssessedAt; }
    public void setLastAssessedAt(OffsetDateTime lastAssessedAt) { this.lastAssessedAt = lastAssessedAt; }
}