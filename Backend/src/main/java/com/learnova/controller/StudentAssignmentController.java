package com.learnova.controller;

import com.learnova.dto.AssignmentDto;
import com.learnova.dto.AssignmentSubmissionDto;
import com.learnova.model.Assignment;
import com.learnova.model.AssignmentSubmission;
import com.learnova.model.Enrollment;
import com.learnova.repository.AssignmentRepository;
import com.learnova.repository.AssignmentSubmissionRepository;
import com.learnova.repository.CourseRepository;
import com.learnova.repository.EnrollmentRepository;
import com.learnova.repository.UserRepository;
import com.learnova.service.FileStorageService;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/student/assignments")
@RequiredArgsConstructor
@Slf4j
@CrossOrigin(origins = "*", maxAge = 3600)
public class StudentAssignmentController {

    private final AssignmentRepository assignmentRepository;
    private final AssignmentSubmissionRepository submissionRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final CourseRepository courseRepository;
    private final UserRepository userRepository;
    private final FileStorageService fileStorageService;

    // ─────────────────────────────────────────────────────────────────────────────
    // GET ASSIGNMENTS FOR STUDENT
    // ─────────────────────────────────────────────────────────────────────────────

    @GetMapping
    public ResponseEntity<?> getStudentAssignments() {
        try {
            String studentId = getAuthenticatedUserId();

            // Get all courses the student is enrolled in
            List<Enrollment> enrollments = enrollmentRepository.findByStudentId(studentId);
            List<String> courseIds = enrollments.stream()
                    .map(Enrollment::getCourseId)
                    .collect(Collectors.toList());

            if (courseIds.isEmpty()) {
                return ResponseEntity.ok(List.of());
            }

            // Get all assignments for those courses
            List<Assignment> allAssignments = courseIds.stream()
                    .flatMap(courseId -> assignmentRepository.findByCourseId(courseId).stream())
                    .sorted((a, b) -> b.getCreatedAt().compareTo(a.getCreatedAt()))
                    .collect(Collectors.toList());

            List<AssignmentWithSubmissionDto> dtos = allAssignments.stream()
                    .map(a -> toAssignmentWithSubmissionDto(a, studentId))
                    .collect(Collectors.toList());

            return ResponseEntity.ok(dtos);
        } catch (Exception e) {
            log.error("Error fetching student assignments: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new ErrorResponse("Failed to fetch assignments"));
        }
    }

    @GetMapping("/{assignmentId}")
    public ResponseEntity<?> getAssignmentDetail(@PathVariable String assignmentId) {
        try {
            return assignmentRepository.findById(assignmentId)
                    .map(a -> {
                        String studentId = getAuthenticatedUserId();
                        return ResponseEntity.ok(toAssignmentWithSubmissionDto(a, studentId));
                    })
                    .orElse(ResponseEntity.notFound().build());
        } catch (Exception e) {
            log.error("Error fetching assignment detail: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new ErrorResponse("Failed to fetch assignment"));
        }
    }

    @GetMapping("/{assignmentId}/submission")
    public ResponseEntity<?> getStudentSubmission(@PathVariable String assignmentId) {
        try {
            String studentId = getAuthenticatedUserId();
            var submission = submissionRepository.findByAssignmentIdAndStudentId(assignmentId, studentId);

            if (submission.isPresent()) {
                return ResponseEntity.ok(toSubmissionDto(submission.get()));
            } else {
                return ResponseEntity.ok(new SubmissionNotFoundResponse("No submission yet"));
            }
        } catch (Exception e) {
            log.error("Error fetching student submission: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new ErrorResponse("Failed to fetch submission"));
        }
    }

    // ─────────────────────────────────────────────────────────────────────────────
    // SUBMIT ASSIGNMENT
    // ─────────────────────────────────────────────────────────────────────────────

    @PostMapping("/{assignmentId}/submit")
    public ResponseEntity<?> submitAssignment(@PathVariable String assignmentId,
                                             @RequestParam(value = "file", required = false) org.springframework.web.multipart.MultipartFile file,
                                             @RequestParam(value = "comment", required = false) String comment) {
        try {
            String studentId = getAuthenticatedUserId();

            // Check if assignment exists
            Assignment assignment = assignmentRepository.findById(assignmentId)
                    .orElse(null);
            if (assignment == null) {
                return ResponseEntity.notFound().build();
            }

            String submissionFilePath = null;
            if (file != null && !file.isEmpty()) {
                submissionFilePath = fileStorageService.uploadFile(file, assignment.getCourseId());
            }

            // Check for existing submission
            var existingSubmission = submissionRepository.findByAssignmentIdAndStudentId(assignmentId, studentId);

            AssignmentSubmission submission;
            if (existingSubmission.isPresent()) {
                // Update existing submission
                submission = existingSubmission.get();
                submission.setSubmittedAt(LocalDateTime.now());
                if (submissionFilePath != null) {
                    submission.setSubmissionFilePath(submissionFilePath);
                }
                if (comment != null) {
                    submission.setFeedback(comment);
                }

                // Check if late
                boolean isLate = submission.getSubmittedAt().isAfter(assignment.getDueDate());
                submission.setStatus(isLate ? "LATE" : "SUBMITTED");
                submission.setUpdatedAt(LocalDateTime.now());
            } else {
                // Create new submission
                submission = new AssignmentSubmission();
                submission.setId(UUID.randomUUID().toString());
                submission.setAssignmentId(assignmentId);
                submission.setStudentId(studentId);
                submission.setCourseId(assignment.getCourseId());
                submission.setSubmittedAt(LocalDateTime.now());
                submission.setSubmissionFilePath(submissionFilePath);
                submission.setFeedback(comment);

                boolean isLate = submission.getSubmittedAt().isAfter(assignment.getDueDate());
                submission.setStatus(isLate ? "LATE" : "SUBMITTED");
                submission.setCreatedAt(LocalDateTime.now());
                submission.setUpdatedAt(LocalDateTime.now());
            }

            AssignmentSubmission saved = submissionRepository.save(submission);
            return ResponseEntity.ok(toSubmissionDto(saved));
        } catch (Exception e) {
            log.error("Error submitting assignment: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new ErrorResponse("Failed to submit assignment"));
        }
    }

    // ─────────────────────────────────────────────────────────────────────────────
    // HELPER METHODS
    // ─────────────────────────────────────────────────────────────────────────────

    private String getAuthenticatedUserId() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String email = authentication.getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"))
                .getId();
    }

    private AssignmentWithSubmissionDto toAssignmentWithSubmissionDto(Assignment assignment, String studentId) {
        AssignmentWithSubmissionDto dto = new AssignmentWithSubmissionDto();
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

        // Get student's submission for this assignment
        var submission = submissionRepository.findByAssignmentIdAndStudentId(assignment.getId(), studentId);
        if (submission.isPresent()) {
            dto.setSubmission(toSubmissionDto(submission.get()));
        }

        // Determine submission status
        LocalDateTime now = LocalDateTime.now();
        if (submission.isPresent()) {
            dto.setSubmissionStatus(submission.get().getStatus());
        } else if (now.isAfter(assignment.getDueDate())) {
            dto.setSubmissionStatus("OVERDUE");
        } else {
            dto.setSubmissionStatus("PENDING");
        }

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
    public static class SubmitAssignmentRequest {
        private String submissionFilePath;
        private String comment;
    }

    @Data
    @NoArgsConstructor
    @EqualsAndHashCode(callSuper=false)
    public static class AssignmentWithSubmissionDto extends AssignmentDto {
        private AssignmentSubmissionDto submission;
        private String submissionStatus; // PENDING, SUBMITTED, GRADED, OVERDUE, LATE, NOT_SUBMITTED
    }

    @Data
    @NoArgsConstructor
    public static class SubmissionNotFoundResponse {
        private String message;
        public SubmissionNotFoundResponse(String message) { this.message = message; }
    }

    @Data
    @NoArgsConstructor
    public static class ErrorResponse {
        private String message;
        public ErrorResponse(String message) { this.message = message; }
    }
}
