package com.learnova.service;

import com.learnova.dto.CourseDto;
import com.learnova.model.Course;
import com.learnova.model.Enrollment;
import com.learnova.repository.CourseRepository;
import com.learnova.repository.EnrollmentRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class CourseService {

    private final CourseRepository courseRepository;
    private final EnrollmentRepository enrollmentRepository;

    public Course createCourse(CourseDto courseDto, String teacherId, String institutionId) {
        Course course = new Course();
        course.setId(UUID.randomUUID().toString());
        course.setName(courseDto.getName());
        course.setDescription(courseDto.getDescription());
        course.setCourseCode(courseDto.getCourseCode());
        course.setTeacherId(teacherId);
        course.setInstitutionId(institutionId);
        course.setCredits(courseDto.getCredits());
        course.setMaxStudents(courseDto.getMaxStudents());
        course.setActive(courseDto.isActive());
        course.setCreatedAt(LocalDateTime.now());
        course.setUpdatedAt(LocalDateTime.now());

        Course savedCourse = courseRepository.save(course);
        log.info("Course created: {} by teacher: {}", savedCourse.getId(), teacherId);
        return savedCourse;
    }

    public Course getCourseById(String courseId) {
        return courseRepository.findById(courseId)
            .orElseThrow(() -> new RuntimeException("Course not found"));
    }

    public List<Course> getCoursesByTeacher(String teacherId) {
        return courseRepository.findByTeacherId(teacherId);
    }

    public List<Course> getCoursesByInstitution(String institutionId) {
        return courseRepository.findByInstitutionId(institutionId);
    }

    public void enrollStudent(String studentId, String courseId) {
        Course course = getCourseById(courseId);
        
        if (enrollmentRepository.countByCourseId(courseId) >= course.getMaxStudents()) {
            throw new RuntimeException("Course is full");
        }

        if (enrollmentRepository.findByStudentIdAndCourseId(studentId, courseId).isPresent()) {
            throw new RuntimeException("Student already enrolled in this course");
        }

        Enrollment enrollment = new Enrollment();
        enrollment.setId(UUID.randomUUID().toString());
        enrollment.setStudentId(studentId);
        enrollment.setCourseId(courseId);
        enrollment.setInstitutionId(course.getInstitutionId());
        enrollment.setStatus(Enrollment.EnrollmentStatus.ACTIVE);
        enrollment.setEnrolledAt(LocalDateTime.now());
        enrollment.setProgress(0);

        course.getEnrolledStudentIds().add(studentId);
        courseRepository.save(course);
        enrollmentRepository.save(enrollment);

        log.info("Student {} enrolled in course {}", studentId, courseId);
    }

    public void addMaterialToCourse(String courseId, Course.CourseMaterial material) {
        Course course = getCourseById(courseId);
        course.getMaterials().add(material);
        courseRepository.save(course);
        log.info("Material added to course {}: {}", courseId, material.getTitle());
    }

    public void removeMaterialFromCourse(String courseId, String materialId) {
        Course course = getCourseById(courseId);
        if (course.getMaterials() != null) {
            course.getMaterials().removeIf(m -> m.getId().equals(materialId));
            courseRepository.save(course);
            log.info("Material removed from course {}: {}", courseId, materialId);
        }
    }

}
