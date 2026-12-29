package com.soundflow;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.soundflow.repository.SongRepository;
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

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@WithMockUser(username = "admin@soundflow.app", roles = "ADMIN")
class AdminSongControllerTests {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private SongRepository songRepository;

    @Test
    void rejectsNonMp3File() throws Exception {
        MockMultipartFile fakeMp3 = new MockMultipartFile(
                "file", "fake.mp3", "audio/mpeg", "not-an-mp3-file".getBytes(StandardCharsets.UTF_8));

        mockMvc.perform(multipart("/api/admin/songs/extract").file(fakeMp3))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Uploaded file is not a valid MP3 audio stream"));
    }

    @Test
    void extractUploadDuplicateCheckUpdateAndDeleteFlow() throws Exception {
        byte[] mp3Bytes = buildMinimalMp3WithId3("Vaseegara", "Bombay Jayashri", "Minnale", "2001");
        MockMultipartFile mp3File = new MockMultipartFile(
                "file", "vaseegara.mp3", "audio/mpeg", mp3Bytes);

        // 1. Extract metadata
        mockMvc.perform(multipart("/api/admin/songs/extract").file(mp3File))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Vaseegara"))
                .andExpect(jsonPath("$.artist").value("Bombay Jayashri"))
                .andExpect(jsonPath("$.album").value("Minnale"))
                .andExpect(jsonPath("$.releaseYear").value(2001))
                .andExpect(jsonPath("$.duplicate").value(false));

        // 2. Upload song with override genre
        MvcResult uploadResult = mockMvc.perform(multipart("/api/admin/songs/upload")
                        .file(mp3File)
                        .param("genre", "Tamil Melody")
                        .param("language", "Tamil"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.title").value("Vaseegara"))
                .andExpect(jsonPath("$.artistName").value("Bombay Jayashri"))
                .andExpect(jsonPath("$.genre").value("Tamil Melody"))
                .andReturn();

        JsonNode created = objectMapper.readTree(uploadResult.getResponse().getContentAsString());
        String songId = created.get("id").asText();

        // 3. Reject duplicate upload by file hash
        mockMvc.perform(multipart("/api/admin/songs/upload").file(mp3File))
                .andExpect(status().isConflict());

        // 4. Search in admin catalogue
        mockMvc.perform(get("/api/admin/songs").param("q", "Vaseegara"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(songId));

        // 5. Update metadata
        mockMvc.perform(patch("/api/admin/songs/" + songId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Vaseegara (Remastered)\",\"releaseYear\":2001}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Vaseegara (Remastered)"));

        // 6. Delete song
        mockMvc.perform(delete("/api/admin/songs/" + songId))
                .andExpect(status().isNoContent());

        assertThat(songRepository.findById(java.util.UUID.fromString(songId))).isEmpty();
    }

    @Test
    void stripsSiteWatermarksFromExtractedTitleAndGenre() throws Exception {
        byte[] mp3Bytes = buildMinimalMp3WithId3AndGenre(
                "Chinna Chinna Kangal :: isaimini.Dev",
                "Yuvan Shankar Raja",
                "The Greatest Of All Time",
                "2024",
                "isaimini.dev"
        );
        MockMultipartFile mp3File = new MockMultipartFile(
                "file", "chinna-chinna-kangal.mp3", "audio/mpeg", mp3Bytes);

        mockMvc.perform(multipart("/api/admin/songs/extract").file(mp3File))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Chinna Chinna Kangal"))
                .andExpect(jsonPath("$.genre").doesNotExist());
    }

    /**
     * Builds a minimal valid ID3v2.3 + MPEG-1 Layer III (128 kbps, 44.1 kHz) frame for testing Jaudiotagger.
     */
    private static byte[] buildMinimalMp3WithId3(String title, String artist, String album, String year) throws Exception {
        return buildMinimalMp3WithId3AndGenre(title, artist, album, year, null);
    }

    private static byte[] buildMinimalMp3WithId3AndGenre(String title, String artist, String album, String year, String genre) throws Exception {
        ByteArrayOutputStream frames = new ByteArrayOutputStream();
        writeTextFrame(frames, "TIT2", title);
        writeTextFrame(frames, "TPE1", artist);
        writeTextFrame(frames, "TALB", album);
        writeTextFrame(frames, "TYER", year);
        if (genre != null) {
            writeTextFrame(frames, "TCON", genre);
        }

        byte[] tagBody = frames.toByteArray();
        int tagSize = tagBody.length;

        ByteArrayOutputStream out = new ByteArrayOutputStream();
        // ID3v2.3 header
        out.write(new byte[]{'I', 'D', '3', 3, 0, 0});
        // Syncsafe 28-bit integer size
        out.write((tagSize >> 21) & 0x7F);
        out.write((tagSize >> 14) & 0x7F);
        out.write((tagSize >> 7) & 0x7F);
        out.write(tagSize & 0x7F);
        out.write(tagBody);

        // Two valid MPEG-1 Layer III 128kbps 44.1kHz frames (417 bytes each: 0xFF 0xFB 0x90 0x00)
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
        int size = 1 + textBytes.length; // encoding byte (0 = ISO-8859-1) + text
        out.write(frameId.getBytes(StandardCharsets.US_ASCII));
        out.write((size >> 24) & 0xFF);
        out.write((size >> 16) & 0xFF);
        out.write((size >> 8) & 0xFF);
        out.write(size & 0xFF);
        out.write(new byte[]{0, 0}); // flags
        out.write(0); // ISO-8859-1 encoding
        out.write(textBytes);
    }
}
