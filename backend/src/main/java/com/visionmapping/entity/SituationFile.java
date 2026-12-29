package com.visionmapping.entity;

import com.visionmapping.entity.enums.SituationFileKind;
import com.visionmapping.entity.enums.SituationFileType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** V134 (FR-134-10): a kept resume or cover letter, without its content ({@link SituationFileContent}). */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "situation_files")
public class SituationFile extends BaseAuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private AppUser user;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private SituationFileKind kind;

    @Column(name = "file_name", nullable = false, length = 160)
    private String fileName;

    @Enumerated(EnumType.STRING)
    @Column(name = "file_type", nullable = false, length = 10)
    private SituationFileType type;

    @Column(name = "size_bytes", nullable = false)
    private long sizeBytes;

    /** False for the one version that is kept from before. */
    @Column(name = "is_latest", nullable = false)
    private boolean latest;
}
