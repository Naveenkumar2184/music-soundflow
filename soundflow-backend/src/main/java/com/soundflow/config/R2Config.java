package com.soundflow.config;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.S3Configuration;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;

import java.net.URI;

@Configuration
@ConditionalOnProperty(name = "soundflow.storage.provider", havingValue = "r2")
public class R2Config {

    @Bean
    public S3Client r2S3Client(R2Properties props) {
        URI endpointUri = URI.create(requireEndpoint(props));
        StaticCredentialsProvider credentials = StaticCredentialsProvider.create(
                AwsBasicCredentials.create(props.getAccessKeyId(), props.getSecretAccessKey())
        );
        return S3Client.builder()
                .endpointOverride(endpointUri)
                .credentialsProvider(credentials)
                .region(Region.of(props.getRegion()))
                .serviceConfiguration(S3Configuration.builder().pathStyleAccessEnabled(true).build())
                .build();
    }

    @Bean
    public S3Presigner r2S3Presigner(R2Properties props) {
        URI endpointUri = URI.create(requireEndpoint(props));
        StaticCredentialsProvider credentials = StaticCredentialsProvider.create(
                AwsBasicCredentials.create(props.getAccessKeyId(), props.getSecretAccessKey())
        );
        return S3Presigner.builder()
                .endpointOverride(endpointUri)
                .credentialsProvider(credentials)
                .region(Region.of(props.getRegion()))
                .serviceConfiguration(S3Configuration.builder().pathStyleAccessEnabled(true).build())
                .build();
    }

    private static String requireEndpoint(R2Properties props) {
        String endpoint = props.getEndpoint();
        if (endpoint == null || endpoint.isBlank()) {
            throw new IllegalStateException("R2 endpoint or accountId must be configured when STORAGE_PROVIDER=r2");
        }
        return endpoint;
    }
}
