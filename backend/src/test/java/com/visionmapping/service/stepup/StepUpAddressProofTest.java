package com.visionmapping.service.stepup;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.AuthSession;
import com.visionmapping.entity.StepUpChallenge;
import com.visionmapping.entity.enums.UserRole;
import com.visionmapping.entity.enums.UserStatus;
import com.visionmapping.repository.AuthSessionRepository;
import com.visionmapping.repository.StepUpChallengeRepository;
import com.visionmapping.security.AppUserPrincipal;
import com.visionmapping.security.PermissionService;
import com.visionmapping.security.audit.SecurityEventService;
import com.visionmapping.service.emailsignin.AddressProofService;
import com.visionmapping.service.mail.StepUpMailer;
import com.visionmapping.service.mail.StepUpMailer.Delivery;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.service.support.RequestRateLimiter;
import com.visionmapping.service.twofactor.AuthenticatorCodeCheck;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

/** V93 (FR-93-33): an emailed "Verify it's you" code to the account's own address proves the address. */
class StepUpAddressProofTest {

    private static final Instant NOW = Instant.parse("2026-12-23T08:00:00Z");
    private static final Long SESSION_ID = 7L;

    private final StepUpChallengeRepository repository = mock(StepUpChallengeRepository.class);
    private final AuthSessionRepository sessions = mock(AuthSessionRepository.class);
    private final StepUpMailer mailer = mock(StepUpMailer.class);
    private final EntityLookup lookup = mock(EntityLookup.class);
    private final AddressProofService addressProof = mock(AddressProofService.class);
    private final AppUser user = AppUser.builder().id(1L).email("me@example.com").fullName("Me")
            .role(UserRole.USER).status(UserStatus.ACTIVE).build();
    private final AuthSession session = AuthSession.builder().id(SESSION_ID).user(user).expiresAt(NOW.plus(Duration.ofDays(1))).build();
    private final StepUpService service = new StepUpService(repository, sessions, mailer, mock(SecurityEventService.class),
            mock(RequestRateLimiter.class), lookup, Clock.fixed(NOW, ZoneOffset.UTC), true, "secret",
            mock(AuthenticatorCodeCheck.class), PermissionService.withBuiltInRoles(), addressProof);

    @BeforeEach
    void signedIn() {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(new AppUserPrincipal(user, SESSION_ID), null, List.of()));
        when(lookup.currentUser()).thenReturn(user);
        when(sessions.findById(SESSION_ID)).thenReturn(Optional.of(session));
    }

    @AfterEach
    void signedOut() {
        SecurityContextHolder.clearContext();
    }

    private StepUpChallenge challenge(String target) {
        StepUpChallenge challenge = StepUpChallenge.builder().id(3L).user(user).session(session)
                .action(StepUpAction.CHANGE_PASSWORD).codeHash(StepUpCodes.hash("123456", "secret"))
                .targetHash(target).expiresAt(NOW.plusSeconds(300)).createdAt(NOW).build();
        when(repository.findByIdAndUser_IdAndSession_Id(3L, 1L, SESSION_ID)).thenReturn(Optional.of(challenge));
        return challenge;
    }

    @Test
    void aCodeEmailedToTheAccountAddressProvesIt() {
        when(mailer.delivery()).thenReturn(Delivery.EMAIL);
        challenge(null);
        assertThat(service.verify(3L, "123456").verified()).isTrue();
        verify(addressProof).proven(user, AddressProofService.Proof.VERIFY_CODE);
    }

    @Test
    void aCodeSentElsewhereOrOnlyWrittenToTheLogProvesNothing() {
        when(mailer.delivery()).thenReturn(Delivery.EMAIL);
        challenge(StepUpCodes.targetHash("reminders@example.com"));
        service.verify(3L, "123456");
        when(mailer.delivery()).thenReturn(Delivery.LOG);
        challenge(null);
        service.verify(3L, "123456");
        verify(addressProof, never()).proven(any(), any());
    }
}
