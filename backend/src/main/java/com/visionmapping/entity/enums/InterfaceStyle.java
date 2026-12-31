package com.visionmapping.entity.enums;

/**
 * FR-48.1: the interface style — the shape and weight of the app's surfaces and
 * chrome, independent of its colours.
 *
 * <p>This is a separate dimension from mode, accent, background tone, and font,
 * and it composes with all of them: a style says how large the corners are, how
 * diffuse the shadows are, and which navigation chrome renders, never what
 * colour anything is. That separation is what keeps the count of hand-validated
 * colour combinations unchanged — a style adds no new hues to check.
 *
 * <p>BR-14 still holds: neither style touches the status or priority palettes.
 */
public enum InterfaceStyle {
    /**
     * The Fluent 2 treatment the app shipped with — 4px corners, thin neutral
     * strokes, tight shadows, a breadcrumb header. The default until BRD 26
     * (V93); accounts that held it then keep it (Q-26-1).
     */
    CLASSIC,

    /**
     * The calm flagship and the only default since BRD 26 (D-26-7): 12px cards,
     * soft shadows, pill navigation and a greeting header.
     */
    MODERN,

    /**
     * Frosted translucent panels: backdrop-blurred glass surfaces with a
     * specular top edge, capsule-leaning corners, deep floating shadows.
     * Suppressed by high contrast in the frontend — translucency is the one
     * shape treatment that can cost legibility.
     */
    LIQUID_GLASS,

    /**
     * BRD 41 (D-41-1): dense and status-first, for tracking a lot of work.
     * Elevation by surface contrast (sunken columns, raised cards), status
     * lozenges, monospace record codes and one reserved accent. Opt-in only;
     * no account is moved to it.
     */
    TRACKER,

    /**
     * BRD 102.2: navy and electric blue, a dark current page and a banner on
     * Today. Opt-in only; no account is moved to it.
     */
    ORBIT,

    /**
     * BRD 102.3: "Liquid Glass — Premium": translucent cards over a soft gradient,
     * a floating sidebar and Sapphire Blue. Opt-in only; no account is moved to it.
     */
    LIQUID_GLASS_PREMIUM,

    /**
     * BRD V146: frosted panels over a drawn landscape, with settings of its own
     * ({@code SerenitySettings}). Opt-in only; no account is moved to it.
     */
    SERENITY
}
