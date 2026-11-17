package com.campusconnect.registration;

import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class PingController {
    @GetMapping("/api/registrations/ping")
    public Map<String, String> ping() {
        return Map.of("service", "registration-service", "status", "UP");
    }
}