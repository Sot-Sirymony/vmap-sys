package com.visionmapping.service.reminder;

import com.visionmapping.dto.response.DailyPlanResponse.Item;
import com.visionmapping.dto.response.DailyPlanResponse.Kind;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.ReminderLink;
import com.visionmapping.entity.enums.ReminderAction;
import com.visionmapping.entity.enums.ReminderChannel;
import com.visionmapping.entity.enums.ReminderMessageKind;
import com.visionmapping.repository.ReminderLinkRepository;
import com.visionmapping.repository.TaskItemRepository;
import com.visionmapping.service.reminder.ReminderMessage.Link;
import com.visionmapping.service.reminder.ReminderTexts.Words;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;

/** V87 (FR-87-10, FR-87-11, NFR-87-01): makes the links of one reminder. The token leaves in the message and is kept only as a hash. */
@Component
@RequiredArgsConstructor
class ReminderLinkIssuer {

    static final Duration ITEM_LINK = Duration.ofHours(48);
    /** Turning off is not tied to one day's item, so it works as long as people keep an email at hand. */
    static final Duration TURN_OFF_LINK = Duration.ofDays(60);
    private static final int TOKEN_BYTES = 32;

    private final ReminderLinkRepository links;
    private final TaskItemRepository tasks;
    private final ReminderSite site;
    private final Clock clock;
    private final SecureRandom random = new SecureRandom();

    /** Done, Move to tomorrow and Open; a step with tasks has only Open, because its progress comes from them. */
    List<Link> itemLinks(AppUser user, Item item, LocalDate today, Words words) {
        List<Link> out = new ArrayList<>();
        if (item.kind() == Kind.TASK || tasks.countByStep_IdAndUser_IdAndArchivedFalse(item.id(), user.getId()) == 0) {
            out.add(new Link(words.text("action.done"), site.action(issue(user, ReminderAction.DONE, item, ReminderChannel.EMAIL))));
            move(user, item, ReminderChannel.EMAIL, today, words).ifPresent(out::add);
        }
        out.add(open(item, words));
        return out;
    }

    /** FR-87-22: a notification has room for two buttons. Move opens the same page with its one press. */
    List<Link> noteLinks(AppUser user, Item item, LocalDate today, Words words) {
        List<Link> out = new ArrayList<>(List.of(open(item, words)));
        if (item.kind() == Kind.TASK || tasks.countByStep_IdAndUser_IdAndArchivedFalse(item.id(), user.getId()) == 0) {
            move(user, item, ReminderChannel.PUSH, today, words).ifPresent(out::add);
        }
        return out;
    }

    private Optional<Link> move(AppUser user, Item item, ReminderChannel channel, LocalDate today, Words words) {
        return item.dueDate() == null || item.dueDate().isAfter(today) ? Optional.empty()
                : Optional.of(new Link(words.text("action.move"), site.action(issue(user, ReminderAction.MOVE, item, channel))));
    }

    private Link open(Item item, Words words) {
        return new Link(words.text("action.open"), site.record(item.kind(), item.id()));
    }

    /** FR-87-31: the same words without a working link, for See an example. */
    List<Link> exampleLinks(AppUser user, Item item, LocalDate today, Words words) {
        Link open = open(item, words);
        if (item.kind() != Kind.TASK && tasks.countByStep_IdAndUser_IdAndArchivedFalse(item.id(), user.getId()) > 0) {
            return List.of(open);
        }
        Link done = new Link(words.text("action.done"), "");
        return item.dueDate() == null || item.dueDate().isAfter(today) ? List.of(done, open)
                : List.of(done, new Link(words.text("action.move"), ""), open);
    }

    String turnOffToken(AppUser user, ReminderMessageKind kind) {
        return issue(user, ReminderAction.TURN_OFF, null, ReminderChannel.EMAIL, kind);
    }

    private String issue(AppUser user, ReminderAction action, Item item, ReminderChannel channel) {
        return issue(user, action, item, channel, null);
    }

    private String issue(AppUser user, ReminderAction action, @Nullable Item item, ReminderChannel channel, @Nullable ReminderMessageKind kind) {
        byte[] raw = new byte[TOKEN_BYTES];
        random.nextBytes(raw);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(raw);
        ReminderLink.ReminderLinkBuilder link = ReminderLink.builder().user(user).tokenHash(hash(token)).action(action).channel(channel).messageKind(kind)
                .expiresAt(Instant.now(clock).plus(item == null ? TURN_OFF_LINK : ITEM_LINK));
        if (item != null) {
            link.itemKind(item.kind().name()).itemId(item.id()).itemDay(item.dueDate());
        }
        links.save(link.build());
        return token;
    }

    static String hash(String token) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException impossible) {
            throw new IllegalStateException("SHA-256 is part of every Java runtime", impossible);
        }
    }
}
