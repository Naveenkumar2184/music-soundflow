package com.soundflow.service.storage;

import com.soundflow.config.R2Properties;
import com.soundflow.exception.ApiException;
import com.soundflow.exception.ResourceNotFoundException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.NoSuchKeyException;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.GetObjectPresignRequest;

import java.io.InputStream;
import java.time.Duration;

@Service
@ConditionalOnProperty(name = "soundflow.storage.provider", havingValue = "r2")
public class R2StorageService implements StorageService {

    private static final Logger log = LoggerFactory.getLogger(R2StorageService.class);

    private final S3Client s3Client;
    private final S3Presigner s3Presigner;
    private final R2Properties props;

    public R2StorageService(S3Client s3Client, S3Presigner s3Presigner, R2Properties props) {
        this.s3Client = s3Client;
        this.s3Presigner = s3Presigner;
        this.props = props;
    }

    @Override
    public String uploadBytes(String key, byte[] content, String contentType) {
        try {
            PutObjectRequest request = PutObjectRequest.builder()
                    .bucket(props.getBucketName())
                    .key(key)
                    .contentType(contentType)
                    .contentLength((long) content.length)
                    .build();
            s3Client.putObject(request, RequestBody.fromBytes(content));
            return key;
        } catch (Exception ex) {
            log.error("R2 upload failed for key {}: {}", key, ex.getMessage());
            throw new ApiException(HttpStatus.BAD_GATEWAY, "Failed to upload media to Cloudflare R2");
        }
    }

    @Override
    public void deleteObject(String key) {
        if (key == null || key.isBlank()) {
            return;
        }
        try {
            DeleteObjectRequest request = DeleteObjectRequest.builder()
                    .bucket(props.getBucketName())
                    .key(key)
                    .build();
            s3Client.deleteObject(request);
        } catch (Exception ex) {
            log.warn("Failed to delete R2 object {}: {}", key, ex.getMessage());
        }
    }

    @Override
    public String generateSignedUrl(String key, Duration ttl) {
        if (key == null || key.isBlank()) {
            return null;
        }
        Duration effectiveTtl = ttl != null ? ttl : Duration.ofMinutes(props.getSignedUrlTtlMinutes());
        GetObjectRequest getRequest = GetObjectRequest.builder()
                .bucket(props.getBucketName())
                .key(key)
                .build();
        GetObjectPresignRequest presignRequest = GetObjectPresignRequest.builder()
                .signatureDuration(effectiveTtl)
                .getObjectRequest(getRequest)
                .build();
        return s3Presigner.presignGetObject(presignRequest).url().toString();
    }

    @Override
    public InputStream openStream(String key) {
        try {
            GetObjectRequest request = GetObjectRequest.builder()
                    .bucket(props.getBucketName())
                    .key(key)
                    .build();
            return s3Client.getObject(request);
        } catch (NoSuchKeyException ex) {
            throw new ResourceNotFoundException("Media object not found in R2: " + key);
        } catch (Exception ex) {
            throw new ApiException(HttpStatus.BAD_GATEWAY, "Failed to stream media from Cloudflare R2");
        }
    }
}
