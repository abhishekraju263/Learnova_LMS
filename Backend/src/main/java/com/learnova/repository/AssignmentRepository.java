package com.learnova.repository;

import com.learnova.model.Assignment;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AssignmentRepository extends MongoRepository<Assignment, String> {
    List<Assignment> findByCourseId(String courseId);
    List<Assignment> findByTeacherId(String teacherId);
    List<Assignment> findByCourseIdOrderByDueDateAsc(String courseId);
}
