package com.exammatrix.backend.dto.response;

import com.exammatrix.backend.entity.User;
import com.exammatrix.backend.entity.enums.UserStatus;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.util.StringUtils;

import java.time.LocalDateTime;
import java.util.Locale;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class UserResponse {
    private UUID id;
    private String username;
    private String email;
    private String fullName;
    private String role;
    private UserStatus status;
    private String authMethod;
    private boolean googleLinked;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public UserResponse(
            UUID id,
            String username,
            String email,
            String fullName,
            String role,
            UserStatus status,
            LocalDateTime createdAt,
            LocalDateTime updatedAt
    ) {
        this(id, username, email, fullName, role, status, "PASSWORD", false, createdAt, updatedAt);
    }

    public static UserResponse from(User user) {
        boolean isGoogle = StringUtils.hasText(user.getGoogleSubject());
        String roleName = user.getRole() != null && user.getRole().getName() != null
                ? user.getRole().getName().toUpperCase(Locale.ROOT)
                : "";
        return new UserResponse(
                user.getId(),
                user.getUsername(),
                user.getEmail(),
                user.getFullName(),
                roleName,
                user.getStatus(),
                isGoogle ? "GOOGLE" : "PASSWORD",
                isGoogle,
                user.getCreatedAt(),
                user.getUpdatedAt()
        );
    }
}
