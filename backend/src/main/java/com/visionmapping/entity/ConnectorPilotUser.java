package com.visionmapping.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** V72 (Q-72-04): an account an admin lets use the connector while it is in pilot. */
@Getter
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "connector_pilot_users")
public class ConnectorPilotUser extends BaseAuditableEntity {

    @Id
    @Column(name = "user_id")
    private Long userId;

    @Column(name = "added_by")
    private Long addedBy;
}
