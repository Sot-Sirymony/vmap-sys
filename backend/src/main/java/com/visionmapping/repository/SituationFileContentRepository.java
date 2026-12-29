package com.visionmapping.repository;

import com.visionmapping.entity.SituationFileContent;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface SituationFileContentRepository extends JpaRepository<SituationFileContent, Long> {

    /** Only the ids: the contents are opened one at a time. */
    @Query("select c.fileId from SituationFileContent c order by c.fileId")
    List<Long> allIds();
}
