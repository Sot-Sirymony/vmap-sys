package com.visionmapping.service;

import static com.visionmapping.service.support.ServiceSupport.isBlank;

import com.visionmapping.dto.request.SituationFieldsRequest;
import com.visionmapping.dto.request.SituationPartRequest;
import com.visionmapping.dto.response.CurrentSituationResponse;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.CurrentSituation;
import com.visionmapping.entity.Helper;
import com.visionmapping.entity.SituationCustomField;
import com.visionmapping.entity.SituationEntry;
import com.visionmapping.entity.enums.Currency;
import com.visionmapping.entity.enums.SituationFieldType;
import com.visionmapping.entity.enums.SituationPart;
import com.visionmapping.entity.enums.SituationSource;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.exception.ResourceNotFoundException;
import com.visionmapping.repository.AppUserRepository;
import com.visionmapping.repository.CurrentSituationRepository;
import com.visionmapping.repository.HelperRepository;
import com.visionmapping.repository.SituationCustomFieldRepository;
import com.visionmapping.repository.SituationEntryRepository;
import com.visionmapping.service.support.EntityLookup;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V134 (FR-134-01 to 08): My situation, what a person has today. One for each person, used for all their dreams.
 * Every read and write is about the caller's own rows (BR-134-1); no value of it is ever logged (NFR-134-04).
 */
@Service
@Transactional
@RequiredArgsConstructor
public class CurrentSituationService {

    /** FR-134-07: after this many days the page asks if it is still right. */
    static final Duration CHECK_AFTER = Duration.ofDays(30);

    private final EntityLookup lookup;
    private final CurrentSituationRepository situations;
    private final SituationEntryRepository entries;
    private final SituationCustomFieldRepository fields;
    private final HelperRepository helpers;
    private final AppUserRepository users;
    private final Clock clock;

    @Transactional(readOnly = true)
    public CurrentSituationResponse mine() {
        return forUser(lookup.userId());
    }

    /** Also the account's data export (NFR-134-07). */
    @Transactional(readOnly = true)
    public CurrentSituationResponse forUser(Long userId) {
        AppUser user = users.findById(userId).orElseThrow();
        CurrentSituation situation = situations.findByUser_Id(userId).orElseGet(CurrentSituation::new);
        List<CurrentSituationResponse.Entry> rows = entries.findByUser_IdOrderBySortOrderAscIdAsc(userId).stream()
                .map(CurrentSituationService::toResponse).toList();
        List<CurrentSituationResponse.Field> own = fields.findByUser_IdOrderBySortOrderAscIdAsc(userId).stream()
                .map(CurrentSituationService::toResponse).toList();
        Instant checked = situation.getCheckedAt();
        return new CurrentSituationResponse(situation.getId() != null, situation.getRoleTitle(), situation.getOrganisation(),
                situation.getRoleSince(), situation.getDuties(), situation.getBackground(), situation.getTools(),
                situation.getLimits(), user.getPlanHoursPerWeek(), rows, own,
                marked(situation::isNoAi), marked(situation::isPrivate), checked,
                checked != null && checked.plus(CHECK_AFTER).isBefore(Instant.now(clock)));
    }

    /** FR-134-01: saves one part; the others stay as they are. */
    public CurrentSituationResponse savePart(SituationPart part, SituationPartRequest request) {
        AppUser user = lookup.currentUser();
        CurrentSituation situation = checkedNow(user);
        switch (part) {
            case WORK -> {
                situation.setRoleTitle(clean(request.roleTitle()));
                situation.setOrganisation(clean(request.organisation()));
                situation.setRoleSince(request.roleSince());
                situation.setDuties(clean(request.duties()));
            }
            case BACKGROUND -> situation.setBackground(clean(request.background()));
            case RESOURCES -> {
                situation.setTools(clean(request.tools()));
                situation.setLimits(clean(request.limits()));
                // FR-134-03: the plan's own hours a week, never a second number.
                users.findById(user.getId()).orElseThrow().setPlanHoursPerWeek(request.hoursPerWeek());
            }
            case SKILLS -> { }
        }
        situation.mark(part, request.noAi(), request.keepPrivate());
        saveEntries(user, part, request.entries() == null ? List.of() : request.entries());
        return forUser(user.getId());
    }

    /** FR-134-04. */
    public CurrentSituationResponse saveFields(SituationFieldsRequest request) {
        AppUser user = lookup.currentUser();
        checkedNow(user);
        List<SituationCustomField> before = fields.findByUser_IdOrderBySortOrderAscIdAsc(user.getId());
        Map<Long, SituationCustomField> known = byId(before, SituationCustomField::getId);
        int order = 0;
        for (SituationFieldsRequest.Field wanted : request.fields()) {
            SituationCustomField field = wanted.id() == null
                    ? SituationCustomField.builder().user(user).build()
                    : take(known, wanted.id(), "Field");
            field.setName(wanted.name().strip());
            field.setType(wanted.type());
            field.setValue(checkedValue(wanted));
            field.setCurrency(wanted.type() == SituationFieldType.MONEY ? wanted.currency() : null);
            field.setEffect(wanted.effect());
            field.setNoAi(wanted.noAi());
            field.setKeepPrivate(wanted.keepPrivate());
            field.setSortOrder(order++);
            fields.save(field);
        }
        fields.deleteAll(known.values());
        return forUser(user.getId());
    }

    /** FR-134-07: "Yes, still right". */
    public CurrentSituationResponse stillRight() {
        AppUser user = lookup.currentUser();
        checkedNow(user);
        return forUser(user.getId());
    }

    private CurrentSituation checkedNow(AppUser user) {
        // The row of the account is held, so two first saves at once cannot both make a situation.
        users.lockForNewCode(user.getId());
        CurrentSituation situation = situations.findByUser_Id(user.getId())
                .orElseGet(() -> CurrentSituation.builder().user(user).build());
        situation.setCheckedAt(Instant.now(clock));
        return situations.save(situation);
    }

    private void saveEntries(AppUser user, SituationPart part, List<SituationPartRequest.Entry> wantedRows) {
        Map<Long, SituationEntry> known = byId(entries.findByUser_IdOrderBySortOrderAscIdAsc(user.getId()).stream()
                .filter(row -> row.getKind().part() == part).toList(), SituationEntry::getId);
        int order = 0;
        for (SituationPartRequest.Entry wanted : wantedRows) {
            if (wanted.kind().part() != part) {
                throw new BusinessRuleException("This row belongs to another part of the page.");
            }
            if (wanted.startDate() != null && wanted.endDate() != null && wanted.endDate().isBefore(wanted.startDate())) {
                throw new BusinessRuleException("The end date is before the start date.");
            }
            SituationEntry row = wanted.id() == null
                    ? SituationEntry.builder().user(user).build()
                    : take(known, wanted.id(), "Row");
            row.setKind(wanted.kind());
            row.setTitle(wanted.title().strip());
            row.setDetails(clean(wanted.details()));
            row.setStartDate(wanted.startDate());
            row.setEndDate(wanted.endDate());
            row.setEvidence(clean(wanted.evidence()));
            row.setSource(wanted.source() == null ? SituationSource.TYPED : wanted.source());
            row.setPartner(lookup.optionalPartner(wanted.partnerId()));
            row.setHelper(helper(wanted.helperId()));
            row.setSortOrder(order++);
            entries.save(row);
        }
        entries.deleteAll(known.values());
    }

    private @Nullable Helper helper(@Nullable Long id) {
        return id == null ? null : lookup.ownedBy(helpers::findById, found -> found.getUser().getId(), "Helper", id);
    }

    private static String checkedValue(SituationFieldsRequest.Field field) {
        String value = field.value().strip();
        switch (field.type()) {
            case NUMBER -> number(value);
            case MONEY -> {
                BigDecimal amount = number(value);
                if (field.currency() == null) {
                    throw new BusinessRuleException("Choose a currency for " + field.name().strip() + ".");
                }
                if (amount.signum() < 0) {
                    throw new BusinessRuleException("An amount cannot be less than 0.");
                }
                if (amount.stripTrailingZeros().scale() > (field.currency() == Currency.KHR ? 0 : 2)) {
                    throw new BusinessRuleException("Write USD with at most two decimals, and KHR without decimals.");
                }
            }
            case DATE -> {
                try {
                    LocalDate.parse(value);
                } catch (DateTimeParseException exception) {
                    throw new BusinessRuleException("Choose a date for " + field.name().strip() + ".");
                }
            }
            case YES_NO -> {
                if (!value.equals("YES") && !value.equals("NO")) {
                    throw new BusinessRuleException("Choose Yes or No for " + field.name().strip() + ".");
                }
            }
            case TEXT -> { }
        }
        return value;
    }

    private static BigDecimal number(String value) {
        if (!value.matches("-?\\d{1,12}(\\.\\d{1,6})?")) {
            throw new BusinessRuleException("Write a number with digits only, such as 1500 or 12.5.");
        }
        return new BigDecimal(value);
    }

    private static List<SituationPart> marked(java.util.function.Predicate<SituationPart> mark) {
        return Arrays.stream(SituationPart.values()).filter(mark).toList();
    }

    private static <T> Map<Long, T> byId(List<T> rows, Function<T, Long> id) {
        return rows.stream().collect(Collectors.toMap(id, Function.identity(), (a, b) -> a, java.util.LinkedHashMap::new));
    }

    /** Takes the row out of the known ones, so what is left at the end was removed. Another person's id is unknown here. */
    private static <T> T take(Map<Long, T> known, Long id, String label) {
        T row = known.remove(id);
        if (row == null) {
            throw new ResourceNotFoundException(label + " not found: " + id);
        }
        return row;
    }

    private static @Nullable String clean(@Nullable String text) {
        return isBlank(text) ? null : text.strip();
    }

    static CurrentSituationResponse.Entry toResponse(SituationEntry row) {
        return new CurrentSituationResponse.Entry(row.getId(), row.getKind(), row.getTitle(), row.getDetails(), row.getStartDate(),
                row.getEndDate(), row.getEvidence(), row.getSource(), row.getPartner() == null ? null : row.getPartner().getId(),
                row.getHelper() == null ? null : row.getHelper().getId());
    }

    static CurrentSituationResponse.Field toResponse(SituationCustomField field) {
        return new CurrentSituationResponse.Field(field.getId(), field.getName(), field.getType(), field.getValue(),
                field.getCurrency(), field.getEffect(), field.isNoAi(), field.isKeepPrivate());
    }
}
