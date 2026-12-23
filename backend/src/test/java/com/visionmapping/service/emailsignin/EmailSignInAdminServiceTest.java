package com.visionmapping.service.emailsignin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.visionmapping.dto.response.EmailSignInTestResponse;
import com.visionmapping.entity.AppUser;
import com.visionmapping.security.PermissionService;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.service.support.RequestRateLimiter;
import org.junit.jupiter.api.Test;
import org.springframework.mail.MailSendException;
import org.springframework.security.access.AccessDeniedException;

/** V93 (FR-93-07, FR-93-10): "Send me a test email". */
class EmailSignInAdminServiceTest {

    private final EntityLookup lookup = mock(EntityLookup.class);
    private final RequestRateLimiter rateLimiter = mock(RequestRateLimiter.class);
    private final EmailSignInMailer mailer = mock(EmailSignInMailer.class);
    private final EmailSignInAdminService service = new EmailSignInAdminService(lookup, PermissionService.withBuiltInRoles(),
            rateLimiter, mailer);
    private final AppUser admin = AppUser.builder().id(1L).role("ADMIN").email("sok.admin@example.com").language("km").build();

    @Test
    void sendsToTheAdminsOwnAddressInTheirLanguage() {
        when(lookup.currentUser()).thenReturn(admin);
        when(mailer.available()).thenReturn(true);
        EmailSignInTestResponse answer = service.sendTestEmail();
        assertThat(answer.sent()).isTrue();
        assertThat(answer.sentTo()).isEqualTo("s********@e******.com");
        verify(mailer).sendTest("sok.admin@example.com", true);
        verify(rateLimiter).check(RequestRateLimiter.Action.USER_ADMIN, "1");
    }

    @Test
    void saysWhyNothingWasSent() {
        when(lookup.currentUser()).thenReturn(admin);
        when(mailer.available()).thenReturn(false);
        assertThat(service.sendTestEmail().reason()).isEqualTo(EmailSignInTestResponse.NO_MAIL_SERVER);
        verify(mailer, never()).sendTest(anyString(), anyBoolean());

        when(mailer.available()).thenReturn(true);
        doThrow(new MailSendException("refused")).when(mailer).sendTest(anyString(), anyBoolean());
        EmailSignInTestResponse failed = service.sendTestEmail();
        assertThat(failed.sent()).isFalse();
        assertThat(failed.reason()).isEqualTo(EmailSignInTestResponse.MAIL_FAILED);
    }

    @Test
    void onlyAnAdminMaySendIt() {
        when(lookup.currentUser()).thenReturn(AppUser.builder().id(2L).role("COACH").email("c@example.com").build());
        assertThatThrownBy(service::sendTestEmail).isInstanceOf(AccessDeniedException.class);
        verify(mailer, never()).sendTest(anyString(), anyBoolean());
    }
}
