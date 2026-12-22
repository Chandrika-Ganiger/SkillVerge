package com.example.demo.repository;

import com.example.demo.model.JobDescription;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface JobDescriptionRepo extends JpaRepository<JobDescription, Long> {
    List<JobDescription> findByStudentId(Long studentId);
}
