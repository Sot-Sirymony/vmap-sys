package com.visionmapping.service.report;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Map;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

/** V125 (FR-125-06, BR-125-2): the headline for every mix of goal health, the worst state first. */
class ExecutiveSummaryTest {

    @ParameterizedTest(name = "off {0}, risk {1}, on {2}, done {3}, open work {4}")
    @CsvSource(delimiter = '|', textBlock = """
            1 | 0 | 2 | 0 | 0 | 1 of 3 goals is off track               | គោលដៅ 1 ក្នុងចំណោម 3 ខុសផ្លូវ
            1 | 1 | 1 | 0 | 0 | 1 of 3 goals is off track, 1 is at risk  | គោលដៅ 1 ក្នុងចំណោម 3 ខុសផ្លូវ និង 1 មានហានិភ័យ
            2 | 3 | 0 | 0 | 0 | 2 of 5 goals are off track, 3 are at risk | គោលដៅ 2 ក្នុងចំណោម 5 ខុសផ្លូវ និង 3 មានហានិភ័យ
            0 | 1 | 2 | 0 | 0 | 1 of 3 goals is at risk                 | គោលដៅ 1 ក្នុងចំណោម 3 មានហានិភ័យ
            3 | 0 | 0 | 0 | 0 | 3 of 3 goals are off track              | គោលដៅ 3 ក្នុងចំណោម 3 ខុសផ្លូវ
            0 | 0 | 3 | 0 | 0 | All 3 goals are on track                | គោលដៅទាំង 3 តាមផែនការ
            0 | 0 | 2 | 3 | 0 | All 2 open goals are on track           | គោលដៅនៅបើកទាំង 2 តាមផែនការ
            1 | 0 | 1 | 0 | 1 | 1 of 2 open goals is off track          | គោលដៅនៅបើក 1 ក្នុងចំណោម 2 ខុសផ្លូវ
            0 | 0 | 0 | 2 | 1 | All 3 goals are done                    | គោលដៅទាំង 3 រួចរាល់
            0 | 0 | 0 | 1 | 0 | The goal is done                        | គោលដៅរួចរាល់
            0 | 0 | 1 | 0 | 0 | The goal is on track                    | គោលដៅតាមផែនការ
            0 | 1 | 0 | 0 | 0 | The goal is at risk                     | គោលដៅមានហានិភ័យ
            1 | 0 | 0 | 4 | 0 | The open goal is off track              | គោលដៅនៅបើកខុសផ្លូវ
            0 | 0 | 0 | 0 | 0 | No goals in this report yet             | មិនទាន់មានគោលដៅក្នុងរបាយការណ៍នេះទេ
            """)
    void namesTheWorstStateFirst(long off, long risk, long on, long done, long openWork, String english, String khmer) {
        Map<String, Long> health = Map.of("RED", off, "AMBER", risk, "GREEN", on, "DONE", done, "DONE_OPEN_WORK", openWork);
        assertThat(ExecutiveSummary.headline(health, ReportText.of("en"))).isEqualTo(english);
        assertThat(ExecutiveSummary.headline(health, ReportText.of("km"))).isEqualTo(khmer);
    }
}
