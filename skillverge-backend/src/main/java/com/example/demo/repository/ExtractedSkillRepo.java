package com.example.demo.repository;

import com.example.demo.model.ExtractedSkill;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface ExtractedSkillRepo extends JpaRepository<ExtractedSkill, Long> {
    List<ExtractedSkill> findByResumeId(Long resumeId);
}