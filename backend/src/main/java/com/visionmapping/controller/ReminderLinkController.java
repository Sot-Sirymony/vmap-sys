package com.visionmapping.controller;

import com.visionmapping.dto.response.ReminderLinkResponse;
import com.visionmapping.entity.enums.ReminderChoice;
import com.visionmapping.service.reminder.ReminderLinkService;
import com.visionmapping.util.ClientIp;
import com.visionmapping.web.ApiPaths;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.constraints.Size;
import java.net.URI;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * V87 (FR-87-10 to FR-87-15, NFR-87-01 to NFR-87-03): the links in a reminder,
 * used without signing in. The 256-bit token is the key. A GET never changes
 * anything. Answers are not cached, not indexed and send no address on.
 */
@RestController
@RequestMapping(value = ApiPaths.V1 + "/public/reminder-links", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@Tag(name = "Reminder links", description = "Done, Move to tomorrow and Turn off from a reminder, without signing in")
public class ReminderLinkController {

    private final ReminderLinkService links;

    @Operation(summary = "See what a reminder's link does")
    @GetMapping("/{token}")
    public ResponseEntity<ReminderLinkResponse> view(@PathVariable @Size(max = 100) String token, HttpServletRequest http) {
        return safe(HttpStatus.OK).body(links.view(token, ClientIp.of(http)));
    }

    @Operation(summary = "Do what a reminder's link offers, once")
    @PostMapping("/{token}")
    public ResponseEntity<ReminderLinkResponse> press(@PathVariable @Size(max = 100) String token,
            @RequestParam(defaultValue = "ALL") ReminderChoice choice,
            @RequestParam(defaultValue = "false") boolean nextMonday, HttpServletRequest http) {
        return safe(HttpStatus.OK).body(links.press(token, choice, ClientIp.of(http), nextMonday));
    }

    @Operation(summary = "Undo it, for at most ten minutes")
    @PostMapping("/{token}/undo")
    public ResponseEntity<ReminderLinkResponse> undo(@PathVariable @Size(max = 100) String token, HttpServletRequest http) {
        return safe(HttpStatus.OK).body(links.undo(token, ClientIp.of(http)));
    }

    /** RFC 8058: a mail program posts here when the person presses its own unsubscribe button. */
    @Operation(summary = "Turn reminders off from the mail program's unsubscribe button")
    @PostMapping("/{token}/unsubscribe")
    public ResponseEntity<Void> unsubscribe(@PathVariable @Size(max = 100) String token, HttpServletRequest http) {
        links.unsubscribe(token, ClientIp.of(http));
        return safe(HttpStatus.NO_CONTENT).build();
    }

    /** Opened in a browser instead, the same address leads to the page with the confirming button. */
    @Operation(summary = "Go to the page that turns reminders off")
    @GetMapping("/{token}/unsubscribe")
    public ResponseEntity<Void> unsubscribePage(@PathVariable @Size(max = 100) String token) {
        return safe(HttpStatus.SEE_OTHER).location(URI.create(links.page(token))).build();
    }

    private static ResponseEntity.BodyBuilder safe(HttpStatus status) {
        return ResponseEntity.status(status)
                .header(PublicReportController.ROBOTS, PublicReportController.NO_INDEX)
                .header(PublicReportController.REFERRER_POLICY, PublicReportController.NO_REFERRER)
                .cacheControl(CacheControl.noStore());
    }
}
