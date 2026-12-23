package com.visionmapping.repository;

import com.visionmapping.entity.ReminderSend;
import com.visionmapping.entity.enums.ReminderChannel;
import com.visionmapping.entity.enums.ReminderKind;
import java.time.LocalDate;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ReminderSendRepository extends JpaRepository<ReminderSend, Long> {

    Optional<ReminderSend> findByUser_IdAndDayAndKindAndChannel(Long userId, LocalDate day, ReminderKind kind, ReminderChannel channel);

    /** FR-87-33: counts are kept for 90 days. */
    long deleteByDayBefore(LocalDate day);
}
