package com.visionmapping.service.support;

import com.visionmapping.dto.response.GrowthResponses.DailyLogResponse;
import com.visionmapping.dto.response.GrowthResponses.ExtraChapter;
import com.visionmapping.dto.response.GrowthResponses.KhmerProverbs;
import com.visionmapping.dto.response.GrowthResponses.ProverbLine;
import com.visionmapping.dto.response.GrowthResponses.VerseResponse;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * V137 (BRD 137): adds the Khmer words to a Daily Log day for the web app. The connected Claude app and the exports
 * do not call this, so they keep the English text. Without a loaded Khmer text the day is returned as it is.
 */
@Component
@RequiredArgsConstructor
public class KhmerProverbsText {

    /** The English verses of a chapter, each with the Khmer words that cover it, if any. */
    private static final String CHAPTER = """
            select p.verse, p.text, k.text as text_km, k.verse as km_from, k.verse_end as km_to
            from proverbs_verses p
            left join proverbs_verses_km k on k.chapter = p.chapter and p.verse between k.verse and k.verse_end
            where p.chapter = ?
            order by p.verse""";

    private final JdbcTemplate jdbcTemplate;

    public DailyLogResponse addTo(DailyLogResponse day) {
        List<Edition> editions = jdbcTemplate.query("select version_name, notice from proverbs_km_edition",
                (row, index) -> new Edition(row.getString("version_name"), row.getString("notice")));
        if (editions.isEmpty()) {
            return day;
        }
        Edition edition = editions.get(0);
        List<ExtraChapter> extra = day.extraReading().stream()
                .map(chapter -> new ExtraChapter(chapter.chapter(), chapter(chapter.chapter())))
                .toList();
        return new DailyLogResponse(day.date(), day.today(), day.timeZone(), day.timeZoneSaved(), day.chapter(),
                chapter(day.chapter()), day.entry(), day.verseOfDay(), day.suggestedStep(), day.suggestedPlanned(),
                day.currentDreamId(), day.currentDreamTitle(), day.read(), day.captured(), day.planned(),
                day.reflected(), day.complete(), day.streak(), extra,
                new KhmerProverbs(edition.version(), edition.notice(), savedVerse(day.verseOfDay())));
    }

    private record Edition(String version, String notice) {
    }

    /** FR-137-07: a saved verse is found by its chapter and verse number; a typed reference has no text. */
    @Nullable
    private ProverbLine savedVerse(@Nullable VerseResponse verse) {
        if (verse == null || verse.chapter() == null || verse.verseNumber() == null) {
            return null;
        }
        return chapter(verse.chapter()).stream()
                .filter(line -> line.verse() == verse.verseNumber())
                .findFirst().orElse(null);
    }

    private List<ProverbLine> chapter(int chapter) {
        return jdbcTemplate.query(CHAPTER, (row, index) -> new ProverbLine(row.getInt("verse"), row.getString("text"),
                row.getString("text_km"), row.getObject("km_from", Integer.class), row.getObject("km_to", Integer.class)),
                chapter);
    }
}
