package com.learnova.controller;

import com.learnova.dto.CourseDto;
import com.learnova.dto.RegisterRequest;
import com.learnova.dto.RegisterResponse;
import com.learnova.model.Course;
import com.learnova.model.Enrollment;
import com.learnova.model.User;
import com.learnova.repository.CourseRepository;
import com.learnova.repository.EnrollmentRepository;
import com.learnova.repository.UserRepository;
import com.learnova.service.AuthService;
import com.learnova.service.AuditService;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/manager")
@RequiredArgsConstructor
@Slf4j
@CrossOrigin(origins = "*", maxAge = 3600)
public class ManagerController {

    private final UserRepository userRepository;
    private final CourseRepository courseRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final AuthService authService;
    private final PasswordEncoder passwordEncoder;
    private final AuditService auditService;

    // ─── Helper ──────────────────────────────────────────────────────────────
    private String getCurrentUserEmail() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return auth.getName();
    }

    private User getCurrentManager() {
        return userRepository.findByEmail(getCurrentUserEmail())
                .orElseThrow(() -> new RuntimeException("Manager not found"));
    }

    private boolean isSameInstitution(String inst1, String inst2) {
        if (inst1 == null || inst2 == null) return false;
        return inst1.equals(inst2);
    }

    // ═══════════════════════════════════════════════════════════════════════
    // STATS
    // ═══════════════════════════════════════════════════════════════════════

    @GetMapping("/stats")
    public ResponseEntity<StatsResponse> getStats() {
        try {
            User manager = getCurrentManager();
            long totalCourses = courseRepository.findByInstitutionId(manager.getInstitutionId()).size();
            List<User> targetUsers = userRepository.findAll().stream()
                .filter(u -> isSameInstitution(u.getInstitutionId(), manager.getInstitutionId()))
                .collect(Collectors.toList());
            
            long totalStudents = targetUsers.stream().filter(u -> u.getRole() == User.Role.STUDENT).count();
            long totalTeachers = targetUsers.stream().filter(u -> u.getRole() == User.Role.TEACHER).count();
            return ResponseEntity.ok(new StatsResponse(totalCourses, totalStudents, totalTeachers));
        } catch (Exception e) {
            log.error("Error fetching stats: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    @GetMapping("/teachers")
    public ResponseEntity<List<TeacherDto>> getTeachers() {
        try {
            User manager = getCurrentManager();
            List<TeacherDto> teachers = userRepository.findByRole(User.Role.TEACHER)
                    .stream()
                    .filter(u -> isSameInstitution(u.getInstitutionId(), manager.getInstitutionId()))
                    .filter(User::isActive)
                    .map(u -> new TeacherDto(
                            u.getId(),
                            u.getFirstName() + " " + u.getLastName(),
                            u.getEmail()
                    ))
                    .collect(Collectors.toList());
            return ResponseEntity.ok(teachers);
        } catch (Exception e) {
            log.error("Error fetching teachers: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    // ═══════════════════════════════════════════════════════════════════════
    // ANALYTICS
    // ═══════════════════════════════════════════════════════════════════════

    @GetMapping("/analytics")
    public ResponseEntity<AnalyticsResponse> getAnalytics() {
        try {
            User manager = getCurrentManager();
            List<User> targetUsers = userRepository.findAll().stream()
                .filter(u -> isSameInstitution(u.getInstitutionId(), manager.getInstitutionId()))
                .collect(Collectors.toList());

            long totalStudents = targetUsers.stream().filter(u -> u.getRole() == User.Role.STUDENT).count();
            long totalTeachers = targetUsers.stream().filter(u -> u.getRole() == User.Role.TEACHER).count();
            
            List<Course> targetCourses = courseRepository.findByInstitutionId(manager.getInstitutionId());
            long totalCourses = targetCourses.size();
            
            List<Enrollment> allEnrollments = enrollmentRepository.findAll().stream()
                .filter(e -> isSameInstitution(e.getInstitutionId(), manager.getInstitutionId()))
                .collect(Collectors.toList());

            long completedEnrollments = allEnrollments.stream()
                    .filter(e -> e.getStatus() == Enrollment.EnrollmentStatus.COMPLETED)
                    .count();
            long activeEnrollments = allEnrollments.stream()
                    .filter(e -> e.getStatus() == Enrollment.EnrollmentStatus.ACTIVE)
                    .count();

            double avgProgress = allEnrollments.isEmpty() ? 0 :
                    allEnrollments.stream().mapToDouble(Enrollment::getProgress).average().orElse(0);

            double completionRate = allEnrollments.isEmpty() ? 0 :
                    (double) completedEnrollments / allEnrollments.size() * 100;

            // Per-course enrollment counts (top 5) for this institution
            List<CourseStat> courseStats = targetCourses.stream()
                    .map(c -> {
                        long enrolled = enrollmentRepository.countByCourseId(c.getId());
                        return new CourseStat(c.getId(), c.getName(), c.getCourseCode(), enrolled,
                                c.getMaxStudents(), c.isActive());
                    })
                    .sorted((a, b) -> Long.compare(b.getEnrolled(), a.getEnrolled()))
                    .limit(5)
                    .collect(Collectors.toList());

            AnalyticsResponse response = new AnalyticsResponse(
                    totalStudents, totalTeachers, totalCourses,
                    allEnrollments.size(), activeEnrollments,
                    completedEnrollments, Math.round(avgProgress * 10.0) / 10.0,
                    Math.round(completionRate * 10.0) / 10.0, courseStats
            );
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            log.error("Error fetching analytics: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    // ═══════════════════════════════════════════════════════════════════════
    // USERS
    // ═══════════════════════════════════════════════════════════════════════

    @GetMapping("/users")
    public ResponseEntity<PageResponse<UserDto>> getUsers(
            @RequestParam(required = false) String role,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        try {
            User manager = getCurrentManager();
            List<User> all = userRepository.findAll().stream()
                .filter(u -> isSameInstitution(u.getInstitutionId(), manager.getInstitutionId()))
                .collect(Collectors.toList());

            if (role != null && !role.isEmpty() && !role.equalsIgnoreCase("all")) {
                try {
                    User.Role r = User.Role.valueOf(role.toUpperCase());
                    all = all.stream().filter(u -> u.getRole() == r).collect(Collectors.toList());
                } catch (IllegalArgumentException ignored) {}
            }
            if (search != null && !search.trim().isEmpty()) {
                String q = search.trim().toLowerCase();
                all = all.stream()
                        .filter(u -> {
                            String fullName = (u.getFirstName() != null ? u.getFirstName() : "") + " " +
                                            (u.getLastName() != null ? u.getLastName() : "");
                            return fullName.toLowerCase().contains(q)
                                    || (u.getEmail() != null && u.getEmail().toLowerCase().contains(q));
                        })
                        .collect(Collectors.toList());
            }

            int total = all.size();
            int from = page * size;
            int to = Math.min(from + size, total);
            List<UserDto> dtos = (from >= total || to < from ? List.<User>of() : all.subList(from, to))
                    .stream().map(this::toUserDto).collect(Collectors.toList());

            return ResponseEntity.ok(new PageResponse<>(dtos, total, page, size));
        } catch (Exception e) {
            log.error("Error fetching users: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    @PostMapping("/users")
    public ResponseEntity<RegisterResponse> createUser(@RequestBody RegisterRequest request) {
        try {
            // Force institution ID to match the manager's institution
            User manager = getCurrentManager();
            request.setInstitutionId(manager.getInstitutionId());
            
            RegisterResponse response = authService.register(request);
            auditService.logEvent("User Provisioned", request.getEmail(), "Low");
            return ResponseEntity.status(HttpStatus.CREATED).body(response);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(new RegisterResponse(e.getMessage(), null, null));
        } catch (Exception e) {
            log.error("Error creating user: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    @PutMapping("/users/{userId}")
    public ResponseEntity<UserDto> updateUser(@PathVariable String userId, @RequestBody UpdateUserRequest request) {
        try {
            User manager = getCurrentManager();
            User user = userRepository.findById(userId)
                    .orElseThrow(() -> new RuntimeException("User not found"));

            if (!isSameInstitution(manager.getInstitutionId(), user.getInstitutionId())) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            }

            if (request.getFirstName() != null) user.setFirstName(request.getFirstName());
            if (request.getLastName() != null) user.setLastName(request.getLastName());
            if (request.getRole() != null) {
                try { user.setRole(User.Role.valueOf(request.getRole().toUpperCase())); } catch (Exception ignored) {}
            }
            if (request.getActive() != null) user.setActive(request.getActive());
            if (request.getPassword() != null && !request.getPassword().isEmpty()) {
                user.setPassword(passwordEncoder.encode(request.getPassword()));
            }
            user.setUpdatedAt(LocalDateTime.now());
            userRepository.save(user);
            auditService.logEvent("Role Update / Profile Edit", user.getEmail(), "Medium");
            return ResponseEntity.ok(toUserDto(user));
        } catch (Exception e) {
            log.error("Error updating user: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    @DeleteMapping("/users/{userId}")
    public ResponseEntity<Void> deleteUser(@PathVariable String userId) {
        try {
            User manager = getCurrentManager();
            User user = userRepository.findById(userId).orElse(null);
            
            if (user == null) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
            }
            if (!isSameInstitution(manager.getInstitutionId(), user.getInstitutionId())) {
                 return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            }
            
            userRepository.deleteById(userId);
            auditService.logEvent("User Deleted", user.getEmail(), "High");
            return ResponseEntity.noContent().build();
        } catch (Exception e) {
            log.error("Error deleting user: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    // ═══════════════════════════════════════════════════════════════════════
    // COURSES
    // ═══════════════════════════════════════════════════════════════════════

    @GetMapping("/courses")
    public ResponseEntity<PageResponse<Course>> getAllCourses(
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        try {
            User manager = getCurrentManager();
            List<Course> all = courseRepository.findByInstitutionId(manager.getInstitutionId());

            if (search != null && !search.trim().isEmpty()) {
                String q = search.trim().toLowerCase();
                all = all.stream()
                        .filter(c -> c.getName().toLowerCase().contains(q)
                                || (c.getCourseCode() != null && c.getCourseCode().toLowerCase().contains(q)))
                        .collect(Collectors.toList());
            }

            int total = all.size();
            int from = page * size;
            int to = Math.min(from + size, total);
            List<Course> pageData = from >= total || to < from ? List.of() : all.subList(from, to);

            return ResponseEntity.ok(new PageResponse<>(pageData, total, page, size));
        } catch (Exception e) {
            log.error("Error fetching courses: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    @PostMapping("/courses")
    public ResponseEntity<Course> createCourse(@RequestBody CourseDto dto) {
        try {
            User manager = getCurrentManager();

            Course course = new Course();
            course.setId(UUID.randomUUID().toString());
            course.setName(dto.getName());
            course.setDescription(dto.getDescription());
            course.setCourseCode(dto.getCourseCode());
            course.setCredits(dto.getCredits());
            course.setMaxStudents(dto.getMaxStudents() > 0 ? dto.getMaxStudents() : 50);
            course.setActive(dto.isActive());
            course.setInstitutionId(manager.getInstitutionId());
            // If teacherId provided, assign; otherwise leave blank for later assignment
            course.setTeacherId(dto.getTeacherId() != null ? dto.getTeacherId() : "");
            course.setCreatedAt(LocalDateTime.now());
            course.setUpdatedAt(LocalDateTime.now());

            Course saved = courseRepository.save(course);
            log.info("Manager {} created course: {}", manager.getEmail(), saved.getId());
            return ResponseEntity.status(HttpStatus.CREATED).body(saved);
        } catch (Exception e) {
            log.error("Error creating course as manager: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).build();
        }
    }

    @PutMapping("/courses/{courseId}")
    public ResponseEntity<Course> updateCourse(@PathVariable String courseId, @RequestBody CourseDto dto) {
        try {
            User manager = getCurrentManager();
            Course course = courseRepository.findById(courseId)
                    .orElseThrow(() -> new RuntimeException("Course not found"));
                    
            if (!isSameInstitution(manager.getInstitutionId(), course.getInstitutionId())) {
                 return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            }

            if (dto.getName() != null) course.setName(dto.getName());
            if (dto.getDescription() != null) course.setDescription(dto.getDescription());
            if (dto.getCourseCode() != null) course.setCourseCode(dto.getCourseCode());
            if (dto.getCredits() > 0) course.setCredits(dto.getCredits());
            if (dto.getMaxStudents() > 0) course.setMaxStudents(dto.getMaxStudents());
            course.setActive(dto.isActive());
            // Allow re-assigning teacher (null/empty = unassign)
            if (dto.getTeacherId() != null) course.setTeacherId(dto.getTeacherId());
            course.setUpdatedAt(LocalDateTime.now());

            courseRepository.save(course);
            return ResponseEntity.ok(course);
        } catch (Exception e) {
            log.error("Error updating course: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    @DeleteMapping("/courses/{courseId}")
    public ResponseEntity<Void> deleteCourse(@PathVariable String courseId) {
        try {
            User manager = getCurrentManager();
            Course course = courseRepository.findById(courseId).orElse(null);
            
            if (course == null) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
            }
            if (!isSameInstitution(manager.getInstitutionId(), course.getInstitutionId())) {
                 return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            }
            
            courseRepository.deleteById(courseId);
            return ResponseEntity.noContent().build();
        } catch (Exception e) {
            log.error("Error deleting course: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    // ─── Helper ──────────────────────────────────────────────────────────────
    private UserDto toUserDto(User user) {
        UserDto dto = new UserDto();
        dto.setId(user.getId());
        dto.setEmail(user.getEmail());
        dto.setFirstName(user.getFirstName() != null ? user.getFirstName() : "");
        dto.setLastName(user.getLastName() != null ? user.getLastName() : "");
        dto.setRole(user.getRole() != null ? user.getRole().toString() : "STUDENT");
        dto.setActive(user.isActive());
        dto.setCreatedAt(user.getCreatedAt() != null ? user.getCreatedAt().toString() : null);
        dto.setInstitutionId(user.getInstitutionId());
        return dto;
    }

    // ─── Response / Request DTOs ─────────────────────────────────────────────

    @Data @NoArgsConstructor @AllArgsConstructor
    public static class StatsResponse {
        private long totalCourses;
        private long totalStudents;
        private long totalTeachers;
    }

    @Data @NoArgsConstructor @AllArgsConstructor
    public static class AnalyticsResponse {
        private long totalStudents;
        private long totalTeachers;
        private long totalCourses;
        private long totalEnrollments;
        private long activeEnrollments;
        private long completedEnrollments;
        private double avgProgress;
        private double completionRate;
        private List<CourseStat> topCourses;
    }

    @Data @NoArgsConstructor @AllArgsConstructor
    public static class CourseStat {
        private String id;
        private String name;
        private String courseCode;
        private long enrolled;
        private int maxStudents;
        private boolean active;
    }

    @Data @NoArgsConstructor @AllArgsConstructor
    public static class UserDto {
        private String id;
        private String email;
        private String firstName;
        private String lastName;
        private String role;
        private boolean active;
        private String createdAt;
        private String institutionId;
    }

    @Data @NoArgsConstructor @AllArgsConstructor
    public static class UpdateUserRequest {
        private String firstName;
        private String lastName;
        private String role;
        private Boolean active;
        private String password;
    }

    @Data @NoArgsConstructor @AllArgsConstructor
    public static class PageResponse<T> {
        private List<T> content;
        private int totalElements;
        private int page;
        private int size;
    }


    @Data @NoArgsConstructor @AllArgsConstructor
    public static class TeacherDto {
        private String id;
        private String name;
        private String email;
    }
}
