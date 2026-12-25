package com.learnova.service;

import com.learnova.dto.InstitutionStatusUpdateRequest;
import com.learnova.dto.SystemMetricsDto;
import com.learnova.model.Institution;
import com.learnova.model.SecurityLog;
import com.learnova.model.User;
import com.learnova.repository.InstitutionRepository;
import com.learnova.repository.SecurityLogRepository;
import com.learnova.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import java.lang.management.ManagementFactory;
import java.lang.management.OperatingSystemMXBean;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class SuperAdminService {

    private final InstitutionRepository institutionRepository;
    private final SecurityLogRepository securityLogRepository;
    private final UserRepository userRepository;
    private final AuditService auditService;

    public SystemMetricsDto getSystemMetrics() {
        long totalInstitutions = institutionRepository.count();
        long totalUsers = userRepository.count();
        long activeSessions = (long) (Math.random() * 1000); // Mock for active sessions

        OperatingSystemMXBean osBean = ManagementFactory.getOperatingSystemMXBean();
        double systemLoadAverage = osBean.getSystemLoadAverage();
        String cpuUsage = systemLoadAverage < 0 ? "N/A" : String.format("%.1f%%", systemLoadAverage * 10);

        long totalMemory = Runtime.getRuntime().totalMemory();
        long freeMemory = Runtime.getRuntime().freeMemory();
        long usedMemory = totalMemory - freeMemory;
        String memoryUsage = String.format("%.1f%%", ((double) usedMemory / totalMemory) * 100);

        return new SystemMetricsDto(
                totalInstitutions,
                totalUsers,
                activeSessions,
                "Optimal",
                cpuUsage,
                memoryUsage
        );
    }

    public List<Institution> getInstitutions() {
        return institutionRepository.findAll();
    }

    public Institution registerInstitution(Institution institution) {
        institution.setJoinedAt(LocalDate.now());
        if (institution.getStatus() == null) {
            institution.setStatus(Institution.Status.Active);
        }
        return institutionRepository.save(institution);
    }

    public Institution updateInstitutionStatus(String id, InstitutionStatusUpdateRequest request) {
        Institution institution = institutionRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Institution not found"));
        institution.setStatus(Institution.Status.valueOf(request.getStatus()));
        return institutionRepository.save(institution);
    }

    public Page<User> getGlobalUsers(String search, Pageable pageable) {
        List<User> users;
        if (search != null && !search.isEmpty()) {
            users = userRepository.findAll().stream()
                    .filter(u -> u.getEmail().toLowerCase().contains(search.toLowerCase()) ||
                            (u.getFirstName() != null && u.getFirstName().toLowerCase().contains(search.toLowerCase())) ||
                            (u.getLastName() != null && u.getLastName().toLowerCase().contains(search.toLowerCase())))
                    .collect(Collectors.toList());
        } else {
            users = userRepository.findAll();
        }

        int start = (int) pageable.getOffset();
        int end = Math.min((start + pageable.getPageSize()), users.size());
        
        if (start > users.size()) {
            return new PageImpl<>(List.of(), pageable, users.size());
        }
        
        return new PageImpl<>(users.subList(start, end), pageable, users.size());
    }

    public List<SecurityLog> getSecurityLogs() {
        return securityLogRepository.findTop50ByOrderByTimestampDesc();
    }

    public void deleteGlobalUser(String userId) {
        User user = userRepository.findById(userId).orElse(null);
        if (user != null) {
            auditService.logEvent("Global Profile Purged", user.getEmail(), "Critical");
            userRepository.deleteById(userId);
        }
    }
}
