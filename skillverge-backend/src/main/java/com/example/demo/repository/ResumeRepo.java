package com.example.demo.repository;

import com.example.demo.model.Resume;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface ResumeRepo extends JpaRepository<Resume, Long> {
    List<Resume> findByStudentId(Long studentId);
}