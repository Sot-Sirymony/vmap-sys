package com.visionmapping.service;

import static com.visionmapping.service.support.ServiceSupport.findAllForUser;

import com.visionmapping.dto.request.GrowthRequests.CharacterRequest;
import com.visionmapping.dto.request.GrowthRequests.CriticismRequest;
import com.visionmapping.dto.request.GrowthRequests.GoalGapRequest;
import com.visionmapping.dto.request.GrowthRequests.PassionCheckRequest;
import com.visionmapping.dto.request.GrowthRequests.RelationshipRequest;
import com.visionmapping.dto.request.GrowthRequests.SetbackRequest;
import com.visionmapping.dto.response.GrowthResponses.CharacterResponse;
import com.visionmapping.dto.response.GrowthResponses.CriticismResponse;
import com.visionmapping.dto.response.GrowthResponses.GoalGapResponse;
import com.visionmapping.dto.response.GrowthResponses.PassionCheckResponse;
import com.visionmapping.dto.response.GrowthResponses.PassionCheckView;
import com.visionmapping.dto.response.GrowthResponses.RelationshipResponse;
import com.visionmapping.dto.response.GrowthResponses.SetbackResponse;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.CharacterEntry;
import com.visionmapping.entity.CriticismEntry;
import com.visionmapping.entity.Dream;
import com.visionmapping.entity.GoalGap;
import com.visionmapping.entity.PassionCheck;
import com.visionmapping.entity.RelationshipEntry;
import com.visionmapping.entity.SetbackAttempt;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.exception.ResourceNotFoundException;
import com.visionmapping.repository.CharacterEntryRepository;
import com.visionmapping.repository.CriticismEntryRepository;
import com.visionmapping.repository.DreamRepository;
import com.visionmapping.repository.GoalGapRepository;
import com.visionmapping.repository.PassionCheckRepository;
import com.visionmapping.repository.RelationshipEntryRepository;
import com.visionmapping.repository.SetbackAttemptRepository;
import com.visionmapping.service.support.ArchiveFilter;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.service.support.GrowthClock;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.function.Function;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V66 (GS-FR-20, GS-FR-23, GS-FR-26 to GS-FR-29, BR-13 to BR-15): gaps per
 * goal, setbacks and attempts, criticism, character and relationship logs, and
 * the weekly passion check. All private to their owner (GS-NFR-03): another
 * user's record answers 404, and no coach or AI reads them.
 */
@Service
@Transactional
@RequiredArgsConstructor
public class GrowthLogService {

    static final int LOW_ENERGY = 2;

    private final EntityLookup lookup;
    private final GrowthClock growthClock;
    private final GoalGapRepository goalGapRepository;
    private final SetbackAttemptRepository setbackRepository;
    private final CriticismEntryRepository criticismRepository;
    private final CharacterEntryRepository characterRepository;
    private final RelationshipEntryRepository relationshipRepository;
    private final PassionCheckRepository passionCheckRepository;
    private final DreamRepository dreamRepository;
    private final com.visionmapping.repository.PartnerRepository partnerRepository;
    private final com.visionmapping.repository.HelperRepository helperRepository;
    private final java.time.Clock clock;

    // ---- Gaps per goal (GS-FR-20, BR-13) ----

    @Transactional(readOnly = true)
    public List<GoalGapResponse> gaps(@Nullable Long goalId) {
        Long userId = lookup.userId();
        List<GoalGap> gaps = goalId == null ? goalGapRepository.findByUser_IdAndArchivedFalse(userId)
                : goalGapRepository.findByUser_IdAndGoal_IdAndArchivedFalse(userId, goalId);
        return gaps.stream().sorted(Comparator.comparing(GoalGap::getId)).map(GrowthLogService::gap).toList();
    }

    public GoalGapResponse createGap(GoalGapRequest request) {
        GoalGap gap = GoalGap.builder().user(lookup.currentUser()).goal(lookup.goal(request.goalId())).build();
        fillGap(gap, request);
        return gap(goalGapRepository.save(gap));
    }

    public GoalGapResponse updateGap(Long id, GoalGapRequest request) {
        GoalGap gap = own(goalGapRepository, id, GoalGap::getUser, GoalGap::isArchived);
        gap.setGoal(lookup.goal(request.goalId()));
        fillGap(gap, request);
        return gap(gap);
    }

    public void archiveGap(Long id) {
        own(goalGapRepository, id, GoalGap::getUser, GoalGap::isArchived).setArchived(true);
    }

    /** V68 (GM-FR-05, BR-68-8): a closed gap leaves "Source needed"; reopening brings it back. */
    public GoalGapResponse setGapClosed(Long id, boolean closed) {
        GoalGap gap = own(goalGapRepository, id, GoalGap::getUser, GoalGap::isArchived);
        if (closed && gap.getClosedAt() == null) {
            gap.setClosedAt(java.time.Instant.now(clock));
        } else if (!closed) {
            gap.setClosedAt(null);
        }
        return gap(gap);
    }

    /**
     * V68 (D-68-4, BR-68-4): one source of one type. A partner or helper must
     * be the user's own; anyone else's is "not found". The resource type is
     * kept on resource gaps only (D-68-5).
     */
    private void fillGap(GoalGap gap, GoalGapRequest request) {
        String text = blankToNull(request.source());
        int sources = (text == null ? 0 : 1) + (request.partnerId() == null ? 0 : 1) + (request.helperId() == null ? 0 : 1);
        if (sources > 1) {
            throw new com.visionmapping.exception.BusinessRuleException("Choose one source: a partner, a helper or text.");
        }
        gap.setGapType(request.gapType());
        gap.setDescription(request.description().trim());
        gap.setSource(text);
        gap.setPartner(request.partnerId() == null ? null : ownedSource(partnerRepository, request.partnerId(),
                partner -> partner.getUser().getId(), com.visionmapping.entity.Partner::isArchived));
        gap.setHelper(request.helperId() == null ? null : ownedSource(helperRepository, request.helperId(),
                helper -> helper.getUser().getId(), com.visionmapping.entity.Helper::isArchived));
        gap.setResourceType("RESOURCE".equals(request.gapType()) ? blankToNull(request.resourceType()) : null);
    }

    private <T> T ownedSource(JpaRepository<T, Long> repository, Long id, Function<T, Long> owner,
            java.util.function.Predicate<T> archived) {
        return repository.findById(id)
                .filter(entity -> owner.apply(entity).equals(lookup.userId()) && !archived.test(entity))
                .orElseThrow(() -> new ResourceNotFoundException("We could not find this item."));
    }

    static GoalGapResponse gap(GoalGap gap) {
        return new GoalGapResponse(gap.getId(), gap.getGoal().getId(), gap.getGapType(), gap.getDescription(), gap.getSource(),
                gap.sourceNeeded(), gap.getCreatedAt(),
                gap.getPartner() == null ? null : gap.getPartner().getId(),
                gap.getPartner() == null ? null : gap.getPartner().getName(),
                gap.getHelper() == null ? null : gap.getHelper().getId(),
                gap.getHelper() == null ? null : gap.getHelper().getName(),
                gap.getResourceType(), gap.getClosedAt());
    }

    // ---- Setbacks and attempts (GS-FR-23, BR-14) ----

    @Transactional(readOnly = true)
    public List<SetbackResponse> setbacks(ArchiveFilter filter) {
        return findAllForUser(setbackRepository, lookup.userId(), filter).stream()
                .sorted(Comparator.comparing(SetbackAttempt::getEntryDate).thenComparing(SetbackAttempt::getId).reversed())
                .map(GrowthLogService::setback).toList();
    }

    public SetbackResponse createSetback(SetbackRequest request) {
        AppUser user = lookup.currentUser();
        SetbackAttempt entry = SetbackAttempt.builder().user(user).build();
        fillSetback(entry, request, user);
        return setback(setbackRepository.save(entry));
    }

    public SetbackResponse updateSetback(Long id, SetbackRequest request) {
        SetbackAttempt entry = own(setbackRepository, id, SetbackAttempt::getUser, SetbackAttempt::isArchived);
        fillSetback(entry, request, entry.getUser());
        return setback(entry);
    }

    public void archiveSetback(Long id) {
        own(setbackRepository, id, SetbackAttempt::getUser, SetbackAttempt::isArchived).setArchived(true);
    }

    /** V107 (FR-107-01, FR-107-02): brings an archived entry back as it was. */
    public void restoreSetback(Long id) {
        own(setbackRepository, id, SetbackAttempt::getUser, entry -> false).setArchived(false);
    }

    private void fillSetback(SetbackAttempt entry, SetbackRequest request, AppUser user) {
        if ("COMPLETE".equals(request.status()) && (blankToNull(request.lesson()) == null || blankToNull(request.nextTry()) == null)) {
            throw new BusinessRuleException("Write the lesson and your next try before you mark this complete.");
        }
        entry.setGoal(lookup.optionalGoal(request.goalId()));
        entry.setEntryDate(dateOr(request.entryDate(), user));
        entry.setWhatHappened(request.whatHappened().trim());
        entry.setResult(blankToNull(request.result()));
        entry.setCauses(blankToNull(request.causes()));
        entry.setLesson(blankToNull(request.lesson()));
        entry.setNextTry(blankToNull(request.nextTry()));
        entry.setStatus(request.status());
    }

    static SetbackResponse setback(SetbackAttempt entry) {
        return new SetbackResponse(entry.getId(), entry.getGoal() == null ? null : entry.getGoal().getId(),
                entry.getGoal() == null ? null : entry.getGoal().getTitle(), entry.getEntryDate(), entry.getWhatHappened(),
                entry.getResult(), entry.getCauses(), entry.getLesson(), entry.getNextTry(), entry.getStatus(),
                entry.isArchived());
    }

    // ---- Criticism log (GS-FR-26) ----

    @Transactional(readOnly = true)
    public List<CriticismResponse> criticism(ArchiveFilter filter) {
        return findAllForUser(criticismRepository, lookup.userId(), filter).stream()
                .sorted(Comparator.comparing(CriticismEntry::getEntryDate).thenComparing(CriticismEntry::getId).reversed())
                .map(GrowthLogService::criticism).toList();
    }

    public CriticismResponse createCriticism(CriticismRequest request) {
        AppUser user = lookup.currentUser();
        CriticismEntry entry = CriticismEntry.builder().user(user).build();
        fillCriticism(entry, request, user);
        return criticism(criticismRepository.save(entry));
    }

    public CriticismResponse updateCriticism(Long id, CriticismRequest request) {
        CriticismEntry entry = own(criticismRepository, id, CriticismEntry::getUser, CriticismEntry::isArchived);
        fillCriticism(entry, request, entry.getUser());
        return criticism(entry);
    }

    /** V69 (DC-FR-08): I made this change; ticked means today unless a date is given, unticked clears it. */
    public CriticismResponse setChangeMade(Long id, boolean made, @Nullable LocalDate madeOn) {
        CriticismEntry entry = own(criticismRepository, id, CriticismEntry::getUser, CriticismEntry::isArchived);
        LocalDate today = growthClock.today(entry.getUser());
        if (made && madeOn != null && madeOn.isAfter(today)) {
            throw new BusinessRuleException("Choose today or an earlier day.");
        }
        entry.setChangeMadeOn(made ? (madeOn == null ? today : madeOn) : null);
        return criticism(entry);
    }

    public void archiveCriticism(Long id) {
        own(criticismRepository, id, CriticismEntry::getUser, CriticismEntry::isArchived).setArchived(true);
    }

    /** V107 (FR-107-01, FR-107-02): brings an archived entry back as it was. */
    public void restoreCriticism(Long id) {
        own(criticismRepository, id, CriticismEntry::getUser, entry -> false).setArchived(false);
    }

    private void fillCriticism(CriticismEntry entry, CriticismRequest request, AppUser user) {
        entry.setEntryDate(dateOr(request.entryDate(), user));
        entry.setSource(request.source().trim());
        entry.setWhatSaid(request.whatSaid().trim());
        entry.setUsefulPart(blankToNull(request.usefulPart()));
        entry.setChangePlanned(blankToNull(request.changePlanned()));
    }

    static CriticismResponse criticism(CriticismEntry entry) {
        return new CriticismResponse(entry.getId(), entry.getEntryDate(), entry.getSource(), entry.getWhatSaid(),
                entry.getUsefulPart(), entry.getChangePlanned(), entry.getChangeMadeOn(), entry.isArchived());
    }

    // ---- Character log (GS-FR-28) ----

    @Transactional(readOnly = true)
    public List<CharacterResponse> character(ArchiveFilter filter) {
        return findAllForUser(characterRepository, lookup.userId(), filter).stream()
                .sorted(Comparator.comparing(CharacterEntry::getEntryDate).thenComparing(CharacterEntry::getId).reversed())
                .map(GrowthLogService::character).toList();
    }

    public CharacterResponse createCharacter(CharacterRequest request) {
        AppUser user = lookup.currentUser();
        CharacterEntry entry = CharacterEntry.builder().user(user).build();
        fillCharacter(entry, request, user);
        return character(characterRepository.save(entry));
    }

    public CharacterResponse updateCharacter(Long id, CharacterRequest request) {
        CharacterEntry entry = own(characterRepository, id, CharacterEntry::getUser, CharacterEntry::isArchived);
        fillCharacter(entry, request, entry.getUser());
        return character(entry);
    }

    public void archiveCharacter(Long id) {
        own(characterRepository, id, CharacterEntry::getUser, CharacterEntry::isArchived).setArchived(true);
    }

    /** V107 (FR-107-01, FR-107-02): brings an archived entry back as it was. */
    public void restoreCharacter(Long id) {
        own(characterRepository, id, CharacterEntry::getUser, entry -> false).setArchived(false);
    }

    private void fillCharacter(CharacterEntry entry, CharacterRequest request, AppUser user) {
        entry.setEntryDate(dateOr(request.entryDate(), user));
        entry.setQuality(request.quality().trim());
        entry.setSituation(request.situation().trim());
        entry.setWhatIDid(blankToNull(request.whatIDid()));
        entry.setResult(blankToNull(request.result()));
    }

    static CharacterResponse character(CharacterEntry entry) {
        return new CharacterResponse(entry.getId(), entry.getEntryDate(), entry.getQuality(), entry.getSituation(),
                entry.getWhatIDid(), entry.getResult(), entry.isArchived());
    }

    // ---- Relationship log (GS-FR-29) ----

    @Transactional(readOnly = true)
    public List<RelationshipResponse> relationships(ArchiveFilter filter) {
        return findAllForUser(relationshipRepository, lookup.userId(), filter).stream()
                .sorted(Comparator.comparing(RelationshipEntry::getEntryDate).thenComparing(RelationshipEntry::getId).reversed())
                .map(GrowthLogService::relationship).toList();
    }

    public RelationshipResponse createRelationship(RelationshipRequest request) {
        AppUser user = lookup.currentUser();
        RelationshipEntry entry = RelationshipEntry.builder().user(user).build();
        fillRelationship(entry, request, user);
        return relationship(relationshipRepository.save(entry));
    }

    public RelationshipResponse updateRelationship(Long id, RelationshipRequest request) {
        RelationshipEntry entry = own(relationshipRepository, id, RelationshipEntry::getUser, RelationshipEntry::isArchived);
        fillRelationship(entry, request, entry.getUser());
        return relationship(entry);
    }

    public void archiveRelationship(Long id) {
        own(relationshipRepository, id, RelationshipEntry::getUser, RelationshipEntry::isArchived)
                .setArchived(true);
    }

    /** V107 (FR-107-01, FR-107-02): brings an archived entry back as it was. */
    public void restoreRelationship(Long id) {
        own(relationshipRepository, id, RelationshipEntry::getUser, entry -> false).setArchived(false);
    }

    private void fillRelationship(RelationshipEntry entry, RelationshipRequest request, AppUser user) {
        entry.setEntryDate(dateOr(request.entryDate(), user));
        entry.setPerson(request.person().trim());
        entry.setWhatHappened(request.whatHappened().trim());
        entry.setListenedFirst(request.listenedFirst());
        entry.setAnsweredGently(request.answeredGently());
        entry.setAdmittedPart(request.admittedPart());
        entry.setDidGood(request.didGood());
        entry.setStatus(request.status());
        if (request.outcome() != null) {
            entry.setOutcome(blankToNull(request.outcome()));
        }
    }

    static RelationshipResponse relationship(RelationshipEntry entry) {
        return new RelationshipResponse(entry.getId(), entry.getEntryDate(), entry.getPerson(), entry.getWhatHappened(),
                entry.isListenedFirst(), entry.isAnsweredGently(), entry.isAdmittedPart(), entry.isDidGood(), entry.getStatus(),
                entry.getOutcome(), entry.isArchived());
    }

    // ---- Passion check (GS-FR-27, BR-15) ----

    @Transactional(readOnly = true)
    public PassionCheckResponse passion() {
        AppUser user = lookup.currentUser();
        LocalDate week = GrowthClock.weekStart(growthClock.today(user));
        List<PassionCheck> history = passionCheckRepository.findByUser_IdOrderByWeekStartDesc(user.getId());
        Optional<Dream> current = dreamRepository.findFirstByUser_IdAndCurrentTrueAndArchivedFalse(user.getId());
        PassionCheck thisWeek = history.stream().filter(check -> check.getWeekStart().equals(week)).findFirst().orElse(null);
        boolean revisit = history.size() >= 2 && history.get(0).getEnergy() <= LOW_ENERGY
                && history.get(1).getEnergy() <= LOW_ENERGY;
        return new PassionCheckResponse(week, thisWeek == null ? null : passionView(thisWeek),
                history.stream().map(GrowthLogService::passionView).toList(), revisit,
                current.map(Dream::getId).orElse(null), current.map(Dream::getTitle).orElse(null),
                current.map(Dream::getWhyImportant).orElse(null));
    }

    /** One check per week: saving again this week changes it. */
    public PassionCheckResponse savePassion(PassionCheckRequest request) {
        AppUser user = lookup.currentUser();
        LocalDate week = GrowthClock.weekStart(growthClock.today(user));
        PassionCheck check = passionCheckRepository.findByUser_IdAndWeekStart(user.getId(), week)
                .orElseGet(() -> PassionCheck.builder().user(user).weekStart(week).build());
        check.setEnergy(request.energy());
        check.setWhyMatters(blankToNull(request.whyMatters()));
        check.setDream(dreamRepository.findFirstByUser_IdAndCurrentTrueAndArchivedFalse(user.getId()).orElse(null));
        passionCheckRepository.save(check);
        return passion();
    }

    static PassionCheckView passionView(PassionCheck check) {
        return new PassionCheckView(check.getId(), check.getWeekStart(), check.getDream() == null ? null : check.getDream().getId(),
                check.getEnergy(), check.getWhyMatters());
    }

    // ---- Shared ----

    /** GS-FR-01: the record when it is the caller's own and not archived, else 404. */
    private <T> T own(JpaRepository<T, Long> repository, Long id, Function<T, AppUser> owner, java.util.function.Predicate<T> archived) {
        return repository.findById(id)
                .filter(entity -> owner.apply(entity).getId().equals(lookup.userId()) && !archived.test(entity))
                // V69 (BR-69-7): one plain message for another user's entry or one that does not exist.
                .orElseThrow(() -> new ResourceNotFoundException("We could not find this item."));
    }

    private LocalDate dateOr(@Nullable LocalDate date, AppUser user) {
        return date == null ? growthClock.today(user) : date;
    }

    @Nullable
    static String blankToNull(@Nullable String text) {
        return text == null || text.isBlank() ? null : text.trim();
    }
}
