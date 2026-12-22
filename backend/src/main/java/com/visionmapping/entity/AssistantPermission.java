package com.visionmapping.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * V83 (D-83-5, FR-83-15): what the in-app assistant may do for one person, as
 * the same scope names Connected apps use. Separate from any connected app.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "assistant_permissions")
public class AssistantPermission extends BaseAuditableEntity {

    @Id
    @Column(name = "user_id")
    private Long userId;

    /** Space-separated scope names, such as "plan.read plan.write". */
    @Column(nullable = false, length = 200)
    private String scopes;
}
