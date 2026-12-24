package com.visionmapping.exception;

import static org.assertj.core.api.Assertions.assertThat;

import jakarta.validation.Validation;
import jakarta.validation.ValidatorFactory;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.net.URI;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.validation.BeanPropertyBindingResult;
import org.springframework.validation.FieldError;
import org.springframework.validation.beanvalidation.SpringValidatorAdapter;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/** BRD 33 D-33-13: the shape of every error answer. */
class ProblemsTest {

    @Test
    void aPlainProblemHasTheStandardFieldsAndTheVersionOneOnes() {
        ProblemDetail problem = Problems.of(HttpStatus.NOT_FOUND, "Goal not found.", "/api/v1/goals/9");

        assertThat(problem.getType()).isEqualTo(URI.create("about:blank"));
        assertThat(problem.getTitle()).isEqualTo("Not Found");
        assertThat(problem.getStatus()).isEqualTo(404);
        assertThat(problem.getDetail()).isEqualTo("Goal not found.");
        assertThat(problem.getInstance()).isEqualTo(URI.create("/api/v1/goals/9"));
        assertThat(problem.getProperties())
                .containsEntry("message", "Goal not found.")
                .containsEntry("error", "Not Found")
                .containsEntry("path", "/api/v1/goals/9")
                .containsKey("timestamp")
                .doesNotContainKeys("code", "triesLeft", "action");
        assertThat(Problems.reference(problem)).matches("[0-9a-f]{12}");
    }

    @Test
    void aCodeBecomesAVmsProblemType() {
        ProblemDetail problem = Problems.of(HttpStatus.FORBIDDEN, "Enter your code.", "/api/account/export",
                "STEP_UP_REQUIRED", 2, "TOTP");

        assertThat(problem.getType()).isEqualTo(URI.create("urn:vms:problem:step-up-required"));
        assertThat(problem.getProperties())
                .containsEntry("code", "STEP_UP_REQUIRED")
                .containsEntry("triesLeft", 2)
                .containsEntry("action", "TOTP");
    }

    @Test
    void aPathThatIsNotAUriLeavesNoInstance() {
        assertThat(Problems.of(HttpStatus.BAD_REQUEST, "Bad.", "/a b|c").getInstance()).isNull();
        assertThat(Problems.of(HttpStatus.BAD_REQUEST, "Bad.", "").getInstance()).isNull();
        assertThat(Problems.instanceOf(null)).isNull();
    }

    @Test
    void validationListsEveryField() {
        ProblemDetail problem = Problems.invalid("name: must not be blank", "/api/v1/goals",
                List.of(new Problems.FieldProblem("name", "must not be blank")));

        assertThat(problem.getStatus()).isEqualTo(400);
        assertThat(problem.getProperties()).containsEntry("errors", List.of(new Problems.FieldProblem("name", "must not be blank")));
    }

    /** V94 (FR-94-20): each field names its broken rule and limits; the rejected value is never sent back. */
    @Test
    void aFailedFieldCarriesItsRuleAndLimits() {
        Map<String, Problems.FieldProblem> problems = failuresOf(
                new Sample("secret-value ".repeat(3), " ", 0, new BigDecimal("100.01"), "x"));

        assertThat(problems.get("title")).returns("Size", Problems.FieldProblem::rule)
                .returns(null, Problems.FieldProblem::min).returns(20, Problems.FieldProblem::max);
        assertThat(problems.get("name")).returns("NotBlank", Problems.FieldProblem::rule)
                .returns(null, Problems.FieldProblem::min).returns(null, Problems.FieldProblem::max);
        assertThat(problems.get("count")).returns("Min", Problems.FieldProblem::rule)
                .returns(1L, Problems.FieldProblem::min).returns(null, Problems.FieldProblem::max);
        assertThat(problems.get("percent")).returns("DecimalMax", Problems.FieldProblem::rule)
                .returns(new BigDecimal("100.00"), Problems.FieldProblem::max);
        assertThat(problems.get("code")).returns(2, Problems.FieldProblem::min).returns(null, Problems.FieldProblem::max);

        String json = new ObjectMapper().writeValueAsString(problems.get("title"));
        assertThat(json).contains("\"rule\":\"Size\"", "\"max\":20").doesNotContain("\"min\"", "secret-value");
    }

    @Test
    void aFieldErrorThatIsNoConstraintStillHasItsMessage() {
        assertThat(Problems.FieldProblem.from(new FieldError("sample", "name", "Not a number.")))
                .isEqualTo(new Problems.FieldProblem("name", "Not a number."));
    }

    record Sample(@Size(max = 20) String title, @NotBlank String name, @Min(1) int count,
                  @DecimalMax("100.00") BigDecimal percent, @Size(min = 2) String code) {
    }

    private static Map<String, Problems.FieldProblem> failuresOf(Sample sample) {
        try (ValidatorFactory factory = Validation.buildDefaultValidatorFactory()) {
            BeanPropertyBindingResult result = new BeanPropertyBindingResult(sample, "sample");
            new SpringValidatorAdapter(factory.getValidator()).validate(sample, result);
            return result.getFieldErrors().stream().map(Problems.FieldProblem::from)
                    .collect(Collectors.toMap(Problems.FieldProblem::field, Function.identity()));
        }
    }

    @Test
    void theAnswerIsProblemJsonWithTheProblemsStatus() {
        ResponseEntity<ProblemDetail> answer = Problems.answer(Problems.of(HttpStatus.CONFLICT, "Changed.", "/x"));

        assertThat(answer.getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
        assertThat(answer.getHeaders().getContentType()).isEqualTo(MediaType.APPLICATION_PROBLEM_JSON);
    }

    @Test
    void aProblemWithoutPropertiesHasNoReference() {
        assertThat(Problems.reference(ProblemDetail.forStatus(HttpStatus.BAD_REQUEST))).isEmpty();
    }

    /** The security filters write the same JSON as the global handler: extensions at the top level. */
    @Test
    void theWriterPutsTheExtensionsAtTheTopLevel() throws Exception {
        MockHttpServletResponse response = new MockHttpServletResponse();
        ObjectMapper mapper = new ObjectMapper();

        new ProblemWriter(mapper).write(response, Problems.of(HttpStatus.UNAUTHORIZED, "Authentication required.", "/api/v1/goals"));

        assertThat(response.getStatus()).isEqualTo(401);
        assertThat(response.getContentType()).isEqualTo(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        JsonNode body = mapper.readTree(response.getContentAsString());
        assertThat(body.get("detail").asString()).isEqualTo("Authentication required.");
        assertThat(body.get("reference").asString()).matches("[0-9a-f]{12}");
        assertThat(body.get("message").asString()).isEqualTo("Authentication required.");
        assertThat(body.has("properties")).isFalse();
    }
}
