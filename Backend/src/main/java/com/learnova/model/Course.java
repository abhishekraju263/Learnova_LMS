package com.learnova.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.index.Indexed;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Document(collection = "courses")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Course {

    @Id
    private String id;

    @Indexed
    private String name;

    private String description;

    @Indexed
    private String institutionId;

    private String teacherId;

    private String courseCode;

    private List<String> enrolledStudentIds = new ArrayList<>();

    private int credits;

    private int maxStudents;

    private boolean active;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    private List<CourseMaterial> materials = new ArrayList<>();

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CourseMaterial {
        private String id;
        private String title;
        private String filePath;
        private String aiSummary;
        private LocalDateTime uploadedAt;
    }

}
