package com.learnova.controller;

import com.learnova.dto.InstitutionStatusUpdateRequest;
import com.learnova.dto.SystemMetricsDto;
import com.learnova.model.Institution;
import com.learnova.model.SecurityLog;
import com.learnova.model.User;
import com.learnova.service.SuperAdminService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/admin")
@RequiredArgsConstructor
@CrossOrigin(origins = "*", maxAge = 3600)
public class SuperAdminController {

    private final SuperAdminService superAdminService;

    @GetMapping("/metrics")
    public ResponseEntity<SystemMetricsDto> getSystemMetrics() {
        return ResponseEntity.ok(superAdminService.getSystemMetrics());
    }

    @GetMapping("/institutions")
    public ResponseEntity<List<Institution>> getInstitutions() {
        return ResponseEntity.ok(superAdminService.getInstitutions());
    }

    @PostMapping("/institutions")
    public ResponseEntity<Institution> registerInstitution(@RequestBody Institution institution) {
        return ResponseEntity.ok(superAdminService.registerInstitution(institution));
    }

    @PutMapping("/institutions/{id}/status")
    public ResponseEntity<Institution> updateInstitutionStatus(
            @PathVariable String id,
            @RequestBody InstitutionStatusUpdateRequest request) {
        return ResponseEntity.ok(superAdminService.updateInstitutionStatus(id, request));
    }

    @GetMapping("/users")
    public ResponseEntity<Page<User>> getGlobalUsers(
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        Pageable pageable = PageRequest.of(page, size);
        return ResponseEntity.ok(superAdminService.getGlobalUsers(search, pageable));
    }

    @GetMapping("/logs")
    public ResponseEntity<List<SecurityLog>> getSecurityLogs() {
        return ResponseEntity.ok(superAdminService.getSecurityLogs());
    }

    @DeleteMapping("/users/{id}")
    public ResponseEntity<Void> deleteGlobalUser(@PathVariable String id) {
        superAdminService.deleteGlobalUser(id);
        return ResponseEntity.noContent().build();
    }
}
