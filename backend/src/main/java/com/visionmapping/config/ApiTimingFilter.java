package com.visionmapping.config;

import com.visionmapping.web.ApiPaths;
import jakarta.servlet.AsyncEvent;
import jakarta.servlet.AsyncListener;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.servlet.HandlerMapping;

/**
 * V130 (FR-130-03): one line for each API call with its time: method, route pattern and status. Never the address
 * itself, which holds ids and typed words, and never a name or a body. A call that matched no route (refused
 * before the controller, or unknown) is named "unmatched". Calls over one second are logged as warnings.
 */
@Slf4j
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class ApiTimingFilter extends OncePerRequestFilter {

    static final long SLOW_MILLIS = 1000;

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getRequestURI().substring(request.getContextPath().length());
        // The host asks for the health check every few seconds; it would bury everything else.
        return !path.startsWith("/api/") || path.equals(ApiPaths.HEALTH) || "OPTIONS".equals(request.getMethod());
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        long start = System.nanoTime();
        boolean failed = true;
        try {
            chain.doFilter(request, response);
            failed = false;
        } finally {
            if (!failed && request.isAsyncStarted()) {
                // A streamed answer ends later, on another thread.
                request.getAsyncContext().addListener(new WhenDone(request, response, start));
            } else {
                write(request, failed ? HttpServletResponse.SC_INTERNAL_SERVER_ERROR : response.getStatus(), start);
            }
        }
    }

    private static void write(HttpServletRequest request, int status, long start) {
        long millis = (System.nanoTime() - start) / 1_000_000;
        Object pattern = request.getAttribute(HandlerMapping.BEST_MATCHING_PATTERN_ATTRIBUTE);
        String route = pattern == null ? "unmatched" : pattern.toString();
        if (millis > SLOW_MILLIS) {
            log.warn("SLOW API {} {} {} {}ms", request.getMethod(), route, status, millis);
        } else {
            log.info("API {} {} {} {}ms", request.getMethod(), route, status, millis);
        }
    }

    private record WhenDone(HttpServletRequest request, HttpServletResponse response, long start) implements AsyncListener {

        @Override
        public void onComplete(AsyncEvent event) {
            write(request, response.getStatus(), start);
        }

        @Override
        public void onTimeout(AsyncEvent event) {
            // onComplete follows.
        }

        @Override
        public void onError(AsyncEvent event) {
            // onComplete follows.
        }

        @Override
        public void onStartAsync(AsyncEvent event) {
            event.getAsyncContext().addListener(this);
        }
    }
}
