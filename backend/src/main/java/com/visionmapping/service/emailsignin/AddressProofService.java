package com.visionmapping.service.emailsignin;

import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.enums.IdentityProvider;
import com.visionmapping.repository.AppUserRepository;
import com.visionmapping.repository.ExternalIdentityRepository;
import com.visionmapping.security.audit.SecurityEventService;
import com.visionmapping.security.audit.SecurityEventType;
import com.visionmapping.security.audit.SecurityOutcome;
import java.time.Clock;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V93 (FR-93-33, FR-93-34, G-93-3): records when an account's address was
 * first proven. VMS never checked the address at sign-up (L-4), so until it is
 * proven a stranger may have registered someone else's address with a password
 * of their own; the owner's first email sign-in then asks about that password
 * (FR-93-35).
 *
 * <p>Each way of proving the address calls {@link #proven} once; only the first
 * proof is kept.
 */
@Service
@RequiredArgsConstructor
@Transactional
public class AddressProofService {

    /** FR-93-33: the ways an address is proven. */
    public enum Proof {
        EMAIL_SIGN_IN("email sign-in"),
        PASSWORD_RESET("password reset"),
        INVITATION("accepted invitation"),
        VERIFY_CODE("emailed Verify it's you code"),
        GOOGLE("Google with the same address");

        private final String detail;

        Proof(String detail) {
            this.detail = detail;
        }

        public String detail() {
            return detail;
        }
    }

    private final AppUserRepository users;
    private final ExternalIdentityRepository identities;
    private final SecurityEventService securityEvents;
    private final Clock clock;

    /**
     * Records the first proof of the account's address; a later proof changes nothing.
     *
     * @return true when this was the first proof
     */
    public boolean proven(AppUser user, Proof how) {
        return proven(user, how, null);
    }

    /** The same, with a note for the security log (FR-93-37: the owner's answer). */
    public boolean proven(AppUser user, Proof how, @Nullable String note) {
        if (user.getEmailProvenAt() != null) {
            return false;
        }
        user.setEmailProvenAt(clock.instant());
        users.save(user);
        securityEvents.recordFor(user.getId(), SecurityEventType.EMAIL_ADDRESS_PROVEN, SecurityOutcome.SUCCESS,
                note == null ? how.detail() : how.detail() + "; " + note);
        return true;
    }

    /** FR-93-33: a Google sign-in proves the address only when Google's address is the account's address. */
    public boolean provenByGoogle(AppUser user) {
        if (user.getEmailProvenAt() != null) {
            return false;
        }
        boolean sameAddress = identities.findByUser_IdAndProvider(user.getId(), IdentityProvider.GOOGLE)
                .map(identity -> identity.getLastEmail().equalsIgnoreCase(user.getEmail()))
                .orElse(false);
        return sameAddress && proven(user, Proof.GOOGLE);
    }

    /**
     * FR-93-35, FR-93-37: whether the first email sign-in must ask the owner about the password. Never for an
     * account with an authenticator app, which email sign-in cannot weaken, nor for one without a password.
     */
    @Transactional(readOnly = true)
    public boolean ownerQuestionNeeded(AppUser user, boolean authenticatorApp) {
        return user.getEmailProvenAt() == null && user.isPasswordSet() && !authenticatorApp;
    }
}
