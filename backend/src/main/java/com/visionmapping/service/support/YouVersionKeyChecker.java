package com.visionmapping.service.support;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

/**
 * V140 (FR-140-05): checks a YouVersion app key by reading Proverbs 1:1 of the chosen version, which proves both that
 * the key works and that the version is licensed to it. The address is fixed (NFR-140-01).
 */
@Component
public class YouVersionKeyChecker {

    public record Result(boolean ok, String message) {
    }

    private final String baseUrl;
    private final Duration timeout;
    /** Java 17's client has no close, so one is kept. */
    private final HttpClient client;

    @Autowired
    public YouVersionKeyChecker() {
        this("https://api.youversion.com", Duration.ofSeconds(5));
    }

    /** A local stub server for tests. */
    YouVersionKeyChecker(String baseUrl, Duration timeout) {
        this.baseUrl = baseUrl;
        this.timeout = timeout;
        this.client = HttpClient.newBuilder().connectTimeout(timeout).build();
    }

    public Result check(String appKey, int versionId) {
        HttpRequest request = HttpRequest
                .newBuilder(URI.create(baseUrl + "/v1/bibles/" + versionId + "/passages/PRO.1.1?format=text"))
                .header("X-YVP-App-Key", appKey)
                .header("Accept", "application/json")
                .timeout(timeout)
                .build();
        try {
            return result(client.send(request, HttpResponse.BodyHandlers.discarding()).statusCode());
        } catch (IOException exception) {
            return new Result(false, "Could not reach YouVersion. Check the server's internet connection.");
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            return new Result(false, "The test was stopped before YouVersion answered.");
        }
    }

    private static Result result(int status) {
        return switch (status) {
            case 200 -> new Result(true, "Connected. The Bible version is available.");
            case 401 -> new Result(false, "The app key was not accepted. Check it and save it again.");
            case 403 -> new Result(false, "This app key is not licensed for that Bible version.");
            case 404 -> new Result(false, "YouVersion did not find that Bible version or passage.");
            case 429 -> new Result(false, "YouVersion is busy right now. Try again in a minute.");
            default -> new Result(false, "YouVersion answered with an error.");
        };
    }
}
