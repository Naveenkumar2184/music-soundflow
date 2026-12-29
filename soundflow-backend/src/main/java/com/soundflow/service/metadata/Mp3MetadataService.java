package com.soundflow.service.metadata;

import com.soundflow.exception.ApiException;
import org.jaudiotagger.audio.AudioFile;
import org.jaudiotagger.audio.AudioFileIO;
import org.jaudiotagger.audio.AudioHeader;
import org.jaudiotagger.tag.FieldKey;
import org.jaudiotagger.tag.Tag;
import org.jaudiotagger.tag.images.Artwork;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.logging.Level;

@Service
public class Mp3MetadataService {

    private static final Logger log = LoggerFactory.getLogger(Mp3MetadataService.class);

    private final long maxFileSizeBytes;

    public Mp3MetadataService(
            @Value("${soundflow.upload.max-file-size-bytes:52428800}") long maxFileSizeBytes
    ) {
        this.maxFileSizeBytes = maxFileSizeBytes;
        // Silence noisy JUL logs from Jaudiotagger
        java.util.logging.Logger.getLogger("org.jaudiotagger").setLevel(Level.OFF);
    }

    public ExtractedMp3Metadata extract(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "MP3 file is required");
        }
        if (file.getSize() > maxFileSizeBytes) {
            throw new ApiException(HttpStatus.PAYLOAD_TOO_LARGE, "MP3 file exceeds maximum allowed size");
        }

        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException ex) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Could not read uploaded MP3 file");
        }

        validateMp3MagicBytes(bytes);
        String fileHash = sha256Hex(bytes);

        Path tempFile = null;
        try {
            tempFile = Files.createTempFile("soundflow-mp3-", ".mp3");
            Files.write(tempFile, bytes);

            AudioFile audioFile = AudioFileIO.read(tempFile.toFile());
            AudioHeader header = audioFile.getAudioHeader();
            Tag tag = audioFile.getTag();

            String fallbackTitle = stripExtension(file.getOriginalFilename());
            String title = cleanWatermark(sanitize(tag != null ? tag.getFirst(FieldKey.TITLE) : null, 255));
            if (title == null || title.isBlank()) {
                title = cleanWatermark(fallbackTitle);
                if (title == null || title.isBlank()) {
                    title = "Untitled Track";
                }
            }

            String artist = cleanWatermark(sanitize(tag != null ? tag.getFirst(FieldKey.ARTIST) : null, 200));
            if (artist == null || artist.isBlank()) {
                artist = "Unknown Artist";
            }

            String album = cleanWatermark(sanitize(tag != null ? tag.getFirst(FieldKey.ALBUM) : null, 255));
            String rawGenre = sanitize(tag != null ? tag.getFirst(FieldKey.GENRE) : null, 100);
            String genre = isSiteWatermark(rawGenre) ? null : cleanWatermark(rawGenre);
            Integer year = parseYear(tag != null ? tag.getFirst(FieldKey.YEAR) : null);

            int duration = header != null ? Math.max(0, header.getTrackLength()) : 0;
            Integer bitrate = parseBitrate(header != null ? header.getBitRate() : null);

            byte[] artworkBytes = null;
            String artworkMime = null;
            if (tag != null && tag.getFirstArtwork() != null) {
                Artwork artwork = tag.getFirstArtwork();
                if (artwork.getBinaryData() != null && artwork.getBinaryData().length > 0) {
                    artworkBytes = artwork.getBinaryData();
                    artworkMime = sanitize(artwork.getMimeType(), 100);
                    if (artworkMime == null || !artworkMime.startsWith("image/")) {
                        artworkMime = "image/jpeg";
                    }
                }
            }

            return new ExtractedMp3Metadata(
                    title,
                    artist,
                    album,
                    genre,
                    year,
                    duration,
                    bitrate,
                    bytes.length,
                    "audio/mpeg",
                    fileHash,
                    artworkBytes,
                    artworkMime
            );
        } catch (ApiException ex) {
            throw ex;
        } catch (Exception ex) {
            log.warn("Failed to parse MP3 metadata for {}: {}", file.getOriginalFilename(), ex.getMessage());
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid or corrupted MP3 file");
        } finally {
            if (tempFile != null) {
                try {
                    Files.deleteIfExists(tempFile);
                } catch (IOException ignored) {
                }
            }
        }
    }

    public static void validateMp3MagicBytes(byte[] bytes) {
        if (bytes == null || bytes.length < 4) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid MP3 file content");
        }
        // Check ID3v2 header ("ID3")
        boolean isId3 = bytes[0] == 0x49 && bytes[1] == 0x44 && bytes[2] == 0x33;
        // Check MPEG Audio Frame Sync (0xFF followed by 0xE0..0xFF, e.g. FF FB, FF F3, FF F2, FF FA)
        boolean isMpegSync = (bytes[0] & 0xFF) == 0xFF && (bytes[1] & 0xE0) == 0xE0;

        if (!isId3 && !isMpegSync) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Uploaded file is not a valid MP3 audio stream");
        }
    }

    public static String cleanWatermark(String input) {
        if (input == null) {
            return null;
        }
        String cleaned = input
                // Remove " :: site.tld" or " | site.tld" suffixes
                .replaceAll("\\s*(?:::|\\|)\\s*[^\\s]+\\.[a-zA-Z]{2,}.*$", "")
                // Remove trailing "- site.tld" or "[site.tld]" or "(site.tld)"
                .replaceAll("\\s*(?:-\\s*)?(?:\\[|\\()?(?:www\\.)?[a-zA-Z0-9-]+\\.(?:dev|com|in|org|net|co|cc|to|me|info)(?:\\]|\\))?\\s*$", "")
                .trim();
        return cleaned.isEmpty() ? null : cleaned;
    }

    public static boolean isSiteWatermark(String input) {
        if (input == null || input.isBlank()) {
            return true;
        }
        String lower = input.toLowerCase();
        return lower.matches(".*\\b(isaimini|masstamilan|starmusiq|kuttyweb|tamilanda)\\b.*")
                || lower.matches(".*\\.[a-z]{2,4}(/|$|\\s).*")
                || lower.startsWith("http://")
                || lower.startsWith("https://")
                || lower.startsWith("www.");
    }

    public static String sanitize(String input, int maxLength) {
        if (input == null) {
            return null;
        }
        String cleaned = input.replaceAll("[\\p{Cntrl}&&[^\r\n\t]]", "").trim();
        if (cleaned.isEmpty()) {
            return null;
        }
        return cleaned.length() > maxLength ? cleaned.substring(0, maxLength) : cleaned;
    }

    private static String stripExtension(String filename) {
        if (filename == null) {
            return "";
        }
        String name = filename.replaceAll(".*[/\\\\]", "");
        int dot = name.lastIndexOf('.');
        String base = dot > 0 ? name.substring(0, dot) : name;
        return sanitize(base, 255) != null ? sanitize(base, 255) : "";
    }

    private static Integer parseYear(String rawYear) {
        if (rawYear == null || rawYear.isBlank()) {
            return null;
        }
        String digits = rawYear.replaceAll("[^0-9]", "");
        if (digits.length() >= 4) {
            int year = Integer.parseInt(digits.substring(0, 4));
            if (year >= 1900 && year <= 2100) {
                return year;
            }
        }
        return null;
    }

    private static Integer parseBitrate(String rawBitrate) {
        if (rawBitrate == null || rawBitrate.isBlank()) {
            return null;
        }
        String digits = rawBitrate.replaceAll("[^0-9]", "");
        if (digits.isEmpty()) {
            return null;
        }
        return Integer.parseInt(digits);
    }

    private static String sha256Hex(byte[] bytes) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(bytes));
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 unavailable", ex);
        }
    }
}
