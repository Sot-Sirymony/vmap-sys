package com.visionmapping.entity.enums;

/** V134 (FR-134-09): the kinds of file that are taken. */
public enum SituationFileType {
    DOCX(".docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"),
    PDF(".pdf", "application/pdf");

    private final String extension;
    private final String mediaType;

    SituationFileType(String extension, String mediaType) {
        this.extension = extension;
        this.mediaType = mediaType;
    }

    public String extension() {
        return extension;
    }

    public String mediaType() {
        return mediaType;
    }
}
