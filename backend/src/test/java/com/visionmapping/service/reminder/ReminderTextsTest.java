package com.visionmapping.service.reminder;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.visionmapping.service.mail.ReminderMail;
import com.visionmapping.service.reminder.ReminderMessage.Line;
import com.visionmapping.service.reminder.ReminderMessage.Link;
import com.visionmapping.service.reminder.ReminderMessage.Section;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Properties;
import java.util.TreeSet;
import java.util.regex.Pattern;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.ClassPathResource;

/** V87 (FR-87-02, FR-87-03, FR-87-07): the words, the addresses and the email layout. */
class ReminderTextsTest {

    private static final Pattern NAME = Pattern.compile("\\{\\w+}");
    private final ReminderTexts texts = new ReminderTexts();

    @Test
    void bothLanguagesHaveTheSameKeysAndKhmerUsesOnlyNamesEnglishHas() throws Exception {
        Properties english = load("en");
        Properties khmer = load("km");
        assertThat(khmer.stringPropertyNames()).isEqualTo(english.stringPropertyNames());
        for (String key : english.stringPropertyNames()) {
            assertThat(khmer.getProperty(key)).as(key).isNotBlank();
            assertThat(names(english.getProperty(key))).as(key).containsAll(names(khmer.getProperty(key)));
        }
    }

    @Test
    void noSavedLanguageReadsEnglishAndATitleIsNeverReadAsATemplate() {
        assertThat(texts.in(null).language()).isEqualTo("en");
        assertThat(texts.in("km").text("open.today")).isEqualTo("បើកថ្ងៃនេះ");
        assertThat(texts.in("en").counted("lead.due", 3, "title", "Buy {count} lamps"))
                .isEqualTo("3 tasks are due today. The first is Buy {count} lamps.");
        assertThat(texts.in("en").counted("items.late", 1)).isEqualTo("1 day late");
        ReminderTexts.Words english = texts.in("en");
        assertThatThrownBy(() -> english.text("no.such.key")).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> english.text("hello")).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void linksStartAtTheSiteAndTheOlderSettingsStillWin() {
        ReminderSite site = new ReminderSite("https://vms.example/, https://other.example", "", "", "", "https://api.example/");
        assertThat(site.today()).isEqualTo("https://vms.example/today");
        assertThat(site.week()).isEqualTo("https://vms.example/tasks?view=week");
        assertThat(site.reports()).isEqualTo("https://vms.example/vision-map/reports");
        ReminderSite set = new ReminderSite("https://vms.example", "https://a.example/t", "https://a.example/w", "https://a.example/r", "https://api.example");
        assertThat(List.of(set.today(), set.week(), set.reports()))
                .containsExactly("https://a.example/t", "https://a.example/w", "https://a.example/r");
    }

    @Test
    void theEmailHasOneButtonAndEscapesWhatPeopleWrote() {
        ReminderMail mail = ReminderMailLayout.render(new ReminderMessage("km", "1 due today", "Hello <b>Sok</b>,", Line.of("One & only"),
                List.of(new Section("Due", List.of(Line.of("<script>x</script>", new Link("Done", "https://vms.example/a?x=1&y=2")))),
                        new Section(null, List.of(Line.of("Keep going.")))),
                new Link("Open today", "https://vms.example/today"), "Note", new Link("Off", "https://vms.example/off")), null);
        assertThat(mail.html()).contains("lang=\"km\"", "Hello &lt;b&gt;Sok", "&lt;script&gt;", "x=1&amp;y=2", "Keep going.")
                .doesNotContain("<script>", "<img", "<link");
        assertThat(mail.html().split("background:#0F6CBD", -1)).hasSize(2);
        assertThat(mail.text()).contains("- <script>x</script>\n  Done: https://vms.example/a?x=1&y=2", "Open today: https://vms.example/today",
                "Off: https://vms.example/off");
    }

    private static TreeSet<String> names(String text) {
        return NAME.matcher(text).results().map(java.util.regex.MatchResult::group).collect(java.util.stream.Collectors.toCollection(TreeSet::new));
    }

    private static Properties load(String language) throws Exception {
        Properties properties = new Properties();
        try (InputStreamReader reader = new InputStreamReader(
                new ClassPathResource("reminders/" + language + ".properties").getInputStream(), StandardCharsets.UTF_8)) {
            properties.load(reader);
        }
        return properties;
    }
}
