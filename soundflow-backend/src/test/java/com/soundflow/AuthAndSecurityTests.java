package com.soundflow;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.soundflow.security.GoogleTokenVerifierService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = {
        "soundflow.security.admin-emails=admin@soundflow.app",
        "soundflow.security.admin-passcode=studio-secret-2026"
})
class AuthAndSecurityTests {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;

    @MockitoBean
    private GoogleTokenVerifierService googleVerifier;

    @Test
    void protectsPrivateAndAdminRoutesAndRotatesTokens() throws Exception {
        // Unauthenticated access to private & admin routes -> 401
        mockMvc.perform(get("/api/users/me/liked-songs")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/playlists")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/admin/songs")).andExpect(status().isUnauthorized());

        // Public catalogue remains accessible
        mockMvc.perform(get("/api/songs")).andExpect(status().isOk());

        // Login as regular user via Google ID token
        when(googleVerifier.verify("user-token"))
                .thenReturn(new GoogleTokenVerifierService.GoogleUserInfo("user@soundflow.app", "Regular User", null));

        MvcResult userLogin = mockMvc.perform(post("/api/auth/google")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"idToken\":\"user-token\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.role").value("USER"))
                .andReturn();

        JsonNode userAuth = objectMapper.readTree(userLogin.getResponse().getContentAsString());
        String userAccess = userAuth.get("accessToken").asText();
        String userRefresh = userAuth.get("refreshToken").asText();

        // Regular user can access playlists, but gets 403 on admin endpoints
        mockMvc.perform(get("/api/playlists").header(HttpHeaders.AUTHORIZATION, "Bearer " + userAccess))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/admin/songs").header(HttpHeaders.AUTHORIZATION, "Bearer " + userAccess))
                .andExpect(status().isForbidden());

        // Refresh token rotates and invalidates old refresh token
        MvcResult refreshRes = mockMvc.perform(post("/api/auth/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"refreshToken\":\"" + userRefresh + "\"}"))
                .andExpect(status().isOk())
                .andReturn();
        String nextRefresh = objectMapper.readTree(refreshRes.getResponse().getContentAsString()).get("refreshToken").asText();

        mockMvc.perform(post("/api/auth/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"refreshToken\":\"" + userRefresh + "\"}"))
                .andExpect(status().isUnauthorized());

        // Logout revokes refresh token
        mockMvc.perform(post("/api/auth/logout")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"refreshToken\":\"" + nextRefresh + "\"}"))
                .andExpect(status().isNoContent());

        mockMvc.perform(post("/api/auth/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"refreshToken\":\"" + nextRefresh + "\"}"))
                .andExpect(status().isUnauthorized());

        // Admin user can access /api/admin/songs
        when(googleVerifier.verify("admin-token"))
                .thenReturn(new GoogleTokenVerifierService.GoogleUserInfo("admin@soundflow.app", "Studio Admin", null));

        MvcResult adminLogin = mockMvc.perform(post("/api/auth/google")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"idToken\":\"admin-token\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.role").value("ADMIN"))
                .andReturn();

        String adminAccess = objectMapper.readTree(adminLogin.getResponse().getContentAsString()).get("accessToken").asText();
        mockMvc.perform(get("/api/admin/songs").header(HttpHeaders.AUTHORIZATION, "Bearer " + adminAccess))
                .andExpect(status().isOk());

        // Admin passcode login: wrong passcode -> 401, valid passcode -> 200 + ADMIN access
        mockMvc.perform(post("/api/auth/admin-login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"passcode\":\"wrong\"}"))
                .andExpect(status().isUnauthorized());

        MvcResult passcodeLogin = mockMvc.perform(post("/api/auth/admin-login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"passcode\":\"studio-secret-2026\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.role").value("ADMIN"))
                .andReturn();

        String passcodeJwt = objectMapper.readTree(passcodeLogin.getResponse().getContentAsString()).get("accessToken").asText();
        mockMvc.perform(get("/api/admin/songs").header(HttpHeaders.AUTHORIZATION, "Bearer " + passcodeJwt))
                .andExpect(status().isOk());
    }
}
