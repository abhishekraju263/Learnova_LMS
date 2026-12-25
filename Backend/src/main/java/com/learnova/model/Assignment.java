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

@Document(collection = "assignments")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Assignment {

    @Id
    private String id;

    @Indexed
    private String courseId;

    @Indexed
    private String teacherId;

    private String title;

    private String description;

    private LocalDateTime dueDate;

    private Double maxPoints;

    private String instructions;

    private List<String> attachments = new ArrayList<>();

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

}
