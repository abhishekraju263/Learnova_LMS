package com.learnova.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class SystemMetricsDto {
    private long totalInstitutions;
    private long totalUsers;
    private long activeSessions;
    private String serverHealth;
    private String cpuUsage;
    private String memoryUsage;
}
