package com.example.demo.repository;
import com.example.demo.model.JobOpportunity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface JobOpportunityRepo extends JpaRepository<JobOpportunity, Long> {}