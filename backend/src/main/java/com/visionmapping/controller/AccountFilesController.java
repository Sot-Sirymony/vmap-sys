package com.visionmapping.controller;

import com.visionmapping.service.AccountFilesService;
import com.visionmapping.web.ApiPaths;
import com.visionmapping.web.FileDownloads;
import com.visionmapping.web.RequiresStepUp;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** V66 (GS-FR-33): all my records as a CSV zip or a PDF, with the same account check as the JSON export. */
@RestController
@RequestMapping(value = ApiPaths.V1 + "/account-files", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@Tag(name = "Account files", description = "All my records as a CSV zip or a PDF")
public class AccountFilesController {

    static final String ZIP = "application/zip";

    private final AccountFilesService accountFilesService;

    @Operation(summary = "Download all my records as CSV files in a zip")
    @GetMapping(value = "/csv", produces = ZIP)
    @RequiresStepUp
    public ResponseEntity<ByteArrayResource> csv() {
        return FileDownloads.attachment("vision-mapping-records.zip", accountFilesService.csvZip(), ZIP);
    }

    @Operation(summary = "Download all my records as a PDF")
    @GetMapping(value = "/pdf", produces = FileDownloads.PDF)
    @RequiresStepUp
    public ResponseEntity<ByteArrayResource> pdf() {
        return FileDownloads.attachment("vision-mapping-records.pdf", accountFilesService.pdf(), FileDownloads.PDF);
    }
}
