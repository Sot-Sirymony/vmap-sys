package com.visionmapping.repository;

import com.visionmapping.entity.SituationFile;
import com.visionmapping.entity.enums.SituationFileKind;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SituationFileRepository extends JpaRepository<SituationFile, Long> {

    List<SituationFile> findByUser_IdOrderByKindDescLatestDesc(Long userId);

    List<SituationFile> findByUser_IdAndKind(Long userId, SituationFileKind kind);
}
