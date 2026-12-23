package com.visionmapping.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import java.util.LinkedHashMap;
import java.util.Map;
import org.jspecify.annotations.Nullable;

/**
 * V92 (FR-92-20 to FR-92-24): one block of about 100 key presses, as about 20
 * summary numbers made in the page. There is no field for a letter, a key
 * name, the order of keys, a mouse position or what was clicked, so none can
 * be sent. Times are milliseconds; rates are shares of the key presses.
 *
 * @param script KHMER or OTHER, so each script has its own profile (FR-92-24)
 * @param typing the typing numbers (FR-92-20)
 * @param mouse  the mouse numbers, when the mouse moved enough (FR-92-21)
 */
public record BehaviourBlockRequest(
        @NotNull @Pattern(regexp = "KHMER|OTHER") String script,
        @NotNull @Valid Typing typing,
        @Nullable @Valid Mouse mouse) {

    /** FR-92-20: how long keys are held, the time between keys, pauses and Backspace. */
    public record Typing(
            @Min(50) @Max(400) int keys,
            @DecimalMin("0") @DecimalMax("5000") double holdMean,
            @DecimalMin("0") @DecimalMax("5000") double holdSd,
            @DecimalMin("0") @DecimalMax("5000") double holdMedian,
            @DecimalMin("0") @DecimalMax("5000") double flightMean,
            @DecimalMin("0") @DecimalMax("5000") double flightSd,
            @DecimalMin("0") @DecimalMax("5000") double flightP10,
            @DecimalMin("0") @DecimalMax("5000") double flightMedian,
            @DecimalMin("0") @DecimalMax("5000") double flightP90,
            @DecimalMin("0") @DecimalMax("1") double pauseRate,
            @DecimalMin("0") @DecimalMax("1") double backspaceRate) {
    }

    /** FR-92-21: speed, smoothness, the pause before a click and the length of a click. Never a position. */
    public record Mouse(
            @Min(0) @Max(100_000) int moves,
            @DecimalMin("0") @DecimalMax("100") double speedMean,
            @DecimalMin("0") @DecimalMax("100") double speedSd,
            @DecimalMin("0") @DecimalMax("1") double straightness,
            @Min(0) @Max(10_000) int clicks,
            @DecimalMin("0") @DecimalMax("5000") double clickHoldMean,
            @DecimalMin("0") @DecimalMax("60000") double prePauseMean) {
    }

    /** The numbers by name, as BehaviourNumbers keeps them; mouse numbers only when the mouse moved and clicked. */
    public Map<String, Double> numbers() {
        Map<String, Double> numbers = new LinkedHashMap<>();
        numbers.put("holdMean", typing.holdMean());
        numbers.put("holdSd", typing.holdSd());
        numbers.put("holdMedian", typing.holdMedian());
        numbers.put("flightMean", typing.flightMean());
        numbers.put("flightSd", typing.flightSd());
        numbers.put("flightP10", typing.flightP10());
        numbers.put("flightMedian", typing.flightMedian());
        numbers.put("flightP90", typing.flightP90());
        numbers.put("pauseRate", typing.pauseRate());
        numbers.put("backspaceRate", typing.backspaceRate());
        if (mouse != null && mouse.moves() > 0) {
            numbers.put("speedMean", mouse.speedMean());
            numbers.put("speedSd", mouse.speedSd());
            numbers.put("straightness", mouse.straightness());
            if (mouse.clicks() > 0) {
                numbers.put("clickHoldMean", mouse.clickHoldMean());
                numbers.put("prePauseMean", mouse.prePauseMean());
            }
        }
        return numbers;
    }
}
