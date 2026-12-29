package com.visionmapping.dto.response;

/** V133 (FR-133-08): how many of the user's helpers fit one open obstacle that has none yet. */
public record HelperFitCount(Long obstacleId, int fits) {
}
