package com.visionmapping.service.emailsignin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.ExternalIdentity;
import com.visionmapping.entity.enums.IdentityProvider;
import com.visionmapping.repository.AppUserRepository;
import com.visionmapping.repository.ExternalIdentityRepository;
import com.visionmapping.security.audit.SecurityEventService;
import com.visionmapping.security.audit.SecurityEventType;
import com.visionmapping.security.audit.SecurityOutcome;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;
import org.junit.jupiter.api.Test;

/** V93 (FR-93-33, FR-93-34, FR-93-35): when an address counts as proven, and when the owner is asked. */
class AddressProofServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-23T08:00:00Z");

    private final AppUserRepository users = mock(AppUserRepository.class);
    private final ExternalIdentityRepository identities = mock(ExternalIdentityRepository.class);
    private final SecurityEventService events = mock(SecurityEventService.class);
    private final AddressProofService service = new AddressProofService(users, identities, events, Clock.fixed(NOW, ZoneOffset.UTC));

    private static AppUser user() {
        AppUser user = AppUser.builder().id(4L).email("Owner@Example.com").fullName("Owner").build();
        user.setPasswordSet(true);
        return user;
    }

    @Test
    void theFirstProofIsKeptAndLoggedOnce() {
        AppUser user = user();
        assertThat(service.proven(user, AddressProofService.Proof.PASSWORD_RESET)).isTrue();
        assertThat(user.getEmailProvenAt()).isEqualTo(NOW);
        assertThat(service.proven(user, AddressProofService.Proof.INVITATION)).isFalse();
        verify(users).save(user);
        verify(events).recordFor(4L, SecurityEventType.EMAIL_ADDRESS_PROVEN, SecurityOutcome.SUCCESS, "password reset");
    }

    @Test
    void theOwnersAnswerIsInTheLogLine() {
        service.proven(user(), AddressProofService.Proof.EMAIL_SIGN_IN, "owner kept the password");
        verify(events).recordFor(4L, SecurityEventType.EMAIL_ADDRESS_PROVEN, SecurityOutcome.SUCCESS,
                "email sign-in; owner kept the password");
    }

    @Test
    void googleProvesTheAddressOnlyWhenItIsTheSameAddress() {
        AppUser same = user();
        when(identities.findByUser_IdAndProvider(4L, IdentityProvider.GOOGLE))
                .thenReturn(Optional.of(ExternalIdentity.builder().lastEmail("owner@example.com").build()));
        assertThat(service.provenByGoogle(same)).isTrue();
        assertThat(service.provenByGoogle(same)).as("already proven").isFalse();

        AppUser other = user();
        when(identities.findByUser_IdAndProvider(4L, IdentityProvider.GOOGLE))
                .thenReturn(Optional.of(ExternalIdentity.builder().lastEmail("someone.else@gmail.com").build()));
        assertThat(service.provenByGoogle(other)).isFalse();
        when(identities.findByUser_IdAndProvider(4L, IdentityProvider.GOOGLE)).thenReturn(Optional.empty());
        assertThat(service.provenByGoogle(other)).isFalse();
        assertThat(other.getEmailProvenAt()).isNull();
    }

    @Test
    void theOwnerIsAskedOnlyForAnUnprovenAddressWithAPasswordAndNoApp() {
        AppUser user = user();
        assertThat(service.ownerQuestionNeeded(user, false)).isTrue();
        assertThat(service.ownerQuestionNeeded(user, true)).as("FR-93-37: an app is never weakened").isFalse();
        user.setPasswordSet(false);
        assertThat(service.ownerQuestionNeeded(user, false)).as("no password to ask about").isFalse();
        user.setPasswordSet(true);
        user.setEmailProvenAt(NOW);
        assertThat(service.ownerQuestionNeeded(user, false)).isFalse();
        verify(users, never()).save(any());
    }
}
