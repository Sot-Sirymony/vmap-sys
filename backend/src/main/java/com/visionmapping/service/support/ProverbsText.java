package com.visionmapping.service.support;

import com.visionmapping.exception.BusinessRuleException;
import java.util.HashMap;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * V67 (D-67-2, BR-67-2): the World English Bible text of Proverbs, read once
 * from the reference table {@code proverbs_verses} and kept in memory.
 */
@Component
@RequiredArgsConstructor
public class ProverbsText {

    public static final int CHAPTERS = 31;

    private final JdbcTemplate jdbcTemplate;
    private volatile Map<Integer, Map<Integer, String>> chapters;

    /** The verse's text, or null when either number is missing or unknown. */
    @Nullable
    public String text(@Nullable Integer chapter, @Nullable Integer verse) {
        if (chapter == null || verse == null) {
            return null;
        }
        return all().getOrDefault(chapter, Map.of()).get(verse);
    }

    /** V136 (FR-136-17): the chapter's verses in order; refused when Proverbs has no such chapter. */
    public java.util.List<com.visionmapping.dto.response.GrowthResponses.ProverbLine> lines(int chapter) {
        requireVerse(chapter, 1);
        return all().get(chapter).entrySet().stream().sorted(Map.Entry.comparingByKey())
                .map(entry -> new com.visionmapping.dto.response.GrowthResponses.ProverbLine(entry.getKey(), entry.getValue()))
                .toList();
    }

    /** BR-67-2: both numbers must point at a verse that exists, with a sentence that says how to fix it. */
    public void requireVerse(int chapter, int verse) {
        if (chapter < 1 || chapter > CHAPTERS) {
            throw new BusinessRuleException("Proverbs has 31 chapters. Pick a chapter from 1 to 31.");
        }
        int count = all().getOrDefault(chapter, Map.of()).size();
        if (verse < 1 || verse > count) {
            throw new BusinessRuleException("Proverbs %d has %d verses. Pick a verse from 1 to %d.".formatted(chapter, count, count));
        }
    }

    private Map<Integer, Map<Integer, String>> all() {
        Map<Integer, Map<Integer, String>> loaded = chapters;
        if (loaded == null) {
            Map<Integer, Map<Integer, String>> next = new HashMap<>();
            jdbcTemplate.query("select chapter, verse, text from proverbs_verses", row -> {
                next.computeIfAbsent(row.getInt("chapter"), key -> new HashMap<>()).put(row.getInt("verse"), row.getString("text"));
            });
            chapters = next;
            loaded = next;
        }
        return loaded;
    }
}
