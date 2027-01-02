package com.visionmapping.service.support;

import com.visionmapping.dto.response.GrowthResponses.DailyLogResponse;
import com.visionmapping.dto.response.GrowthResponses.ExtraChapter;
import com.visionmapping.dto.response.GrowthResponses.KhmerProverbs;
import com.visionmapping.dto.response.GrowthResponses.ProverbLine;
import com.visionmapping.dto.response.GrowthResponses.VerseResponse;
import com.visionmapping.service.BibleSettingsService;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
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

    /** FR-140-11: added to the stored text's notice when YouVersion is on but cannot be read. */
    static final String UNREACHABLE = "YouVersion មិនអាចអានបានទេពេលនេះ។ (YouVersion could not be read.) ";

    private final JdbcTemplate jdbcTemplate;
    private final BibleSettingsService bibleSettings;
    private final YouVersionClient youVersion;

    public DailyLogResponse addTo(DailyLogResponse day) {
        Optional<BibleSettingsService.KhmerConnection> connection = bibleSettings.khmerConnection();
        if (connection.isPresent()) {
            Optional<DailyLogResponse> online = fromYouVersion(day, connection.get());
            if (online.isPresent()) {
                return online.get();
            }
        }
        return stored(day, connection.isPresent() ? UNREACHABLE : "");
    }

    /** V140 (FR-140-08 to FR-140-10): every chapter of the day, or nothing, so two sources are never mixed. */
    private Optional<DailyLogResponse> fromYouVersion(DailyLogResponse day, BibleSettingsService.KhmerConnection connection) {
        Optional<YouVersionClient.Version> version = youVersion.version(connection.appKey(), connection.versionId());
        if (version.isEmpty()) {
            return Optional.empty();
        }
        Optional<List<ProverbLine>> first = online(connection, day.chapter(), day.chapterText());
        if (first.isEmpty()) {
            return Optional.empty();
        }
        List<ProverbLine> chapterText = first.get();
        List<ExtraChapter> extra = new ArrayList<>();
        for (ExtraChapter chapter : day.extraReading()) {
            Optional<List<ProverbLine>> lines = online(connection, chapter.chapter(), chapter.lines());
            if (lines.isEmpty()) {
                return Optional.empty();
            }
            extra.add(new ExtraChapter(chapter.chapter(), lines.get()));
        }
        ProverbLine saved = null;
        VerseResponse verse = day.verseOfDay();
        if (verse != null && verse.chapter() != null && verse.verseNumber() != null) {
            Optional<List<ProverbLine>> lines = online(connection, verse.chapter(), english(verse.chapter()));
            if (lines.isEmpty()) {
                return Optional.empty();
            }
            saved = line(lines.get(), verse.verseNumber());
        }
        return Optional.of(with(day, chapterText, extra,
                new KhmerProverbs(version.get().name(), version.get().notice(), saved)));
    }

    private Optional<List<ProverbLine>> online(BibleSettingsService.KhmerConnection connection, int chapter,
            List<ProverbLine> english) {
        return youVersion.proverbs(connection.appKey(), connection.versionId(), chapter)
                .map(verses -> english.stream().map(line -> verses.stream()
                        .filter(verse -> line.verse() >= verse.from() && line.verse() <= verse.to())
                        .findFirst()
                        .map(verse -> new ProverbLine(line.verse(), line.text(), verse.text(), verse.from(), verse.to()))
                        .orElse(line)).toList());
    }

    /** V137: the text loaded on this server. */
    private DailyLogResponse stored(DailyLogResponse day, String warning) {
        List<Edition> editions = jdbcTemplate.query("select version_name, notice from proverbs_km_edition",
                (row, index) -> new Edition(row.getString("version_name"), row.getString("notice")));
        if (editions.isEmpty()) {
            return day;
        }
        Edition edition = editions.get(0);
        List<ExtraChapter> extra = day.extraReading().stream()
                .map(chapter -> new ExtraChapter(chapter.chapter(), chapter(chapter.chapter())))
                .toList();
        VerseResponse verse = day.verseOfDay();
        // FR-137-07: a saved verse is found by its chapter and verse number; a typed reference has no text.
        ProverbLine saved = verse == null || verse.chapter() == null || verse.verseNumber() == null ? null
                : line(chapter(verse.chapter()), verse.verseNumber());
        return with(day, chapter(day.chapter()), extra,
                new KhmerProverbs(edition.version(), warning + edition.notice(), saved));
    }

    private record Edition(String version, String notice) {
    }

    private static DailyLogResponse with(DailyLogResponse day, List<ProverbLine> chapterText, List<ExtraChapter> extra,
            KhmerProverbs khmer) {
        return new DailyLogResponse(day.date(), day.today(), day.timeZone(), day.timeZoneSaved(), day.chapter(),
                chapterText, day.entry(), day.verseOfDay(), day.suggestedStep(), day.suggestedPlanned(),
                day.currentDreamId(), day.currentDreamTitle(), day.read(), day.captured(), day.planned(),
                day.reflected(), day.complete(), day.streak(), extra, khmer);
    }

    @Nullable
    private static ProverbLine line(List<ProverbLine> lines, int verse) {
        return lines.stream().filter(line -> line.verse() == verse).findFirst().orElse(null);
    }

    private List<ProverbLine> english(int chapter) {
        return jdbcTemplate.query("select verse, text from proverbs_verses where chapter = ? order by verse",
                (row, index) -> new ProverbLine(row.getInt("verse"), row.getString("text")), chapter);
    }

    private List<ProverbLine> chapter(int chapter) {
        return jdbcTemplate.query(CHAPTER, (row, index) -> new ProverbLine(row.getInt("verse"), row.getString("text"),
                row.getString("text_km"), row.getObject("km_from", Integer.class), row.getObject("km_to", Integer.class)),
                chapter);
    }
}
