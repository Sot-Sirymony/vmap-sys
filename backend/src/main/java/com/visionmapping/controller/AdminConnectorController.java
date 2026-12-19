package com.visionmapping.controller;

import com.visionmapping.dto.request.ConnectorClientRequest;
import com.visionmapping.dto.request.ConnectorModeRequest;
import com.visionmapping.dto.request.ConnectorPilotUserRequest;
import com.visionmapping.security.Authorities;
import com.visionmapping.service.connector.ConnectorAccessService;
import com.visionmapping.service.connector.ConnectorClientAdminService;
import com.visionmapping.web.ApiPaths;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * V72 (FR-72-09, Q-72-02, Q-72-04): the admin switch for the Claude
 * connector (Off, Pilot, Everyone), the pilot list and fixed app clients.
 * Checked by path rule, @PreAuthorize and in the services.
 */
@RestController
@RequestMapping(value = ApiPaths.V1 + "/admin/connector", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@Tag(name = "Claude connector settings", description = "Turn the Claude connector on or off, and manage the pilot")
public class AdminConnectorController {

    private static final String READ = "hasAnyAuthority('" + Authorities.MANAGE_ROLES + "', '" + Authorities.VIEW_SECURITY_LOG + "')";
    private static final String CHANGE = "hasAuthority('" + Authorities.MANAGE_ROLES + "')";

    private final ConnectorAccessService access;
    private final ConnectorClientAdminService clientAdmin;

    @Operation(summary = "The connector's mode, address and pilot list")
    @PreAuthorize(READ)
    @GetMapping
    public ResponseEntity<ConnectorAccessService.AdminSettings> settings() {
        return ResponseEntity.ok(access.adminSettings());
    }

    @Operation(summary = "Turn the connector off, on for the pilot, or on for everyone")
    @PreAuthorize(CHANGE)
    @PutMapping(value = "/mode", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<ConnectorAccessService.AdminSettings> changeMode(@Valid @RequestBody ConnectorModeRequest body) {
        return ResponseEntity.ok(access.changeMode(body.mode()));
    }

    @Operation(summary = "Add an account to the pilot")
    @PreAuthorize(CHANGE)
    @PostMapping(value = "/pilot-users", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<ConnectorAccessService.AdminSettings> addPilotUser(@Valid @RequestBody ConnectorPilotUserRequest body) {
        return ResponseEntity.ok(access.addPilotUser(body.email()));
    }

    @Operation(summary = "Remove an account from the pilot")
    @PreAuthorize(CHANGE)
    @DeleteMapping("/pilot-users/{userId}")
    public ResponseEntity<ConnectorAccessService.AdminSettings> removePilotUser(@PathVariable @Positive Long userId) {
        return ResponseEntity.ok(access.removePilotUser(userId));
    }

    @Operation(summary = "Fixed app clients made by an admin")
    @PreAuthorize(READ)
    @GetMapping("/clients")
    public ResponseEntity<List<ConnectorClientAdminService.ClientView>> clients() {
        return ResponseEntity.ok(clientAdmin.list());
    }

    @Operation(summary = "Make a fixed app client; the secret is shown once")
    @PreAuthorize(CHANGE)
    @PostMapping(value = "/clients", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<ConnectorClientAdminService.CreatedClient> createClient(@Valid @RequestBody ConnectorClientRequest body) {
        return ResponseEntity.status(HttpStatus.CREATED).body(clientAdmin.create(body.name(), body.redirectUris()));
    }

    @Operation(summary = "Turn off a fixed app client")
    @PreAuthorize(CHANGE)
    @PostMapping("/clients/{id}/disable")
    public ResponseEntity<ConnectorClientAdminService.ClientView> disableClient(@PathVariable @Positive Long id) {
        return ResponseEntity.ok(clientAdmin.disable(id));
    }
}
