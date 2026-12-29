package com.soundflow.dto;

import com.soundflow.entity.User;
import jakarta.validation.constraints.NotBlank;

import java.util.UUID;

public final class AuthDtos {

    private AuthDtos() {}

    public record GoogleLoginRequest(
            @NotBlank String idToken
    ) {}

    public record AdminPasscodeRequest(
            @NotBlank String passcode
    ) {}

    public record RefreshRequest(
            @NotBlank String refreshToken
    ) {}

    public record LogoutRequest(
            @NotBlank String refreshToken
    ) {}

    public record UserProfile(
            UUID id,
            String name,
            String email,
            String profileImage,
            String role
    ) {
        public static UserProfile from(User user) {
            return new UserProfile(
                    user.getId(),
                    user.getName(),
                    user.getEmail(),
                    user.getProfileImage(),
                    user.getRole().name()
            );
        }
    }

    public record AuthResponse(
            String accessToken,
            String refreshToken,
            long expiresInSeconds,
            UserProfile user
    ) {}
}
