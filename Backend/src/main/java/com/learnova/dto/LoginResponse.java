package com.learnova.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LoginResponse {
    private String token;
    private String type;
    private String email;
    private String role;
    private String firstName;
    private String lastName;

    public LoginResponse(String token, String email, String role, String firstName, String lastName) {
        this.token = token;
        this.type = "Bearer";
        this.email = email;
        this.role = role;
        this.firstName = firstName;
        this.lastName = lastName;
    }
}
