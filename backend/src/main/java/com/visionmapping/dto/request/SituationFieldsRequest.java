package com.visionmapping.dto.request;

import com.visionmapping.entity.enums.Currency;
import com.visionmapping.entity.enums.SituationEffect;
import com.visionmapping.entity.enums.SituationFieldType;
import com.visionmapping.util.Copies;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.util.List;

/** V134 (FR-134-04): the person's own fields as they should be after the save, in order. */
public record SituationFieldsRequest(
        @NotNull @Size(max = 10, message = "You can have at most 10 fields of your own.") List<@Valid @NotNull Field> fields
) {
    public SituationFieldsRequest {
        fields = Copies.list(fields);
    }

    public record Field(
            @Positive Long id,
            @NotBlank @Size(max = 60) String name,
            @NotNull SituationFieldType type,
            @NotBlank @Size(max = 500) String value,
            Currency currency,
            @NotNull SituationEffect effect,
            boolean noAi,
            boolean keepPrivate
    ) {
    }
}
