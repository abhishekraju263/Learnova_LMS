package com.learnova.controller;

import com.learnova.dto.CourseDto;
import com.learnova.model.Course;
import com.learnova.model.Enrollment;
import com.learnova.model.User;
import com.learnova.service.CourseService;
import com.learnova.service.UserService;
import com.learnova.repository.EnrollmentRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/courses")
@RequiredArgsConstructor
@Slf4j
@CrossOrigin(origins = "*", maxAge = 3600)
public class CourseController {

    private final CourseService courseService;
    private final UserService userService;
    private final EnrollmentRepository enrollmentRepository;

    @GetMapping("/{courseId}")
    public ResponseEntity<Course> getCourse(@PathVariable String courseId) {
        try {
            Course course = courseService.getCourseById(courseId);
            return ResponseEntity.ok(course);
        } catch (Exception e) {
            log.error("Error fetching course: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
        }
    }

    @GetMapping("/institution/{institutionId}")
    public ResponseEntity<List<Course>> getCoursesByInstitution(@PathVariable String institutionId) {
        try {
            List<Course> courses = courseService.getCoursesByInstitution(institutionId);
            return ResponseEntity.ok(courses);
        } catch (Exception e) {
            log.error("Error fetching courses: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    @PostMapping("/{courseId}/enroll")
    public ResponseEntity<String> enrollInCourse(@PathVariable String courseId) {
        try {
            String studentEmail = getEmailFromAuth();
            User student = userService.getUserByEmail(studentEmail);

            if (student.getRole() != User.Role.STUDENT) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body("Only students can enroll in courses");
            }

            courseService.enrollStudent(student.getId(), courseId);
            return ResponseEntity.ok("Successfully enrolled in course");

        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(e.getMessage());
        } catch (Exception e) {
            log.error("Error enrolling in course: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    @GetMapping("/student/enrolled")
    public ResponseEntity<List<Enrollment>> getStudentEnrollments() {
        try {
            String studentEmail = getEmailFromAuth();
            User student = userService.getUserByEmail(studentEmail);
            List<Enrollment> enrollments = enrollmentRepository.findByStudentId(student.getId());
            return ResponseEntity.ok(enrollments);
        } catch (Exception e) {
            log.error("Error fetching enrollments: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    @PutMapping("/{enrollmentId}/progress")
    public ResponseEntity<String> updateProgress(
            @PathVariable String enrollmentId,
            @RequestParam double progress) {
        try {
            Enrollment enrollment = enrollmentRepository.findById(enrollmentId)
                .orElseThrow(() -> new RuntimeException("Enrollment not found"));

            enrollment.setProgress(progress);
            enrollment.setLastAccessedAt(LocalDateTime.now());

            if (progress >= 100) {
                enrollment.setStatus(Enrollment.EnrollmentStatus.COMPLETED);
                enrollment.setCompletedAt(LocalDateTime.now());
            }

            enrollmentRepository.save(enrollment);
            return ResponseEntity.ok("Progress updated successfully");
        } catch (Exception e) {
            log.error("Error updating progress: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    private String getEmailFromAuth() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        return authentication.getName();
    }

}
