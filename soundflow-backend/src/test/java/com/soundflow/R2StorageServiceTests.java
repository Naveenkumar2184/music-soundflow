package com.soundflow;

import com.soundflow.config.R2Properties;
import com.soundflow.service.storage.R2StorageService;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.model.PutObjectResponse;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.GetObjectPresignRequest;
import software.amazon.awssdk.services.s3.presigner.model.PresignedGetObjectRequest;

import java.net.URL;
import java.time.Duration;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class R2StorageServiceTests {

    @Test
    void uploadsDeletesAndSignsUrlsAgainstR2() throws Exception {
        S3Client s3Client = mock(S3Client.class);
        S3Presigner s3Presigner = mock(S3Presigner.class);
        R2Properties props = new R2Properties();
        props.setBucketName("soundflow-media");
        props.setAccountId("acct123");

        when(s3Client.putObject(any(PutObjectRequest.class), any(RequestBody.class)))
                .thenReturn(PutObjectResponse.builder().build());

        PresignedGetObjectRequest presigned = mock(PresignedGetObjectRequest.class);
        when(presigned.url()).thenReturn(new URL("https://acct123.r2.cloudflarestorage.com/soundflow-media/songs/1.mp3?X-Amz-Signature=abc"));
        when(s3Presigner.presignGetObject(any(GetObjectPresignRequest.class))).thenReturn(presigned);

        R2StorageService service = new R2StorageService(s3Client, s3Presigner, props);

        String key = service.uploadBytes("songs/1.mp3", new byte[]{1, 2, 3}, "audio/mpeg");
        assertThat(key).isEqualTo("songs/1.mp3");

        ArgumentCaptor<PutObjectRequest> putCaptor = ArgumentCaptor.forClass(PutObjectRequest.class);
        verify(s3Client).putObject(putCaptor.capture(), any(RequestBody.class));
        assertThat(putCaptor.getValue().bucket()).isEqualTo("soundflow-media");
        assertThat(putCaptor.getValue().key()).isEqualTo("songs/1.mp3");
        assertThat(putCaptor.getValue().contentType()).isEqualTo("audio/mpeg");

        String signedUrl = service.generateSignedUrl("songs/1.mp3", Duration.ofMinutes(10));
        assertThat(signedUrl).contains("X-Amz-Signature=abc");

        service.deleteObject("songs/1.mp3");
        ArgumentCaptor<DeleteObjectRequest> deleteCaptor = ArgumentCaptor.forClass(DeleteObjectRequest.class);
        verify(s3Client).deleteObject(deleteCaptor.capture());
        assertThat(deleteCaptor.getValue().key()).isEqualTo("songs/1.mp3");

        service.deleteObject(null);
        verifyNoMoreInteractions(s3Client);
    }
}
