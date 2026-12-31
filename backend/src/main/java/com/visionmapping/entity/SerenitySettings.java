package com.visionmapping.entity;

import com.visionmapping.entity.enums.SerenityAccent;
import com.visionmapping.entity.enums.SerenityIntensity;
import com.visionmapping.entity.enums.SerenityLighting;
import com.visionmapping.entity.enums.SerenityScene;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/**
 * BRD V146: the settings of the Serenity theme, kept together in one column of
 * the account and sent as one part of the appearance. The part is optional; when
 * it is sent, it is complete, so a stored value never mixes two saves.
 */
public record SerenitySettings(
        @NotNull SerenityScene scene,
        @NotNull SerenityLighting lighting,
        @NotNull SerenityAccent accent,
        /* Percent; a higher number shows more of the landscape. */
        @NotNull @Min(0) @Max(65) Integer glassTransparency,
        @NotNull @Min(0) @Max(65) Integer sidebarTransparency,
        /* Pixels. */
        @NotNull @Min(0) @Max(40) Integer blur,
        /* Percent; 100 is the picture as drawn. */
        @NotNull @Min(70) @Max(120) Integer brightness,
        @NotNull @Min(50) @Max(130) Integer saturation,
        @NotNull Boolean animationsEnabled,
        @NotNull SerenityIntensity animationIntensity,
        /* Apart from solidSurfaces, which belongs to Liquid Glass — Premium. */
        @NotNull Boolean reducedTransparency
) {
}
