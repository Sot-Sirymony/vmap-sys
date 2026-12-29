package com.visionmapping.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** V134 (NFR-134-01): the sealed bytes of one file. Read only for a download, a reading, the export and a new key. */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "situation_file_contents")
public class SituationFileContent {

    @Id
    @Column(name = "file_id")
    private Long fileId;

    @Column(nullable = false)
    private byte[] sealed;
}
