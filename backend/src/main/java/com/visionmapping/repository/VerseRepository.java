package com.visionmapping.repository;

import com.visionmapping.entity.Verse;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

/** V66: Verse rows, always read through the owner's id (GS-FR-01). */
public interface VerseRepository extends JpaRepository<Verse, Long>, UserScopedRepository<Verse> {

    Optional<Verse> findFirstByUser_IdAndVerseDateAndOfTheDayTrueAndArchivedFalse(Long userId, LocalDate date);

    List<Verse> findByUser_IdAndArchivedFalseAndVerseDateBetween(Long userId, LocalDate from, LocalDate to);

    /** BR-02: the days that have a verse of the day. */
    @org.springframework.data.jpa.repository.Query("select v.verseDate from Verse v where v.user.id = :userId"
            + " and v.ofTheDay = true and v.archived = false")
    List<LocalDate> findVerseOfDayDates(@org.springframework.data.repository.query.Param("userId") Long userId);
}
