package com.visionmapping.service.emailsignin;

import com.visionmapping.dto.response.EmailSignInTestResponse;
import com.visionmapping.entity.AppUser;
import com.visionmapping.security.Permission;
import com.visionmapping.security.PermissionService;
import com.visionmapping.service.stepup.StepUpCodes;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.service.support.RequestRateLimiter;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.mail.MailException;
import org.springframework.stereotype.Service;

/** V93 (FR-93-07): "Send me a test email" on the Email sign-in card. Admins only (FR-93-10). */
@Slf4j
@Service
@RequiredArgsConstructor
public class EmailSignInAdminService {

    private final EntityLookup lookup;
    private final PermissionService permissions;
    private final RequestRateLimiter rateLimiter;
    private final EmailSignInMailer mailer;

    /** Sends a test email to the Admin's own address. */
    public EmailSignInTestResponse sendTestEmail() {
        AppUser actor = permissions.require(lookup.currentUser(), Permission.MANAGE_ROLES,
                "Only an admin can send a test email.");
        rateLimiter.check(RequestRateLimiter.Action.USER_ADMIN, String.valueOf(actor.getId()));
        String sentTo = StepUpCodes.mask(actor.getEmail());
        if (!mailer.available()) {
            return new EmailSignInTestResponse(false, sentTo, EmailSignInTestResponse.NO_MAIL_SERVER);
        }
        try {
            mailer.sendTest(actor.getEmail(), "km".equals(actor.getLanguage()));
            return new EmailSignInTestResponse(true, sentTo, "");
        } catch (MailException exception) {
            log.error("The test email for email sign-in was not taken by the mail server", exception);
            return new EmailSignInTestResponse(false, sentTo, EmailSignInTestResponse.MAIL_FAILED);
        }
    }
}
