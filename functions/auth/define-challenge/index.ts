/**
 * Cognito Custom Auth — Define Auth Challenge Lambda
 * Controls the OTP flow: issue challenge → verify → grant tokens
 */
import type { DefineAuthChallengeTriggerEvent } from "aws-lambda";

export const handler = async (
  event: DefineAuthChallengeTriggerEvent
): Promise<DefineAuthChallengeTriggerEvent> => {
  const session = event.request.session;

  if (session.length === 0) {
    // Start: issue OTP challenge
    event.response.challengeName = "CUSTOM_CHALLENGE";
    event.response.issueTokens = false;
    event.response.failAuthentication = false;
  } else if (
    session.length === 1 &&
    session[0]?.challengeResult === true
  ) {
    // OTP correct — issue tokens
    event.response.issueTokens = true;
    event.response.failAuthentication = false;
  } else if (session.length >= 3) {
    // 3 failed attempts — lock out
    event.response.issueTokens = false;
    event.response.failAuthentication = true;
  } else {
    // Wrong OTP, allow retry
    event.response.challengeName = "CUSTOM_CHALLENGE";
    event.response.issueTokens = false;
    event.response.failAuthentication = false;
  }

  return event;
};
