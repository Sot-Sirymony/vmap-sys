package com.visionmapping.service.support;

import com.visionmapping.dto.request.ArchiveRequests;
import com.visionmapping.dto.response.ArchivedCounts;
import com.visionmapping.dto.response.RestoreImpactResponse;
import com.visionmapping.dto.response.RestoreResultResponse;
import com.visionmapping.dto.response.RestoreResultResponse.RestoredRecord;
import com.visionmapping.entity.ArchivableEntity;
import com.visionmapping.entity.Dream;
import com.visionmapping.entity.Goal;
import com.visionmapping.entity.Partner;
import com.visionmapping.entity.TaskItem;
import com.visionmapping.entity.VisionArea;
import com.visionmapping.entity.VisionStep;
import com.visionmapping.entity.enums.ArchivedKind;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.repository.DreamRepository;
import com.visionmapping.repository.GoalRepository;
import com.visionmapping.repository.PartnerRepository;
import com.visionmapping.repository.TaskItemRepository;
import com.visionmapping.repository.VisionAreaRepository;
import com.visionmapping.repository.VisionStepRepository;
import com.visionmapping.util.Copies;
import java.util.ArrayList;
import java.util.Collection;
import java.util.EnumMap;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Predicate;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;

/**
 * V102 (BR-102-1): what one action archives, one action restores. Every place
 * that restores goes through here: first the whole set is worked out, then it
 * is changed, inside the caller's transaction, so it is saved completely or
 * not at all (NFR-102-01). Only records of the signed-in person are read
 * (NFR-102-03).
 *
 * <ul>
 *   <li>Restoring the record that was archived brings back its whole group.</li>
 *   <li>Restoring one that went with it brings back that record and what
 *       stands under it in the group.</li>
 *   <li>Archived records above always come back too (FR-PRG-05).</li>
 *   <li>Records archived on their own stay archived (BR-102-2).</li>
 * </ul>
 */
@Component
@RequiredArgsConstructor
public class ArchiveRestorer {

    private final EntityLookup lookup;
    private final VisionAreaRepository visionAreaRepository;
    private final DreamRepository dreamRepository;
    private final GoalRepository goalRepository;
    private final VisionStepRepository visionStepRepository;
    private final TaskItemRepository taskItemRepository;
    private final PartnerRepository partnerRepository;
    private final ArchiveCascade archiveCascade;
    private final ProgressCalculator progress;

    // --- What the services and controllers call ------------------------------

    public RestoreResultResponse restore(ArchivedKind kind, Long id, boolean includeBelow) {
        return restore(List.of(new ArchivedRef(kind, id)), List.of(), includeBelow);
    }

    /** Several records and groups at once: one set, so the order they were archived in does not matter (FR-102-29). */
    public RestoreResultResponse restore(Collection<ArchivedRef> records, Collection<String> groups, boolean includeBelow) {
        Selection selection = new Selection();
        for (ArchivedRef ref : records) {
            Target target = target(ref);
            addWithGroup(target, selection);
            if (includeBelow) {
                target.below().stream().filter(belowRule(target, selection)).toList().forEach(selection::add);
            }
            addParents(target.entity(), selection);
        }
        for (String group : groups) {
            members(group).forEach(selection::add);
        }
        selection.entities().forEach(entity -> addParents(entity, selection));
        return bringBack(selection);
    }

    public RestoreImpactResponse impact(ArchivedKind kind, Long id) {
        Target target = target(new ArchivedRef(kind, id));
        Selection selection = new Selection();
        addWithGroup(target, selection);
        List<ArchivableEntity> below = target.below().stream().filter(belowRule(target, selection)).toList();
        Set<ArchivedRef> asked = refs(below);
        List<ArchivableEntity> alone = target.below().stream()
                .filter(entity -> entity.isArchived() && !selection.has(entity) && !asked.contains(ArchivedRef.of(entity)))
                .toList();
        String group = target.entity().getArchiveGroup();
        List<ArchivableEntity> elsewhere = group == null ? List.of()
                : members(group).stream().filter(entity -> !selection.has(entity)).toList();
        selection.entities().forEach(entity -> addParents(entity, selection));
        addParents(target.entity(), selection);
        List<ArchivableEntity> stillElsewhere = elsewhere.stream().filter(entity -> !selection.has(entity)).toList();
        // For a record without a mark nobody can know, so the person decides (D-102-3). A record with one brings
        // back its group; it asks only about what an earlier archive of it left behind.
        boolean ask = !below.isEmpty() && (group == null || below.stream().anyMatch(entity -> entity.getArchiveGroup() != null));
        return new RestoreImpactResponse(count(selection.entities()), count(below), count(alone), count(stillElsewhere), count(target.below()), ask);
    }

    /** The mark of an archived record, or null when it is active or was archived before V102. */
    @Nullable
    public String groupOf(ArchivedKind kind, Long id) {
        return find(new ArchivedRef(kind, id)).getArchiveGroup();
    }

    /**
     * FR-102-27: archives again exactly the records a restore brought back,
     * with the group and reason each had. Refused as a whole when something new
     * stands under one of them, because it would be hidden without being archived.
     */
    public ArchivedCounts archiveAgain(List<ArchiveRequests.Record> records) {
        Map<ArchivedRef, ArchivableEntity> open = new LinkedHashMap<>();
        List<ArchiveRequests.Record> todo = new ArrayList<>();
        for (ArchiveRequests.Record item : records) {
            ArchivableEntity entity = find(new ArchivedRef(item.kind(), item.id()));
            // Archived again in the meantime: it keeps its own mark and reason.
            if (!entity.isArchived() && open.putIfAbsent(ArchivedRef.of(entity), entity) == null) {
                todo.add(item);
            }
        }
        refuseWhenSomethingNewIsUnder(open);
        for (ArchiveRequests.Record item : todo) {
            ArchivableEntity entity = open.get(new ArchivedRef(item.kind(), item.id()));
            archive(entity, item.reason(), item.group());
        }
        refreshProgress(open.values());
        return count(open.values());
    }

    // --- Working out what comes back -----------------------------------------

    /** The record to restore with everything that stands under it today, archived or not. */
    private record Target(ArchivableEntity entity, List<ArchivableEntity> below) {

        private Target {
            below = Copies.list(below);
        }
    }

    /** The records to bring back, once each: a lazily loaded parent and the loaded record are two objects. */
    private static final class Selection {
        private final Map<ArchivedRef, ArchivableEntity> chosen = new LinkedHashMap<>();

        private void add(ArchivableEntity entity) {
            if (entity.isArchived()) {
                chosen.putIfAbsent(ArchivedRef.of(entity), entity);
            }
        }

        private boolean has(ArchivableEntity entity) {
            return chosen.containsKey(ArchivedRef.of(entity));
        }

        private List<ArchivableEntity> entities() {
            return List.copyOf(chosen.values());
        }
    }

    private Target target(ArchivedRef ref) {
        ArchivableEntity entity = find(ref);
        return new Target(entity, below(entity));
    }

    private void addWithGroup(Target target, Selection selection) {
        ArchivableEntity entity = target.entity();
        if (!entity.isArchived()) {
            return;
        }
        selection.add(entity);
        ArchiveGroupMark mark = ArchiveGroupMark.of(entity);
        if (mark == null) {
            return;
        }
        if (mark.root().equals(ArchivedRef.of(entity))) {
            // Wherever its members stand today: one moved elsewhere comes back in its present place (FR-102-30).
            members(mark.text()).forEach(selection::add);
        } else {
            target.below().stream().filter(other -> mark.text().equals(other.getArchiveGroup())).forEach(selection::add);
        }
    }

    /**
     * What {@code includeBelow} adds: archived records under the target without
     * a mark, or taken along by an earlier archive of the target or of a record
     * above it. Those archived on their own stay (BR-102-2).
     */
    private static Predicate<ArchivableEntity> belowRule(Target target, Selection selection) {
        Set<ArchivedRef> under = refs(target.below());
        return entity -> {
            if (!entity.isArchived() || selection.has(entity)) {
                return false;
            }
            ArchiveGroupMark mark = ArchiveGroupMark.of(entity);
            return mark == null || !under.contains(mark.root());
        };
    }

    private static Set<ArchivedRef> refs(Collection<ArchivableEntity> entities) {
        Set<ArchivedRef> refs = new LinkedHashSet<>();
        entities.forEach(entity -> refs.add(ArchivedRef.of(entity)));
        return refs;
    }

    private static void addParents(ArchivableEntity entity, Selection selection) {
        ArchivableEntity parent = parentOf(entity);
        while (parent != null) {
            selection.add(parent);
            parent = parentOf(parent);
        }
    }

    @Nullable
    private static ArchivableEntity parentOf(ArchivableEntity entity) {
        return switch (ArchivedKind.of(entity)) {
            case TASK -> ((TaskItem) entity).getStep();
            case STEP -> ((VisionStep) entity).getGoal();
            case GOAL -> ((Goal) entity).getDream();
            case DREAM -> ((Dream) entity).getVisionArea();
            case VISION_AREA, PARTNER -> null;
        };
    }

    // --- Changing the records ------------------------------------------------

    private RestoreResultResponse bringBack(Selection selection) {
        List<ArchivableEntity> entities = selection.entities();
        List<RestoredRecord> records = entities.stream()
                .map(entity -> new RestoredRecord(ArchivedKind.of(entity), entity.getId(), entity.getArchiveGroup(), reasonOf(entity)))
                .toList();
        entities.forEach(this::unarchive);
        refreshProgress(entities);
        List<ArchivableEntity> left = new ArrayList<>();
        List<String> openGroups = new ArrayList<>();
        records.stream().map(RestoredRecord::group).filter(java.util.Objects::nonNull).distinct().forEach(group -> {
            List<ArchivableEntity> members = members(group);
            if (!members.isEmpty()) {
                openGroups.add(group);
                left.addAll(members);
            }
        });
        return new RestoreResultResponse(count(entities), count(left), openGroups, records);
    }

    private void unarchive(ArchivableEntity entity) {
        switch (ArchivedKind.of(entity)) {
            case VISION_AREA -> ((VisionArea) entity).restore();
            case DREAM -> unarchiveDream((Dream) entity);
            case GOAL -> ((Goal) entity).restore();
            case STEP -> {
                ((VisionStep) entity).restore();
                // BR-13: the step's ideal partner profile follows the step back.
                archiveCascade.setProfileArchived(entity.getId(), false);
            }
            case TASK -> ((TaskItem) entity).restore();
            case PARTNER -> ((Partner) entity).restore();
        }
    }

    /** V66 (BR-06): there is one current dream; one chosen while this dream was archived stays the current one. */
    private void unarchiveDream(Dream dream) {
        if (dream.isCurrent() && dreamRepository.findByUser_IdAndCurrentTrue(lookup.userId()).stream()
                .anyMatch(other -> !other.getId().equals(dream.getId()) && !other.isArchived())) {
            dream.setCurrent(false);
        }
        dream.restore();
    }

    private void archive(ArchivableEntity entity, @Nullable String reason, @Nullable String group) {
        switch (ArchivedKind.of(entity)) {
            case VISION_AREA -> ((VisionArea) entity).archive(group);
            case DREAM -> ((Dream) entity).archive(reason, group);
            case GOAL -> ((Goal) entity).archive(reason, group);
            case STEP -> {
                ((VisionStep) entity).archive(reason, group);
                archiveCascade.setProfileArchived(entity.getId(), true);
            }
            case TASK -> ((TaskItem) entity).archive(reason, group);
            case PARTNER -> ((Partner) entity).archive(group);
        }
    }

    @Nullable
    private static String reasonOf(ArchivableEntity entity) {
        return switch (ArchivedKind.of(entity)) {
            case DREAM -> ((Dream) entity).getArchiveReason();
            case GOAL -> ((Goal) entity).getArchiveReason();
            case STEP -> ((VisionStep) entity).getArchiveReason();
            case TASK -> ((TaskItem) entity).getArchiveReason();
            case VISION_AREA, PARTNER -> null;
        };
    }

    private void refuseWhenSomethingNewIsUnder(Map<ArchivedRef, ArchivableEntity> open) {
        for (ArchivableEntity child : childrenOf(open.values())) {
            if (!child.isArchived() && !open.containsKey(ArchivedRef.of(child))) {
                throw new BusinessRuleException("Not undone: something was added under these records since. Archive them instead.");
            }
        }
    }

    /** FR-102-07: progress above is worked out again; no status changes. */
    private void refreshProgress(Collection<ArchivableEntity> changed) {
        Map<Long, VisionStep> steps = new LinkedHashMap<>();
        Map<Long, Goal> goals = new LinkedHashMap<>();
        for (ArchivableEntity entity : changed) {
            switch (ArchivedKind.of(entity)) {
                case TASK -> {
                    VisionStep step = ((TaskItem) entity).getStep();
                    steps.putIfAbsent(step.getId(), step);
                }
                case STEP -> steps.putIfAbsent(entity.getId(), (VisionStep) entity);
                case GOAL -> goals.putIfAbsent(entity.getId(), (Goal) entity);
                case VISION_AREA, DREAM, PARTNER -> {
                    // A dream's progress is worked out when it is read; an area and a partner have none.
                }
            }
        }
        steps.values().forEach(step -> goals.putIfAbsent(step.getGoal().getId(), step.getGoal()));
        progress.refreshAfterArchiveChange(steps.values(), goals.values());
    }

    // --- Reading -------------------------------------------------------------

    private ArchivableEntity find(ArchivedRef ref) {
        return switch (ref.kind()) {
            case VISION_AREA -> lookup.visionArea(ref.id());
            case DREAM -> lookup.dream(ref.id());
            case GOAL -> lookup.goal(ref.id());
            case STEP -> lookup.step(ref.id());
            case TASK -> lookup.task(ref.id());
            case PARTNER -> lookup.partner(ref.id());
        };
    }

    /** The records of the signed-in person that are still archived with this mark. */
    private List<ArchivableEntity> members(String group) {
        Long userId = lookup.userId();
        List<ArchivableEntity> found = new ArrayList<>();
        found.addAll(visionAreaRepository.findByUser_IdAndArchiveGroup(userId, group));
        found.addAll(dreamRepository.findByUser_IdAndArchiveGroup(userId, group));
        found.addAll(goalRepository.findByUser_IdAndArchiveGroup(userId, group));
        found.addAll(visionStepRepository.findByUser_IdAndArchiveGroup(userId, group));
        found.addAll(taskItemRepository.findByUser_IdAndArchiveGroup(userId, group));
        found.addAll(partnerRepository.findByUser_IdAndArchiveGroup(userId, group));
        return found;
    }

    private List<ArchivableEntity> below(ArchivableEntity entity) {
        List<ArchivableEntity> found = new ArrayList<>();
        List<ArchivableEntity> level = childrenOf(List.of(entity));
        while (!level.isEmpty()) {
            found.addAll(level);
            level = childrenOf(level);
        }
        return found;
    }

    /** The direct children of these records, one query for each level. */
    private List<ArchivableEntity> childrenOf(Collection<ArchivableEntity> parents) {
        Long userId = lookup.userId();
        Map<ArchivedKind, List<Long>> ids = new EnumMap<>(ArchivedKind.class);
        parents.forEach(parent -> ids.computeIfAbsent(ArchivedKind.of(parent), kind -> new ArrayList<>()).add(parent.getId()));
        List<ArchivableEntity> found = new ArrayList<>();
        ids.forEach((kind, parentIds) -> {
            switch (kind) {
                case VISION_AREA -> found.addAll(dreamRepository.findByVisionArea_IdInAndUser_Id(parentIds, userId));
                case DREAM -> found.addAll(goalRepository.findByDream_IdInAndUser_Id(parentIds, userId));
                case GOAL -> found.addAll(visionStepRepository.findByGoal_IdInAndUser_Id(parentIds, userId));
                case STEP -> found.addAll(taskItemRepository.findByStep_IdInAndUser_Id(parentIds, userId));
                case TASK, PARTNER -> {
                    // Nothing stands under a task or a partner.
                }
            }
        });
        return found;
    }

    private static ArchivedCounts count(Collection<ArchivableEntity> entities) {
        Map<ArchivedKind, Long> counts = new EnumMap<>(ArchivedKind.class);
        entities.forEach(entity -> counts.merge(ArchivedKind.of(entity), 1L, Long::sum));
        return new ArchivedCounts(counts.getOrDefault(ArchivedKind.VISION_AREA, 0L), counts.getOrDefault(ArchivedKind.DREAM, 0L),
                counts.getOrDefault(ArchivedKind.GOAL, 0L), counts.getOrDefault(ArchivedKind.STEP, 0L),
                counts.getOrDefault(ArchivedKind.TASK, 0L), counts.getOrDefault(ArchivedKind.PARTNER, 0L));
    }
}
