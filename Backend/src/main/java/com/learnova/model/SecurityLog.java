package com.learnova.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

@Document(collection = "security_logs")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class SecurityLog {

    @Id
    private String id;

    private LocalDateTime timestamp;

    private String ip;

    private String action;

    private String user; // username or email involved

    private String severity; // High, Medium, Low, Critical
}
