package com.learnova.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.index.Indexed;

import java.time.LocalDateTime;

@Document(collection = "assignment_submissions")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class AssignmentSubmission {

    @Id
    private String id;

    @Indexed
    private String assignmentId;

    @Indexed
    private String studentId;

    @Indexed
    private String courseId;

    private LocalDateTime submittedAt;

    private Double grade;

    private String feedback;

    private String status; // PENDING, SUBMITTED, GRADED, LATE, NOT_SUBMITTED

    private String submissionFilePath;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

}
