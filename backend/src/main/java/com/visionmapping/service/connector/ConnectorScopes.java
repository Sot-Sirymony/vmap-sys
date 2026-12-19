package com.visionmapping.service.connector;

import java.util.Arrays;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

/** V72 (FR-72-05): what a connected app may do. */
public final class ConnectorScopes {

    /** See dreams, goals, steps, tasks, obstacles, helpers, partners and Today. */
    public static final String PLAN_READ = "plan.read";
    /** Add and change goals, steps, tasks and obstacles, and change Today's top 3. */
    public static final String PLAN_WRITE = "plan.write";
    /** V72.1 (FR-72.1-25): archive and restore items. Only with {@link #PLAN_WRITE}. */
    public static final String PLAN_ARCHIVE = "plan.archive";
    /**
     * V73 (FR-73-23): read and write private reflections (fear and attitude
     * journals, gratitude, Daily Log reflections, growth logs). Its own box,
     * unticked; it does not need {@link #PLAN_WRITE}.
     */
    public static final String REFLECTIONS = "reflections";
    /** Ask for refresh tokens (Claude asks for it when listed). */
    public static final String OFFLINE_ACCESS = "offline_access";

    public static final List<String> SUPPORTED = List.of(PLAN_READ, PLAN_WRITE, PLAN_ARCHIVE, REFLECTIONS, OFFLINE_ACCESS);

    private ConnectorScopes() {
    }

    /** The scopes in a space-separated string, in a stable order; empty means plan.read and offline_access. */
    public static Set<String> parse(String scope) {
        Set<String> scopes = new LinkedHashSet<>();
        if (scope != null) {
            Arrays.stream(scope.trim().split("\\s+")).filter(part -> !part.isBlank()).forEach(scopes::add);
        }
        if (scopes.isEmpty()) {
            scopes.add(PLAN_READ);
            scopes.add(OFFLINE_ACCESS);
        }
        return scopes;
    }

    public static boolean allSupported(Set<String> scopes) {
        return SUPPORTED.containsAll(scopes);
    }

    public static String join(Set<String> scopes) {
        return String.join(" ", SUPPORTED.stream().filter(scopes::contains).toList());
    }
}
