package com.campusconnect.user;

import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class PingController {
    @GetMapping("/api/users/ping")
    public Map<String, String> ping() {
        return Map.of("service", "user-service", "status", "UP");
    }
}