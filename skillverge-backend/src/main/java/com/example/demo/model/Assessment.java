package com.example.demo.model;
import jakarta.persistence.*;

@Entity
@Table(name = "assessments")
public class Assessment {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    private String title;
    private String category;
    private String description;
    private Integer totalQuestions = 5;
    private Integer passingScorePct = 60;

    public Long getId() { return id; }
    public String getTitle() { return title; }
    public String getCategory() { return category; }
    public String getDescription() { return description; }
    public Integer getTotalQuestions() { return totalQuestions; }
    public Integer getPassingScorePct() { return passingScorePct; }
}