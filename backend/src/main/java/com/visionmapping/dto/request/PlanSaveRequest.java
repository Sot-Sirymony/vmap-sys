package com.visionmapping.dto.request;

import com.visionmapping.util.Copies;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;
import org.jspecify.annotations.Nullable;

/**
 * V76 (FR-76-50, D-76-8): what the participant chose to keep before Add plan.
 * acceptedItems names each SHOULD item kept as it is. acceptedShould (V31,
 * D-31-4) names whole rules and means every item of them; it is read for one
 * more release.
 */
public record PlanSaveRequest(
        @Size(max = 8) List<@NotNull @Pattern(regexp = "^R-0[1-8]$") String> acceptedShould,
        @Size(max = 1000) List<@NotNull @Valid AcceptedItem> acceptedItems) {

    /** One kept item: the rule, the kind of problem and the draft key it is about (empty for the whole draft). */
    public record AcceptedItem(
            @NotNull @Pattern(regexp = "^R-0[1-8]$") String rule,
            @NotNull @Size(max = 40) String kind,
            @Nullable @Size(max = 40) String itemKey) {
    }

    /** What was accepted, ready to look up. */
    public record Consent(Set<String> rules, Set<AcceptedItem> items) {
        public static final Consent NONE = new Consent(Set.of(), Set.of());

        public Consent {
            rules = Copies.set(rules);
            items = Copies.set(items);
        }

        public boolean covers(String rule, String kind, @Nullable String itemKey) {
            return rules.contains(rule) || items.contains(item(rule, kind, itemKey));
        }
    }

    public PlanSaveRequest {
        acceptedShould = Copies.list(acceptedShould);
        acceptedItems = Copies.list(acceptedItems);
    }

    /** The consent in an optional body; none when there is no body. */
    public static Consent consentOf(@Nullable PlanSaveRequest request) {
        if (request == null) {
            return Consent.NONE;
        }
        return new Consent(Set.copyOf(Optional.ofNullable(request.acceptedShould()).orElse(List.of())),
                Optional.ofNullable(request.acceptedItems()).orElse(List.of()).stream()
                        .map(kept -> item(kept.rule(), kept.kind(), kept.itemKey())).collect(Collectors.toSet()));
    }

    private static AcceptedItem item(String rule, String kind, @Nullable String itemKey) {
        return new AcceptedItem(rule, kind, itemKey == null || itemKey.isBlank() ? null : itemKey);
    }
}
