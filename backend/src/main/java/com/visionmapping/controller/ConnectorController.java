package com.visionmapping.controller;

import com.visionmapping.dto.request.ConnectorApproveRequest;
import com.visionmapping.service.connector.ConnectedAppsService;
import com.visionmapping.service.connector.OAuthServerService;
import com.visionmapping.service.connector.mcp.ConnectorUndoService;
import com.visionmapping.web.ApiPaths;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * V72 (FR-72-04, FR-72-07, FR-72-20): the signed-in user's side of Sign in
 * with VMS: the consent page's request, Allow and Cancel, and Account →
 * Connected apps.
 */
@RestController
@RequestMapping(value = ApiPaths.V1 + "/connector", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@Tag(name = "Connected apps", description = "Connect Claude to your plan, and see or end connections")
public class ConnectorController {

    private final OAuthServerService oauth;
    private final ConnectedAppsService connectedApps;
    private final ConnectorUndoService undo;

    /** Where the browser goes next. */
    public record RedirectResponse(String redirectUrl) {
    }

    @Operation(summary = "Your connected apps, the address to paste in Claude, and recent changes made through them")
    @GetMapping("/status")
    public ResponseEntity<ConnectedAppsService.Status> status() {
        return ResponseEntity.ok(connectedApps.status());
    }

    @Operation(summary = "What an app asks to do, for the consent page")
    @GetMapping("/requests/{key}")
    public ResponseEntity<OAuthServerService.ConsentRequest> request(@PathVariable @NotBlank @Size(max = 100) String key) {
        return ResponseEntity.ok(oauth.describe(key));
    }

    @Operation(summary = "Allow the app")
    @PostMapping(value = "/requests/{key}/approve", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<RedirectResponse> approve(@PathVariable @NotBlank @Size(max = 100) String key,
                                                    @Valid @RequestBody ConnectorApproveRequest body) {
        return ResponseEntity.ok(new RedirectResponse(oauth.approve(key, body.scopes()).toString()));
    }

    @Operation(summary = "Cancel: the app is not connected")
    @PostMapping("/requests/{key}/deny")
    public ResponseEntity<RedirectResponse> deny(@PathVariable @NotBlank @Size(max = 100) String key) {
        return ResponseEntity.ok(new RedirectResponse(oauth.deny(key).toString()));
    }

    @Operation(summary = "Undo a change made through a connected app in the last 7 days (a saved timeline as a whole)")
    @PostMapping("/changes/{id}/undo")
    public ResponseEntity<ConnectorUndoService.Undone> undo(@PathVariable @Positive Long id) {
        return ResponseEntity.ok(undo.undo(id));
    }

    /** V73 (FR-73-27): the app keeps its other permissions. */
    @Operation(summary = "Stop sharing private reflections with an app")
    @DeleteMapping("/grants/{id}/reflections")
    public ResponseEntity<ConnectedAppsService.ConnectedApp> stopReflections(@PathVariable @Positive Long id) {
        return ResponseEntity.ok(connectedApps.stopReflections(id));
    }

    /** V74 (FR-74-27): the app keeps its other permissions. */
    @Operation(summary = "Stop an app making share links")
    @DeleteMapping("/grants/{id}/sharing")
    public ResponseEntity<ConnectedAppsService.ConnectedApp> stopSharing(@PathVariable @Positive Long id) {
        return ResponseEntity.ok(connectedApps.stopSharing(id));
    }

    /** V74 (FR-74-50): the app keeps the other reflections. */
    @Operation(summary = "Stop sharing the criticism log with an app")
    @DeleteMapping("/grants/{id}/criticism")
    public ResponseEntity<ConnectedAppsService.ConnectedApp> stopCriticism(@PathVariable @Positive Long id) {
        return ResponseEntity.ok(connectedApps.stopCriticism(id));
    }

    /** V150 (FR-150-03). */
    @Operation(summary = "Stop sharing My situation and money with an app")
    @DeleteMapping("/grants/{id}/situation")
    public ResponseEntity<ConnectedAppsService.ConnectedApp> stopSituation(@PathVariable @Positive Long id) {
        return ResponseEntity.ok(connectedApps.stopSituation(id));
    }

    /** V73 (FR-73-32): what Claude can reach, for the help page. */
    @Operation(summary = "What a connected Claude can reach")
    @GetMapping("/coverage")
    public ResponseEntity<ConnectedAppsService.Coverage> coverage() {
        return ResponseEntity.ok(connectedApps.coverage());
    }

    @Operation(summary = "Disconnect an app")
    @DeleteMapping("/grants/{id}")
    public ResponseEntity<Void> disconnect(@PathVariable @Positive Long id) {
        oauth.disconnect(id);
        return ResponseEntity.noContent().build();
    }
}
