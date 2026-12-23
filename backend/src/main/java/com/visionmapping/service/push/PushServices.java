package com.visionmapping.service.push;

import java.net.URI;
import java.net.URISyntaxException;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/**
 * V87 (NFR-87-04): the push services of the browsers. A device address anywhere
 * else is refused, so a made-up address cannot make this server call other places.
 */
final class PushServices {

    private static final Set<String> HOSTS = Set.of(
            "fcm.googleapis.com", "updates.push.services.mozilla.com", "web.push.apple.com");
    /** Services that give each region its own name. */
    private static final List<String> ENDINGS = List.of(
            ".push.services.mozilla.com", ".push.apple.com", ".notify.windows.com");

    private PushServices() {
    }

    static boolean known(String address) {
        try {
            URI uri = new URI(address);
            if (!"https".equalsIgnoreCase(uri.getScheme()) || uri.getHost() == null || uri.getRawUserInfo() != null
                    || uri.getPort() != -1 && uri.getPort() != 443) {
                return false;
            }
            String host = uri.getHost().toLowerCase(Locale.ROOT);
            return HOSTS.contains(host) || ENDINGS.stream().anyMatch(host::endsWith);
        } catch (URISyntaxException exception) {
            return false;
        }
    }
}
