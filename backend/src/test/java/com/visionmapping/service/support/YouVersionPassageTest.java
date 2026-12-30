package com.visionmapping.service.support;

import static org.assertj.core.api.Assertions.assertThat;

import com.visionmapping.service.support.YouVersionPassage.Verse;
import org.junit.jupiter.api.Test;

/** V140 (FR-140-08, FR-140-12): the markup of a real answer for Proverbs, with a heading and a footnote added. */
class YouVersionPassageTest {

    @Test
    void splitsVersesAcrossPoetryLinesAndLeavesOutLabelsHeadingsAndFootnotes() {
        String html = "<div><div class=\"s1\">A heading</div><div class=\"p\"><span class=\"yv-v\" v=\"1\"></span>"
                + "<span class=\"yv-vlbl\">1</span>The words of Agur:</div><div class=\"q1\">the man says,</div>"
                + "<div class=\"q2\"><span class=\"yv-v\" v=\"2-3\"></span><span class=\"yv-vlbl\">2-3</span>Surely"
                + "<span class=\"yv-n f\"><span class=\"ft\">a note</span></span> I &amp; you&#x2019;d&#160;go.<br/></div></div>";

        assertThat(YouVersionPassage.verses(html)).containsExactly(
                new Verse(1, 1, "The words of Agur: the man says,"),
                new Verse(2, 3, "Surely I & you\u2019d\u00a0go."));
    }

    @Test
    void textWithoutVerseMarkersGivesNothing() {
        assertThat(YouVersionPassage.verses("<div>plain <span v=\"x\">text</span></div> <")).isEmpty();
        assertThat(YouVersionPassage.verses("")).isEmpty();
    }
}
