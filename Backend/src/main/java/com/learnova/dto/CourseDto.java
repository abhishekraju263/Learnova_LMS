package com.learnova.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CourseDto {
    private String id;
    private String name;
    private String description;
    private String courseCode;
    private String teacherId;
    private int credits;
    private int maxStudents;
    private boolean active;
}
