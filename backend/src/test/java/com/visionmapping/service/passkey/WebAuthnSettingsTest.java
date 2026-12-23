package com.visionmapping.service.passkey;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

/** V91 (FR-91-11, L-3): the passkey address and the site addresses must be set and valid. */
class WebAuthnSettingsTest {

    @Test
    void aValidProductionAddressIsAvailable() {
        var settings = new WebAuthnSettings(" Vision-Mapping-Frontend.onrender.com ",
                "https://vision-mapping-frontend.onrender.com/, https://vision-mapping-frontend.onrender.com", "");
        assertThat(settings.available()).isTrue();
        assertThat(settings.rpId()).isEqualTo("vision-mapping-frontend.onrender.com");
        assertThat(settings.origins()).containsExactly("https://vision-mapping-frontend.onrender.com");
        assertThat(settings.rpName()).isEqualTo("Vision Map");
    }

    @Test
    void nothingSetMeansNotSetUp() {
        assertThat(new WebAuthnSettings("", "", "VMS").available()).isFalse();
        assertThat(new WebAuthnSettings(null, null, null).available()).isFalse();
        assertThat(new WebAuthnSettings("example.org", "", "VMS").available()).isFalse();
    }

    @ParameterizedTest(name = "{0} / {1} -> {2}")
    @CsvSource({
            "localhost, http://localhost:5173, true",
            "example.org, https://app.example.org, true",
            "example.org, https://example.org:8443, true",
            // The shared onrender.com part is refused by browsers.
            "onrender.com, https://vision-mapping-frontend.onrender.com, false",
            // Plain http only on localhost.
            "example.org, http://example.org, false",
            "example.org, https://evil.org, false",
            "example.org, https://notexample.org, false",
            "example.org, https://example.org/path, false",
            "example.org, not a url, false",
            "org, https://org, false",
            "10.0.0.1, https://10.0.0.1, false",
            "https://example.org, https://example.org, false"})
    void onlyAHostAndOriginsOnItAreAccepted(String rpId, String origin, boolean expected) {
        assertThat(new WebAuthnSettings(rpId, origin, "VMS").available()).isEqualTo(expected);
    }
}
