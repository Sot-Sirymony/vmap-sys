-- V137 (BRD 137): Khmer Proverbs. The tables start empty on purpose: the Khmer text is not in this repository
-- (BRD 137, section 5.2). It is loaded at start from a private file (PROVERBS_KM_FILE).
-- chapter and verse are the numbers of proverbs_verses; verse_end differs when the Khmer version joins verses.
CREATE TABLE proverbs_verses_km (
    chapter SMALLINT NOT NULL,
    verse SMALLINT NOT NULL,
    verse_end SMALLINT NOT NULL,
    text VARCHAR(4000) NOT NULL,
    PRIMARY KEY (chapter, verse)
);

-- One row: the name of the version and the notice its rights holder asks for.
CREATE TABLE proverbs_km_edition (
    id SMALLINT NOT NULL PRIMARY KEY,
    version_name VARCHAR(200) NOT NULL,
    notice VARCHAR(1000) NOT NULL
);
