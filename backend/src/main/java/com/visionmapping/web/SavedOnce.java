package com.visionmapping.web;

import com.visionmapping.entity.enums.SavedKind;
import java.lang.annotation.Documented;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * V118 (FR-118-02): a create that reads the optional header {@code Idempotency-Key}. The same number from the same
 * person makes one record; see {@code SavedOnceAspect}. Without the header nothing changes.
 */
@Documented
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
public @interface SavedOnce {

    SavedKind value();
}
