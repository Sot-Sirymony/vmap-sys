package com.visionmapping.entity;

import com.visionmapping.entity.enums.SituationPart;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Arrays;
import java.util.EnumSet;
import java.util.Set;
import java.util.stream.Collectors;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.jspecify.annotations.Nullable;

/** V134 (FR-134-01): what a person has today, used for all their dreams. Private to its owner (BR-134-1). */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "current_situations")
public class CurrentSituation extends BaseAuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private AppUser user;

    @Column(name = "role_title", length = 200)
    private String roleTitle;

    @Column(length = 200)
    private String organisation;

    @Column(name = "role_since")
    private LocalDate roleSince;

    @Column(length = 3000)
    private String duties;

    @Column(length = 3000)
    private String background;

    @Column(length = 2000)
    private String tools;

    @Column(length = 2000)
    private String limits;

    /** FR-134-05: the parts never sent to AI, as a comma list; use {@link #isNoAi}. */
    @Column(name = "no_ai_parts", length = 60)
    private String noAiParts;

    /** FR-134-35: the parts a coach never sees, as a comma list; use {@link #isPrivate}. */
    @Column(name = "private_parts", length = 60)
    private String privateParts;

    /** FR-134-07: when the person last saved a part or said it is still right. */
    @Column(name = "checked_at")
    private Instant checkedAt;

    public boolean isNoAi(SituationPart part) {
        return parts(noAiParts).contains(part);
    }

    public boolean isPrivate(SituationPart part) {
        return parts(privateParts).contains(part);
    }

    public void mark(SituationPart part, boolean noAi, boolean keepPrivate) {
        noAiParts = with(noAiParts, part, noAi);
        privateParts = with(privateParts, part, keepPrivate);
    }

    private static Set<SituationPart> parts(@Nullable String list) {
        if (list == null || list.isBlank()) {
            return EnumSet.noneOf(SituationPart.class);
        }
        return Arrays.stream(list.split(",")).map(SituationPart::valueOf)
                .collect(Collectors.toCollection(() -> EnumSet.noneOf(SituationPart.class)));
    }

    private static String with(@Nullable String list, SituationPart part, boolean on) {
        Set<SituationPart> parts = parts(list);
        if (on) {
            parts.add(part);
        } else {
            parts.remove(part);
        }
        return parts.stream().map(Enum::name).collect(Collectors.joining(","));
    }
}
