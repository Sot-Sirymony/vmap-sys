package com.visionmapping.controller;

import com.visionmapping.dto.response.EmailSignInTestResponse;
import com.visionmapping.security.Authorities;
import com.visionmapping.service.emailsignin.EmailSignInAdminService;
import com.visionmapping.web.ApiPaths;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** V93 (FR-93-07): the Admin checks that this server can send email before turning email sign-in on. */
@RestController
@RequestMapping(value = ApiPaths.V1 + "/admin/security-access", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@Tag(name = "Admin: security access", description = "Which sign-in methods are on, and two-step sign-in for everyone")
public class EmailSignInAdminController {

    private final EmailSignInAdminService adminService;

    @Operation(summary = "Send me a test email (email sign-in)")
    @PostMapping("/test-email")
    @PreAuthorize("hasAuthority('" + Authorities.MANAGE_ROLES + "')")
    public ResponseEntity<EmailSignInTestResponse> testEmail() {
        return ResponseEntity.ok(adminService.sendTestEmail());
    }
}
