# SoundFlow — Full-Stack Tamil Music Streaming Platform

SoundFlow is a production-minded Tamil music streaming platform with three independent applications:

| App | Stack | Purpose |
| --- | --- | --- |
| `soundflow-backend` | Java 21, Spring Boot 3.4, Spring Security, JPA, Flyway, Jaudiotagger, AWS S3 SDK v2 | REST API, ID3 extraction, S3/R2 signed streaming, JWT & Google OAuth |
| `soundflow-admin` | React 19, TypeScript, Vite | Admin dashboard for MP3 upload, ID3 editing, artwork & catalogue management |
| `soundflow-mobile` | React Native, Expo Router, TypeScript, Zustand, Expo Audio, SecureStore | Listener app with streaming, curved-arc player, background audio, likes & playlists |

---

## 1. Local Development

### Backend (`soundflow-backend`)
```powershell
cd soundflow-backend
$env:JAVA_HOME = "C:\Program Files\Java\jdk-21"
$env:MAVEN_USER_HOME = "D:\Music-player\soundflow-backend\.mvn\m2"
$env:DB_URL = "jdbc:postgresql://<neon-host>/neondb?sslmode=require"
$env:DB_USERNAME = "<user>"
$env:DB_PASSWORD = "<password>"
.\mvnw.cmd spring-boot:run
```
- Swagger / OpenAPI UI: `http://localhost:8080/swagger-ui.html`
- OpenAPI JSON: `http://localhost:8080/v3/api-docs`
- Health check: `GET http://localhost:8080/api/health`

### Admin Dashboard (`soundflow-admin`)
```powershell
cd soundflow-admin
npm install
npm run dev
```

### Mobile App (`soundflow-mobile`)
```powershell
cd soundflow-mobile
npm install
npx expo start -c
```

---

## 2. Deployment Guide

### A. Database — Neon PostgreSQL
1. Create a Neon project and copy the JDBC URL (`jdbc:postgresql://<host>/<db>?sslmode=require`), username, and password.
2. Flyway runs `V1__init_schema.sql` and `V2__refresh_tokens.sql` automatically on startup.

### B. Object Storage — Cloudflare R2 or Supabase Storage (S3)
- Create a private bucket named `soundflow-media`.
- Set `STORAGE_PROVIDER=r2` and configure `R2_ENDPOINT`, `R2_REGION` (`auto` for R2, or your AWS region for Supabase), `R2_BUCKET_NAME`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`.
- Configure bucket CORS to allow `GET` and `HEAD` with `Range` header and expose `Content-Range`, `Content-Length`, `Accept-Ranges`.

### C. Backend & Admin — Render
1. Push this repository to GitHub.
2. In Render, click **New → Blueprint** and select `render.yaml`.
3. Fill in the environment variables (`DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `R2_*`, `GOOGLE_CLIENT_ID`, `ADMIN_EMAILS`, `CORS_ALLOWED_ORIGINS`, `VITE_API_BASE_URL`).

### D. Android Native Build — Expo EAS
```powershell
cd soundflow-mobile
npm install -g eas-cli
eas login
# Build an installable Android APK (preview) or Play Store AAB (production)
eas build -p android --profile preview
```
Set `EXPO_PUBLIC_API_BASE_URL` to your Render backend URL and `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` / `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID` in EAS environment secrets before building.
