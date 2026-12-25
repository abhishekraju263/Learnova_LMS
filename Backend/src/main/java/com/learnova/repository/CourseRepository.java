package com.learnova.repository;

import com.learnova.model.Course;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CourseRepository extends MongoRepository<Course, String> {
    List<Course> findByInstitutionId(String institutionId);
    List<Course> findByTeacherId(String teacherId);
    Optional<Course> findByCourseCode(String courseCode);
    List<Course> findByActive(boolean active);
}
