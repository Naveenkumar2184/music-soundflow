package com.soundflow;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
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
class CatalogueAndStreamingTests {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;

    @Test
    void catalogueSearchArtistsAlbumsAndRangeStreamingWork() throws Exception {
        byte[] mp3Bytes = buildTestMp3("Munbe Vaa", "Shreya Ghoshal", "Sillunu Oru Kaadhal", "2006");
        MockMultipartFile mp3File = new MockMultipartFile("file", "munbe-vaa.mp3", "audio/mpeg", mp3Bytes);

        MvcResult uploadResult = mockMvc.perform(multipart("/api/admin/songs/upload").file(mp3File))
                .andExpect(status().isCreated())
                .andReturn();

        JsonNode songJson = objectMapper.readTree(uploadResult.getResponse().getContentAsString());
        String songId = songJson.get("id").asText();
        String artistId = songJson.get("artistId").asText();
        String albumId = songJson.get("albumId").asText();

        // Catalogue & Search
        mockMvc.perform(get("/api/songs"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].title").value("Munbe Vaa"));

        mockMvc.perform(get("/api/songs/" + songId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.artistName").value("Shreya Ghoshal"));

        mockMvc.perform(get("/api/songs/search").param("q", "Munbe"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(songId));

        // Artists & Albums
        mockMvc.perform(get("/api/artists").param("q", "Shreya"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(artistId));

        mockMvc.perform(get("/api/artists/" + artistId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.songs[0].id").value(songId));

        mockMvc.perform(get("/api/albums/" + albumId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Sillunu Oru Kaadhal"))
                .andExpect(jsonPath("$.songs[0].id").value(songId));

        // Full stream (200 OK)
        MvcResult fullStream = mockMvc.perform(get("/api/songs/" + songId + "/stream"))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.ACCEPT_RANGES, "bytes"))
                .andReturn();
        assertThat(fullStream.getResponse().getContentAsByteArray()).hasSize(mp3Bytes.length);

        // Partial content stream (206 Partial Content)
        MvcResult partialStream = mockMvc.perform(get("/api/songs/" + songId + "/stream")
                        .header(HttpHeaders.RANGE, "bytes=0-99"))
                .andExpect(status().isPartialContent())
                .andExpect(header().string(HttpHeaders.ACCEPT_RANGES, "bytes"))
                .andExpect(header().string(HttpHeaders.CONTENT_RANGE, "bytes 0-99/" + mp3Bytes.length))
                .andReturn();
        assertThat(partialStream.getResponse().getContentAsByteArray()).hasSize(100);

        // Invalid range (416)
        mockMvc.perform(get("/api/songs/" + songId + "/stream")
                        .header(HttpHeaders.RANGE, "bytes=999999-"))
                .andExpect(status().isRequestedRangeNotSatisfiable());

        // Cleanup
        mockMvc.perform(delete("/api/admin/songs/" + songId))
                .andExpect(status().isNoContent());
    }

    private static byte[] buildTestMp3(String title, String artist, String album, String year) throws Exception {
        ByteArrayOutputStream frames = new ByteArrayOutputStream();
        writeTextFrame(frames, "TIT2", title);
        writeTextFrame(frames, "TPE1", artist);
        writeTextFrame(frames, "TALB", album);
        writeTextFrame(frames, "TYER", year);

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
