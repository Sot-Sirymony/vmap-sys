package com.visionmapping.service.support;

import com.visionmapping.util.Copies;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.BitSet;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * V137 (BRD 137, section 5.2): loads the Khmer Proverbs at start from the private file named by
 * {@code PROVERBS_KM_FILE}; a text used by permission of its rights holder comes only this way. Without a file, the
 * app's own AI translation of the public-domain English is loaded, with a notice that says what it is.
 *
 * <p>The file is UTF-8. {@code # version:} and {@code # notice:} lines name the version and give its notice; every
 * other line is {@code chapter TAB verse TAB text}, where verse is one number or a joined range such as
 * {@code 2-3}, counted as in the English text. A file with any mistake changes nothing.
 */
@Slf4j
@Component
public class KhmerProverbsLoader implements ApplicationRunner {

    private static final Pattern LINE = Pattern.compile("(\\d{1,3})\t(\\d{1,3})(?:-(\\d{1,3}))?\t(.+)");
    private static final String VERSION = "# version:";
    private static final String NOTICE = "# notice:";
    private static final int MAX_VERSION = 200;
    private static final int MAX_NOTICE = 1000;
    private static final int MAX_TEXT = 4000;
    /** The AI translation that comes with the app (D-137-1 B), used when no private file is named. */
    private static final String BUNDLED = "proverbs/km-ai.tsv";

    private final JdbcTemplate jdbcTemplate;
    private final TransactionTemplate transaction;
    private final String file;
    private final boolean bundled;

    public KhmerProverbsLoader(JdbcTemplate jdbcTemplate, TransactionTemplate transaction,
            @Value("${app.proverbs.khmer-file:}") String file,
            @Value("${app.proverbs.khmer-bundled:true}") boolean bundled) {
        this.jdbcTemplate = jdbcTemplate;
        this.transaction = transaction;
        this.file = file;
        this.bundled = bundled;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (file.isBlank() && !bundled) {
            return;
        }
        String source = file.isBlank() ? BUNDLED : file.trim();
        // A wrong file must not stop the app: the text loaded before, or English, stays.
        try {
            if (file.isBlank()) {
                store(read(bundledLines()));
            } else {
                load(Path.of(source));
            }
        } catch (IOException | IllegalArgumentException error) {
            log.error("Khmer Proverbs not loaded from {}: {}", source, error.toString());
        }
    }

    private static List<String> bundledLines() throws IOException {
        try (InputStream in = new ClassPathResource(BUNDLED).getInputStream()) {
            return new String(in.readAllBytes(), StandardCharsets.UTF_8).lines().toList();
        }
    }

    /** Replaces the Khmer text with the file's, and returns how many English verses it covers. */
    int load(Path path) throws IOException {
        return store(read(Files.readAllLines(path, StandardCharsets.UTF_8)));
    }

    private int store(Text text) {
        transaction.executeWithoutResult(status -> {
            jdbcTemplate.update("delete from proverbs_verses_km");
            jdbcTemplate.update("delete from proverbs_km_edition");
            jdbcTemplate.batchUpdate("insert into proverbs_verses_km (chapter, verse, verse_end, text) values (?, ?, ?, ?)",
                    text.rows());
            jdbcTemplate.update("insert into proverbs_km_edition (id, version_name, notice) values (1, ?, ?)",
                    text.version(), text.notice());
        });
        int verses = jdbcTemplate.queryForObject("select count(*) from proverbs_verses", Integer.class);
        log.info("Khmer Proverbs loaded: {} of {} verses; the others show in English.", text.covered(), verses);
        return text.covered();
    }

    private record Text(String version, String notice, List<Object[]> rows, int covered) {
        private Text {
            rows = Copies.list(rows);
        }
    }

    private Text read(List<String> lines) {
        Map<Integer, Integer> counts = new HashMap<>();
        jdbcTemplate.query("select chapter, count(*) as verses from proverbs_verses group by chapter",
                row -> {
                    counts.put(row.getInt("chapter"), row.getInt("verses"));
                });
        String version = "";
        String notice = "";
        List<Object[]> rows = new ArrayList<>();
        Map<Integer, BitSet> used = new HashMap<>();
        int covered = 0;
        for (int number = 1; number <= lines.size(); number++) {
            // Editors on Windows put a byte order mark before the first line.
            String line = lines.get(number - 1).replace("\uFEFF", "").strip();
            if (line.startsWith(VERSION)) {
                version = line.substring(VERSION.length()).strip();
            } else if (line.startsWith(NOTICE)) {
                notice = line.substring(NOTICE.length()).strip();
            } else if (!line.isEmpty() && !line.startsWith("#")) {
                Matcher match = LINE.matcher(line);
                require(match.matches(), number, "expected chapter, verse and text, separated by tabs");
                int chapter = Integer.parseInt(match.group(1));
                int from = Integer.parseInt(match.group(2));
                int to = match.group(3) == null ? from : Integer.parseInt(match.group(3));
                require(from >= 1 && to >= from && to <= counts.getOrDefault(chapter, 0), number,
                        "no such verse in Proverbs");
                BitSet taken = used.computeIfAbsent(chapter, key -> new BitSet());
                require(taken.get(from, to + 1).isEmpty(), number, "this verse is in the file twice");
                taken.set(from, to + 1);
                String words = match.group(4).strip();
                require(words.length() <= MAX_TEXT, number, "the text is too long");
                rows.add(new Object[] {chapter, from, to, words});
                covered += to - from + 1;
            }
        }
        if (version.isEmpty() || version.length() > MAX_VERSION || notice.isEmpty() || notice.length() > MAX_NOTICE) {
            throw new IllegalArgumentException("the file needs a '# version:' line (to 200 characters) and a "
                    + "'# notice:' line (to 1,000 characters)");
        }
        if (rows.isEmpty()) {
            throw new IllegalArgumentException("the file has no verses");
        }
        return new Text(version, notice, rows, covered);
    }

    private static void require(boolean right, int line, String why) {
        if (!right) {
            throw new IllegalArgumentException("line " + line + ": " + why);
        }
    }
}
