package com.campusconnect.event.exception;

import org.springframework.http.HttpStatus;

public class EventApiException extends RuntimeException {
    private final HttpStatus status;

    public EventApiException(HttpStatus status, String message) {
        super(message);
        this.status = status;
    }

    public HttpStatus getStatus() {
        return status;
    }
}
