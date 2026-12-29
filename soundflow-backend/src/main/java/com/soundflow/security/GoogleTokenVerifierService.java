package com.soundflow.security;

public interface GoogleTokenVerifierService {

    record GoogleUserInfo(String email, String name, String pictureUrl) {}

    GoogleUserInfo verify(String idToken);
}
