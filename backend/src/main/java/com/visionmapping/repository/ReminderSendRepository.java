package com.visionmapping.repository;

import com.visionmapping.entity.ReminderSend;
import com.visionmapping.entity.enums.ReminderChannel;
import com.visionmapping.entity.enums.ReminderKind;
import com.visionmapping.entity.enums.ReminderSendState;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ReminderSendRepository extends JpaRepository<ReminderSend, Long> {

    Optional<ReminderSend> findByUser_IdAndDayAndKindAndChannel(Long userId, LocalDate day, ReminderKind kind, ReminderChannel channel);

    Optional<ReminderSend> findFirstByUser_IdAndChannelAndStateOrderBySentAtDesc(Long userId, ReminderChannel channel, ReminderSendState state);

    /** V118 (FR-118-18): the newest messages, for the line on the Reminders card. */
    List<ReminderSend> findTop40ByUser_IdAndKindInOrderByDayDescIdDesc(Long userId, List<ReminderKind> kinds);

    /** BO-87-5: the first visit after each message sent since the given moment. */
    @Modifying(flushAutomatically = true)
    @Query("update ReminderSend s set s.returnedAt = :now where s.user.id = :userId and s.returnedAt is null "
            + "and s.state = com.visionmapping.entity.enums.ReminderSendState.SENT and s.sentAt >= :since and s.sentAt <= :now")
    int markReturned(@Param("userId") Long userId, @Param("now") Instant now, @Param("since") Instant since);

    /** FR-87-33: counts are kept for 90 days. */
    long deleteByDayBefore(LocalDate day);
}
