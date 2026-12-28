package com.visionmapping.service.reminder;

import com.visionmapping.dto.response.AiPlanResponses.DueReview;
import com.visionmapping.dto.response.DailyPlanResponse.Item;
import com.visionmapping.dto.response.DailyPlanResponse.Kind;
import com.visionmapping.dto.response.DailyPlanResponse.StreamlineReminder;
import com.visionmapping.dto.response.GrowthResponses.StepRef;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.enums.ReportReminder;
import com.visionmapping.service.DailyLogService;
import com.visionmapping.service.DailyPlanService;
import com.visionmapping.service.ReviewRhythmService;
import com.visionmapping.service.StreamlineNudges;
import com.visionmapping.service.StreamlineReminders;
import com.visionmapping.service.ai.AiReminderService;
import com.visionmapping.service.reminder.ReminderMessage.Line;
import com.visionmapping.service.reminder.ReminderMessage.Link;
import com.visionmapping.service.reminder.ReminderMessage.Section;
import com.visionmapping.service.reminder.ReminderTexts.Words;
import com.visionmapping.service.report.ReportReminders;
import com.visionmapping.util.Copies;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * V87 (FR-87-04, D-87-6): the one morning message. Each part is there only when
 * its reminder is on and there is something to say; with no part nothing is sent.
 */
@Component
@RequiredArgsConstructor
class MorningReminder {

    /** FR-87-06: at most five items; the rest is "and 4 more". */
    static final int MAX_ITEMS = 5;
    static final int ITEMS_WITH_LINKS = 3;
    private static final String TITLE = "title";
    private static final Comparator<Item> LATE_FIRST = Comparator.comparing(Item::dueDate)
            .thenComparing(Comparator.comparing(Item::priority).reversed()).thenComparing(Item::title);
    private static final Comparator<Item> BY_PRIORITY = Comparator.comparing(Item::priority).reversed().thenComparing(Item::title);

    private final DailyPlanService dailyPlan;
    private final DailyLogService dailyLog;
    private final ReviewRhythmService reviewRhythms;
    private final StreamlineReminders streamlineReminders;
    private final StreamlineNudges streamlineNudges;
    private final AiReminderService aiReminders;
    private final ReminderSite site;
    private final ReminderLinkIssuer issuer;

    /** A sentence after the items, and the subject it gives the message when nothing is due. */
    private record Also(String subjectKey, Line line) {
    }

    /** Today's work: the open Focus, then the late items, then what is due today. */
    private record Work(List<Item> focus, List<Item> late, List<Item> due) {

        private Work {
            focus = Copies.list(focus);
            late = Copies.list(late);
            due = Copies.list(due);
        }

        boolean isEmpty() {
            return focus.isEmpty() && late.isEmpty() && due.isEmpty();
        }

        /** Late and due, without what the Focus already names. */
        List<Item> rest() {
            Set<String> named = focus.stream().map(Work::key).collect(Collectors.toSet());
            return Stream.concat(late.stream(), due.stream()).filter(item -> !named.contains(key(item))).toList();
        }

        private static String key(Item item) {
            return item.kind() + "-" + item.id();
        }
    }

    static boolean wanted(AppUser user, LocalDate today) {
        return user.isRemindersEnabled() || user.isReminderMorning() || sunday(user, today) || planWeek(user, today) || reportDue(user, today);
    }

    private static boolean sunday(AppUser user, LocalDate today) {
        return user.isReminderWeeklyReview() && today.getDayOfWeek() == DayOfWeek.SUNDAY;
    }

    /** V68 (GM-FR-12): Mondays; V87 moves it into the one morning message. */
    private static boolean planWeek(AppUser user, LocalDate today) {
        return user.isReminderPlanWeek() && today.getDayOfWeek() == DayOfWeek.MONDAY;
    }

    static boolean reportDue(AppUser user, LocalDate today) {
        return today.equals(ReportReminders.lastDue(user.getReportReminder(), user.getReportReminderDay(), today));
    }

    /** V118 (FR-118-27): this morning's message comes only because the person asked for a report reminder. */
    static boolean onlyReport(AppUser user, LocalDate today) {
        boolean others = user.isRemindersEnabled() || user.isReminderMorning() || sunday(user, today) || planWeek(user, today);
        return reportDue(user, today) && (!others || ReminderQuiet.resting(user, today));
    }

    Optional<ReminderMessage> compose(AppUser user, LocalDate today, Words words) {
        return compose(user, today, words, false);
    }

    /** FR-87-31: the same message, without working links and without asking the AI. */
    Optional<ReminderMessage> example(AppUser user, LocalDate day, Words words) {
        return compose(user, day, words, true);
    }

    private Optional<ReminderMessage> compose(AppUser user, LocalDate today, Words words, boolean example) {
        boolean resting = ReminderQuiet.resting(user, today);
        boolean daily = user.isRemindersEnabled() && !resting;
        Work work = daily ? work(user, today) : new Work(List.of(), List.of(), List.of());
        List<StreamlineReminder> asked = daily ? streamlineReminders.dueFor(user.getId(), today) : List.of();
        // FR-87-29: while the reminders rest, only a report the person asked for still comes.
        List<Also> also = resting ? report(user, today, words) : also(user, today, words);
        if (work.isEmpty() && asked.isEmpty() && also.isEmpty()) {
            return Optional.empty();
        }
        List<Section> sections = new ArrayList<>();
        sections.addAll(workSections(user, work, today, words, example));
        if (!asked.isEmpty()) {
            sections.add(new Section(words.text("asked.heading"), asked.stream().limit(MAX_ITEMS)
                    .map(reminder -> Line.of(reminder.code() + " " + reminder.title())).toList()));
        }
        // With no work due, the first other part is the most useful thing to say (FR-87-05).
        boolean alsoLeads = work.isEmpty() && asked.isEmpty();
        List<Also> rest = alsoLeads ? also.subList(1, also.size()) : also;
        if (!rest.isEmpty()) {
            sections.add(new Section(words.text("also.heading"), rest.stream().map(Also::line).toList()));
        }
        if (daily && !example) {
            // AI-FR-15: only when the admin has switched it on and the participant consented.
            aiReminders.encouragement(user).ifPresent(line -> sections.add(new Section(null, List.of(Line.of(line)))));
        }
        Line lead = alsoLeads ? also.get(0).line() : Line.of(lead(work, asked, words));
        return Optional.of(new ReminderMessage(words.language(), subject(work, asked, also, words),
                words.text("hello", "name", user.getFullName()), lead, sections,
                new Link(words.text("open.today"), site.today()), words.text("off.note"), null));
    }

    /** FR-87-21, FR-87-22: counts only, unless the person wants titles; buttons only for one named item. */
    Optional<ReminderNote> note(AppUser user, LocalDate today, Words words) {
        boolean resting = ReminderQuiet.resting(user, today);
        boolean daily = user.isRemindersEnabled() && !resting;
        Work work = daily ? work(user, today) : new Work(List.of(), List.of(), List.of());
        if (work.isEmpty()) {
            if (daily && !streamlineReminders.dueFor(user.getId(), today).isEmpty()) {
                return Optional.of(ReminderNote.of(words.text("subject.asked"), site.today()));
            }
            List<Also> also = resting ? report(user, today, words) : also(user, today, words);
            return also.stream().findFirst().map(first -> ReminderNote.of(words.text(first.subjectKey()),
                    first.line().links().stream().findFirst().map(Link::url).orElse(site.today())));
        }
        List<Item> all = Stream.concat(work.focus().stream(), work.rest().stream()).toList();
        if (!user.isReminderShowTitles()) {
            return Optional.of(ReminderNote.of(counts(work, words), site.today()));
        }
        String title = all.get(0).title();
        if (all.size() > 1) {
            return Optional.of(ReminderNote.of(title + " " + words.text("items.more", "count", all.size() - 1), site.today()));
        }
        return Optional.of(new ReminderNote(title, site.today(), issuer.noteLinks(user, all.get(0), today, words)));
    }

    private static String counts(Work work, Words words) {
        String due = work.due().isEmpty() ? "" : count("push.due", work.due(), words);
        String late = work.late().isEmpty() ? "" : count("push.late", work.late(), words);
        if (due.isEmpty() && late.isEmpty()) {
            return words.counted("push.focus", work.focus().size());
        }
        return due.isEmpty() || late.isEmpty() ? due + late : words.text("push.both", "due", due, "late", late);
    }

    private static String count(String key, List<Item> items, Words words) {
        boolean tasks = items.stream().allMatch(item -> item.kind() == Kind.TASK);
        return words.counted(tasks ? key : key + "Items", items.size());
    }

    private Work work(AppUser user, LocalDate today) {
        List<Item> focus = dailyPlan.openFocusFor(user, today);
        List<Item> items = dailyPlan.itemsFor(user.getId(), today);
        return new Work(focus, items.stream().filter(Item::overdue).sorted(LATE_FIRST).toList(),
                items.stream().filter(item -> !item.overdue()).sorted(BY_PRIORITY).toList());
    }

    private List<Section> workSections(AppUser user, Work work, LocalDate today, Words words, boolean example) {
        List<Section> sections = new ArrayList<>();
        if (!work.focus().isEmpty()) {
            sections.add(new Section(words.text("focus.heading"), lines(user, work.focus(), 0, today, words, example)));
        }
        List<Item> rest = work.rest();
        if (!rest.isEmpty()) {
            int room = MAX_ITEMS - work.focus().size();
            List<Line> lines = new ArrayList<>(
                    lines(user, rest.stream().limit(room).toList(), work.focus().size(), today, words, example));
            if (rest.size() > room) {
                lines.add(Line.of(words.text("items.more", "count", rest.size() - room), new Link(words.text("open.today"), site.today())));
            }
            sections.add(new Section(words.text("items.heading"), lines));
        }
        return sections;
    }

    /** FR-87-11: the first three items of the message can be acted on from it; before is how many items came earlier. */
    private List<Line> lines(AppUser user, List<Item> items, int before, LocalDate today, Words words, boolean example) {
        List<Line> lines = new ArrayList<>();
        for (Item item : items) {
            boolean links = before + lines.size() < ITEMS_WITH_LINKS;
            List<Link> made = !links ? List.of()
                    : example ? issuer.exampleLinks(user, item, today, words) : issuer.itemLinks(user, item, today, words);
            lines.add(new Line(text(item, today, words), made));
        }
        return lines;
    }

    private static String text(Item item, LocalDate today, Words words) {
        LocalDate due = item.dueDate();
        if (due == null || due.isAfter(today)) {
            return item.title();
        }
        return item.title() + " (" + (due.isBefore(today)
                ? words.counted("items.late", ChronoUnit.DAYS.between(due, today)) : words.text("items.today")) + ")";
    }

    /** FR-87-05: the most useful thing, in one sentence. */
    private static String lead(Work work, List<StreamlineReminder> asked, Words words) {
        if (!work.due().isEmpty()) {
            return counted("lead.due", work.due(), words);
        }
        if (!work.late().isEmpty()) {
            return counted("lead.late", work.late(), words);
        }
        return work.focus().isEmpty() ? words.text("lead.asked", TITLE, asked.get(0).title())
                : words.text("lead.focus", TITLE, work.focus().get(0).title());
    }

    private static String counted(String key, List<Item> items, Words words) {
        boolean tasks = items.stream().allMatch(item -> item.kind() == Kind.TASK);
        return words.counted(tasks ? key : key + "Items", items.size(), TITLE, items.get(0).title());
    }

    private static String subject(Work work, List<StreamlineReminder> asked, List<Also> also, Words words) {
        int due = work.due().size();
        int late = work.late().size();
        if (due > 0) {
            return late > 0 ? words.text("subject.dueLate", "due", due, "late", late) : words.text("subject.due", "due", due);
        }
        if (late > 0) {
            return words.text("subject.late", "late", late);
        }
        if (!work.focus().isEmpty()) {
            return words.text("subject.day");
        }
        return words.text(asked.isEmpty() ? also.get(0).subjectKey() : "subject.asked");
    }

    private List<Also> also(AppUser user, LocalDate today, Words words) {
        boolean daily = user.isRemindersEnabled();
        List<Also> out = new ArrayList<>();
        if (user.isReminderMorning()) {
            out.addAll(growthMorning(user, today, words));
        }
        Link reviews = new Link(words.text("open.reviews"), site.reviews());
        if (daily && dailyPlan.weeklyReviewDueFor(user.getId(), today)) {
            out.add(new Also("subject.review", Line.of(words.text("review.due"), reviews)));
        }
        if (daily) {
            // V31 v1 step 3 (DC-FR-50, D-31-9): the reviews a dream's rhythm makes due.
            reviewRhythms.dueFor(user.getId(), today).stream().limit(MAX_ITEMS)
                    .forEach(due -> out.add(new Also("subject.dreamReview", Line.of(dreamReview(due, words), reviews))));
        }
        if (planWeek(user, today)) {
            out.add(new Also("subject.planWeek", Line.of(words.text("planWeek"), new Link(words.text("open.week"), site.week()))));
        }
        if (sunday(user, today)) {
            out.add(new Also("subject.weeklyReview",
                    Line.of(words.text(user.isHideWisdom() ? "weeklyReview.plain" : "weeklyReview"), reviews)));
        }
        out.addAll(report(user, today, words));
        if (daily) {
            // V32 (D-32-9): the week's one Streamline suggestion.
            streamlineNudges.nudgeFor(user.getId(), today).ifPresent(candidate -> out.add(new Also("subject.day", Line.of(
                    words.text("nudge", "code", candidate.code(), TITLE, candidate.title(), "detail", candidate.detail()),
                    new Link(words.text("open.streamline"), site.streamline())))));
        }
        return out;
    }

    private List<Also> report(AppUser user, LocalDate today, Words words) {
        return reportDue(user, today) ? List.of(new Also("subject.report", reportLine(user, words, site))) : List.of();
    }

    static Line reportLine(AppUser user, Words words, ReminderSite site) {
        return Line.of(words.text(user.getReportReminder() == ReportReminder.WEEKLY ? "report.weekly" : "report.monthly"),
                new Link(words.text("open.report"), site.reports()));
    }

    /** V66 and V69: the Daily Log morning, or with the wisdom tools hidden the top 3, and the next dream step. */
    private List<Also> growthMorning(AppUser user, LocalDate today, Words words) {
        List<Also> out = new ArrayList<>();
        out.add(new Also("subject.day", user.isHideWisdom() ? Line.of(words.text("morning.plain"))
                : Line.of(words.text("morning.log", "chapter", today.getDayOfMonth()), new Link(words.text("open.log"), site.dailyLog()))));
        StepRef step = dailyLog.nextDreamStepFor(user.getId(), today);
        if (step != null) {
            out.add(new Also("subject.day", Line.of(words.text("morning.step", "code", step.code(), TITLE, step.title()))));
        }
        return out;
    }

    private static String dreamReview(DueReview due, Words words) {
        String key = "review.dream." + due.reviewType();
        return words.text(words.has(key) ? key : "review.dream.other", TITLE, due.dreamTitle());
    }
}
