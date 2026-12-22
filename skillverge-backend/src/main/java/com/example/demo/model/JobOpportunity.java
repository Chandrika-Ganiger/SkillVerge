package com.example.demo.model;
import jakarta.persistence.*;

@Entity
@Table(name = "job_opportunities")
public class JobOpportunity {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    private String title;
    private String companyName;
    private String location;
    private String jobType;
    @Column(columnDefinition = "TEXT") private String requiredSkillsText;
    @Column(columnDefinition = "TEXT") private String eligibilityCriteria;
    private String officialApplicationUrl;
    private String recruitmentContactEmail;
    private Boolean isVerified = true;

    public Long getId() { return id; }
    public String getTitle() { return title; }
    public String getCompanyName() { return companyName; }
    public String getLocation() { return location; }
    public String getJobType() { return jobType; }
    public String getRequiredSkillsText() { return requiredSkillsText; }
    public String getEligibilityCriteria() { return eligibilityCriteria; }
    public String getOfficialApplicationUrl() { return officialApplicationUrl; }
    public String getRecruitmentContactEmail() { return recruitmentContactEmail; }
    public Boolean getIsVerified() { return isVerified; }
}