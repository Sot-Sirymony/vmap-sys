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
    /**
     * V74 (FR-74-27, BR-74-03): create links that show the plan to people
     * outside VMS. Its own box, unticked; only with {@link #PLAN_WRITE}.
     */
    public static final String SHARING = "sharing";
    /**
     * V74 (FR-74-50, Q-74-09): include the criticism log, never its "by whom"
     * field. Its own box, unticked; only with {@link #REFLECTIONS}.
     */
    public static final String CRITICISM = "criticism";
    /**
     * V150 (FR-150-01, D-150-1): My situation, step costs, the money for a dream and early warnings, for the owner
     * only. Its own box, unticked; changing also needs {@link #PLAN_WRITE}, and it needs the person's AI consent.
     */
    public static final String SITUATION = "situation";
    /** Ask for refresh tokens (Claude asks for it when listed). */
    public static final String OFFLINE_ACCESS = "offline_access";

    public static final List<String> SUPPORTED = List.of(PLAN_READ, PLAN_WRITE, PLAN_ARCHIVE, REFLECTIONS, SHARING, CRITICISM,
            SITUATION, OFFLINE_ACCESS);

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

    /** The scopes that only make sense with another: archive and sharing need write, criticism needs reflections. */
    public static void dropOrphans(Set<String> scopes) {
        if (!scopes.contains(PLAN_WRITE)) {
            scopes.remove(PLAN_ARCHIVE);
            scopes.remove(SHARING);
        }
        if (!scopes.contains(REFLECTIONS)) {
            scopes.remove(CRITICISM);
        }
    }

    public static String join(Set<String> scopes) {
        return String.join(" ", SUPPORTED.stream().filter(scopes::contains).toList());
    }
}
