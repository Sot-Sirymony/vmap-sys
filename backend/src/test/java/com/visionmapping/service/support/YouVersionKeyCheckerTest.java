package com.visionmapping.service.support;

import static org.assertj.core.api.Assertions.assertThat;

import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.time.Duration;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.Test;

/** V140 (FR-140-05): what each answer of YouVersion says to the admin, against a local stub. */
class YouVersionKeyCheckerTest {

    @Test
    void sendsTheKeyInItsHeaderAndExplainsEveryAnswer() throws IOException {
        AtomicInteger status = new AtomicInteger();
        AtomicReference<String> seen = new AtomicReference<>();
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/", exchange -> {
            seen.set(exchange.getRequestURI() + " " + exchange.getRequestHeaders().getFirst("X-YVP-App-Key"));
            exchange.sendResponseHeaders(status.get(), -1);
            exchange.close();
        });
        server.start();
        String base = "http://127.0.0.1:" + server.getAddress().getPort();
        YouVersionKeyChecker checker = new YouVersionKeyChecker(base, Duration.ofSeconds(5));
        try {
            for (var expected : java.util.Map.of(200, "Connected", 401, "not accepted", 403, "not licensed",
                    404, "did not find", 429, "busy", 500, "an error").entrySet()) {
                status.set(expected.getKey());
                YouVersionKeyChecker.Result result = checker.check("the-key", 85);
                assertThat(result.ok()).isEqualTo(expected.getKey() == 200);
                assertThat(result.message()).contains(expected.getValue());
            }
            assertThat(seen.get()).isEqualTo("/v1/bibles/85/passages/PRO.1.1?format=text the-key");
        } finally {
            server.stop(0);
        }
        assertThat(checker.check("the-key", 85).message()).startsWith("Could not reach YouVersion");
    }
}
