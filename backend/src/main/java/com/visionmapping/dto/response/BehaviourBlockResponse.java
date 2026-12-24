package com.visionmapping.dto.response;

/**
 * V92 (FR-92-11, FR-92-12, FR-92-34): what the page does next. Never a score or
 * a result.
 *
 * @param next GO_ON, STOP (stop collecting and forget what is in memory) or VERIFY
 */
public record BehaviourBlockResponse(String next) {

    public static final BehaviourBlockResponse GO_ON = new BehaviourBlockResponse("GO_ON");
    public static final BehaviourBlockResponse STOP = new BehaviourBlockResponse("STOP");
    public static final BehaviourBlockResponse VERIFY = new BehaviourBlockResponse("VERIFY");
}
