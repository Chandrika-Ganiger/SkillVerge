package com.example.demo.model;

import jakarta.persistence.*;
import java.time.OffsetDateTime;

@Entity
@Table(name = "job_descriptions")
public class JobDescription {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "student_id")
    private Student student;

    @Column(nullable = false)
    private String title;

    private String companyName;
    private String fileName;

    @Column(columnDefinition = "TEXT")
    private String rawText;

    @Column(columnDefinition = "TEXT")
    private String extractedRequirements;

    private OffsetDateTime uploadedAt = OffsetDateTime.now();

    public JobDescription() {}

    public JobDescription(Student student, String title, String companyName, String rawText) {
        this.student = student;
        this.title = title;
        this.companyName = companyName;
        this.rawText = rawText;
    }

    public Long getId() { return id; }
    public Student getStudent() { return student; }
    public String getTitle() { return title; }
    public String getCompanyName() { return companyName; }
    public String getFileName() { return fileName; }
    public void setFileName(String fileName) { this.fileName = fileName; }
    public String getRawText() { return rawText; }
    public String getExtractedRequirements() { return extractedRequirements; }
    public void setExtractedRequirements(String reqs) { this.extractedRequirements = reqs; }
    public OffsetDateTime getUploadedAt() { return uploadedAt; }
}
