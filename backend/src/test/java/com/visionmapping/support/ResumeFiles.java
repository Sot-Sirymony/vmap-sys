package com.visionmapping.support;

import com.lowagie.text.Document;
import com.lowagie.text.DocumentException;
import com.lowagie.text.pdf.BaseFont;
import com.lowagie.text.pdf.PdfContentByte;
import com.lowagie.text.pdf.PdfWriter;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;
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

    public static byte[] pdf(int pages, String text) throws DocumentException, IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        Document document = new Document();
        PdfWriter writer = PdfWriter.getInstance(document, out);
        document.open();
        for (int page = 0; page < pages; page++) {
            document.newPage();
            writer.setPageEmpty(false);
            if (!text.isEmpty()) {
                PdfContentByte canvas = writer.getDirectContent();
                canvas.beginText();
                canvas.setFontAndSize(BaseFont.createFont("fonts/NotoSansKhmer-Regular.ttf", BaseFont.IDENTITY_H, BaseFont.EMBEDDED), 12);
                canvas.showTextAligned(PdfContentByte.ALIGN_LEFT, text, 72, 720, 0);
                canvas.endText();
            }
        }
        document.close();
        return out.toByteArray();
    }
}
