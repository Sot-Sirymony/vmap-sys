package com.visionmapping.entity.enums;

import java.util.Optional;

/** V109 (FR-109-20): the choices of the "Help" filter of People: a state of the help, or no open obstacle at all. */
public enum HelpFilter {
    TO_ASK,
    ASKED,
    HELPING,
    DONE,
    NOT_LINKED;

    /** The help status to look for; empty for {@link #NOT_LINKED}. */
    public Optional<HelpStatus> status() {
        return this == NOT_LINKED ? Optional.empty() : Optional.of(HelpStatus.valueOf(name()));
    }
}
