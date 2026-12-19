package com.visionmapping.web.connector;

import com.fasterxml.jackson.databind.JsonNode;
import com.visionmapping.security.ConnectorAuthentication;
import com.visionmapping.service.connector.ConnectorProperties;
import com.visionmapping.service.connector.mcp.McpServer;
import io.swagger.v3.oas.annotations.Hidden;
import jakarta.servlet.http.HttpServletRequest;
import java.io.IOException;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

/**
 * V72 (FR-72-10): the MCP endpoint, Streamable HTTP without sessions. Each
 * POST carries one JSON-RPC message and gets one JSON answer; there is no
 * server-to-client stream, so GET and DELETE answer 405. Only a connector
 * access token opens this path (ConnectorTokenFilter).
 *
 * <p>Kept out of the {@code controller} package on purpose: the MCP
 * specification fixes this path and its JSON-RPC shape, so the BRD 33 REST
 * standard (under {@code /api/v1}, DTO bodies, problem details) does not apply.
 */
@Hidden
@RestController
@RequiredArgsConstructor
public class McpController {

    /** One JSON-RPC message; the largest tool call (20 steps) is far smaller. */
    static final int MAX_BODY_BYTES = 256 * 1024;

    private final McpServer server;
    private final ConnectorProperties properties;

    /**
     * The body is read here, not bound with {@code @RequestBody}: it is raw
     * JSON-RPC that McpServer parses, and reading it by hand caps its size.
     */
    @PostMapping(value = {"/mcp", "/mcp/"}, produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<JsonNode> post(HttpServletRequest request,
                                         @RequestHeader(value = HttpHeaders.ORIGIN, required = false) String origin,
                                         @RequestHeader(value = "MCP-Protocol-Version", required = false) String protocolVersion,
                                         Authentication authentication) throws IOException {
        if (origin != null && !originAllowed(origin)) {
            // MCP transport security: refuse pages on other sites (DNS rebinding).
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        if (protocolVersion != null && !McpServer.SUPPORTED_PROTOCOLS.contains(protocolVersion)) {
            return ResponseEntity.badRequest().build();
        }
        if (!(authentication instanceof ConnectorAuthentication caller)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        byte[] bytes = request.getInputStream().readNBytes(MAX_BODY_BYTES + 1);
        if (bytes.length > MAX_BODY_BYTES) {
            return ResponseEntity.status(HttpStatus.PAYLOAD_TOO_LARGE).build();
        }
        Optional<JsonNode> answer = server.handle(new String(bytes, StandardCharsets.UTF_8), caller);
        return answer.map(ResponseEntity::ok).orElseGet(() -> ResponseEntity.accepted().build());
    }

    @GetMapping({"/mcp", "/mcp/"})
    public ResponseEntity<Void> get() {
        return ResponseEntity.status(HttpStatus.METHOD_NOT_ALLOWED).header(HttpHeaders.ALLOW, "POST").build();
    }

    @DeleteMapping({"/mcp", "/mcp/"})
    public ResponseEntity<Void> delete() {
        return ResponseEntity.status(HttpStatus.METHOD_NOT_ALLOWED).header(HttpHeaders.ALLOW, "POST").build();
    }

    private boolean originAllowed(String origin) {
        try {
            String host = URI.create(origin).getHost();
            if (host == null) {
                return false;
            }
            String lower = host.toLowerCase(Locale.ROOT);
            if (lower.equals("claude.ai") || lower.endsWith(".claude.ai") || lower.equals("claude.com") || lower.endsWith(".claude.com")) {
                return true;
            }
            return origin.equalsIgnoreCase(properties.frontendUrl()) || origin.equalsIgnoreCase(properties.issuer());
        } catch (IllegalArgumentException badOrigin) {
            return false;
        }
    }
}
