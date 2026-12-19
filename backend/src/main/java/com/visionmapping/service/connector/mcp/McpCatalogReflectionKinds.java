package com.visionmapping.service.connector.mcp;

import static com.visionmapping.service.connector.mcp.McpCatalogHelp.actions;
import static com.visionmapping.service.connector.mcp.McpCatalogHelp.onRecord;
import static com.visionmapping.service.connector.mcp.McpCatalogHelp.one;

import com.visionmapping.dto.request.AttitudeCheckInRequest;
import com.visionmapping.dto.request.FearEntryRequest;
import com.visionmapping.dto.request.GratitudeEntryRequest;
import com.visionmapping.dto.request.GrowthRequests;
import com.visionmapping.dto.response.AttitudeCheckInResponse;
import com.visionmapping.dto.response.GrowthResponses;
import com.visionmapping.service.AttitudeCheckInService;
import com.visionmapping.service.DailyLogService;
import com.visionmapping.service.FearEntryService;
import com.visionmapping.service.GratitudeEntryService;
import com.visionmapping.service.GrowthLogService;
import com.visionmapping.service.support.ArchiveFilter;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * V73 phase 5 (FR-73-23 to 28, BR-73-03, BR-73-04): private reflections.
 * Every kind here is a reflection: it needs the {@code reflections} scope and
 * the person's AI consent, and its text is never kept in the change store.
 * Criticism entries are not offered at all, because they name other people.
 */
@Component
@RequiredArgsConstructor
public class McpCatalogReflectionKinds implements McpCatalogContributor {

    /** Daily Log fields that are the day's reading, not the person's words. */
    static final Set<String> DAILY_LOG_READING = Set.of("chapter", "chapterText", "verseOfDay", "extraReading", "addRoutineSeconds");

    private final FearEntryService fears;
    private final GratitudeEntryService gratitude;
    private final AttitudeCheckInService attitude;
    private final DailyLogService dailyLog;
    private final GrowthLogService growthLog;

    @Override
    public int order() {
        return 60;
    }

    @Override
    public List<McpCatalogKind> kinds() {
        return List.of(fearKind(), gratitudeKind(), attitudeKind(), dailyLogKind(), goalGapKind(), setbackKind(), characterKind(),
                relationshipKind());
    }

    private static McpCatalogKind.McpCatalogKindBuilder reflection(String name, String store, String label, String description) {
        return McpCatalogKind.builder().name(name).store(store).label(label).description(description).reflection(true);
    }

    private McpCatalogKind fearKind() {
        return reflection("fear", "FEAR", "fear journal entry",
                "A fear, the worst case, how likely it is, and a first small test (fear journal).")
                .requestType(FearEntryRequest.class)
                .list(query -> fears.listFearEntries(ArchiveFilter.of(query.includeArchived())))
                .add((parent, request) -> fears.createFearEntry((FearEntryRequest) request))
                .update((id, request) -> fears.updateFearEntry(id, (FearEntryRequest) request))
                .archive(fears::archiveFearEntry).restore(fears::restoreFearEntry)
                .build();
    }

    private McpCatalogKind gratitudeKind() {
        return reflection("gratitude", "GRATITUDE", "gratitude entry", "Something the user is grateful for.")
                .requestType(GratitudeEntryRequest.class)
                .list(query -> gratitude.listGratitudeEntries(ArchiveFilter.of(query.includeArchived())))
                .get(gratitude::getGratitudeEntry)
                .add((parent, request) -> gratitude.createGratitudeEntry((GratitudeEntryRequest) request))
                .update((id, request) -> gratitude.updateGratitudeEntry(id, (GratitudeEntryRequest) request))
                .archive(gratitude::archiveGratitudeEntry).restore(gratitude::restoreGratitudeEntry)
                .build();
    }

    private McpCatalogKind attitudeKind() {
        return reflection("attitude_checkin", "ATTITUDE", "attitude check-in",
                "The day's attitude score, 1 to 5, with a note. id is the date; update_record saves it for that day.")
                .key(McpCatalogKind.Key.DATE)
                .requestType(AttitudeCheckInRequest.class)
                .list(query -> attitude.listRecent())
                .get(day -> attitude.listRecent().stream()
                        .filter(checkIn -> LocalDate.ofEpochDay(day).equals(checkIn.checkInDate())).findFirst()
                        .map(AttitudeCheckInResponse.class::cast).orElse(null))
                .update((day, request) -> attitude.saveForDate(LocalDate.ofEpochDay(day), (AttitudeCheckInRequest) request))
                .build();
    }

    private McpCatalogKind dailyLogKind() {
        return reflection("daily_log", "DAILYLOG", "Daily Log day",
                "A day in the Daily Log: reading done, the action, the top step and minutes, and the reflection (applied, "
                        + "lesson, what happened). id is the date; update_record saves only the fields sent.")
                .key(McpCatalogKind.Key.DATE)
                .requestType(GrowthRequests.DailyEntryRequest.class)
                .hidden(DAILY_LOG_READING)
                .list(query -> one(dailyLog.day(null)))
                .get(day -> dailyLog.day(LocalDate.ofEpochDay(day)))
                .editBase(McpCatalogReflectionKinds::entryOf)
                .update((day, request) -> dailyLog.save(LocalDate.ofEpochDay(day), (GrowthRequests.DailyEntryRequest) request))
                .build();
    }

    /** The day's entry as the save request sees it, so a partial save keeps every other field. */
    static Object entryOf(Object response) {
        if (!(response instanceof GrowthResponses.DailyLogResponse log) || log.entry() == null) {
            return Map.of();
        }
        GrowthResponses.DailyEntryView entry = log.entry();
        Map<String, Object> base = new LinkedHashMap<>();
        base.put("readDone", entry.readDone());
        base.put("actionText", entry.actionText());
        base.put("topStepId", entry.topStep() == null ? null : entry.topStep().id());
        base.put("stepDone", entry.stepDone());
        base.put("minutes", entry.minutes());
        base.put("applied", entry.applied());
        base.put("lesson", entry.lesson());
        base.put("whatHappened", entry.whatHappened());
        return base;
    }

    private McpCatalogKind goalGapKind() {
        return reflection("goal_gap", "GOALGAP", "goal gap",
                "Something a goal needs that the user does not have yet: knowledge, skill, money, a person or a resource (V67).")
                .parent(McpKind.GOAL).parentField("goalId")
                .requestType(GrowthRequests.GoalGapRequest.class)
                .list(query -> growthLog.gaps(query.parentId()))
                .add((goalId, request) -> growthLog.createGap((GrowthRequests.GoalGapRequest) request))
                .update((id, request) -> growthLog.updateGap(id, (GrowthRequests.GoalGapRequest) request))
                .archive(growthLog::archiveGap)
                .actions(actions(
                        onRecord("close", "Marks the gap closed.", Map.of(), List.of(), "Undo with reopen.",
                                (id, in) -> growthLog.setGapClosed(id, true)),
                        onRecord("reopen", "Marks the gap open again.", Map.of(), List.of(), "Undo with close.",
                                (id, in) -> growthLog.setGapClosed(id, false))))
                .build();
    }

    private McpCatalogKind setbackKind() {
        return reflection("setback", "SETBACK", "setback",
                "A setback on a goal: what happened, the result, causes, the lesson and the next try.")
                .requestType(GrowthRequests.SetbackRequest.class)
                .list(query -> growthLog.setbacks())
                .add((parent, request) -> growthLog.createSetback((GrowthRequests.SetbackRequest) request))
                .update((id, request) -> growthLog.updateSetback(id, (GrowthRequests.SetbackRequest) request))
                .archive(growthLog::archiveSetback)
                .build();
    }

    private McpCatalogKind characterKind() {
        return reflection("character_entry", "CHARACTER", "character entry",
                "A time the user practised a quality of character: the situation, what they did and the result.")
                .requestType(GrowthRequests.CharacterRequest.class)
                .list(query -> growthLog.character())
                .add((parent, request) -> growthLog.createCharacter((GrowthRequests.CharacterRequest) request))
                .update((id, request) -> growthLog.updateCharacter(id, (GrowthRequests.CharacterRequest) request))
                .archive(growthLog::archiveCharacter)
                .build();
    }

    private McpCatalogKind relationshipKind() {
        return reflection("relationship_entry", "RELATION", "relationship entry",
                "A moment with someone: what happened, whether the user listened first and answered gently, and the outcome.")
                .requestType(GrowthRequests.RelationshipRequest.class)
                .list(query -> growthLog.relationships())
                .add((parent, request) -> growthLog.createRelationship((GrowthRequests.RelationshipRequest) request))
                .update((id, request) -> growthLog.updateRelationship(id, (GrowthRequests.RelationshipRequest) request))
                .archive(growthLog::archiveRelationship)
                .build();
    }
}
