package com.example.demo.repository;
import com.example.demo.model.LearningResource;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface LearningResourceRepo extends JpaRepository<LearningResource, Long> {
    List<LearningResource> findBySkillId(Long skillId);
}