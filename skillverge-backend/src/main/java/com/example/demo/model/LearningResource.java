package com.example.demo.model;
import jakarta.persistence.*;

@Entity
@Table(name = "learning_resources")
public class LearningResource {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @ManyToOne @JoinColumn(name = "skill_id") private Skill skill;
    private String title;
    private String resourceType;
    private String url;
    private String provider;

    public Long getId() { return id; }
    public Skill getSkill() { return skill; }
    public String getTitle() { return title; }
    public String getUrl() { return url; }
    public String getProvider() { return provider; }
}