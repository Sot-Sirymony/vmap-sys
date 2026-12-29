package com.visionmapping.service;

import com.visionmapping.dto.response.SituationFileResponse;
import com.visionmapping.dto.response.SituationTextResponse;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.SituationFile;
import com.visionmapping.entity.SituationFileContent;
import com.visionmapping.entity.enums.SituationFileKind;
import com.visionmapping.entity.enums.SituationFileType;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.repository.AppUserRepository;
import com.visionmapping.repository.SituationFileContentRepository;
import com.visionmapping.repository.SituationFileRepository;
import com.visionmapping.service.situation.DocumentReader;
import com.visionmapping.service.situation.ResumeText;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.service.support.RequestRateLimiter;
import com.visionmapping.service.support.SecretCipher;
import java.io.IOException;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

/**
 * V134 (FR-134-09 to 13): the kept resume and cover letter. Only their owner reaches them (NFR-134-02); neither a name
 * nor a word of them is logged (NFR-134-04), and the text read from a file is not stored.
 */
@Service
@Transactional
@RequiredArgsConstructor
public class SituationFileService {

    private static final int MAX_NAME = 150;

    private final EntityLookup lookup;
    private final SituationFileRepository files;
    private final SituationFileContentRepository contents;
    private final AppUserRepository users;
    private final SecretCipher cipher;
    private final DocumentReader reader;
    private final RequestRateLimiter rateLimiter;

    /** A file as it was given. */
    public record Download(String fileName, String mediaType, byte[] content) {
        public Download {
            content = content.clone();
        }

        @Override
        public byte[] content() {
            return content.clone();
        }
    }

    @Transactional(readOnly = true)
    public List<SituationFileResponse> mine() {
        return files.findByUser_IdOrderByKindDescLatestDesc(lookup.userId()).stream().map(file -> toResponse(file, null)).toList();
    }

    /** NFR-134-07: with their content, for the account's data export. */
    @Transactional(readOnly = true)
    public List<SituationFileResponse> forExport(Long userId) {
        return files.findByUser_IdOrderByKindDescLatestDesc(userId).stream().map(file -> toResponse(file, open(file))).toList();
    }

    /** FR-134-10: the present file becomes the earlier one, and the one before that goes. */
    public List<SituationFileResponse> upload(SituationFileKind kind, MultipartFile upload) {
        AppUser user = lookup.currentUser();
        rateLimiter.check(RequestRateLimiter.Action.SITUATION_FILE, String.valueOf(user.getId()));
        byte[] content;
        try {
            content = upload.getBytes();
        } catch (IOException exception) {
            throw new BusinessRuleException("The file could not be read. Try again.");
        }
        String given = upload.getOriginalFilename() == null ? "" : upload.getOriginalFilename();
        SituationFileType type = reader.check(given.strip(), content);

        users.lockForNewCode(user.getId());
        List<SituationFile> before = files.findByUser_IdAndKind(user.getId(), kind);
        before.stream().filter(file -> !file.isLatest()).forEach(this::remove);
        files.flush();
        before.stream().filter(SituationFile::isLatest).forEach(file -> file.setLatest(false));
        files.flush();
        SituationFile saved = files.save(SituationFile.builder().user(user).kind(kind).fileName(safeName(given, type)).type(type)
                .sizeBytes(content.length).latest(true).build());
        contents.save(new SituationFileContent(saved.getId(), cipher.encryptBytes(content)));
        return mine();
    }

    @Transactional(readOnly = true)
    public Download download(Long id) {
        SituationFile file = own(id);
        return new Download(file.getFileName(), file.getType().mediaType(), open(file));
    }

    /** FR-134-11: for good; the facts that were confirmed from it stay. */
    public void delete(Long id) {
        remove(own(id));
    }

    /** FR-134-13: the text of a Word file as it could be sent, for its owner to read and shorten first. */
    @Transactional(readOnly = true)
    public SituationTextResponse text(Long id) {
        SituationFile file = own(id);
        if (file.getType() != SituationFileType.DOCX) {
            throw new BusinessRuleException("The text of a PDF file cannot be read reliably. Open it, copy the text and paste it here.");
        }
        return cleaned(reader.text(open(file)));
    }

    /** FR-134-09, FR-134-13: the same for a pasted text. Nothing is stored. */
    public SituationTextResponse cleaned(String text) {
        ResumeText.Cleaned cleaned = ResumeText.clean(text);
        return new SituationTextResponse(cleaned.text(), cleaned.shortened());
    }

    private SituationFile own(Long id) {
        return lookup.ownedBy(files::findById, file -> file.getUser().getId(), "File", id);
    }

    private byte[] open(SituationFile file) {
        return contents.findById(file.getId()).flatMap(content -> cipher.decryptBytes(content.getSealed()))
                .orElseThrow(() -> new IllegalStateException("A kept file cannot be opened with the present keys: " + file.getId()));
    }

    private void remove(SituationFile file) {
        contents.deleteById(file.getId());
        files.delete(file);
    }

    /** NFR-134-02: letters, digits and a few marks; never a path, and always the ending of what it is. */
    static String safeName(String given, SituationFileType type) {
        String name = given.substring(Math.max(given.lastIndexOf('/'), given.lastIndexOf('\\')) + 1).strip();
        String stem = name.length() > type.extension().length() ? name.substring(0, name.length() - type.extension().length()) : "";
        String safe = stem.replaceAll("[^\\p{L}\\p{M}\\p{N} ._()&-]", "").replaceAll("^[. ]+", "").strip();
        String kept = safe.length() > MAX_NAME ? safe.substring(0, MAX_NAME) : safe;
        return (kept.isBlank() ? "document" : kept) + type.extension();
    }

    private static SituationFileResponse toResponse(SituationFile file, byte @Nullable [] content) {
        return new SituationFileResponse(file.getId(), file.getKind(), file.getFileName(), file.getType(), file.getSizeBytes(), file.isLatest(),
                file.getCreatedAt(), content == null ? null : java.util.Base64.getEncoder().encodeToString(content));
    }
}
