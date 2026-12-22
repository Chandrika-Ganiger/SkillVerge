package com.example.demo.model;

import jakarta.persistence.*;
import java.time.OffsetDateTime;

@Entity
@Table(name = "resumes")
public class Resume {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "student_id", nullable = false)
    private Student student;

    @Column(nullable = false)
    private String fileName;

    private Double fileSizeKb;
    private String fileType = "application/pdf";

    @Column(columnDefinition = "TEXT")
    private String rawText;

    private String filePath;
    private OffsetDateTime uploadedAt = OffsetDateTime.now();

    public Resume() {}

    public Resume(Student student, String fileName, Double fileSizeKb, String rawText) {
        this.student = student;
        this.fileName = fileName;
        this.fileSizeKb = fileSizeKb;
        this.rawText = rawText;
    }

    public Long getId() { return id; }
    public Student getStudent() { return student; }
    public String getFileName() { return fileName; }
    public Double getFileSizeKb() { return fileSizeKb; }
    public String getFileType() { return fileType; }
    public String getRawText() { return rawText; }
    public OffsetDateTime getUploadedAt() { return uploadedAt; }
}