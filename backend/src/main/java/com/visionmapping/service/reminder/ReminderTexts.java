package com.visionmapping.service.reminder;

import java.io.IOException;
import java.io.InputStreamReader;
import java.io.Reader;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.Properties;
import org.jspecify.annotations.Nullable;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

/**
 * V87 (FR-87-02): the words of every reminder, one file for each language under
 * {@code resources/reminders}. A person with no saved language reads English.
 */
@Component
public class ReminderTexts {

    public static final String ENGLISH = "en";
    public static final String KHMER = "km";

    private final Map<String, Words> languages = Map.of(ENGLISH, load(ENGLISH), KHMER, load(KHMER));

    public Words in(@Nullable String language) {
        return languages.get(KHMER.equals(language) ? KHMER : ENGLISH);
    }

    private static Words load(String language) {
        Properties properties = new Properties();
        try (Reader reader = new InputStreamReader(
                new ClassPathResource("reminders/" + language + ".properties").getInputStream(), StandardCharsets.UTF_8)) {
            properties.load(reader);
        } catch (IOException exception) {
            throw new UncheckedIOException("The reminder words could not be read: " + language, exception);
        }
        return new Words(language, properties);
    }

    /** One language's words. A missing key is a mistake in the file, so it fails instead of sending a key to a person. */
    public static final class Words {

        private final String language;
        private final Properties properties;

        private Words(String language, Properties properties) {
            this.language = language;
            this.properties = properties;
        }

        public String language() {
            return language;
        }

        boolean has(String key) {
            return properties.containsKey(key);
        }

        /** The text of a key; values are pairs of a name and what replaces {name}. */
        public String text(String key, Object... values) {
            String template = properties.getProperty(key);
            if (template == null) {
                throw new IllegalArgumentException("No reminder text for " + key + " in " + language);
            }
            // One pass over the template, so a title that holds "{count}" stays as the person wrote it.
            StringBuilder out = new StringBuilder();
            int at = 0;
            while (at < template.length()) {
                int open = template.indexOf('{', at);
                int close = open < 0 ? -1 : template.indexOf('}', open);
                if (close < 0) {
                    break;
                }
                out.append(template, at, open).append(value(template.substring(open + 1, close), values));
                at = close + 1;
            }
            return out.append(template.substring(at)).toString();
        }

        /** The one or many form of a key, by the count, with {count} filled in. */
        public String counted(String key, long count, Object... values) {
            Object[] all = java.util.Arrays.copyOf(values, values.length + 2);
            all[values.length] = "count";
            all[values.length + 1] = count;
            return text(key + (count == 1 ? ".one" : ".many"), all);
        }

        private static String value(String name, Object... values) {
            for (int index = 0; index + 1 < values.length; index += 2) {
                if (name.equals(values[index])) {
                    return String.valueOf(values[index + 1]);
                }
            }
            throw new IllegalArgumentException("No value for {" + name + "}");
        }
    }
}
