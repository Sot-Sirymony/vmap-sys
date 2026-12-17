package com.visionmapping.service;

import com.visionmapping.dto.request.GrowthRequests.VerseRequest;
import com.visionmapping.dto.response.GrowthResponses.VerseResponse;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.Verse;
import com.visionmapping.exception.ResourceNotFoundException;
import com.visionmapping.repository.VerseRepository;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.service.support.GrowthClock;
import com.visionmapping.service.support.ProverbsText;
import com.visionmapping.exception.BusinessRuleException;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import lombok.RequiredArgsConstructor;
import org.springframework.lang.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V66 (GS-FR-09, GS-FR-10, BR-03): saved verses. A day has one verse of the
 * day; a second one saved for the same day goes to the library only.
 */
@Service
@Transactional
@RequiredArgsConstructor
public class VerseService {

    private final EntityLookup lookup;
    private final GrowthClock growthClock;
    private final VerseRepository verseRepository;
    private final ProverbsText proverbs;

    /**
     * GS-FR-10: newest first; q searches the reference, own words and why, and (V67, GW-FR-03) the WEB text of a
     * linked verse; visionAreaId filters by life area.
     */
    @Transactional(readOnly = true)
    public List<VerseResponse> list(@Nullable String q, @Nullable Long visionAreaId) {
        String needle = q == null ? "" : q.trim().toLowerCase(Locale.ROOT);
        return verseRepository.findByUser_IdAndArchivedFalse(lookup.userId()).stream()
                .filter(verse -> visionAreaId == null
                        || verse.getVisionArea() != null && visionAreaId.equals(verse.getVisionArea().getId()))
                .filter(verse -> needle.isEmpty() || contains(verse, needle))
                .sorted(Comparator.comparing(Verse::getVerseDate).reversed().thenComparing(Verse::getId, Comparator.reverseOrder()))
                .map(this::response)
                .toList();
    }

    public VerseResponse create(VerseRequest request) {
        AppUser user = lookup.currentUser();
        LocalDate date = request.verseDate() == null ? growthClock.today(user) : request.verseDate();
        boolean ofTheDay = request.ofTheDay()
                && verseRepository.findFirstByUser_IdAndVerseDateAndOfTheDayTrueAndArchivedFalse(user.getId(), date).isEmpty();
        Verse verse = Verse.builder()
                .user(user)
                .reference(request.reference().trim())
                .ownWords(request.ownWords().trim())
                .visionArea(lookup.optionalVisionArea(request.visionAreaId()))
                .whyMatters(request.whyMatters())
                .ofTheDay(ofTheDay)
                .verseDate(date)
                .build();
        locate(verse, request);
        return response(verseRepository.save(verse));
    }

    /** The day and the verse-of-the-day mark stay as they were. */
    public VerseResponse update(Long id, VerseRequest request) {
        Verse verse = verse(id);
        verse.setReference(request.reference().trim());
        verse.setOwnWords(request.ownWords().trim());
        verse.setVisionArea(lookup.optionalVisionArea(request.visionAreaId()));
        verse.setWhyMatters(request.whyMatters());
        locate(verse, request);
        return response(verse);
    }

    public void archive(Long id) {
        Verse verse = verse(id);
        verse.setArchived(true);
        verse.setOfTheDay(false);
    }

    /** GS-FR-01: another user's verse answers 404. */
    Verse verse(Long id) {
        return verseRepository.findById(id)
                .filter(verse -> verse.getUser().getId().equals(lookup.userId()) && !verse.isArchived())
                .orElseThrow(() -> new ResourceNotFoundException("Verse not found: " + id));
    }

    /**
     * V67 (GW-FR-02, BR-67-2): both numbers link the verse to its text and must exist; neither keeps a typed,
     * text-only reference. One without the other is refused.
     */
    private void locate(Verse verse, VerseRequest request) {
        if (request.chapter() == null && request.verseNumber() == null) {
            verse.setChapter(null);
            verse.setVerseNumber(null);
            return;
        }
        if (request.chapter() == null || request.verseNumber() == null) {
            throw new BusinessRuleException("Pick a verse from the chapter, or type the reference by hand.");
        }
        proverbs.requireVerse(request.chapter(), request.verseNumber());
        verse.setChapter(request.chapter());
        verse.setVerseNumber(request.verseNumber());
    }

    VerseResponse response(Verse verse) {
        return toResponse(verse, proverbs);
    }

    public static VerseResponse toResponse(Verse verse, ProverbsText proverbs) {
        return new VerseResponse(verse.getId(), verse.getReference(), verse.getOwnWords(),
                verse.getVisionArea() == null ? null : verse.getVisionArea().getId(),
                verse.getVisionArea() == null ? null : verse.getVisionArea().getName(),
                verse.getWhyMatters(), verse.isOfTheDay(), verse.getVerseDate(), verse.getCreatedAt(),
                verse.getChapter(), verse.getVerseNumber(), proverbs.text(verse.getChapter(), verse.getVerseNumber()));
    }

    private boolean contains(Verse verse, String needle) {
        return lower(verse.getReference()).contains(needle) || lower(verse.getOwnWords()).contains(needle)
                || lower(verse.getWhyMatters()).contains(needle)
                || lower(proverbs.text(verse.getChapter(), verse.getVerseNumber())).contains(needle);
    }

    private static String lower(@Nullable String text) {
        return text == null ? "" : text.toLowerCase(Locale.ROOT);
    }
}
