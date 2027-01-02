package com.visionmapping.service.situation;

import com.lowagie.text.pdf.PdfDictionary;
import com.lowagie.text.pdf.PdfName;
import com.lowagie.text.pdf.PdfReader;
import com.visionmapping.entity.enums.SituationFileType;
import com.visionmapping.exception.BusinessRuleException;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Arrays;
import java.util.Locale;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import javax.xml.stream.XMLInputFactory;
import javax.xml.stream.XMLStreamConstants;
import javax.xml.stream.XMLStreamException;
import javax.xml.stream.XMLStreamReader;
import org.springframework.stereotype.Component;

/**
 * V134 (FR-134-12, FR-134-13, NFR-134-03): checks an uploaded Word or PDF file and reads its text; {@link PdfWords}
 * reads a PDF.
 */
@Component
public class DocumentReader {

    static final int MAX_BYTES = 5 * 1024 * 1024;
    static final long MAX_UNPACKED = 60L * 1024 * 1024;
    static final int MAX_PARTS = 3000;
    static final int MAX_PAGES = 30;
    static final int READING_SECONDS = 20;
    static final String NO_TEXT = "This file has no text that can be read. It may be a scan or a photo. Paste the text instead.";
    private static final String DAMAGED = "This file is damaged and cannot be opened.";
    private static final byte[] ZIP = {'P', 'K', 3, 4};
    private static final byte[] OLD_OFFICE = {(byte) 0xD0, (byte) 0xCF, 0x11, (byte) 0xE0};
    private static final byte[] PDF = "%PDF-".getBytes(StandardCharsets.US_ASCII);
    private static final byte[] PROTECTED = "/Encrypt".getBytes(StandardCharsets.US_ASCII);
    private static final String DOCUMENT_PART = "word/document.xml";

    /** Refuses a file that must not be kept, with the reason; otherwise its type. */
    public SituationFileType check(String fileName, byte[] content) {
        if (content.length == 0) {
            throw new BusinessRuleException("This file is empty.");
        }
        if (content.length > MAX_BYTES) {
            throw new BusinessRuleException("This file is larger than 5 MB.");
        }
        String name = fileName.toLowerCase(Locale.ROOT);
        SituationFileType type = Arrays.stream(SituationFileType.values()).filter(known -> name.endsWith(known.extension()))
                .findFirst().orElseThrow(() -> new BusinessRuleException("Choose a Word file (.docx) or a PDF file."));
        limited(() -> {
            if (type == SituationFileType.PDF) {
                checkPdf(content);
            } else if (docxText(content).isBlank()) {
                throw new BusinessRuleException(NO_TEXT);
            }
            return type;
        });
        return type;
    }

    /** The text of a file that was checked before. */
    public String text(SituationFileType type, byte[] content) {
        return limited(() -> type == SituationFileType.PDF ? pdfText(content) : docxText(content));
    }

    private static String pdfText(byte[] content) {
        try {
            String text = tidy(PdfWords.read(content, Duration.ofSeconds(READING_SECONDS)));
            if (text.isEmpty()) {
                throw new BusinessRuleException(NO_TEXT);
            }
            return text;
        } catch (IOException exception) {
            throw new BusinessRuleException(DAMAGED);
        }
    }

    private static void checkPdf(byte[] content) {
        if (!startsWith(content, PDF)) {
            throw new BusinessRuleException("This is not a PDF file, although its name says so.");
        }
        // The present library cannot open these at all, not even to say so.
        if (contains(content, PROTECTED)) {
            throw new BusinessRuleException("This file has a password or is protected. Save it without that and try again.");
        }
        try (PdfReader reader = new PdfReader(content)) {
            if (reader.getNumberOfPages() > MAX_PAGES) {
                throw new BusinessRuleException("This file has more than 30 pages.");
            }
            if (!hasFont(reader)) {
                throw new BusinessRuleException(NO_TEXT);
            }
        } catch (IOException exception) {
            throw new BusinessRuleException(DAMAGED);
        }
    }

    /** Words need a font; a scan or a photo has none. */
    private static boolean hasFont(PdfReader reader) {
        for (int number = 1; number < reader.getXrefSize(); number++) {
            if (reader.getPdfObject(number) instanceof PdfDictionary dictionary && PdfName.FONT.equals(dictionary.get(PdfName.TYPE))) {
                return true;
            }
        }
        return false;
    }

    private static String docxText(byte[] content) {
        if (startsWith(content, OLD_OFFICE)) {
            throw new BusinessRuleException("This file has a password, or is an old Word file. Save it as .docx without a password and try again.");
        }
        if (!startsWith(content, ZIP)) {
            throw new BusinessRuleException("This is not a Word file, although its name says so.");
        }
        byte[] document = null;
        long unpacked = 0;
        int parts = 0;
        try (ZipInputStream zip = new ZipInputStream(new ByteArrayInputStream(content))) {
            for (ZipEntry entry = zip.getNextEntry(); entry != null; entry = zip.getNextEntry()) {
                if (entry.getName().toLowerCase(Locale.ROOT).contains("vbaproject")) {
                    throw new BusinessRuleException("This file has macros. Save it without them and try again.");
                }
                boolean wanted = DOCUMENT_PART.equals(entry.getName());
                ByteArrayOutputStream kept = new ByteArrayOutputStream();
                unpacked += unpack(zip, wanted ? kept : null, MAX_UNPACKED - unpacked);
                if (++parts > MAX_PARTS) {
                    throw tooLarge();
                }
                document = wanted ? kept.toByteArray() : document;
            }
            if (document == null) {
                throw new BusinessRuleException("This is not a Word file, although its name says so.");
            }
            return words(new ByteArrayInputStream(document));
        } catch (IOException | XMLStreamException | IllegalArgumentException exception) {
            throw new BusinessRuleException(DAMAGED);
        }
    }

    private static long unpack(InputStream part, @org.jspecify.annotations.Nullable ByteArrayOutputStream kept, long left) throws IOException {
        byte[] buffer = new byte[8192];
        long size = 0;
        for (int read = part.read(buffer); read >= 0; read = part.read(buffer)) {
            size += read;
            if (size > left) {
                throw tooLarge();
            }
            if (kept != null) {
                kept.write(buffer, 0, read);
            }
        }
        return size;
    }

    static BusinessRuleException tooLarge() {
        return new BusinessRuleException("This file is too large when it is unpacked.");
    }

    /** Every paragraph on its own line, text boxes and tables too, which many resume templates are made of. */
    private static String words(InputStream document) throws XMLStreamException {
        XMLInputFactory factory = XMLInputFactory.newDefaultFactory();
        factory.setProperty(XMLInputFactory.SUPPORT_DTD, false);
        factory.setProperty(XMLInputFactory.IS_SUPPORTING_EXTERNAL_ENTITIES, false);
        XMLStreamReader reader = factory.createXMLStreamReader(document);
        StringBuilder text = new StringBuilder();
        // Word writes a text box twice; the second one is for old versions.
        int inFallback = 0;
        boolean inText = false;
        while (reader.hasNext()) {
            int event = reader.next();
            if (event == XMLStreamConstants.CHARACTERS) {
                if (inText && inFallback == 0) {
                    text.append(reader.getText());
                }
                continue;
            }
            if (event != XMLStreamConstants.START_ELEMENT && event != XMLStreamConstants.END_ELEMENT) {
                continue;
            }
            boolean start = event == XMLStreamConstants.START_ELEMENT;
            switch (reader.getLocalName()) {
                case "Fallback" -> inFallback += start ? 1 : -1;
                case "t" -> inText = start;
                case "tab" -> text.append(start ? " " : "");
                case "br", "cr" -> text.append(start ? "\n" : "");
                case "p" -> text.append(start ? "" : "\n");
                default -> { }
            }
        }
        return tidy(text.toString());
    }

    private static String tidy(String text) {
        return text.replaceAll("\\r\\n?", "\n").replaceAll("[ \\t\\u00A0]+", " ").replaceAll(" ?\\n[ \\n]*", "\n").strip();
    }

    private static boolean startsWith(byte[] content, byte[] mark) {
        return content.length >= mark.length && Arrays.equals(content, 0, mark.length, mark, 0, mark.length);
    }

    private static boolean contains(byte[] content, byte[] mark) {
        for (int at = 0; at <= content.length - mark.length; at++) {
            if (Arrays.equals(content, at, at + mark.length, mark, 0, mark.length)) {
                return true;
            }
        }
        return false;
    }

    /** NFR-134-03: a file made to be slow to read does not hold the request. */
    private static <T> T limited(java.util.function.Supplier<T> work) {
        CompletableFuture<T> reading = CompletableFuture.supplyAsync(work);
        try {
            return reading.get(READING_SECONDS, TimeUnit.SECONDS);
        } catch (TimeoutException exception) {
            reading.cancel(true);
            throw new BusinessRuleException("Reading this file takes too long.");
        } catch (ExecutionException exception) {
            if (exception.getCause() instanceof BusinessRuleException reason) {
                throw reason;
            }
            // Libraries answer a damaged file with many kinds of exception. The file's words are never in the message.
            throw new BusinessRuleException(DAMAGED);
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            throw new BusinessRuleException("Reading this file was stopped. Try again.");
        }
    }
}
