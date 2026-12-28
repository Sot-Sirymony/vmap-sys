package com.visionmapping.config;

import static org.assertj.core.api.Assertions.assertThat;

import ch.qos.logback.classic.Level;
import ch.qos.logback.classic.Logger;
import ch.qos.logback.classic.spi.ILoggingEvent;
import ch.qos.logback.core.read.ListAppender;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.slf4j.LoggerFactory;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.web.servlet.HandlerMapping;

class ApiTimingFilterTest {

    private final ApiTimingFilter filter = new ApiTimingFilter();
    private final Logger logger = (Logger) LoggerFactory.getLogger(ApiTimingFilter.class);
    private final ListAppender<ILoggingEvent> lines = new ListAppender<>();

    @BeforeEach
    void listen() {
        logger.setLevel(Level.INFO);
        lines.start();
        logger.addAppender(lines);
    }

    @AfterEach
    void stop() {
        logger.detachAppender(lines);
        logger.setLevel(null);
    }

    @Test
    void writesTheRoutePatternAndNeverTheAddress() throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/api/v1/tasks/4711");
        request.setQueryString("search=secret");

        filter.doFilter(request, new MockHttpServletResponse(), (asked, answer) ->
                asked.setAttribute(HandlerMapping.BEST_MATCHING_PATTERN_ATTRIBUTE, "/api/v1/tasks/{id}"));

        assertThat(lines.list).singleElement().satisfies(line -> {
            assertThat(line.getFormattedMessage()).startsWith("API GET /api/v1/tasks/{id} 200 ")
                    .doesNotContain("4711", "secret");
            assertThat(line.getLevel()).isEqualTo(Level.INFO);
        });
    }

    @Test
    void namesACallWithoutARouteUnmatched() throws Exception {
        filter.doFilter(new MockHttpServletRequest("GET", "/api/v1/no-such-4711"), new MockHttpServletResponse(),
                (asked, answer) -> { });

        assertThat(lines.list).singleElement()
                .satisfies(line -> assertThat(line.getFormattedMessage()).startsWith("API GET unmatched 200 ").doesNotContain("4711"));
    }

    @Test
    void marksASlowCall() throws Exception {
        filter.doFilter(new MockHttpServletRequest("GET", "/api/v1/tasks"), new MockHttpServletResponse(), (asked, answer) -> {
            try {
                Thread.sleep(ApiTimingFilter.SLOW_MILLIS + 50);
            } catch (InterruptedException stopped) {
                Thread.currentThread().interrupt();
            }
        });

        assertThat(lines.list).singleElement().satisfies(line -> {
            assertThat(line.getFormattedMessage()).startsWith("SLOW API GET ");
            assertThat(line.getLevel()).isEqualTo(Level.WARN);
        });
    }

    @Test
    void leavesOutTheHealthCheck() throws Exception {
        filter.doFilter(new MockHttpServletRequest("GET", "/api/health"), new MockHttpServletResponse(), (asked, answer) -> { });

        assertThat(lines.list).isEmpty();
    }
}
