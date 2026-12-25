package com.learnova.config;

import com.learnova.model.*;
import com.learnova.repository.*;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.UUID;

// @Configuration
public class DataInitializer {

    // Helper to clear existing data and inject a cohesive, A-Z working model
    // @Bean
    public CommandLineRunner initializeDatabase(
            UserRepository userRepository,
            CourseRepository courseRepository,
            EnrollmentRepository enrollmentRepository,
            AssignmentRepository assignmentRepository,
            AssignmentSubmissionRepository submissionRepository,
            BCryptPasswordEncoder passwordEncoder) {
        
        return args -> {
            System.out.println("🔄 Wiping existing database and seeding a comprehensive A-Z model...");

            userRepository.deleteAll();
            courseRepository.deleteAll();
            enrollmentRepository.deleteAll();
            assignmentRepository.deleteAll();
            submissionRepository.deleteAll();

            // 1. Create Users
            User admin = new User();
            admin.setEmail("admin@example.com");
            admin.setPassword(passwordEncoder.encode("password123"));
            admin.setFirstName("Admin");
            admin.setLastName("User");
            admin.setRole(User.Role.SUPER_ADMIN);
            admin.setActive(true);
            admin.setCreatedAt(LocalDateTime.now());

            User manager = new User();
            manager.setEmail("manager@example.com");
            manager.setPassword(passwordEncoder.encode("password123"));
            manager.setFirstName("Evelyn");
            manager.setLastName("Manager");
            manager.setRole(User.Role.MANAGER);
            manager.setInstitutionId("INST-LEARNOVA-01");
            manager.setActive(true);
            manager.setCreatedAt(LocalDateTime.now());

            User teacher = new User();
            teacher.setEmail("teacher@example.com");
            teacher.setPassword(passwordEncoder.encode("password123"));
            teacher.setFirstName("Professor");
            teacher.setLastName("Oak");
            teacher.setRole(User.Role.TEACHER);
            teacher.setInstitutionId("INST-LEARNOVA-01");
            teacher.setActive(true);
            teacher.setCreatedAt(LocalDateTime.now());

            User student1 = new User();
            student1.setEmail("student@example.com");
            student1.setPassword(passwordEncoder.encode("password123"));
            student1.setFirstName("Ash");
            student1.setLastName("Ketchum");
            student1.setRole(User.Role.STUDENT);
            student1.setInstitutionId("INST-LEARNOVA-01");
            student1.setActive(true);
            student1.setCreatedAt(LocalDateTime.now());

            User student2 = new User();
            student2.setEmail("student2@example.com");
            student2.setPassword(passwordEncoder.encode("password123"));
            student2.setFirstName("Misty");
            student2.setLastName("Waterflower");
            student2.setRole(User.Role.STUDENT);
            student2.setInstitutionId("INST-LEARNOVA-01");
            student2.setActive(true);
            student2.setCreatedAt(LocalDateTime.now());

            userRepository.saveAll(Arrays.asList(admin, manager, teacher, student1, student2));

            // 3. Create Courses
            Course course1 = new Course();
            course1.setName("Object-Oriented Programming");
            course1.setDescription("Learn advanced Java and OOP principles.");
            course1.setCourseCode("CS301");
            course1.setTeacherId(teacher.getId());
            course1.setInstitutionId(manager.getInstitutionId());
            course1.setCredits(4);
            course1.setMaxStudents(50);
            course1.setActive(true);
            course1.setCreatedAt(LocalDateTime.now());
            
            Course.CourseMaterial mat1 = new Course.CourseMaterial();
            mat1.setId(UUID.randomUUID().toString());
            mat1.setTitle("Syllabus_CS301.pdf");
            mat1.setFilePath("sample/syllabus.pdf");
            mat1.setUploadedAt(LocalDateTime.now().minusDays(5));
            mat1.setAiSummary("This is the main syllabus covering OOP design patterns.");
            
            Course.CourseMaterial mat2 = new Course.CourseMaterial();
            mat2.setId(UUID.randomUUID().toString());
            mat2.setTitle("Lecture1_Basics.ppt");
            mat2.setFilePath("sample/lecture1.ppt");
            mat2.setUploadedAt(LocalDateTime.now().minusDays(3));
            mat2.setAiSummary("Introduction to Java classes, objects, and basic methods.");
            
            ArrayList<Course.CourseMaterial> materials1 = new ArrayList<>();
            materials1.add(mat1);
            materials1.add(mat2);
            course1.setMaterials(materials1);

            ArrayList<String> enrolled1 = new ArrayList<>();
            enrolled1.add(student1.getId());
            enrolled1.add(student2.getId());
            course1.setEnrolledStudentIds(enrolled1);

            Course course2 = new Course();
            course2.setName("Frontend frameworks");
            course2.setDescription("Master React.js for modern web apps");
            course2.setCourseCode("WEB201");
            course2.setTeacherId(teacher.getId());
            course2.setInstitutionId(manager.getInstitutionId());
            course2.setCredits(3);
            course2.setMaxStudents(40);
            course2.setActive(true);
            course2.setCreatedAt(LocalDateTime.now());

            ArrayList<String> enrolled2 = new ArrayList<>();
            enrolled2.add(student1.getId());
            course2.setEnrolledStudentIds(enrolled2);

            courseRepository.saveAll(Arrays.asList(course1, course2));

            // 4. Create Enrollments
            Enrollment enrollment1 = new Enrollment();
            enrollment1.setStudentId(student1.getId());
            enrollment1.setCourseId(course1.getId());
            enrollment1.setStatus(Enrollment.EnrollmentStatus.ACTIVE);
            enrollment1.setProgress(30);
            enrollment1.setEnrolledAt(LocalDateTime.now().minusDays(10));

            Enrollment enrollment2 = new Enrollment();
            enrollment2.setStudentId(student1.getId());
            enrollment2.setCourseId(course2.getId());
            enrollment2.setStatus(Enrollment.EnrollmentStatus.ACTIVE);
            enrollment2.setProgress(10);
            enrollment2.setEnrolledAt(LocalDateTime.now().minusDays(5));

            Enrollment enrollment3 = new Enrollment();
            enrollment3.setStudentId(student2.getId());
            enrollment3.setCourseId(course1.getId());
            enrollment3.setStatus(Enrollment.EnrollmentStatus.ACTIVE);
            enrollment3.setProgress(60);
            enrollment3.setEnrolledAt(LocalDateTime.now().minusDays(10));

            enrollmentRepository.saveAll(Arrays.asList(enrollment1, enrollment2, enrollment3));

            // 5. Create Assignments
            Assignment assignment1 = new Assignment();
            assignment1.setCourseId(course1.getId());
            assignment1.setTeacherId(teacher.getId());
            assignment1.setTitle("Assignment 1: Class Design");
            assignment1.setDescription("Design a basic banking system using abstract classes and interfaces.");
            assignment1.setInstructions("1. Implement Account abstract class.\n2. Create Checking and Savings subclasses.\n3. Submit a zip of your Java files.");
            assignment1.setMaxPoints(100.0);
            assignment1.setDueDate(LocalDateTime.now().minusDays(2)); // Already due
            assignment1.setCreatedAt(LocalDateTime.now().minusDays(9));

            Assignment assignment2 = new Assignment();
            assignment2.setCourseId(course1.getId());
            assignment2.setTeacherId(teacher.getId());
            assignment2.setTitle("Final Project: OOP Simulator");
            assignment2.setDescription("Build a terminal text-based RPG utilizing all OOP concepts.");
            assignment2.setInstructions("Use polymorphism heavily. Push to GitHub and provide the link in comment. Upload zip as well.");
            assignment2.setMaxPoints(200.0);
            assignment2.setDueDate(LocalDateTime.now().plusDays(7)); // Due next week
            assignment2.setCreatedAt(LocalDateTime.now().minusDays(1));

            Assignment assignment3 = new Assignment();
            assignment3.setCourseId(course2.getId());
            assignment3.setTeacherId(teacher.getId());
            assignment3.setTitle("React Component Library");
            assignment3.setDescription("Build a small component library including a Button, Card, and Modal.");
            assignment3.setInstructions("Ensure everything works with standard Tailwind classes. Submit a zip folder.");
            assignment3.setMaxPoints(50.0);
            assignment3.setDueDate(LocalDateTime.now().plusHours(4)); // Due soon
            assignment3.setCreatedAt(LocalDateTime.now().minusDays(3));

            assignmentRepository.saveAll(Arrays.asList(assignment1, assignment2, assignment3));

            // 6. Create Assignment Submissions
            
            // Student 1 submits Assignment 1 (Graded)
            AssignmentSubmission sub1 = new AssignmentSubmission();
            sub1.setAssignmentId(assignment1.getId());
            sub1.setStudentId(student1.getId());
            sub1.setCourseId(course1.getId());
            sub1.setSubmittedAt(LocalDateTime.now().minusDays(3));
            sub1.setSubmissionFilePath("sample/student1_code.zip");
            sub1.setGrade(95.0);
            sub1.setFeedback("Great usage of inheritance. Just watch out for interface pollution.");
            sub1.setStatus("GRADED");

            // Student 2 submits Assignment 1 (Late - Pending Grade)
            AssignmentSubmission sub2 = new AssignmentSubmission();
            sub2.setAssignmentId(assignment1.getId());
            sub2.setStudentId(student2.getId());
            sub2.setCourseId(course1.getId());
            sub2.setSubmittedAt(LocalDateTime.now().minusDays(1)); // submitted after due date
            sub2.setSubmissionFilePath("sample/student2_late_code.zip");
            sub2.setStatus("LATE");

            // Student 1 submits Assignment 3 (Submitted on time - Pending Grade)
            AssignmentSubmission sub3 = new AssignmentSubmission();
            sub3.setAssignmentId(assignment3.getId());
            sub3.setStudentId(student1.getId());
            sub3.setCourseId(course2.getId());
            sub3.setSubmittedAt(LocalDateTime.now().minusHours(1));
            sub3.setSubmissionFilePath("sample/student1_react.zip");
            sub3.setFeedback("");
            sub3.setStatus("SUBMITTED");

            submissionRepository.saveAll(Arrays.asList(sub1, sub2, sub3));

            System.out.println("✅ Comprehensive Sample Data Initiated Successfully!");
            System.out.println("      Admins     : " + userRepository.count());
            System.out.println("      Courses    : " + courseRepository.count());
            System.out.println("      Users      : " + userRepository.count());
            System.out.println("      Assignments: " + assignmentRepository.count());
            System.out.println("      Submissions: " + submissionRepository.count());
            System.out.println("\n📝 Test Accounts:");
            System.out.println("   Admin: admin@example.com / password123");
            System.out.println("   Manager: manager@example.com / password123");
            System.out.println("   Teacher: teacher@example.com / password123");
            System.out.println("   Student 1: student@example.com / password123");
            System.out.println("   Student 2: student2@example.com / password123");
        };
    }
}
