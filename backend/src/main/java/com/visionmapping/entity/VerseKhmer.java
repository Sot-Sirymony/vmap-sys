package com.visionmapping.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** V136 (FR-136-10): the kept Khmer texts of a saved verse. It never replaces the originals (BR-136-1). */
@Getter
@NoArgsConstructor
@AllArgsConstructor
@Embeddable
public class VerseKhmer {

    @Column(name = "km_verse_text", length = 4000)
    private String verseText;

    @Column(name = "km_own_words", length = 4000)
    private String ownWords;

    @Column(name = "km_why_matters", length = 4000)
    private String whyMatters;

    @Column(name = "km_edited")
    private Boolean edited;

    /** The fingerprint of the originals the translation was made from. */
    @Column(name = "km_source", length = 64)
    private String source;

    public boolean isEmpty() {
        return verseText == null && ownWords == null && whyMatters == null;
    }
}
