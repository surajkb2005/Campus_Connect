package com.campusconnect.registration.exception;

import org.springframework.http.HttpStatus;

public class RegistrationApiException extends RuntimeException {
    private final HttpStatus status;

    public RegistrationApiException(HttpStatus status, String message) {
        super(message);
        this.status = status;
    }

    public HttpStatus getStatus() {
        return status;
    }
}
