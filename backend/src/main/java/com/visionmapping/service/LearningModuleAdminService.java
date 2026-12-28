package com.visionmapping.service;

import com.visionmapping.dto.request.ModuleContentRequest;
import com.visionmapping.dto.request.ModuleRestoreRequest;
import com.visionmapping.dto.response.LearningModuleDetailResponse.Field;
import com.visionmapping.dto.response.ModuleContentResponse;
import com.visionmapping.dto.response.ModuleContentResponse.PreviousText;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.LearningModule;
import com.visionmapping.entity.LearningModuleContent;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.exception.ResourceNotFoundException;
import com.visionmapping.exception.StateConflictException;
import com.visionmapping.repository.LearningModuleContentRepository;
import com.visionmapping.repository.LearningModuleRepository;
import com.visionmapping.security.Permission;
import com.visionmapping.security.PermissionService;
import com.visionmapping.security.audit.SecurityAudit;
import com.visionmapping.security.audit.SecurityEventType;
import com.visionmapping.service.support.EntityLookup;
import jakarta.persistence.EntityManager;
import java.time.Clock;
import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.core.JacksonException;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

/**
 * FR-78: editing module text and order without a code change. Modules are shared
 * by every account on this server, so this is the one V8 feature that needs the
 * ADMIN role.
 */
@Service
@Transactional
@RequiredArgsConstructor
public class LearningModuleAdminService {

    private static final String DEFAULT_LANGUAGE = "en";
    private static final Set<String> LANGUAGES = Set.of(DEFAULT_LANGUAGE, "km");
    private static final int ORDER_SHIFT = 1000;
    private static final TypeReference<List<Field>> FIELDS = new TypeReference<>() { };

    private final EntityLookup lookup;
    private final ObjectMapper objectMapper;
    private final JdbcTemplate jdbcTemplate;
    private final EntityManager entityManager;
    private final LearningModuleRepository moduleRepository;
    private final LearningModuleContentRepository contentRepository;
    private final PermissionService permissions;
    private final Clock clock;

    @Transactional(readOnly = true)
    public List<ModuleContentResponse> listContent(String language) {
        requireAdmin();
        requireLanguage(language);
        return moduleRepository.findAllByOrderByPositionAsc().stream()
                .map(module -> toResponse(module, language))
                .toList();
    }

    @SecurityAudit(value = SecurityEventType.MODULE_CONTENT_CHANGED, target = "module")
    public ModuleContentResponse updateContent(Integer number, String language, ModuleContentRequest request) {
        requireAdmin();
        requireLanguage(language);
        LearningModule module = moduleRepository.findById(number)
                .orElseThrow(() -> new ResourceNotFoundException("Module not found: " + number));
        LearningModuleContent english = contentRepository.findByModuleNumberAndLanguage(number, DEFAULT_LANGUAGE).orElseThrow();
        LearningModuleContent content = contentRepository.findForChange(number, language)
                .orElseGet(() -> LearningModuleContent.builder()
                        .moduleNumber(number)
                        .language(language)
                        .fieldsJson(english.getFieldsJson())
                        .build());
        requireVersion(content, request.version());
        String fieldsJson = relabel(content.getFieldsJson(), request.fieldLabels());
        boolean changed = !(request.title().equals(content.getTitle())
                && request.summary().equals(content.getSummary())
                && request.guidance().equals(content.getGuidance())
                && request.exerciseInstructions().equals(content.getExerciseInstructions())
                && Objects.equals(fieldsJson, content.getFieldsJson()));
        // Saving the same text again must not push the earlier one out.
        if (changed) {
            keepAsPrevious(content);
            content.setTitle(request.title());
            content.setSummary(request.summary());
            content.setGuidance(request.guidance());
            content.setExerciseInstructions(request.exerciseInstructions());
            content.setFieldsJson(fieldsJson);
            markChanged(content);
        }
        contentRepository.saveAndFlush(content);
        return toResponse(module, language);
    }

    /**
     * V119 (FR-119-10, D-119-2): swaps the text with the one from before the last change, so bringing it back can be
     * taken back the same way.
     */
    @SecurityAudit(value = SecurityEventType.MODULE_CONTENT_CHANGED, target = "module")
    public ModuleContentResponse restorePrevious(Integer number, String language, ModuleRestoreRequest request) {
        requireAdmin();
        requireLanguage(language);
        LearningModule module = moduleRepository.findById(number)
                .orElseThrow(() -> new ResourceNotFoundException("Module not found: " + number));
        LearningModuleContent content = contentRepository.findForChange(number, language)
                .filter(text -> text.getPreviousTitle() != null)
                .orElseThrow(() -> new BusinessRuleException("There is no earlier text to bring back."));
        requireVersion(content, request.version());
        String title = content.getPreviousTitle();
        String summary = content.getPreviousSummary();
        String guidance = content.getPreviousGuidance();
        String instructions = content.getPreviousExerciseInstructions();
        String fieldsJson = content.getPreviousFieldsJson();
        keepAsPrevious(content);
        content.setTitle(title);
        content.setSummary(summary);
        content.setGuidance(guidance);
        content.setExerciseInstructions(instructions);
        content.setFieldsJson(fieldsJson);
        markChanged(content);
        contentRepository.saveAndFlush(content);
        return toResponse(module, language);
    }

    /**
     * Written with SQL in two passes because position is unique: moving modules
     * one at a time would collide partway through. Progress is unaffected, since
     * completions are stored against the module number.
     */
    @SecurityAudit(value = SecurityEventType.MODULE_CONTENT_CHANGED)
    public void reorder(List<Integer> orderedNumbers) {
        requireAdmin();
        Set<Integer> known = new HashSet<>(moduleRepository.findAll().stream().map(LearningModule::getNumber).toList());
        if (orderedNumbers.size() != known.size() || !known.equals(new HashSet<>(orderedNumbers))) {
            throw new BusinessRuleException("The order must include every module exactly once.");
        }
        entityManager.clear();
        jdbcTemplate.update("UPDATE learning_modules SET position = position + ?", ORDER_SHIFT);
        for (int index = 0; index < orderedNumbers.size(); index++) {
            jdbcTemplate.update("UPDATE learning_modules SET position = ? WHERE module_number = ?", index + 1, orderedNumbers.get(index));
        }
    }

    /** NFR-119-02: a change that started from another text than the one saved now is refused, not merged. */
    private static void requireVersion(LearningModuleContent content, @Nullable Integer version) {
        if (version != null && !version.equals(content.getTextVersion())) {
            throw new StateConflictException("Someone else changed this text in the meantime. Load the newest text, then make your change again.");
        }
    }

    /** A language that had no text of its own yet has nothing to keep. */
    private static void keepAsPrevious(LearningModuleContent content) {
        content.setPreviousTitle(content.getTitle());
        content.setPreviousSummary(content.getSummary());
        content.setPreviousGuidance(content.getGuidance());
        content.setPreviousExerciseInstructions(content.getExerciseInstructions());
        content.setPreviousFieldsJson(content.getTitle() == null ? null : content.getFieldsJson());
    }

    private void markChanged(LearningModuleContent content) {
        content.setTextVersion(content.getTextVersion() + 1);
        content.setChangedAt(Instant.now(clock));
        content.setChangedBy(lookup.currentUser());
    }

    private @Nullable PreviousText previousOf(LearningModuleContent text) {
        if (text.getPreviousTitle() == null) {
            return null;
        }
        AppUser changedBy = text.getChangedBy();
        return new PreviousText(text.getPreviousTitle(), text.getPreviousSummary(), text.getPreviousGuidance(),
                text.getPreviousExerciseInstructions(), parseFields(text.getPreviousFieldsJson()), text.getChangedAt(),
                changedBy == null ? null : changedBy.getFullName());
    }

    private ModuleContentResponse toResponse(LearningModule module, String language) {
        Optional<LearningModuleContent> translated = contentRepository.findByModuleNumberAndLanguage(module.getNumber(), language);
        LearningModuleContent text = translated
                .orElseGet(() -> contentRepository.findByModuleNumberAndLanguage(module.getNumber(), DEFAULT_LANGUAGE).orElseThrow());
        return new ModuleContentResponse(module.getNumber(), module.getPosition(), language, translated.isPresent(), text.getTitle(),
                text.getSummary(), text.getGuidance(), text.getExerciseInstructions(), parseFields(text.getFieldsJson()),
                translated.map(LearningModuleContent::getTextVersion).orElse(0), translated.map(this::previousOf).orElse(null));
    }

    private String relabel(@Nullable String fieldsJson, @Nullable Map<String, String> labels) {
        if (fieldsJson == null || labels == null) {
            return fieldsJson;
        }
        List<Field> fields = parseFields(fieldsJson).stream()
                .map(field -> {
                    String label = labels.get(field.key());
                    return label == null || label.isBlank() ? field : new Field(field.key(), label, field.type());
                })
                .toList();
        try {
            return objectMapper.writeValueAsString(fields);
        } catch (JacksonException exception) {
            throw new IllegalStateException("Could not serialize module fields", exception);
        }
    }

    private List<Field> parseFields(@Nullable String fieldsJson) {
        if (fieldsJson == null) {
            return List.of();
        }
        try {
            return objectMapper.readValue(fieldsJson, FIELDS);
        } catch (JacksonException exception) {
            throw new IllegalStateException("Could not read stored module fields", exception);
        }
    }

    private static void requireLanguage(String language) {
        if (!LANGUAGES.contains(language)) {
            throw new BusinessRuleException("That language is not supported.");
        }
    }

    private void requireAdmin() {
        permissions.require(lookup.currentUser(), Permission.MANAGE_MODULE_CONTENT, "Only an administrator can edit module content.");
    }
}
