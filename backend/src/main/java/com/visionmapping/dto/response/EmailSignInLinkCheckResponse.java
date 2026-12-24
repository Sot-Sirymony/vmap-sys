package com.visionmapping.dto.response;

/**
 * V93 (FR-93-25, FR-93-28): what the link page shows before **Sign in** is pressed. Looking uses nothing.
 *
 * @param email       the account's address, masked ("so•••@gmail.com")
 * @param sameBrowser the link is open in the browser that asked for it
 * @param rememberMe  in that browser, the choice made on Sign In; elsewhere always false
 * @param returnPath  in that browser, the page the person wanted (FR-93-29); elsewhere the Dashboard
 */
public record EmailSignInLinkCheckResponse(String email, boolean sameBrowser, boolean rememberMe, String returnPath) {
}
