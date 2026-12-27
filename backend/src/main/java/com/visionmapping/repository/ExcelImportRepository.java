package com.visionmapping.repository;

import com.visionmapping.entity.ExcelImport;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ExcelImportRepository extends JpaRepository<ExcelImport, Long> {

    List<ExcelImport> findByUserIdAndUndoneAtIsNullAndImportedAtAfterOrderByImportedAtDescIdDesc(Long userId, Instant after);

    Optional<ExcelImport> findByIdAndUserIdAndUndoneAtIsNullAndImportedAtAfter(Long id, Long userId, Instant after);

    void deleteByUserIdAndImportedAtBefore(Long userId, Instant before);
}
