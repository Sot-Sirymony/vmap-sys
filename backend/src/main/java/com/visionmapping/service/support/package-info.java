/**
 * Helpers shared by the services: lookups, progress roll-up, archive cascade, rate limits.
 *
 * <p>Parameters, return values and fields are non-null unless marked
 * {@code @Nullable} (JSpecify since V75; BRD 13 EJ-FR-19, Effective Java Item 49). Tools such as
 * the IDE and SonarQube use this to find a null passed where it is not allowed.
 */
@NullMarked
package com.visionmapping.service.support;

import org.jspecify.annotations.NullMarked;
