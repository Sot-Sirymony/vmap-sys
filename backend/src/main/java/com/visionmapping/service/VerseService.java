package com.visionmapping.service;

import static com.visionmapping.service.support.ServiceSupport.findAllForUser;

import com.visionmapping.dto.request.GrowthRequests.VerseRequest;
import com.visionmapping.dto.request.GrowthRequests.VerseTranslationRequest;
import com.visionmapping.dto.response.GrowthResponses.ProverbLine;
import com.visionmapping.dto.response.GrowthResponses.VerseResponse;
import com.visionmapping.dto.response.GrowthResponses.VerseTranslation;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.Verse;
import com.visionmapping.entity.VerseKhmer;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.exception.ResourceNotFoundException;
import com.visionmapping.repository.VerseRepository;
import com.visionmapping.service.support.ArchiveFilter;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.service.support.GrowthClock;
import com.visionmapping.service.support.ProverbsText;
import com.visionmapping.service.support.VerseSource;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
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
    public List<VerseResponse> list(@Nullable String q, @Nullable Long visionAreaId, ArchiveFilter filter) {
        String needle = q == null ? "" : q.trim().toLowerCase(Locale.ROOT);
        return findAllForUser(verseRepository, lookup.userId(), filter).stream()
                .filter(verse -> visionAreaId == null
                        || verse.getVisionArea() != null && visionAreaId.equals(verse.getVisionArea().getId()))
                .filter(verse -> needle.isEmpty() || contains(verse, needle))
                .sorted(Comparator.comparing(Verse::getVerseDate).reversed().thenComparing(Verse::getId, Comparator.reverseOrder()))
                .map(this::response)
                .toList();
    }

    /** V136 (FR-136-17): a chapter of Proverbs, to pick a verse from. */
    @Transactional(readOnly = true)
    public List<ProverbLine> chapter(int chapter) {
        return proverbs.lines(chapter);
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

    /** V107: the verse-of-the-day mark stays, so Restore can bring it back; an archived verse never counts for its day. */
    public void archive(Long id) {
        verse(id).setArchived(true);
    }

    /** V107 (FR-107-02, BR-03): as it was, except that a day keeps the verse of the day chosen since. */
    public void restore(Long id) {
        Verse verse = owned(id);
        if (!verse.isArchived()) {
            return;
        }
        if (verse.isOfTheDay() && verseRepository.findFirstByUser_IdAndVerseDateAndOfTheDayTrueAndArchivedFalse(
                lookup.userId(), verse.getVerseDate()).isPresent()) {
            verse.setOfTheDay(false);
        }
        verse.setArchived(false);
    }

    /** V136 (FR-136-10): keeps the Khmer texts beside the originals, which stay as they are (BR-136-1). */
    public VerseResponse keepTranslation(Long id, VerseTranslationRequest request) {
        Verse verse = verse(id);
        VerseKhmer khmer = new VerseKhmer(blankToNull(request.verseText()), blankToNull(request.ownWords()),
                blankToNull(request.whyMatters()), request.edited(), request.source());
        if (khmer.isEmpty()) {
            throw new BusinessRuleException("There is no Khmer text to keep.");
        }
        verse.setKhmer(khmer);
        return response(verse);
    }

    /** V136 (FR-136-14): removes the Khmer texts only. */
    public VerseResponse removeTranslation(Long id) {
        Verse verse = verse(id);
        verse.setKhmer(null);
        return response(verse);
    }

    @Nullable
    private static String blankToNull(@Nullable String text) {
        return text == null || text.isBlank() ? null : text.strip();
    }

    /** GS-FR-01: another user's verse answers 404. */
    public Verse verse(Long id) {
        return Optional.of(owned(id)).filter(verse -> !verse.isArchived())
                .orElseThrow(() -> new ResourceNotFoundException("Verse not found: " + id));
    }

    private Verse owned(Long id) {
        return verseRepository.findById(id)
                .filter(verse -> verse.getUser().getId().equals(lookup.userId()))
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
        String text = proverbs.text(verse.getChapter(), verse.getVerseNumber());
        String source = VerseSource.of(text, verse.getOwnWords(), verse.getWhyMatters());
        VerseKhmer khmer = verse.getKhmer();
        VerseTranslation translation = khmer == null || khmer.isEmpty() ? null : new VerseTranslation(khmer.getVerseText(),
                khmer.getOwnWords(), khmer.getWhyMatters(), Boolean.TRUE.equals(khmer.getEdited()), !source.equals(khmer.getSource()), khmer.getSource());
        return new VerseResponse(verse.getId(), verse.getReference(), verse.getOwnWords(),
                verse.getVisionArea() == null ? null : verse.getVisionArea().getId(),
                verse.getVisionArea() == null ? null : verse.getVisionArea().getName(),
                verse.getWhyMatters(), verse.isOfTheDay(), verse.getVerseDate(), verse.getCreatedAt(),
                verse.getChapter(), verse.getVerseNumber(), text,
                verse.isArchived(), source, translation);
    }

    private boolean contains(Verse verse, String needle) {
        return lower(verse.getReference()).contains(needle) || lower(verse.getOwnWords()).contains(needle)
                || lower(verse.getWhyMatters()).contains(needle)
                || lower(proverbs.text(verse.getChapter(), verse.getVerseNumber())).contains(needle)
                || containsKhmer(verse.getKhmer(), needle);
    }

    /** V136 (FR-136-15). */
    private static boolean containsKhmer(@Nullable VerseKhmer khmer, String needle) {
        return khmer != null && (lower(khmer.getVerseText()).contains(needle) || lower(khmer.getOwnWords()).contains(needle)
                || lower(khmer.getWhyMatters()).contains(needle));
    }

    private static String lower(@Nullable String text) {
        return text == null ? "" : text.toLowerCase(Locale.ROOT);
    }
}
