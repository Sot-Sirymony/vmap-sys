package com.visionmapping.dto.response;

/** V80 (FR-80-17): the obstacle after asking, with its new next step, and the request that was saved. */
public record AskForHelpResponse(ObstacleResponse obstacle, CommunicationMessageResponse message) {
}
