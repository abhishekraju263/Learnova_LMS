package com.learnova.repository;

import com.learnova.model.AssignmentSubmission;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface AssignmentSubmissionRepository extends MongoRepository<AssignmentSubmission, String> {
    List<AssignmentSubmission> findByAssignmentId(String assignmentId);
    List<AssignmentSubmission> findByStudentId(String studentId);
    List<AssignmentSubmission> findByCourseId(String courseId);
    List<AssignmentSubmission> findByAssignmentIdOrderBySubmittedAtDesc(String assignmentId);
    Optional<AssignmentSubmission> findByAssignmentIdAndStudentId(String assignmentId, String studentId);
    List<AssignmentSubmission> findByStudentIdAndCourseIdOrderByCreatedAtDesc(String studentId, String courseId);
}
