package com.visionmapping.service;

import com.visionmapping.dto.response.GrowthResponses.ChainPlanResponse;
import com.visionmapping.dto.response.GrowthResponses.DailyEntryExport;
import com.visionmapping.dto.response.GrowthResponses.GrowthExport;
import com.visionmapping.dto.response.GrowthResponses.MonthlyCheckExport;
import com.visionmapping.repository.MonthlyCheckRepository;
import com.visionmapping.service.support.ProverbsText;
import com.visionmapping.entity.ChainPlan;
import com.visionmapping.repository.ChainFullCheckRepository;
import com.visionmapping.repository.ChainPlanRepository;
import com.visionmapping.repository.CharacterEntryRepository;
import com.visionmapping.repository.CriticismEntryRepository;
import com.visionmapping.repository.DailyEntryRepository;
import com.visionmapping.repository.GoalGapRepository;
import com.visionmapping.repository.PassionCheckRepository;
import com.visionmapping.repository.ProfileAssessmentRepository;
import com.visionmapping.repository.RelationshipEntryRepository;
import com.visionmapping.repository.SetbackAttemptRepository;
import com.visionmapping.repository.VerseRepository;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** V66 (GS-NFR-07): every personal growth record of a user, for the account export. */
@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class GrowthExportService {

    private final VerseRepository verseRepository;
    private final DailyEntryRepository dailyEntryRepository;
    private final ProfileAssessmentRepository profileAssessmentRepository;
    private final ChainFullCheckRepository chainFullCheckRepository;
    private final ChainPlanRepository chainPlanRepository;
    private final GoalGapRepository goalGapRepository;
    private final SetbackAttemptRepository setbackRepository;
    private final CriticismEntryRepository criticismRepository;
    private final CharacterEntryRepository characterRepository;
    private final RelationshipEntryRepository relationshipRepository;
    private final PassionCheckRepository passionCheckRepository;
    private final MonthlyCheckRepository monthlyCheckRepository;
    private final ProverbsText proverbs;
    private final org.springframework.jdbc.core.JdbcTemplate jdbc;

    public GrowthExport export(Long userId) {
        return new GrowthExport(
                verseRepository.findByUser_Id(userId).stream().map(verse -> VerseService.toResponse(verse, proverbs)).toList(),
                dailyEntryRepository.findByUser_Id(userId).stream()
                        .map(entry -> new DailyEntryExport(entry.getEntryDate(), entry.getChapter(), entry.isReadDone(),
                                entry.getActionText(), entry.getTopStep() == null ? null : entry.getTopStep().getId(),
                                entry.isStepDone(), entry.getMinutes(), entry.getApplied(), entry.getLesson(),
                                entry.getRoutineSeconds(), entry.getWhatHappened()))
                        .toList(),
                profileAssessmentRepository.findByUser_Id(userId).stream().map(GrowthAssessmentService::profileTake).toList(),
                chainFullCheckRepository.findByUser_Id(userId).stream().map(GrowthAssessmentService::chainTake).toList(),
                chainPlanRepository.findByUser_Id(userId).stream().map(GrowthExportService::plan).toList(),
                goalGapRepository.findByUser_Id(userId).stream().map(GrowthLogService::gap).toList(),
                setbackRepository.findByUser_Id(userId).stream().map(GrowthLogService::setback).toList(),
                criticismRepository.findByUser_Id(userId).stream().map(GrowthLogService::criticism).toList(),
                characterRepository.findByUser_Id(userId).stream().map(GrowthLogService::character).toList(),
                relationshipRepository.findByUser_Id(userId).stream().map(GrowthLogService::relationship).toList(),
                passionCheckRepository.findByUser_Id(userId).stream().map(GrowthLogService::passionView).toList(),
                monthlyCheckRepository.findByUser_Id(userId).stream()
                        .map(check -> new MonthlyCheckExport(check.getMonthStart(), check.getVisionStillFits(),
                                check.getVisionCheckedOn(), check.getNextMonthFocus()))
                        .toList(),
                jdbc.query("select partner_id, from_status, to_status, changed_at from partner_status_changes where user_id = ? order by changed_at, id",
                        (row, index) -> new com.visionmapping.dto.response.GrowthResponses.PartnerStatusChangeExport(row.getLong(1),
                                row.getString(2), row.getString(3), row.getTimestamp(4).toInstant()), userId),
                jdbc.query("select module_number, first_opened_at from module_opens where user_id = ? order by module_number",
                        (row, index) -> new com.visionmapping.dto.response.GrowthResponses.ModuleOpenExport(row.getInt(1),
                                row.getTimestamp(2).toInstant()), userId),
                jdbc.query("select chain_key, week_start, action_text, done_at from chain_week_actions where user_id = ? order by week_start, chain_key",
                        (row, index) -> new com.visionmapping.dto.response.GrowthResponses.WeekActionExport(row.getString(1),
                                row.getDate(2).toLocalDate(), row.getString(3),
                                row.getTimestamp(4) == null ? null : row.getTimestamp(4).toInstant()), userId));
    }

    private static ChainPlanResponse plan(ChainPlan plan) {
        int number = GrowthAssessmentService.CHAINS.indexOf(plan.getChainKey()) + 1;
        return new ChainPlanResponse(plan.getId(), plan.getChainKey(), number, false, null, plan.getLimitingBelief(),
                plan.getCounterStatement(), plan.getWeekAction(), plan.getStatus(), List.of());
    }
}
