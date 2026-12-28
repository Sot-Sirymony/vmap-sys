package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.clearInvocations;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.timeout;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.visionmapping.entity.enums.ReminderSendState;
import com.visionmapping.service.AuthSessionService;
import com.visionmapping.service.push.WebPushSender;
import java.time.Duration;
import java.time.temporal.ChronoUnit;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.support.TransactionTemplate;
import tools.jackson.databind.JsonNode;

/** V87 Phase 5 (FR-87-17 to FR-87-24): reminders as notifications on a person's own devices. The keys are the example ones of RFC 8291. */
@TestPropertySource(properties = {"app.push.public-key=" + ReminderDeviceV87FlowTests.KEY,
        "app.push.private-key=yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw", "app.reminders.test-wait=3s"})
class ReminderDeviceV87FlowTests extends ReminderFlowSupport {

    static final String KEY = "BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8";
    private static final String BROWSER_KEY = "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4";

    @MockitoBean
    private WebPushSender sender;
    @Autowired
    private AuthSessionService sessions;
    @Autowired
    private TransactionTemplate transactions;

    @BeforeEach
    void everyDeviceAnswers() {
        when(sender.send(any(), any(), anyString())).thenReturn(WebPushSender.Result.SENT);
        answer(ReminderSendState.SENT);
    }

    /** FR-87-17 to FR-87-20 and NFR-87-10: my list, my choice of place, and nobody else's device. */
    @Test
    void aDeviceIsTurnedOnListedAndRemoved() throws Exception {
        remindersOn(token, Map.of("enabled", true));
        devices(token).andExpect(jsonPath("$.available").value(true)).andExpect(jsonPath("$.publicKey").value(KEY))
                .andExpect(jsonPath("$.place").value("EMAIL")).andExpect(jsonPath("$.devices").isEmpty());

        String address = address();
        turnOn(token, address).andExpect(status().isOk()).andExpect(jsonPath("$.place").value("BOTH"))
                .andExpect(jsonPath("$.devices[0].label").value("Chrome on Android")).andExpect(jsonPath("$.devices[0].endpoint").doesNotExist());
        long id = objectMapper.readTree(turnOn(token, address).andReturn().getResponse().getContentAsString()).at("/devices/0/id").asLong();
        assertThat(count()).isEqualTo(1);

        String other = register("v87-device-" + System.nanoTime() + "@example.com");
        remove(other, id).andExpect(status().isNotFound());
        assertThat(count()).isEqualTo(1);
        remindersOn(token, Map.of("enabled", true, "place", "DEVICE"));
        remove(token, id).andExpect(status().isOk()).andExpect(jsonPath("$.nowhere").value(true));
        remindersOn(token, Map.of("enabled", false));
        devices(token).andExpect(jsonPath("$.nowhere").value(false));

        // The next person to turn it on in the same browser gets it, and the first one no longer does.
        turnOn(token, address);
        turnOn(other, address).andExpect(status().isOk());
        assertThat(count()).isZero();
    }

    /** NFR-87-04: an address outside the browsers' push services, a wrong key and an eleventh device are refused. */
    @Test
    void aFalseDeviceIsRefused() throws Exception {
        turnOn(token, "https://intranet.example/hook").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("This browser's notification address was not accepted."));
        send(post("/api/reminders/devices"), token, Map.of("endpoint", address(), "p256dh", "AAAA", "auth", "BTBZMqHH6r4Tts7J_aSIgg", "label", "x"))
                .andExpect(status().isBadRequest());
        for (int device = 0; device < 10; device++) {
            turnOn(token, address()).andExpect(status().isOk());
        }
        turnOn(token, address()).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("You can have up to 10 devices. Remove one first."));
    }

    /** AC-87-10 and BR-87-2: both places get one message, and the notification has counts and no title. */
    @Test
    void aNotificationShowsCountsOnly() throws Exception {
        long step = step(TODAY.plusDays(30));
        task(step, "Secret plan", TODAY, "HIGH");
        task(step, "Other plan", TODAY, "HIGH");
        task(step, "Old plan", TODAY.minusDays(1), "HIGH");
        remindersOn(token, Map.of("enabled", true));
        turnOn(token, address());

        run(at(9));
        JsonNode notice = notice("morning");
        verify(mailer).send(eq(email), any(), any());
        assertThat(notice.get("title").asString()).isEqualTo("Vision Map");
        assertThat(notice.get("body").asString()).isEqualTo("2 tasks are due today, 1 task is late");
        assertThat(notice.get("url").asString()).isEqualTo("https://vms.example/today");
        assertThat(notice.get("buttons").isEmpty()).isTrue();
        assertThat(notice.toString()).doesNotContain("plan");
        awaitStates(2);

        clearInvocations(sender, mailer);
        run(at(10));
        verify(sender, never()).send(any(), any(), anyString());
        verify(mailer, never()).send(anyString(), any(), any());
    }

    /** FR-87-21, FR-87-22: names and buttons only when the person asked for names and one item is due. */
    @Test
    void namesAndButtonsAreAChoice() throws Exception {
        long task = task(step(TODAY.plusDays(30)), "Call the bank", TODAY, "HIGH");
        turnOn(token, address());
        remindersOn(token, Map.of("enabled", true, "place", "DEVICE", "showTitles", true));

        run(at(9));
        JsonNode notice = notice("morning");
        assertThat(notice.get("body").asString()).isEqualTo("Call the bank");
        assertThat(notice.at("/buttons/0/title").asString()).isEqualTo("Open");
        assertThat(notice.at("/buttons/0/url").asString()).isEqualTo("https://vms.example/tasks/" + task);
        assertThat(notice.at("/buttons/1/title").asString()).isEqualTo("Move to tomorrow");
        assertThat(notice.at("/buttons/1/url").asString()).startsWith("https://vms.example/reminder#");
        verify(mailer, never()).send(anyString(), any(), any());

        // Two items: a name and how many more, without buttons.
        String second = "v87-names-" + System.nanoTime() + "@example.com";
        token = register(second);
        email = second;
        long step = step(TODAY.plusDays(30));
        task(step, "First", TODAY, "HIGH");
        task(step, "Second", TODAY, "LOW");
        turnOn(token, address());
        remindersOn(token, Map.of("enabled", true, "place", "DEVICE", "showTitles", true));
        clearInvocations(sender);
        run(at(9));
        notice = notice("morning");
        assertThat(notice.get("body").asString()).isEqualTo("First and 1 more");
        assertThat(notice.get("buttons").isEmpty()).isTrue();
    }

    /** The other messages on a phone: the evening, a day with only a report, and the return message. */
    @Test
    void eveningReportAndReturnMessagesFitOnOneLine() throws Exception {
        turnOn(token, address());
        remindersOn(token, Map.of("enabled", true, "evening", true, "place", "DEVICE", "reportReminder", "WEEKLY",
                "reportReminderDay", TODAY.getDayOfWeek().getValue()));
        jdbc.update("update app_users set streamline_nudges_enabled = false where email = ?", email);
        run(at(19));
        assertThat(notice("evening").get("url").asString()).isEqualTo("https://vms.example/today?close=1");
        assertThat(notice("morning").get("body").asString()).isIn("Time for your report", "Your weekly review is due");

        clearInvocations(sender);
        run(at(9).plus(3, ChronoUnit.DAYS));
        JsonNode notice = notice("morning");
        assertThat(notice.get("body").asString()).isEqualTo("One small step is enough to begin again.");
        assertThat(notice.get("url").asString()).isEqualTo("https://vms.example/today?catchup=1");

        clearInvocations(sender);
        jdbc.update("update app_users set language = 'km', reminder_show_titles = true where email = ?", email);
        run(at(9).plus(14, ChronoUnit.DAYS));
        assertThat(notice("morning").get("body").asString()).contains("យើងនឹងឈប់ផ្ញើសារសម្រាប់ពេលនេះ");
    }

    /** FR-87-23 and V118 (FR-118-18, FR-118-20): a device that no longer exists stops, stays in the list, and is turned on again or removed. */
    @Test
    void aDeviceThatIsGoneStops() throws Exception {
        task(step(TODAY.plusDays(30)), "Call the bank", TODAY, "HIGH");
        turnOn(token, address());
        remindersOn(token, Map.of("enabled", true, "place", "DEVICE"));
        when(sender.send(any(), any(), anyString())).thenReturn(WebPushSender.Result.GONE);
        run(at(9));
        await().atMost(Duration.ofSeconds(5)).until(() -> "SKIPPED".equals(jdbc.queryForObject(
                "select max(state) from reminder_sends where user_id = ?", String.class, userId(email))));
        JsonNode list = objectMapper.readTree(devices(token).andExpect(jsonPath("$.nowhere").value(true))
                .andExpect(jsonPath("$.notArriving").value(true)).andExpect(jsonPath("$.devices[0].stoppedAt").isNotEmpty())
                .andReturn().getResponse().getContentAsString());
        mockMvc.perform(get("/api/account/reminders").header("Authorization", "Bearer " + token))
                .andExpect(jsonPath("$.last.result").value("FAILED")).andExpect(jsonPath("$.last.reasons[0]").value("DEVICE_STOPPED"));

        clearInvocations(sender);
        run(at(9).plus(1, ChronoUnit.DAYS));
        verify(sender, never()).send(any(), any(), anyString());

        send(post("/api/reminders/devices"), token, Map.of("endpoint", address(), "p256dh", BROWSER_KEY, "auth", "BTBZMqHH6r4Tts7J_aSIgg",
                "label", "Chrome on Android", "replaces", list.at("/devices/0/id").asLong())).andExpect(status().isOk())
                .andExpect(jsonPath("$.devices.length()").value(1)).andExpect(jsonPath("$.devices[0].stoppedAt").value((Object) null))
                .andExpect(jsonPath("$.nowhere").value(false)).andExpect(jsonPath("$.notArriving").value(false));
    }

    /** FR-87-24: the test says for each chosen place how it went. */
    @Test
    void theTestAnswersForEachPlace() throws Exception {
        turnOn(token, address());
        remindersOn(token, Map.of("enabled", true));
        answer(ReminderSendState.FAILED);
        test().andExpect(jsonPath("$.test.email").value("FAILED")).andExpect(jsonPath("$.test.device").value("SENT"));

        remindersOn(token, Map.of("enabled", true, "place", "DEVICE"));
        when(sender.send(any(), any(), anyString())).thenReturn(WebPushSender.Result.FAILED);
        test().andExpect(jsonPath("$.test.email").value((Object) null)).andExpect(jsonPath("$.test.device").value("FAILED"));
        jdbc.update("delete from push_devices where user_id = ?", userId(email));
        test().andExpect(jsonPath("$.test.device").value("NO_DEVICE"));
    }

    /** A new password ends the devices too, so nobody else keeps seeing the reminders. */
    @Test
    void aPasswordResetEndsTheDevices() throws Exception {
        turnOn(token, address());
        transactions.executeWithoutResult(status -> sessions.endAllSessions(userId(email)));
        assertThat(count()).isZero();
    }

    private ResultActions test() throws Exception {
        return mockMvc.perform(post("/api/account/reminders/test").header("Authorization", "Bearer " + token)).andExpect(status().isOk());
    }

    private JsonNode notice(String topic) {
        ArgumentCaptor<byte[]> message = ArgumentCaptor.forClass(byte[].class);
        verify(sender, timeout(5000)).send(any(), message.capture(), eq(topic));
        return objectMapper.readTree(message.getValue());
    }

    private void awaitStates(int sent) {
        await().atMost(Duration.ofSeconds(5)).until(() -> sent == jdbc.queryForObject(
                "select count(*) from reminder_sends where state = 'SENT' and user_id = ?", Integer.class, userId(email)));
    }

    private int count() {
        return jdbc.queryForObject("select count(*) from push_devices where user_id = ?", Integer.class, userId(email));
    }

    private ResultActions devices(String who) throws Exception {
        return mockMvc.perform(get("/api/reminders/devices").header("Authorization", "Bearer " + who)).andExpect(status().isOk());
    }

    private ResultActions turnOn(String who, String address) throws Exception {
        return send(post("/api/reminders/devices"), who,
                Map.of("endpoint", address, "p256dh", BROWSER_KEY, "auth", "BTBZMqHH6r4Tts7J_aSIgg", "label", "Chrome on Android"));
    }

    private ResultActions remove(String who, long id) throws Exception {
        return mockMvc.perform(delete("/api/reminders/devices/" + id).header("Authorization", "Bearer " + who));
    }

    private static String address() {
        return "https://fcm.googleapis.com/fcm/send/" + System.nanoTime();
    }
}
