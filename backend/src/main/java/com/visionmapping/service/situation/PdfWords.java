package com.visionmapping.service.situation;

import com.visionmapping.exception.BusinessRuleException;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.List;
import java.util.regex.Pattern;
import java.util.zip.DataFormatException;
import java.util.zip.Inflater;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.contentstream.operator.Operator;
import org.apache.pdfbox.cos.COSBase;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.apache.pdfbox.text.TextPosition;

/**
 * V134 (FR-134-13, R-3): the words of a PDF, read with Apache PDFBox. In the test of 29 Dec 2026 it found 353 of 362
 * English and 226 of 252 Khmer facts word for word. Files whose Khmer is broken inside are recognised and refused, so
 * nobody gets wrong words.
 */
final class PdfWords extends PDFTextStripper {

    static final String NOT_RELIABLE = "The words of this PDF cannot be read reliably. Upload the document as a Word file, or paste its text.";
    static final int MAX_OPERATORS = 400_000;
    /** A good file has none of these; the best broken one of the test had 1.4 in 100. */
    private static final double MAX_BROKEN = 0.005;

    private static final String KHMER = "\\u1780-\\u17d3";
    /** A Khmer sign with no letter before it, two vowels in a row, or a "foot" mark with no letter after it. */
    private static final Pattern BROKEN = Pattern.compile("(?<![" + KHMER + "])[\\u17b6-\\u17d3]|[\\u17b6-\\u17c5]{2}|\\u17d2(?![\\u1780-\\u17b3])");
    /** Bullets and icons of a font's own, which mean nothing outside of it. */
    private static final Pattern ICONS = Pattern.compile("[\\ue000-\\uf8ff]");
    /** Ways to pack a stream that can grow without a limit seen from outside. No usual program writes them today. */
    private static final Pattern PACKED_ODDLY = Pattern.compile("/(?:LZWDecode|LZW|RunLengthDecode|RL)\\b|/(?:FlateDecode|Fl)\\s*/(?:FlateDecode|Fl)\\b");
    private static final byte[] STREAM = "stream".getBytes(StandardCharsets.US_ASCII);

    private final long end;
    private int operators;
    private boolean gap;
    private char last = ' ';

    private PdfWords(Duration limit) {
        end = System.nanoTime() + limit.toNanos();
    }

    static String read(byte[] content, Duration limit) throws IOException {
        checkUnpackedSize(content);
        StringBuilder text = new StringBuilder();
        try (PDDocument document = Loader.loadPDF(content)) {
            PdfWords words = new PdfWords(limit);
            // More than can be sent is not needed.
            for (int page = 1; page <= document.getNumberOfPages() && text.length() <= ResumeText.MAX_PASTED; page++) {
                words.setStartPage(page);
                words.setEndPage(page);
                text.append(words.getText(document)).append('\n');
            }
        }
        String read = ICONS.matcher(text).replaceAll(" ");
        if (isBroken(read)) {
            throw new BusinessRuleException(NOT_RELIABLE);
        }
        return read;
    }

    static boolean isBroken(String text) {
        long khmer = text.chars().filter(letter -> isKhmer((char) letter)).count();
        return khmer > 0 && BROKEN.matcher(text).results().count() > khmer * MAX_BROKEN;
    }

    /** NFR-134-03: a small file can unpack to more than the memory of the server, so it is counted before it is opened. */
    private static void checkUnpackedSize(byte[] content) {
        if (PACKED_ODDLY.matcher(new String(content, StandardCharsets.ISO_8859_1)).find()) {
            throw new BusinessRuleException(NOT_RELIABLE);
        }
        long unpacked = 0;
        for (int at = 0; at < content.length - STREAM.length; at++) {
            if (startsAt(content, at)) {
                unpacked += unpackedSize(content, at + STREAM.length, DocumentReader.MAX_UNPACKED - unpacked);
                if (unpacked > DocumentReader.MAX_UNPACKED) {
                    throw DocumentReader.tooLarge();
                }
            }
        }
    }

    private static boolean startsAt(byte[] content, int at) {
        for (int index = 0; index < STREAM.length; index++) {
            if (content[at + index] != STREAM[index]) {
                return false;
            }
        }
        return true;
    }

    /** At most one buffer over what is left. A stream that is not deflated counts as nothing: it cannot grow. */
    private static long unpackedSize(byte[] content, int from, long left) {
        int start = from;
        while (start < content.length && Character.isWhitespace(content[start])) {
            start++;
        }
        Inflater inflater = new Inflater();
        byte[] buffer = new byte[8192];
        long size = 0;
        try {
            inflater.setInput(content, start, content.length - start);
            int read = inflater.inflate(buffer);
            while (read > 0 && size <= left) {
                size += read;
                read = inflater.inflate(buffer);
            }
        } catch (DataFormatException exception) {
            return size;
        } finally {
            inflater.end();
        }
        return size;
    }

    @Override
    protected void processOperator(Operator operator, List<COSBase> operands) throws IOException {
        if (++operators > MAX_OPERATORS || System.nanoTime() > end) {
            throw new BusinessRuleException("Reading this file takes too long.");
        }
        super.processOperator(operator, operands);
    }

    /**
     * PDFBox guesses a space from a gap between letters. Word leaves such gaps inside Khmer words, and a real space in
     * Khmer is a character of its own, so a guessed one between two Khmer letters is left out.
     */
    @Override
    protected void writeWordSeparator() {
        gap = true;
    }

    @Override
    protected void writeString(String text, List<TextPosition> positions) throws IOException {
        if (!text.isEmpty()) {
            if (gap && !(isKhmer(last) && isKhmer(text.charAt(0)))) {
                super.writeWordSeparator();
            }
            gap = false;
            last = text.charAt(text.length() - 1);
        }
        super.writeString(text, positions);
    }

    @Override
    protected void writeLineSeparator() throws IOException {
        gap = false;
        last = ' ';
        super.writeLineSeparator();
    }

    private static boolean isKhmer(char letter) {
        return letter >= '\u1780' && letter <= '\u17d3';
    }
}
