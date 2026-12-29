package com.visionmapping.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.LocalDate;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * V66 (GS-FR-09, GS-FR-10, BR-03): a verse the user saved, in their own words. One per day is the verse of the day; more go to the library only.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "verses")
public class Verse extends BaseAuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private AppUser user;

    @Column(name = "reference", nullable = false, length = 60)
    private String reference;

    @Column(name = "own_words", nullable = false, length = 1000)
    private String ownWords;

    /** The life area (D-66-7). */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "vision_area_id")
    private VisionArea visionArea;

    @Column(name = "why_matters", length = 1000)
    private String whyMatters;

    @Column(name = "of_the_day", nullable = false)
    private boolean ofTheDay;

    @Column(name = "verse_date", nullable = false)
    private LocalDate verseDate;

    @Column(name = "archived", nullable = false)
    private boolean archived;

    /** V67 (D-67-2): where the verse is in Proverbs; both null for a typed reference. */
    @Column(name = "chapter")
    private Integer chapter;

    @Column(name = "verse_number")
    private Integer verseNumber;

    /** V136: the kept Khmer translation; null when there is none. */
    @jakarta.persistence.Embedded
    private VerseKhmer khmer;
}
