import type { CommunicationMessage, CommunicationMessageRequest, CommunicationStatus } from '../types/vision';

/** The full update for a saved message with another status (there is no status PATCH for messages in the browser). */
export function requestFrom(message: CommunicationMessage, status: CommunicationStatus): CommunicationMessageRequest {
  return {
    partnerId: message.partnerId,
    relatedDreamId: message.relatedDreamId,
    relatedGoalId: message.relatedGoalId,
    relatedTaskId: message.relatedTaskId,
    // The server clears these two when they are left out.
    relatedObstacleId: message.relatedObstacleId,
    relatedHelperId: message.relatedHelperId,
    audience: message.audience,
    purpose: message.purpose,
    subject: message.subject,
    hook: message.hook,
    problem: message.problem,
    request: message.request,
    benefitToPartner: message.benefitToPartner,
    wordPicture: message.wordPicture,
    expectedOutcome: message.expectedOutcome,
    objectionsAndAnswers: message.objectionsAndAnswers,
    socialProof: message.socialProof,
    valueComparison: message.valueComparison,
    callToAction: message.callToAction,
    messageBody: message.messageBody,
    status,
    followUpDate: message.followUpDate,
    noFollowUp: message.noFollowUp,
    theirLoss: message.theirLoss ?? undefined,
    myProof: message.myProof ?? undefined,
    result: message.result ?? undefined,
    nextStep: message.nextStep ?? undefined,
  };
}
