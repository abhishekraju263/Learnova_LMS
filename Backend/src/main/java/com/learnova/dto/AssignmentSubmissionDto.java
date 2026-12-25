package com.learnova.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class AssignmentSubmissionDto {
    private String id;
    private String assignmentId;
    private String studentId;
    private String studentName;
    private String studentEmail;
    private String courseId;
    private LocalDateTime submittedAt;
    private Double grade;
    private String feedback;
    private String status;
    private String submissionFilePath;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private Boolean isLate;
}
