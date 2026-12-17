package com.visionmapping.entity.enums;

/**
 * V66 (D-66-5) and V68 (D-68-3): the five stages shown over the stored partner
 * statuses. Stage history shows and counts a status change only when it moves
 * the partner to another stage.
 */
public enum PartnerStage {
    IDENTIFIED,
    CONTACTED,
    IN_TALKS,
    AGREED,
    DECLINED;

    public static PartnerStage of(PartnerStatus status) {
        return switch (status) {
            case TO_CONTACT -> IDENTIFIED;
            case CONTACTED -> CONTACTED;
            case IN_TALKS, WAITING -> IN_TALKS;
            case DECLINED -> DECLINED;
            case AGREED, ACTIVE, COMPLETED -> AGREED;
        };
    }
}
