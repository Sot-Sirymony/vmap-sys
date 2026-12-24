package com.visionmapping.service.emailsignin;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.Test;

/** V93 (NFR-93-09): the daily clean-up. */
class EmailSignInCleanupJobTest {

    @Test
    void deletesOldRequestsEveryDay() {
        EmailSignInService service = mock(EmailSignInService.class);
        when(service.deleteOld()).thenReturn(3).thenReturn(0);
        EmailSignInCleanupJob job = new EmailSignInCleanupJob(service);
        job.deleteOld();
        job.deleteOld();
        verify(service, times(2)).deleteOld();
    }
}
