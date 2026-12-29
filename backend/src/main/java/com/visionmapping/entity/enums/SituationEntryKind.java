package com.visionmapping.entity.enums;

/** V134 (FR-134-02, FR-134-03): the rows of My situation, and the part each belongs to. */
public enum SituationEntryKind {
    EARLIER_ROLE(SituationPart.WORK),
    EDUCATION(SituationPart.BACKGROUND),
    CERTIFICATE(SituationPart.BACKGROUND),
    LANGUAGE(SituationPart.BACKGROUND),
    SKILL(SituationPart.SKILLS),
    PERSON(SituationPart.RESOURCES);

    private final SituationPart part;

    SituationEntryKind(SituationPart part) {
        this.part = part;
    }

    public SituationPart part() {
        return part;
    }
}
