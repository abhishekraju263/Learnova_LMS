package com.learnova.controller;

import com.learnova.dto.CourseDto;
import com.learnova.dto.FileUploadResponse;
import com.learnova.model.Course;
import com.learnova.model.Enrollment;
import com.learnova.model.User;
import com.learnova.repository.EnrollmentRepository;
import com.learnova.repository.UserRepository;
import com.learnova.service.AiService;
import com.learnova.service.CourseService;
import com.learnova.service.FileStorageService;
import com.learnova.service.UserService;
import lombok.AllArgsConstructor;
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
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/teacher")
@RequiredArgsConstructor
@Slf4j
@CrossOrigin(origins = "*", maxAge = 3600)
public class TeacherController {

    private final CourseService courseService;
    private final FileStorageService fileStorageService;
    private final AiService aiService;
    private final UserService userService;
    private final EnrollmentRepository enrollmentRepository;
    private final UserRepository userRepository;

    private String getCurrentUserEmail() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        return authentication.getName();
    }

    // ─── Create Course (teacher-created) ─────────────────────────────────────

    @PostMapping("/courses")
    public ResponseEntity<Course> createCourse(@RequestBody CourseDto courseDto) {
        try {
            String teacherEmail = getCurrentUserEmail();
            User teacher = userService.getUserByEmail(teacherEmail);

            if (teacher.getRole() != User.Role.TEACHER) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            }

            Course course = courseService.createCourse(courseDto, teacher.getId(), teacher.getInstitutionId());
            return ResponseEntity.status(HttpStatus.CREATED).body(course);
        } catch (Exception e) {
            log.error("Error creating course: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).build();
        }
    }

    // ─── Get Teacher's Courses ────────────────────────────────────────────────

    @GetMapping("/courses")
    public ResponseEntity<List<Course>> getCourses() {
        try {
            String teacherEmail = getCurrentUserEmail();
            User teacher = userService.getUserByEmail(teacherEmail);
            List<Course> courses = courseService.getCoursesByTeacher(teacher.getId());
            return ResponseEntity.ok(courses);
        } catch (Exception e) {
            log.error("Error fetching courses: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    // ─── Upload Material ──────────────────────────────────────────────────────

    @PostMapping("/upload")
    public ResponseEntity<FileUploadResponse> uploadMaterial(
            @RequestParam("file") MultipartFile file,
            @RequestParam("courseId") String courseId,
            @RequestParam(value = "generateSummary", defaultValue = "true") boolean generateSummary) {

        try {
            String teacherEmail = getCurrentUserEmail();
            User teacher = userService.getUserByEmail(teacherEmail);

            Course course = courseService.getCourseById(courseId);

            // Security: teacher must own this course
            if (course.getTeacherId() == null || !course.getTeacherId().equals(teacher.getId())) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new FileUploadResponse("You are not assigned to this course", null, null, courseId, false));
            }

            // Upload file
            String filePath = fileStorageService.uploadFile(file, courseId);

            // Create course material
            Course.CourseMaterial material = new Course.CourseMaterial();
            material.setId(UUID.randomUUID().toString());
            material.setTitle(file.getOriginalFilename());
            material.setFilePath(filePath);
            material.setUploadedAt(LocalDateTime.now());


            courseService.addMaterialToCourse(courseId, material);
            log.info("Material uploaded successfully: {} for course: {}", material.getId(), courseId);

            return ResponseEntity.status(HttpStatus.CREATED)
                .body(new FileUploadResponse(
                    "File uploaded successfully",
                    file.getOriginalFilename(),
                    filePath,
                    courseId,
                    true
                ));

        } catch (IOException e) {
            log.error("Error uploading file: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(new FileUploadResponse("File upload failed: " + e.getMessage(), null, null, courseId, false));
        } catch (Exception e) {
            log.error("Unexpected error during upload: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(new FileUploadResponse("Unexpected error: " + e.getMessage(), null, null, courseId, false));
        }
    }

    // ─── Get Materials ────────────────────────────────────────────────────────

    @GetMapping("/courses/{courseId}/materials")
    public ResponseEntity<List<Course.CourseMaterial>> getCourseMaterials(@PathVariable String courseId) {
        try {
            String teacherEmail = getCurrentUserEmail();
            User teacher = userService.getUserByEmail(teacherEmail);

            Course course = courseService.getCourseById(courseId);
            if (course.getTeacherId() == null || !course.getTeacherId().equals(teacher.getId())) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            }

            return ResponseEntity.ok(course.getMaterials() != null ? course.getMaterials() : List.of());
        } catch (Exception e) {
            log.error("Error fetching materials: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    // ─── Delete Material ──────────────────────────────────────────────────────

    @DeleteMapping("/courses/{courseId}/materials/{materialId}")
    public ResponseEntity<?> deleteCourseMaterial(@PathVariable String courseId, @PathVariable String materialId) {
        try {
            String teacherEmail = getCurrentUserEmail();
            User teacher = userService.getUserByEmail(teacherEmail);

            Course course = courseService.getCourseById(courseId);
            if (course.getTeacherId() == null || !course.getTeacherId().equals(teacher.getId())) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            }

            Course.CourseMaterial materialToDelete = null;
            if (course.getMaterials() != null) {
                materialToDelete = course.getMaterials().stream()
                        .filter(m -> m.getId().equals(materialId))
                        .findFirst()
                        .orElse(null);
            }

            if (materialToDelete != null) {
                try {
                    fileStorageService.deleteFile(materialToDelete.getFilePath());
                } catch (Exception ex) {
                    log.error("Error deleting physical file: {}", ex.getMessage());
                    // We continue to remove it from DB even if physical deletion fails
                }
                courseService.removeMaterialFromCourse(courseId, materialId);
                return ResponseEntity.ok().build();
            } else {
                return ResponseEntity.notFound().build();
            }

        } catch (Exception e) {
            log.error("Error deleting material: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    // ─── Get Enrolled Students ────────────────────────────────────────────────

    @GetMapping("/courses/{courseId}/students")
    public ResponseEntity<List<EnrolledStudentDto>> getCourseStudents(@PathVariable String courseId) {
        try {
            String teacherEmail = getCurrentUserEmail();
            User teacher = userService.getUserByEmail(teacherEmail);

            Course course = courseService.getCourseById(courseId);
            if (course.getTeacherId() == null || !course.getTeacherId().equals(teacher.getId())) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            }

            List<Enrollment> enrollments = enrollmentRepository.findByCourseId(courseId);
            List<EnrolledStudentDto> students = enrollments.stream()
                    .filter(e -> e.getStatus() == Enrollment.EnrollmentStatus.ACTIVE
                            || e.getStatus() == Enrollment.EnrollmentStatus.COMPLETED)
                    .map(e -> {
                        EnrolledStudentDto dto = new EnrolledStudentDto();
                        dto.setEnrollmentId(e.getId());
                        dto.setStudentId(e.getStudentId());
                        dto.setProgress(e.getProgress());
                        dto.setStatus(e.getStatus().toString());
                        dto.setEnrolledAt(e.getEnrolledAt() != null ? e.getEnrolledAt().toString() : null);
                        dto.setGrade(e.getGrade());
                        userRepository.findById(e.getStudentId()).ifPresent(u -> {
                            String fullName = (u.getFirstName() != null ? u.getFirstName() : "") + " " +
                                            (u.getLastName() != null ? u.getLastName() : "");
                            dto.setName(fullName.trim());
                            dto.setEmail(u.getEmail());
                        });
                        return dto;
                    })
                    .collect(Collectors.toList());

            return ResponseEntity.ok(students);
        } catch (Exception e) {
            log.error("Error fetching course students: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    // ─── DTO ──────────────────────────────────────────────────────────────────

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class EnrolledStudentDto {
        private String enrollmentId;
        private String studentId;
        private String name;
        private String email;
        private double progress;
        private String status;
        private String enrolledAt;
        private String grade;
    }
}
