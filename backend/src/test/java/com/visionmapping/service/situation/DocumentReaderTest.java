package com.visionmapping.service.situation;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.visionmapping.entity.enums.SituationFileType;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.support.ResumeFiles;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import org.junit.jupiter.api.Test;

/** V134 (FR-134-12, NFR-134-03): what is taken, what is refused and why. */
class DocumentReaderTest {

    private static final String W = "<w:document xmlns:w=\"w\" xmlns:mc=\"mc\"><w:body>%s</w:body></w:document>";

    private final DocumentReader reader = new DocumentReader();

    @Test
    void readsAWordFileInBothLanguages() throws Exception {
        byte[] file = ResumeFiles.word("Data officer", "រៀបចំរបាយការណ៍ប្រចាំខែ");
        assertThat(reader.check("Resume.DOCX", file)).isEqualTo(SituationFileType.DOCX);
        assertThat(reader.text(SituationFileType.DOCX, file)).isEqualTo("Data officer\nរៀបចំរបាយការណ៍ប្រចាំខែ");
    }

    @Test
    void readsATextBoxOnceAndTablesAndLineBreaks() throws Exception {
        String box = "<w:p><mc:AlternateContent><mc:Choice><w:p><w:r><w:t>Excel</w:t></w:r></w:p></mc:Choice>"
                + "<mc:Fallback><w:p><w:r><w:t>Excel</w:t></w:r></w:p></mc:Fallback></mc:AlternateContent></w:p>";
        String table = "<w:tbl><w:tr><w:tc><w:p><w:r><w:t>2019</w:t><w:tab/><w:t>Clerk</w:t><w:br/><w:t>Market</w:t></w:r></w:p></w:tc></w:tr></w:tbl>";
        assertThat(reader.text(SituationFileType.DOCX, ResumeFiles.zip("word/document.xml", W.formatted(box + table)))).isEqualTo("Excel\n2019 Clerk\nMarket");
    }

    @Test
    void takesAPdfWithWords() throws Exception {
        assertThat(reader.check("cv.pdf", ResumeFiles.pdf(2, "Data officer"))).isEqualTo(SituationFileType.PDF);
    }

    @Test
    void readsTheWordsOfAPdf() throws Exception {
        assertThat(pdf("english.pdf")).contains("Primary School Teacher", "October 2016 - Present", "Planned lessons for a class of 42 students",
                "Teacher Training Certificate, Battambang, 2016");
        // The main column first and then the side column, not line by line across both.
        assertThat(pdf("english-two-columns.pdf")).contains("Data Officer\nExample Health Office", "Prepared monthly reports in Excel for 12 health centres");
    }

    @Test
    void readsKhmerInAPdfWithoutSpacesInsideWords() throws Exception {
        assertThat(pdf("khmer.pdf")).contains("គ្រូបង្រៀនបឋមសិក្សា", "សាលាបឋមសិក្សាគំរូ");
        // Its icons for bullets are left out.
        assertThat(pdf("khmer-word.pdf")).contains("មន្ត្រីទិន្នន័យ\nការិយាល័យសុខភាពគំរូ", "\nរៀបចំរបាយការណ៍ប្រចាំខែសម្រាប់មណ្ឌលសុខភាពចំនួន ១២", "ពិនិត្យកំណត់ត្រាអ្នកជំងឺ និងកែតម្លៃដែលខ្វះ");
    }

    @Test
    void refusesAPdfWhoseKhmerIsBrokenInside() {
        assertThatThrownBy(() -> pdf("khmer-broken.pdf")).isInstanceOf(BusinessRuleException.class).hasMessage(PdfWords.NOT_RELIABLE);
        assertThat(PdfWords.isBroken("Data officer")).isFalse();
        assertThat(PdfWords.isBroken("ខ្មែរ អង់គ្លេស")).isFalse();
        assertThat(PdfWords.isBroken("ែខ្មរ អង់េគ្លស")).isTrue();
    }

    @Test
    void readsNoMoreOfALongPdfThanCanBeSent() throws Exception {
        String line = "words ".repeat(1000);
        assertThat(reader.text(SituationFileType.PDF, ResumeFiles.pdf(30, line)).length()).isBetween(ResumeText.MAX_LENGTH, ResumeText.MAX_PASTED + 7000);
    }

    @Test
    void stopsAtAPdfThatIsMadeToBeHeavy() throws Exception {
        unread(ResumeFiles.pdfOf("", "BT ET\n".repeat(PdfWords.MAX_OPERATORS)), "takes too long");
        unread(ResumeFiles.pdfOf("", "(" + "a".repeat((int) DocumentReader.MAX_UNPACKED + 10) + ") Tj"), "too large when it is unpacked");
        unread(ResumeFiles.pdfOf("/FlateDecode", "BT ET"), "cannot be read reliably");
        unread(ResumeFiles.pdfOf("", "BT ET"), "Paste the text instead");
        unread("%PDF-1.7 nothing else".getBytes(StandardCharsets.US_ASCII), "damaged");
    }

    private void unread(byte[] content, String reason) {
        assertThatThrownBy(() -> reader.text(SituationFileType.PDF, content)).as(reason).isInstanceOf(BusinessRuleException.class).hasMessageContaining(reason);
    }

    private String pdf(String name) throws java.io.IOException {
        byte[] content = new org.springframework.core.io.ClassPathResource("resumes/" + name).getContentAsByteArray();
        assertThat(reader.check(name, content)).isEqualTo(SituationFileType.PDF);
        return reader.text(SituationFileType.PDF, content);
    }

    @Test
    void refusesWithTheReason() throws Exception {
        byte[] word = ResumeFiles.word("Hello");
        byte[] pdf = ResumeFiles.pdf(1, "Hello");
        refused("cv.docx", new byte[0], "empty");
        refused("cv.docx", new byte[DocumentReader.MAX_BYTES + 1], "5 MB");
        refused("cv.doc", word, "Choose a Word file");
        refused("cv.docx", pdf, "not a Word file");
        refused("cv.pdf", word, "not a PDF file");
        refused("cv.docx", ResumeFiles.zip("xl/workbook.xml", "<x/>"), "not a Word file");
        refused("cv.docx", new byte[] {(byte) 0xD0, (byte) 0xCF, 0x11, (byte) 0xE0, 1}, "password, or is an old Word file");
        refused("cv.docx", ResumeFiles.zip("word/document.xml", W.formatted("<w:t>Hi</w:t>"), "word/vbaProject.bin", "x"), "macros");
        refused("cv.docx", ResumeFiles.word(""), "Paste the text instead");
        refused("cv.docx", Arrays.copyOf(word, word.length / 3), "damaged");
        refused("cv.docx", ResumeFiles.zip("word/document.xml", "<w:document"), "damaged");
        refused("cv.pdf", (new String(pdf, StandardCharsets.ISO_8859_1).replace("/Root", "/Encrypt 9 0 R/Root")).getBytes(StandardCharsets.ISO_8859_1), "has a password");
        refused("cv.pdf", ResumeFiles.pdf(1, ""), "Paste the text instead");
        refused("cv.pdf", ResumeFiles.pdf(31, "Hello"), "more than 30 pages");
        refused("cv.pdf", "%PDF-1.7 nothing else".getBytes(StandardCharsets.US_ASCII), "damaged");
    }

    @Test
    void refusesAFileThatGrowsWhenItIsUnpacked() throws Exception {
        String big = " ".repeat((int) DocumentReader.MAX_UNPACKED + 10);
        byte[] bomb = ResumeFiles.zip("word/media/image1.png", big);
        assertThat(bomb.length).isLessThan(1_000_000);
        refused("cv.docx", bomb, "too large when it is unpacked");
        String[] many = new String[2 * (DocumentReader.MAX_PARTS + 1)];
        for (int index = 0; index < many.length; index += 2) {
            many[index] = "word/p" + index;
            many[index + 1] = "";
        }
        refused("cv.docx", ResumeFiles.zip(many), "too large when it is unpacked");
    }

    @Test
    void neverOpensWhatADocumentPointsAt() throws Exception {
        byte[] file = ResumeFiles.zip("word/document.xml", "<!DOCTYPE d [<!ENTITY x SYSTEM \"file:///etc/hostname\">]>" + W.formatted("<w:p><w:t>A&x;</w:t></w:p>"));
        try {
            assertThat(reader.text(SituationFileType.DOCX, file)).isIn("A", "");
        } catch (BusinessRuleException refused) {
            assertThat(refused).hasMessageContaining("damaged");
        }
    }

    private void refused(String name, byte[] content, String reason) {
        assertThatThrownBy(() -> reader.check(name, content)).as(name + ": " + reason).isInstanceOf(BusinessRuleException.class).hasMessageContaining(reason);
    }
}
