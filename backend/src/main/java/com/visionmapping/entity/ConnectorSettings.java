package com.visionmapping.entity;

import com.visionmapping.entity.enums.ConnectorMode;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** V72 (FR-72-09, Q-72-04): who may use the Claude connector. One row. See V155__claude_connector.sql. */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "connector_settings")
public class ConnectorSettings extends BaseAuditableEntity {

    public static final long SINGLE_ROW_ID = 1L;

    @Id
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(name = "mode", nullable = false, length = 10)
    private ConnectorMode mode;

    @Column(name = "updated_by")
    private Long updatedBy;
}
