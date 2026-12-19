package com.visionmapping.entity.enums;

/** V72 (FR-72-09, Q-72-04): who may use the Claude connector. */
public enum ConnectorMode {
    /** Nobody; existing connections stop working. */
    OFF,
    /** Only the accounts an admin added to the pilot. */
    PILOT,
    /** Every active account. */
    ALL
}
