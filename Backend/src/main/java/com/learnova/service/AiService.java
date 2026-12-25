package com.learnova.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@Slf4j
public class AiService {

    @Value("${gemini.api.key}")
    private String apiKey;

    @Value("${gemini.api.url}")
    private String apiUrl;

    private final WebClient webClient;

    public AiService(WebClient.Builder webClientBuilder) {
        this.webClient = webClientBuilder.build();
    }

    public String summarizeContent(String content) {
        try {
            Map<String, Object> requestBody = buildGeminiRequest(content);

            Mono<String> response = webClient.post()
                .uri(apiUrl + "/v1beta/models/gemini-1.5-flash:generateContent?key=" + apiKey)
                .header("Content-Type", "application/json")
                .bodyValue(requestBody)
                .retrieve()
                .bodyToMono(String.class);

            String result = response.block();
            log.info("Successfully summarized content");
            return result;

        } catch (Exception e) {
            log.error("Error summarizing content with Gemini: {}", e.getMessage());
            return "Error generating summary. Please try again.";
        }
    }

    public String generateCourseSummary(String courseName, String courseDescription) {
        String prompt = String.format(
            "Provide a comprehensive course overview for a course titled '%s' with the following description: %s. " +
            "Include key learning objectives and expected outcomes in 3-4 paragraphs.",
            courseName, courseDescription
        );

        return summarizeContent(prompt);
    }

    private Map<String, Object> buildGeminiRequest(String content) {
        Map<String, Object> request = new HashMap<>();
        
        Map<String, Object> part = new HashMap<>();
        part.put("text", content);

        Map<String, Object> content_map = new HashMap<>();
        content_map.put("parts", List.of(part));

        request.put("contents", List.of(content_map));

        return request;
    }

}
