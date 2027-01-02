package com.visionmapping.service.support;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/**
 * V140 (BRD 140, section 6.2): reads Proverbs from YouVersion. An answer is kept in memory only for as long as its
 * {@code Cache-Control} allows (D-140-3), never in the database. A failure is remembered for a minute, so a broken
 * connection does not slow every page. The address is fixed (NFR-140-01).
 */
@Slf4j
@Component
public class YouVersionClient {

    /** The version's name and the copyright notice YouVersion gives for it (FR-140-09). */
    public record Version(String name, String notice) {
    }

    private static final Pattern MAX_AGE = Pattern.compile("max-age=(\\d{1,9})");
    private static final Duration LONGEST = Duration.ofDays(1);
    private static final Duration AFTER_FAILURE = Duration.ofMinutes(1);

    private record Kept(Optional<String> body, Instant until) {
    }

    private final Map<String, Kept> kept = new ConcurrentHashMap<>();
    private final ObjectMapper objectMapper;
    private final Clock clock;
    private final String baseUrl;
    private final Duration timeout;
    /** Java 17's client has no close, so one is kept. */
    private final HttpClient client;

    @Autowired
    public YouVersionClient(ObjectMapper objectMapper, Clock clock) {
        this(objectMapper, clock, "https://api.youversion.com", Duration.ofSeconds(5));
    }

    /** A local stub server for tests. */
    YouVersionClient(ObjectMapper objectMapper, Clock clock, String baseUrl, Duration timeout) {
        this.objectMapper = objectMapper;
        this.clock = clock;
        this.baseUrl = baseUrl;
        this.timeout = timeout;
        this.client = HttpClient.newBuilder().connectTimeout(timeout).build();
    }

    public Optional<Version> version(String appKey, int versionId) {
        return read(appKey, "/v1/bibles/" + versionId).flatMap(body -> {
            String name = first(body, "localized_title", "title", "abbreviation");
            return name.isEmpty() ? Optional.empty()
                    : Optional.of(new Version(name, first(body, "copyright", "promotional_content")));
        });
    }

    /** The verses of one chapter of Proverbs, or empty when they cannot be read. */
    public Optional<List<YouVersionPassage.Verse>> proverbs(String appKey, int versionId, int chapter) {
        return read(appKey, "/v1/bibles/" + versionId + "/passages/PRO." + chapter + "?format=html")
                .map(body -> YouVersionPassage.verses(first(body, "content")))
                .filter(verses -> !verses.isEmpty());
    }

    private static String first(JsonNode body, String... names) {
        for (String name : names) {
            JsonNode value = body.get(name);
            if (value != null && value.isString() && !value.asString().isBlank()) {
                return value.asString().strip();
            }
        }
        return "";
    }

    private Optional<JsonNode> read(String appKey, String path) {
        // The key is part of what is remembered, so a new key is tried at once.
        String name = appKey.hashCode() + path;
        Instant now = clock.instant();
        Kept known = kept.get(name);
        if (known != null && known.until().isAfter(now)) {
            return known.body().flatMap(this::json);
        }
        try {
            HttpRequest request = HttpRequest.newBuilder(URI.create(baseUrl + path))
                    .header("X-YVP-App-Key", appKey)
                    .header("Accept", "application/json")
                    .timeout(timeout)
                    .build();
            HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() != 200) {
                log.warn("YouVersion answered {} for {}", response.statusCode(), path);
                return failed(name, now);
            }
            Duration keep = keepFor(response.headers().firstValue("Cache-Control").orElse(""));
            if (!keep.isZero()) {
                kept.put(name, new Kept(Optional.of(response.body()), now.plus(keep)));
            }
            return json(response.body());
        } catch (IOException exception) {
            log.warn("YouVersion could not be reached for {}: {}", path, exception.toString());
            return failed(name, now);
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            return Optional.empty();
        }
    }

    private Optional<JsonNode> failed(String name, Instant now) {
        kept.put(name, new Kept(Optional.empty(), now.plus(AFTER_FAILURE)));
        return Optional.empty();
    }

    private static Duration keepFor(String cacheControl) {
        Matcher age = MAX_AGE.matcher(cacheControl);
        if (cacheControl.contains("no-store") || cacheControl.contains("no-cache") || !age.find()) {
            return Duration.ZERO;
        }
        Duration allowed = Duration.ofSeconds(Long.parseLong(age.group(1)));
        return allowed.compareTo(LONGEST) > 0 ? LONGEST : allowed;
    }

    private Optional<JsonNode> json(String body) {
        try {
            return Optional.of(objectMapper.readTree(body));
        } catch (JacksonException exception) {
            return Optional.empty();
        }
    }
}
