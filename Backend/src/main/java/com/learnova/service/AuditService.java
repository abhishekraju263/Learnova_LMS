package com.learnova.service;

import com.learnova.model.SecurityLog;
import com.learnova.repository.SecurityLogRepository;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class AuditService {

    private final SecurityLogRepository securityLogRepository;

    public void logEvent(String action, String user, String severity) {
        String ip = "Unknown IP";
        try {
            ServletRequestAttributes attrs = (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
            if (attrs != null) {
                HttpServletRequest request = attrs.getRequest();
                ip = request.getHeader("X-Forwarded-For");
                if (ip == null || ip.isEmpty() || "unknown".equalsIgnoreCase(ip)) {
                    ip = request.getRemoteAddr();
                }
            }
        } catch (Exception ignored) {
            // Context not fully accessible (e.g., async or background thread)
        }

        SecurityLog log = new SecurityLog(null, LocalDateTime.now(), ip, action, user, severity);
        securityLogRepository.save(log);
    }
}
