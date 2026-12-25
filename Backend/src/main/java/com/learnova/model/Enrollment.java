package com.learnova.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.CompoundIndexes;

import java.time.LocalDateTime;

@Document(collection = "enrollments")
@CompoundIndexes({
    @CompoundIndex(name = "unique_student_course", def = "{'studentId': 1, 'courseId': 1}", unique = true)
})
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Enrollment {

    @Id
    private String id;

    private String studentId;

    private String courseId;

    private String institutionId;

    private EnrollmentStatus status;

    private LocalDateTime enrolledAt;

    private LocalDateTime completedAt;

    private double progress;

    private LocalDateTime lastAccessedAt;

    private String grade;

    public enum EnrollmentStatus {
        ACTIVE,
        COMPLETED,
        DROPPED,
        SUSPENDED
    }

}
