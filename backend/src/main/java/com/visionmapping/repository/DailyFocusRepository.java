package com.visionmapping.repository;

import com.visionmapping.entity.DailyFocus;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** V55 (FR-55-07): a user's Focus items for a day. */
public interface DailyFocusRepository extends JpaRepository<DailyFocus, Long> {

    List<DailyFocus> findByUser_IdAndFocusDateOrderByPosition(Long userId, LocalDate focusDate);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("delete from DailyFocus f where f.user.id = :userId and f.focusDate = :date")
    void deleteForDay(@Param("userId") Long userId, @Param("date") LocalDate date);

    /** V66 (BR-05): the top 3 of a week. */
    List<DailyFocus> findByUser_IdAndFocusDateBetween(Long userId, LocalDate from, LocalDate to);
}
