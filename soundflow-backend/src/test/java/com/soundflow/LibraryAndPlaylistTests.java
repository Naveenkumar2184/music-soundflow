package com.soundflow;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.soundflow.entity.User;
import com.soundflow.entity.UserRole;
import com.soundflow.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@WithMockUser(username = "listener@soundflow.app", roles = {"USER", "ADMIN"})
class LibraryAndPlaylistTests {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;

    @BeforeEach
    void ensureTestUser() {
        userRepository.findByEmail("listener@soundflow.app").orElseGet(() -> {
            User u = new User();
            u.setName("Test Listener");
            u.setEmail("listener@soundflow.app");
            u.setProvider("GOOGLE");
            u.setRole(UserRole.USER);
            return userRepository.save(u);
        });
    }

    @Test
    void likesAndPlaylistLifecycleWorksEndToEnd() throws Exception {
        String song1 = uploadTestSong("Nenjukkul Peidhidum", "Harris Jayaraj", "Vaaranam Aayiram");
        String song2 = uploadTestSong("Adiye Kolluthey", "Harris Jayaraj", "Vaaranam Aayiram");

        // Like song1 (idempotent) and verify liked-songs
        mockMvc.perform(post("/api/songs/" + song1 + "/like")).andExpect(status().isNoContent());
        mockMvc.perform(post("/api/songs/" + song1 + "/like")).andExpect(status().isNoContent());
        mockMvc.perform(get("/api/users/me/liked-songs"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(song1));

        // Unlike song1
        mockMvc.perform(delete("/api/songs/" + song1 + "/like")).andExpect(status().isNoContent());
        mockMvc.perform(get("/api/users/me/liked-songs"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").isEmpty());

        // Create playlist (private by default)
        MvcResult plResult = mockMvc.perform(post("/api/playlists")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Harris Hits\",\"description\":\"Evening drive\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.isPublic").value(false))
                .andReturn();
        String playlistId = objectMapper.readTree(plResult.getResponse().getContentAsString()).get("id").asText();

        // Add song1 and song2; reject duplicate song1
        mockMvc.perform(post("/api/playlists/" + playlistId + "/songs")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"songId\":\"" + song1 + "\"}"))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/api/playlists/" + playlistId + "/songs")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"songId\":\"" + song1 + "\"}"))
                .andExpect(status().isConflict());

        mockMvc.perform(post("/api/playlists/" + playlistId + "/songs")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"songId\":\"" + song2 + "\"}"))
                .andExpect(status().isCreated());

        // Reorder [song2, song1]
        mockMvc.perform(patch("/api/playlists/" + playlistId + "/songs/reorder")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"songIds\":[\"" + song2 + "\",\"" + song1 + "\"]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.songs[0].id").value(song2))
                .andExpect(jsonPath("$.songs[1].id").value(song1));

        // Rename playlist
        mockMvc.perform(patch("/api/playlists/" + playlistId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Harris Melody Mix\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Harris Melody Mix"));

        // Remove song2 & delete playlist
        mockMvc.perform(delete("/api/playlists/" + playlistId + "/songs/" + song2))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.songs[0].id").value(song1));

        mockMvc.perform(delete("/api/playlists/" + playlistId)).andExpect(status().isNoContent());

        // Record play & check recently played
        mockMvc.perform(post("/api/songs/" + song1 + "/play")).andExpect(status().isNoContent());
        mockMvc.perform(get("/api/users/me/recently-played"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(song1));

        // Cleanup songs
        mockMvc.perform(delete("/api/admin/songs/" + song1)).andExpect(status().isNoContent());
        mockMvc.perform(delete("/api/admin/songs/" + song2)).andExpect(status().isNoContent());
    }

    private String uploadTestSong(String title, String artist, String album) throws Exception {
        byte[] mp3 = buildTestMp3(title, artist, album);
        MockMultipartFile file = new MockMultipartFile("file", title + ".mp3", "audio/mpeg", mp3);
        MvcResult res = mockMvc.perform(multipart("/api/admin/songs/upload").file(file))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode json = objectMapper.readTree(res.getResponse().getContentAsString());
        return json.get("id").asText();
    }

    private static byte[] buildTestMp3(String title, String artist, String album) throws Exception {
        ByteArrayOutputStream frames = new ByteArrayOutputStream();
        writeTextFrame(frames, "TIT2", title);
        writeTextFrame(frames, "TPE1", artist);
        writeTextFrame(frames, "TALB", album);
        byte[] tagBody = frames.toByteArray();
        int tagSize = tagBody.length;
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        out.write(new byte[]{'I', 'D', '3', 3, 0, 0});
        out.write((tagSize >> 21) & 0x7F);
        out.write((tagSize >> 14) & 0x7F);
        out.write((tagSize >> 7) & 0x7F);
        out.write(tagSize & 0x7F);
        out.write(tagBody);
        for (int f = 0; f < 2; f++) {
            byte[] mpegFrame = new byte[417];
            mpegFrame[0] = (byte) 0xFF;
            mpegFrame[1] = (byte) 0xFB;
            mpegFrame[2] = (byte) 0x90;
            mpegFrame[3] = (byte) 0x00;
            out.write(mpegFrame);
        }
        return out.toByteArray();
    }

    private static void writeTextFrame(ByteArrayOutputStream out, String frameId, String value) throws Exception {
        byte[] textBytes = value.getBytes(StandardCharsets.ISO_8859_1);
        int size = 1 + textBytes.length;
        out.write(frameId.getBytes(StandardCharsets.US_ASCII));
        out.write((size >> 24) & 0xFF);
        out.write((size >> 16) & 0xFF);
        out.write((size >> 8) & 0xFF);
        out.write(size & 0xFF);
        out.write(new byte[]{0, 0});
        out.write(0);
        out.write(textBytes);
    }
}
