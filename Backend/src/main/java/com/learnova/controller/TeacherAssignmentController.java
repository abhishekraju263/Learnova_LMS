package com.learnova.controller;

import com.learnova.dto.AssignmentDto;
import com.learnova.dto.AssignmentSubmissionDto;
import com.learnova.model.Assignment;
import com.learnova.model.AssignmentSubmission;
import com.learnova.model.User;
import com.learnova.repository.AssignmentRepository;
import com.learnova.repository.AssignmentSubmissionRepository;
import com.learnova.repository.CourseRepository;
import com.learnova.repository.UserRepository;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/teacher/assignments")
@RequiredArgsConstructor
@Slf4j
@CrossOrigin(origins = "*", maxAge = 3600)
public class TeacherAssignmentController {

    private final AssignmentRepository assignmentRepository;
    private final AssignmentSubmissionRepository submissionRepository;
    private final CourseRepository courseRepository;
    private final UserRepository userRepository;

    private static final String UPLOADS_DIR = "uploads/assignments/";

    // ─────────────────────────────────────────────────────────────────────────────
    // ASSIGNMENT CRUD OPERATIONS
    // ─────────────────────────────────────────────────────────────────────────────

    @GetMapping("/course/{courseId}")
    public ResponseEntity<?> getAssignmentsByCourse(@PathVariable String courseId) {
        try {
            List<Assignment> assignments = assignmentRepository.findByCourseIdOrderByDueDateAsc(courseId);
            List<AssignmentDto> dtos = assignments.stream().map(this::toAssignmentDto).collect(Collectors.toList());
            return ResponseEntity.ok(dtos);
        } catch (Exception e) {
            log.error("Error fetching assignments: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new ErrorResponse("Failed to fetch assignments"));
        }
    }

    @GetMapping("/{assignmentId}")
    public ResponseEntity<?> getAssignmentById(@PathVariable String assignmentId) {
        try {
            return assignmentRepository.findById(assignmentId)
                    .map(a -> ResponseEntity.ok(toAssignmentDto(a)))
                    .orElse(ResponseEntity.notFound().build());
        } catch (Exception e) {
            log.error("Error fetching assignment: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new ErrorResponse("Failed to fetch assignment"));
        }
    }

    @PostMapping
    public ResponseEntity<?> createAssignment(@RequestBody CreateAssignmentRequest request) {
        try {
            String teacherId = getAuthenticatedUserId();

            Assignment assignment = new Assignment();
            assignment.setId(UUID.randomUUID().toString());
            assignment.setCourseId(request.getCourseId());
            assignment.setTeacherId(teacherId);
            assignment.setTitle(request.getTitle());
            assignment.setDescription(request.getDescription());
            assignment.setDueDate(request.getDueDate());
            assignment.setMaxPoints(request.getMaxPoints());
            assignment.setInstructions(request.getInstructions());
            assignment.setCreatedAt(LocalDateTime.now());
            assignment.setUpdatedAt(LocalDateTime.now());

            Assignment saved = assignmentRepository.save(assignment);
            return ResponseEntity.status(HttpStatus.CREATED).body(toAssignmentDto(saved));
        } catch (Exception e) {
            log.error("Error creating assignment: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new ErrorResponse("Failed to create assignment"));
        }
    }

    @PutMapping("/{assignmentId}")
    public ResponseEntity<?> updateAssignment(@PathVariable String assignmentId,
                                             @RequestBody UpdateAssignmentRequest request) {
        try {
            return assignmentRepository.findById(assignmentId)
                    .map(assignment -> {
                        assignment.setTitle(request.getTitle());
                        assignment.setDescription(request.getDescription());
                        assignment.setDueDate(request.getDueDate());
                        assignment.setMaxPoints(request.getMaxPoints());
                        assignment.setInstructions(request.getInstructions());
                        assignment.setUpdatedAt(LocalDateTime.now());

                        Assignment updated = assignmentRepository.save(assignment);
                        return ResponseEntity.ok(toAssignmentDto(updated));
                    })
                    .orElse(ResponseEntity.notFound().build());
        } catch (Exception e) {
            log.error("Error updating assignment: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new ErrorResponse("Failed to update assignment"));
        }
    }

    @DeleteMapping("/{assignmentId}")
    public ResponseEntity<?> deleteAssignment(@PathVariable String assignmentId) {
        try {
            assignmentRepository.deleteById(assignmentId);
            submissionRepository.deleteAll(submissionRepository.findByAssignmentId(assignmentId));
            return ResponseEntity.ok(new SuccessResponse("Assignment deleted successfully"));
        } catch (Exception e) {
            log.error("Error deleting assignment: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new ErrorResponse("Failed to delete assignment"));
        }
    }

    // ─────────────────────────────────────────────────────────────────────────────
    // SUBMISSION MANAGEMENT
    // ─────────────────────────────────────────────────────────────────────────────

    @GetMapping("/{assignmentId}/submissions")
    public ResponseEntity<?> getSubmissions(@PathVariable String assignmentId) {
        try {
            List<AssignmentSubmission> submissions = submissionRepository.findByAssignmentIdOrderBySubmittedAtDesc(assignmentId);
            List<AssignmentSubmissionDto> dtos = submissions.stream()
                    .map(this::toSubmissionDto)
                    .collect(Collectors.toList());
            return ResponseEntity.ok(dtos);
        } catch (Exception e) {
            log.error("Error fetching submissions: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new ErrorResponse("Failed to fetch submissions"));
        }
    }

    @PostMapping("/{assignmentId}/submissions/{submissionId}/grade")
    public ResponseEntity<?> gradeSubmission(@PathVariable String assignmentId,
                                            @PathVariable String submissionId,
                                            @RequestBody GradeSubmissionRequest request) {
        try {
            return submissionRepository.findById(submissionId)
                    .map(submission -> {
                        submission.setGrade(request.getGrade());
                        submission.setFeedback(request.getFeedback());
                        submission.setStatus("GRADED");
                        submission.setUpdatedAt(LocalDateTime.now());

                        AssignmentSubmission updated = submissionRepository.save(submission);
                        return ResponseEntity.ok(toSubmissionDto(updated));
                    })
                    .orElse(ResponseEntity.notFound().build());
        } catch (Exception e) {
            log.error("Error grading submission: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new ErrorResponse("Failed to grade submission"));
        }
    }

    // ─────────────────────────────────────────────────────────────────────────────
    // HELPER METHODS
    // ─────────────────────────────────────────────────────────────────────────────

    private String getAuthenticatedUserId() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        return authentication.getName();
    }

    private AssignmentDto toAssignmentDto(Assignment assignment) {
        AssignmentDto dto = new AssignmentDto();
        dto.setId(assignment.getId());
        dto.setCourseId(assignment.getCourseId());
        dto.setTeacherId(assignment.getTeacherId());
        dto.setTitle(assignment.getTitle());
        dto.setDescription(assignment.getDescription());
        dto.setDueDate(assignment.getDueDate());
        dto.setMaxPoints(assignment.getMaxPoints());
        dto.setInstructions(assignment.getInstructions());
        dto.setAttachments(assignment.getAttachments());
        dto.setCreatedAt(assignment.getCreatedAt());
        dto.setUpdatedAt(assignment.getUpdatedAt());

        List<AssignmentSubmission> submissions = submissionRepository.findByAssignmentId(assignment.getId());
        dto.setSubmissionCount((long) submissions.size());
        dto.setGradedCount(submissions.stream()
                .filter(s -> "GRADED".equals(s.getStatus()))
                .count());

        return dto;
    }

    private AssignmentSubmissionDto toSubmissionDto(AssignmentSubmission submission) {
        AssignmentSubmissionDto dto = new AssignmentSubmissionDto();
        dto.setId(submission.getId());
        dto.setAssignmentId(submission.getAssignmentId());
        dto.setStudentId(submission.getStudentId());
        dto.setCourseId(submission.getCourseId());
        dto.setSubmittedAt(submission.getSubmittedAt());
        dto.setGrade(submission.getGrade());
        dto.setFeedback(submission.getFeedback());
        dto.setStatus(submission.getStatus());
        dto.setSubmissionFilePath(submission.getSubmissionFilePath());
        dto.setCreatedAt(submission.getCreatedAt());
        dto.setUpdatedAt(submission.getUpdatedAt());

        userRepository.findById(submission.getStudentId()).ifPresent(u -> {
            dto.setStudentName((u.getFirstName() != null ? u.getFirstName() : "") + " " +
                            (u.getLastName() != null ? u.getLastName() : ""));
            dto.setStudentEmail(u.getEmail());
        });

        assignmentRepository.findById(submission.getAssignmentId()).ifPresent(a -> {
            dto.setIsLate(submission.getSubmittedAt() != null && submission.getSubmittedAt().isAfter(a.getDueDate()));
        });

        return dto;
    }

    // ─────────────────────────────────────────────────────────────────────────────
    // REQUEST/RESPONSE CLASSES
    // ─────────────────────────────────────────────────────────────────────────────

    @Data
    @NoArgsConstructor
    public static class CreateAssignmentRequest {
        private String courseId;
        private String title;
        private String description;
        private LocalDateTime dueDate;
        private Double maxPoints;
        private String instructions;
    }

    @Data
    @NoArgsConstructor
    public static class UpdateAssignmentRequest {
        private String title;
        private String description;
        private LocalDateTime dueDate;
        private Double maxPoints;
        private String instructions;
    }

    @Data
    @NoArgsConstructor
    public static class GradeSubmissionRequest {
        private Double grade;
        private String feedback;
    }

    @Data
    @NoArgsConstructor
    public static class ErrorResponse {
        private String message;
        public ErrorResponse(String message) { this.message = message; }
    }

    @Data
    @NoArgsConstructor
    public static class SuccessResponse {
        private String message;
        public SuccessResponse(String message) { this.message = message; }
    }
}
