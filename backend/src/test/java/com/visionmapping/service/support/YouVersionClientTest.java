package com.visionmapping.service.support;

import static org.assertj.core.api.Assertions.assertThat;

import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Duration;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.ObjectMapper;

/** V140 (NFR-140-03, NFR-140-04): reading, keeping and failing, against a local stub. */
class YouVersionClientTest {

    @Test
    void keepsAnAnswerOnlyAsAllowedAndRemembersAFailureForAWhile() throws IOException {
        AtomicInteger calls = new AtomicInteger();
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/", exchange -> {
            calls.incrementAndGet();
            String path = exchange.getRequestURI().getPath();
            String body = path.contains("passages")
                    ? "{\"content\":\"<div><span class=\\\"yv-v\\\" v=\\\"1\\\"></span>Words</div>\"}"
                    : "{\"title\":\"Test Bible\",\"copyright\":null,\"promotional_content\":\"Notice\"}";
            exchange.getResponseHeaders().add("Cache-Control",
                    path.contains("passages") ? "public, max-age=600" : "private, no-store");
            byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
            exchange.sendResponseHeaders(path.endsWith("PRO.9") ? 404 : 200, bytes.length);
            exchange.getResponseBody().write(bytes);
            exchange.close();
        });
        server.start();
        YouVersionClient client = new YouVersionClient(new ObjectMapper(), Clock.systemUTC(),
                "http://127.0.0.1:" + server.getAddress().getPort(), Duration.ofSeconds(5));
        try {
            assertThat(client.proverbs("key", 85, 1)).hasValueSatisfying(verses ->
                    assertThat(verses).containsExactly(new YouVersionPassage.Verse(1, 1, "Words")));
            client.proverbs("key", 85, 1);
            assertThat(calls).hasValue(1);

            assertThat(client.version("key", 85))
                    .contains(new YouVersionClient.Version("Test Bible", "Notice"));
            client.version("key", 85);
            assertThat(calls).hasValue(3);

            assertThat(client.proverbs("key", 85, 9)).isEmpty();
            assertThat(client.proverbs("key", 85, 9)).isEmpty();
            assertThat(calls).hasValue(4);
        } finally {
            server.stop(0);
        }
        assertThat(client.proverbs("key", 85, 2)).isEmpty();
    }
}
