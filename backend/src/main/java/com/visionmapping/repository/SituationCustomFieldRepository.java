package com.visionmapping.repository;

import com.visionmapping.entity.SituationCustomField;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SituationCustomFieldRepository extends JpaRepository<SituationCustomField, Long> {

    List<SituationCustomField> findByUser_IdOrderBySortOrderAscIdAsc(Long userId);
}
