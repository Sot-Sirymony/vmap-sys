package com.visionmapping.service.support;

import static org.assertj.core.api.Assertions.assertThat;

import com.visionmapping.entity.Helper;
import com.visionmapping.entity.enums.HelperKind;
import com.visionmapping.entity.enums.ObstacleType;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.IntStream;
import org.junit.jupiter.api.Test;

/** V133: which helpers fit an obstacle. */
class HelperFitTest {

    private static final Helper LINUX = helper(1, ObstacleType.KNOWLEDGE, HelperKind.COURSE, "Linux Mastery", "C-01");
    private static final Helper JAVA = helper(2, ObstacleType.KNOWLEDGE, HelperKind.COURSE, "Java Masterclass", "U1");
    private static final Helper FACES = helper(3, ObstacleType.KNOWLEDGE, HelperKind.COURSE, "Face Recognition with Python", "C13");
    private static final Helper MENTOR = helper(4, ObstacleType.KNOWLEDGE, HelperKind.PERSON, "Dara", null);
    private static final Helper SPONSOR = helper(5, ObstacleType.MONEY, HelperKind.FUNDING, "Study fund", null);

    private static List<String> fits(ObstacleType type, String text, Helper... helpers) {
        return HelperFit.index(List.of(helpers)).fits(type, text, Set.of(), Map.of()).stream()
                .map(fit -> fit.helper().getName()).toList();
    }

    @Test
    void aKnowledgeGapListsHelpersAboutItNotEveryKnowledgeHelper() {
        assertThat(fits(ObstacleType.KNOWLEDGE, "Face and voice recognition", LINUX, JAVA, FACES, MENTOR, SPONSOR))
                .containsExactly("Face Recognition with Python");
    }

    @Test
    void helpersNamedInTheSolutionComeFirst() {
        assertThat(fits(ObstacleType.KNOWLEDGE, "Weak shell skills. C-01 and U01 (G-001)", FACES, JAVA, LINUX))
                .containsExactlyInAnyOrder("Linux Mastery", "Java Masterclass");
    }

    @Test
    void aPlanCodeIsNotAHelperCode() {
        Helper step = helper(6, ObstacleType.KNOWLEDGE, HelperKind.BOOK, "Cooking at home", "S80");
        assertThat(fits(ObstacleType.KNOWLEDGE, "Blocks S-080", step)).isEmpty();
    }

    @Test
    void withNothingOnTheSubjectOnlyPeopleOfTheSameKindAreOffered() {
        assertThat(fits(ObstacleType.KNOWLEDGE, "Bayesian inference", LINUX, JAVA, MENTOR, SPONSOR)).containsExactly("Dara");
    }

    @Test
    void otherTypesMatchByCategory() {
        assertThat(fits(ObstacleType.MONEY, "Course and certificate costs", LINUX, JAVA, SPONSOR)).containsExactly("Study fund");
    }

    @Test
    void thereAreNeverMoreThanAnObstacleCanHold() {
        Helper[] many = IntStream.range(0, 30)
                .mapToObj(i -> helper(100 + i, ObstacleType.TIME, HelperKind.PERSON, "Helper " + i, null))
                .toArray(Helper[]::new);
        assertThat(fits(ObstacleType.TIME, "Little study time", many)).hasSize(HelperFit.MAX_FITS);
    }

    private static Helper helper(long id, ObstacleType category, HelperKind kind, String name, String reference) {
        return Helper.builder().id(id).code("H-" + id).referenceCode(reference).category(category).kind(kind).name(name).build();
    }
}
