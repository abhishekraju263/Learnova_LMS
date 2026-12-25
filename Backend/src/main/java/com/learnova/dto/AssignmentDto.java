package com.learnova.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class AssignmentDto {
    private String id;
    private String courseId;
    private String teacherId;
    private String title;
    private String description;
    private LocalDateTime dueDate;
    private Double maxPoints;
    private String instructions;
    private List<String> attachments;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private Long submissionCount;
    private Long gradedCount;
}
