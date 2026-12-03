package com.visionmapping.service.support;

import static org.assertj.core.api.Assertions.assertThat;

import com.visionmapping.entity.enums.CommunicationStatus;
import com.visionmapping.entity.enums.HelpStatus;
import com.visionmapping.entity.enums.PartnerStatus;
import com.visionmapping.entity.enums.WorkStatus;
import org.junit.jupiter.api.Test;

/** V38.9, V38.10: how each status follows its task or step. */
class PlanActionSyncTest {

    @Test
    void aHelperIsAskedHelpingThenDone() {
        assertThat(PlanActionSync.helpStatusFor(WorkStatus.NOT_STARTED)).isEqualTo(HelpStatus.ASKED);
        assertThat(PlanActionSync.helpStatusFor(WorkStatus.BLOCKED)).isEqualTo(HelpStatus.ASKED);
        assertThat(PlanActionSync.helpStatusFor(WorkStatus.IN_PROGRESS)).isEqualTo(HelpStatus.HELPING);
        assertThat(PlanActionSync.helpStatusFor(WorkStatus.COMPLETED)).isEqualTo(HelpStatus.DONE);
    }

    @Test
    void aPartnerFollowsTheContactFlowAndKeepsAgreedDeclinedAndCompleted() {
        assertThat(PlanActionSync.partnerStatusFor(PartnerStatus.TO_CONTACT, WorkStatus.IN_PROGRESS)).isEqualTo(PartnerStatus.CONTACTED);
        assertThat(PlanActionSync.partnerStatusFor(PartnerStatus.WAITING, WorkStatus.IN_PROGRESS)).isEqualTo(PartnerStatus.WAITING);
        assertThat(PlanActionSync.partnerStatusFor(PartnerStatus.TO_CONTACT, WorkStatus.COMPLETED)).isEqualTo(PartnerStatus.ACTIVE);
        assertThat(PlanActionSync.partnerStatusFor(PartnerStatus.CONTACTED, WorkStatus.COMPLETED)).isEqualTo(PartnerStatus.ACTIVE);
        assertThat(PlanActionSync.partnerStatusFor(PartnerStatus.WAITING, WorkStatus.COMPLETED)).isEqualTo(PartnerStatus.ACTIVE);
        for (PartnerStatus kept : new PartnerStatus[] {PartnerStatus.AGREED, PartnerStatus.DECLINED, PartnerStatus.COMPLETED}) {
            assertThat(PlanActionSync.partnerStatusFor(kept, WorkStatus.COMPLETED)).isEqualTo(kept);
            assertThat(PlanActionSync.partnerStatusFor(kept, WorkStatus.IN_PROGRESS)).isEqualTo(kept);
        }
        assertThat(PlanActionSync.partnerStatusFor(PartnerStatus.TO_CONTACT, WorkStatus.NOT_STARTED)).isEqualTo(PartnerStatus.TO_CONTACT);
    }

    @Test
    void aMessageIsSentThenFollowedUpOnlyWhenItsActionIsCompleted() {
        assertThat(PlanActionSync.messageStatusFor(CommunicationStatus.DRAFT, WorkStatus.IN_PROGRESS)).isEqualTo(CommunicationStatus.DRAFT);
        assertThat(PlanActionSync.messageStatusFor(CommunicationStatus.DRAFT, WorkStatus.COMPLETED)).isEqualTo(CommunicationStatus.SENT);
        assertThat(PlanActionSync.messageStatusFor(CommunicationStatus.SENT, WorkStatus.COMPLETED)).isEqualTo(CommunicationStatus.FOLLOWED_UP);
        assertThat(PlanActionSync.messageStatusFor(CommunicationStatus.REPLIED, WorkStatus.COMPLETED)).isEqualTo(CommunicationStatus.REPLIED);
        assertThat(PlanActionSync.messageStatusFor(CommunicationStatus.CLOSED, WorkStatus.COMPLETED)).isEqualTo(CommunicationStatus.CLOSED);
    }
}
