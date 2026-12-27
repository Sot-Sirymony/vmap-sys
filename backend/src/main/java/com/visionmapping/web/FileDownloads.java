package com.visionmapping.web;

import com.visionmapping.service.ManagementReportService.ReportFile;
import java.nio.charset.StandardCharsets;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;

/** V33 (D-33-4): the one way a controller answers with a file to download. */
public final class FileDownloads {

    public static final String XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    public static final String PPTX = "application/vnd.openxmlformats-officedocument.presentationml.presentation";
    public static final String PDF = "application/pdf";
    /** Always an attachment, never shown from the app's own address. */
    public static final String HTML = "text/html;charset=UTF-8";

    private FileDownloads() {
    }

    /** An attachment with its name, type and length. */
    public static ResponseEntity<ByteArrayResource> attachment(String fileName, byte[] content, String mediaType) {
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(mediaType))
                .contentLength(content.length)
                .header(HttpHeaders.CONTENT_DISPOSITION, disposition(fileName))
                .body(new ByteArrayResource(content));
    }

    /**
     * V51 FR-51-16: an ASCII name as before; a name in another script (Khmer)
     * as RFC 6266 filename*=UTF-8''..., which every current browser reads.
     */
    static String disposition(String fileName) {
        boolean ascii = fileName.chars().allMatch(character -> character < 128);
        return ascii ? ContentDisposition.attachment().filename(fileName).build().toString()
                : ContentDisposition.attachment().filename(fileName, StandardCharsets.UTF_8).build().toString();
    }

    /** A report file as an attachment. */
    public static ResponseEntity<ByteArrayResource> attachment(ReportFile file, String mediaType) {
        return attachment(file.fileName(), file.content(), mediaType);
    }
}
