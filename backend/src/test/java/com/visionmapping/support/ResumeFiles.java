package com.visionmapping.support;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.zip.DeflaterOutputStream;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;
import org.apache.pdfbox.pdfwriter.compress.CompressParameters;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.apache.poi.xwpf.usermodel.XWPFDocument;

/** V134: small resumes for the tests, made here so that no real person's file is in the project. */
public final class ResumeFiles {

    private ResumeFiles() {
    }

    public static byte[] word(String... paragraphs) throws IOException {
        try (XWPFDocument document = new XWPFDocument(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            for (String paragraph : paragraphs) {
                document.createParagraph().createRun().setText(paragraph);
            }
            document.write(out);
            return out.toByteArray();
        }
    }

    /** A .docx of the given parts; a name and its content, one after the other. */
    public static byte[] zip(String... namesAndContents) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        try (ZipOutputStream zip = new ZipOutputStream(out)) {
            for (int index = 0; index < namesAndContents.length; index += 2) {
                zip.putNextEntry(new ZipEntry(namesAndContents[index]));
                zip.write(namesAndContents[index + 1].getBytes(StandardCharsets.UTF_8));
                zip.closeEntry();
            }
        }
        return out.toByteArray();
    }

    /** A PDF of one page with this packed content; {@code filter} names a second way it says it is packed. */
    public static byte[] pdfOf(String filter, String content) throws IOException {
        ByteArrayOutputStream packed = new ByteArrayOutputStream();
        try (DeflaterOutputStream out = new DeflaterOutputStream(packed)) {
            out.write(content.getBytes(StandardCharsets.US_ASCII));
        }
        String[] objects = {"<</Type/Catalog/Pages 2 0 R>>", "<</Type/Pages/Kids[3 0 R]/Count 1>>", "<</Type/Page/Parent 2 0 R/MediaBox[0 0 600 800]/Contents 4 0 R>>",
            "<</Filter[/FlateDecode" + filter + "]/Length " + packed.size() + ">>stream\n"};
        ByteArrayOutputStream file = new ByteArrayOutputStream();
        file.writeBytes("%PDF-1.4\n".getBytes(StandardCharsets.US_ASCII));
        StringBuilder places = new StringBuilder("xref\n0 5\n0000000000 65535 f \n");
        for (int index = 0; index < objects.length; index++) {
            places.append("%010d 00000 n \n".formatted(file.size()));
            file.writeBytes(((index + 1) + " 0 obj" + objects[index]).getBytes(StandardCharsets.US_ASCII));
            if (index == objects.length - 1) {
                file.writeBytes(packed.toByteArray());
                file.writeBytes("\nendstream".getBytes(StandardCharsets.US_ASCII));
            }
            file.writeBytes("\nendobj\n".getBytes(StandardCharsets.US_ASCII));
        }
        int start = file.size();
        file.writeBytes((places + "trailer<</Size 5/Root 1 0 R>>\nstartxref\n" + start + "\n%%EOF").getBytes(StandardCharsets.US_ASCII));
        return file.toByteArray();
    }

    /** English only; every page has the same line. */
    public static byte[] pdf(int pages, String text) throws IOException {
        try (PDDocument document = new PDDocument(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            for (int number = 0; number < pages; number++) {
                PDPage page = new PDPage();
                document.addPage(page);
                if (text.isEmpty()) {
                    continue;
                }
                try (PDPageContentStream canvas = new PDPageContentStream(document, page)) {
                    canvas.beginText();
                    canvas.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 12);
                    canvas.newLineAtOffset(72, 720);
                    canvas.showText(text);
                    canvas.endText();
                }
            }
            document.save(out, CompressParameters.NO_COMPRESSION);
            return out.toByteArray();
        }
    }
}
