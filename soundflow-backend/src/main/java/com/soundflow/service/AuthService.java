package com.soundflow.service;

import com.soundflow.dto.AuthDtos;
import com.soundflow.entity.RefreshToken;
import com.soundflow.entity.User;
import com.soundflow.entity.UserRole;
import com.soundflow.exception.ApiException;
import com.soundflow.repository.RefreshTokenRepository;
import com.soundflow.repository.UserRepository;
import com.soundflow.security.GoogleTokenVerifierService;
import com.soundflow.security.JwtService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Arrays;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final JwtService jwtService;
    private final GoogleTokenVerifierService googleVerifier;
    private final Set<String> adminEmails;
    private final long refreshTokenTtlDays;

    public AuthService(
            UserRepository userRepository,
            RefreshTokenRepository refreshTokenRepository,
            JwtService jwtService,
            GoogleTokenVerifierService googleVerifier,
            @Value("${soundflow.security.admin-emails:}") String adminEmailsRaw,
            @Value("${soundflow.security.refresh-token-ttl-days:30}") long refreshTokenTtlDays
    ) {
        this.userRepository = userRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.jwtService = jwtService;
        this.googleVerifier = googleVerifier;
        this.adminEmails = Arrays.stream(adminEmailsRaw.split(","))
                .map(String::trim)
                .map(String::toLowerCase)
                .filter(s -> !s.isEmpty())
                .collect(Collectors.toSet());
        this.refreshTokenTtlDays = refreshTokenTtlDays;
    }

    @Transactional
    public AuthDtos.AuthResponse loginWithGoogle(String idToken) {
        GoogleTokenVerifierService.GoogleUserInfo info = googleVerifier.verify(idToken);
        String email = info.email().toLowerCase();

        User user = userRepository.findByEmail(email).orElseGet(User::new);
        user.setEmail(email);
        user.setName(info.name());
        user.setProfileImage(info.pictureUrl());
        user.setProvider("GOOGLE");
        if (adminEmails.contains(email)) {
            user.setRole(UserRole.ADMIN);
        } else if (user.getRole() == null) {
            user.setRole(UserRole.USER);
        }
        user = userRepository.save(user);

        return issueTokens(user);
    }

    @Transactional
    public AuthDtos.AuthResponse refresh(String rawRefreshToken) {
        String hash = JwtService.hashToken(rawRefreshToken);
        RefreshToken existing = refreshTokenRepository.findByTokenHash(hash)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Invalid refresh token"));

        if (existing.isRevoked() || existing.getExpiresAt().isBefore(Instant.now())) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Refresh token expired or revoked");
        }

        existing.setRevoked(true);
        refreshTokenRepository.save(existing);

        return issueTokens(existing.getUser());
    }

    @Transactional
    public void logout(String rawRefreshToken) {
        String hash = JwtService.hashToken(rawRefreshToken);
        refreshTokenRepository.findByTokenHash(hash).ifPresent(token -> {
            token.setRevoked(true);
            refreshTokenRepository.save(token);
        });
    }

    private AuthDtos.AuthResponse issueTokens(User user) {
        String accessToken = jwtService.generateAccessToken(user);
        String rawRefresh = jwtService.generateRefreshToken();

        RefreshToken entity = new RefreshToken();
        entity.setUser(user);
        entity.setTokenHash(JwtService.hashToken(rawRefresh));
        entity.setExpiresAt(Instant.now().plus(refreshTokenTtlDays, ChronoUnit.DAYS));
        refreshTokenRepository.save(entity);

        return new AuthDtos.AuthResponse(
                accessToken,
                rawRefresh,
                jwtService.getAccessTokenTtlSeconds(),
                AuthDtos.UserProfile.from(user)
        );
    }
}
