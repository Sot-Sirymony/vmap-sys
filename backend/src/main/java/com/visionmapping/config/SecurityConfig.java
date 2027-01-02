package com.visionmapping.config;

import com.visionmapping.security.AppUserDetailsService;
import com.visionmapping.security.PasswordHashUpgrader;
import com.visionmapping.security.Permission;
import org.springframework.security.authentication.DisabledException;
import com.visionmapping.service.stepup.StepUpService;
import com.visionmapping.security.ConnectorTokenFilter;
import com.visionmapping.security.JwtAuthenticationFilter;
import com.visionmapping.security.RestAccessDeniedHandler;
import com.visionmapping.security.RestAuthenticationEntryPoint;
import jakarta.servlet.DispatcherType;
import java.time.Duration;
import java.util.Arrays;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.AuthenticationProvider;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import com.visionmapping.web.ApiPaths;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.header.writers.ContentSecurityPolicyHeaderWriter;
import org.springframework.security.web.header.writers.DelegatingRequestMatcherHeaderWriter;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;
import org.springframework.security.web.util.matcher.AnyRequestMatcher;
import org.springframework.security.web.util.matcher.NegatedRequestMatcher;
import org.springframework.security.web.util.matcher.OrRequestMatcher;
import org.springframework.security.web.util.matcher.RequestMatcher;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration
@EnableWebSecurity
// V33 (D-33-15): @PreAuthorize next to admin, coach and permission-guarded endpoints.
@EnableMethodSecurity
public class SecurityConfig {

    static final String API_CONTENT_SECURITY_POLICY =
            "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";
    /**
     * Swagger UI is a real page: it loads its own scripts, styles and images and
     * calls the API from the same origin. Swagger UI sets inline styles, hence
     * 'unsafe-inline' for styles only; scripts stay 'self'. Still no framing.
     */
    static final String DOCS_CONTENT_SECURITY_POLICY =
            "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; "
                    + "frame-ancestors 'none'; base-uri 'none'; form-action 'self'";
    /** The OpenAPI description and Swagger UI; they answer 404 when springdoc is off. */
    static final String[] DOCS_PATHS = {"/v3/api-docs", "/v3/api-docs/**", "/swagger-ui.html", "/swagger-ui/**"};
    /**
     * The endpoints anyone may call, as paths under the API prefix. They are open
     * under both {@code /api} and {@code /api/v1} while the old prefix still
     * works (V33 D-33-2); {@code OpenApiConfig} marks them as needing no token.
     */
    static final String[] PUBLIC_API_PATHS = {
            "/auth/register",
            "/auth/login",
            // V10 (SEC-07-04): called when the access token has
            // run out; the refresh token in the body is the key.
            "/auth/refresh",
            "/auth/logout",
            // Recovery is for users who cannot sign in, so it
            // cannot sit behind authentication. Both are
            // rate-limited only by the token being unguessable
            // and single-use.
            "/auth/forgot-password",
            "/auth/reset-password",
            // V114 (FR-114-20): says only whether the link still works.
            "/auth/reset-password/check",
            // V23 (UM-FR-24): the invitation link is the only credential the person has yet.
            "/auth/invitation/check",
            "/auth/invitation/accept",
            // V24 (SA-FR-03): which sign-in methods the sign-in pages offer. Read-only.
            "/auth/sign-in-methods",
            // V14 (BRD 14.0.0, Appendix B): Google sign-in. The
            // person is not signed in yet; state, PKCE and the
            // one-time codes are the keys.
            "/auth/oauth/google/**",
            // V21 (BRD 21.0.0): the second step of signing in;
            // the challenge token is the key.
            "/auth/two-factor/verify",
            "/auth/two-factor/resend",
            // V91 (BRD 91.0.0): signing in with a fingerprint or face device;
            // the one-time challenge and the device's signature are the keys.
            "/auth/biometric/options",
            "/auth/biometric/verify",
            // V93 (BRD V93.0.0): email sign-in; the link, the code with the
            // asking browser's key, or the question token is the key.
            "/auth/email/**",
            // FR-20: interface text changes, needed before
            // sign-in to draw the sign-in page. Read-only.
            "/ui-text"
    };
    /** V72: the OAuth endpoints and metadata of Sign in with VMS. */
    static final String[] CONNECTOR_PUBLIC_PATHS = {
            "/oauth/authorize", "/oauth/token", "/oauth/register", "/oauth/revoke",
            "/.well-known/oauth-authorization-server", "/.well-known/oauth-authorization-server/**",
            "/.well-known/oauth-protected-resource", "/.well-known/oauth-protected-resource/**"
    };
    static final String PERMISSIONS_POLICY = "camera=(), microphone=(), geolocation=(), payment=()";
    static final long HSTS_MAX_AGE_SECONDS = 31_536_000L;
    static final int MIN_PRODUCTION_BCRYPT_COST = 12;
    static final String[] ADMIN_AREA_AUTHORITIES = Arrays.stream(Permission.values())
            .filter(Permission::administrative).map(Permission::authority).toArray(String[]::new);

    private final JwtAuthenticationFilter jwtAuthenticationFilter;
    private final ConnectorTokenFilter connectorTokenFilter;
    private final AppUserDetailsService appUserDetailsService;
    private final PasswordHashUpgrader passwordHashUpgrader;
    private final int bcryptCost;
    private final RestAuthenticationEntryPoint authenticationEntryPoint;
    private final RestAccessDeniedHandler accessDeniedHandler;
    private final List<String> corsAllowedOrigins;

    public SecurityConfig(
            JwtAuthenticationFilter jwtAuthenticationFilter,
            ConnectorTokenFilter connectorTokenFilter,
            AppUserDetailsService appUserDetailsService,
            PasswordHashUpgrader passwordHashUpgrader,
            RestAuthenticationEntryPoint authenticationEntryPoint,
            RestAccessDeniedHandler accessDeniedHandler,
            @Value("${app.cors.allowed-origins}") String corsAllowedOrigins,
            @Value("${app.security.bcrypt-cost:12}") int bcryptCost,
            Environment environment) {
        checkBcryptCost(bcryptCost, environment.getActiveProfiles());
        this.jwtAuthenticationFilter = jwtAuthenticationFilter;
        this.connectorTokenFilter = connectorTokenFilter;
        this.appUserDetailsService = appUserDetailsService;
        this.passwordHashUpgrader = passwordHashUpgrader;
        this.bcryptCost = bcryptCost;
        this.authenticationEntryPoint = authenticationEntryPoint;
        this.accessDeniedHandler = accessDeniedHandler;
        this.corsAllowedOrigins = Arrays.stream(corsAllowedOrigins.split(","))
                .map(String::trim)
                .filter(origin -> !origin.isEmpty())
                .toList();
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .csrf(AbstractHttpConfigurer::disable)
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                // V10 (SEC-02-01, SEC-02-02). The API only ever answers with JSON or
                // file downloads, so its CSP allows nothing to load or run, and no
                // page may frame it. Spring already sends nosniff and no-cache.
                // HSTS is sent on every response: Render ends TLS at its proxy, so
                // the app sees plain HTTP and Spring's default (HTTPS only) would
                // never send it. Browsers ignore HSTS received over plain HTTP, so
                // local development is unaffected.
                .headers(headers -> headers
                        // The docs pages get their own policy; every other response the strict one.
                        .addHeaderWriter(new DelegatingRequestMatcherHeaderWriter(new NegatedRequestMatcher(docsPaths()),
                                new ContentSecurityPolicyHeaderWriter(API_CONTENT_SECURITY_POLICY)))
                        .addHeaderWriter(new DelegatingRequestMatcherHeaderWriter(docsPaths(),
                                new ContentSecurityPolicyHeaderWriter(DOCS_CONTENT_SECURITY_POLICY)))
                        .frameOptions(frame -> frame.deny())
                        .referrerPolicy(referrer -> referrer.policy(
                                ReferrerPolicyHeaderWriter.ReferrerPolicy.STRICT_ORIGIN_WHEN_CROSS_ORIGIN))
                        .permissionsPolicyHeader(permissions -> permissions.policy(PERMISSIONS_POLICY))
                        .httpStrictTransportSecurity(hsts -> hsts
                                .requestMatcher(AnyRequestMatcher.INSTANCE)
                                .includeSubDomains(true)
                                .maxAgeInSeconds(HSTS_MAX_AGE_SECONDS))
                )
                .authenticationProvider(authenticationProvider())
                .authorizeHttpRequests(auth -> auth
                        // V9 (AI-NFR-01): a streamed Dream Coach reply finishes on an
                        // async dispatch, which the JWT filter does not run on. The
                        // request it continues was already authorised.
                        .dispatcherTypeMatchers(DispatcherType.ASYNC).permitAll()
                        // The error page only renders the status of a request that
                        // already ran; blocking it turned real errors into a 401.
                        .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
                        .requestMatchers(ApiPaths.HEALTH).permitAll()
                        .requestMatchers(ApiPaths.underBothPrefixes(PUBLIC_API_PATHS)).permitAll()
                        // The API description and Swagger UI, when springdoc is turned
                        // on (local and test profiles, or SWAGGER_ENABLED=true). Every
                        // call made from the UI still needs a token.
                        .requestMatchers(DOCS_PATHS).permitAll()
                        // V72 (FR-72-01, FR-72-02, FR-72-10): Sign in with VMS for apps such as
                        // Claude. The app authenticates at each endpoint itself (client id,
                        // secret, PKCE, one-time codes); the metadata is public by design.
                        .requestMatchers(CONNECTOR_PUBLIC_PATHS).permitAll()
                        // V72: only a connector token opens /mcp (ConnectorTokenFilter).
                        .requestMatchers(ConnectorTokenFilter.MCP_PATH, ConnectorTokenFilter.MCP_PATH + "/**").authenticated()
                        // V9 (v0.1 FR-10): a partner opens a shared plan without an
                        // account. Read-only; the 256-bit token in the path is the key.
                        .requestMatchers(HttpMethod.GET, ApiPaths.underBothPrefixes("/shared-plans/*")).permitAll()
                        // V19 RM-FR-47: a reviewer opens a shared final report, and its
                        // PDF, without an account. Read-only; the token is the key.
                        .requestMatchers(HttpMethod.GET, ApiPaths.underBothPrefixes("/public/reports/*")).permitAll()
                        // V87 (FR-87-10 to FR-87-15): the links in a reminder. The token is the key; a GET changes nothing.
                        .requestMatchers(HttpMethod.GET, ApiPaths.underBothPrefixes("/public/reminder-links/*",
                                "/public/reminder-links/*/unsubscribe")).permitAll()
                        .requestMatchers(HttpMethod.POST, ApiPaths.underBothPrefixes("/public/reminder-links/*",
                                "/public/reminder-links/*/undo", "/public/reminder-links/*/unsubscribe")).permitAll()
                        // V73 (FR-73-30): a one-time download link from Claude is its own proof.
                        .requestMatchers(HttpMethod.GET, ApiPaths.V1 + "/connector/downloads/*").permitAll()
                        // V10 (SEC-01-03): role rules by path, checked before any
                        // controller or request-body validation runs. Services check
                        // again through Roles. The role comes from the database on
                        // every request, so a role change applies at once.
                        // V23 (D-23-1): any administrative permission opens /api/admin/**;
                        // each service then asks for the exact one it needs.
                        .requestMatchers(ApiPaths.underBothPrefixes("/admin/**")).hasAnyAuthority(ADMIN_AREA_AUTHORITIES)
                        .requestMatchers(ApiPaths.underBothPrefixes("/coach/**")).hasAuthority(Permission.COACH_COHORTS.authority())
                        .anyRequest().authenticated()
                )
                // Without these, Spring's default handling answers an anonymous
                // request with 403, which claims the caller is known and lacks a
                // permission. Both must be set: configuring only one makes Spring
                // fall back to it for the other case too, collapsing "sign in
                // again" and "you lack the role" into a single indistinguishable
                // answer.
                .exceptionHandling(handling -> handling
                        .authenticationEntryPoint(authenticationEntryPoint)
                        .accessDeniedHandler(accessDeniedHandler)
                )
                .addFilterBefore(connectorTokenFilter, UsernamePasswordAuthenticationFilter.class)
                .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public AuthenticationProvider authenticationProvider() {
        DaoAuthenticationProvider provider = new DaoAuthenticationProvider(appUserDetailsService);
        provider.setPasswordEncoder(passwordEncoder());
        // SEC-04-02: a hash made at a lower cost is replaced at the next sign-in.
        provider.setUserDetailsPasswordService(passwordHashUpgrader);
        // V23 (UM-FR-32): a blocked account is refused only after its password matched,
        // so a wrong password still gets the usual answer and the block reveals nothing.
        provider.setPreAuthenticationChecks(user -> { });
        provider.setPostAuthenticationChecks(user -> {
            if (!user.isEnabled()) {
                throw new DisabledException("blocked");
            }
        });
        return provider;
    }

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration configuration) throws Exception {
        return configuration.getAuthenticationManager();
    }

    /** V10 (SEC-04-02): BCrypt at an explicit cost, 12 by default (`BCRYPT_COST`). */
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(bcryptCost);
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOrigins(corsAllowedOrigins);
        configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        // V20: "Verify it's you" codes travel in their own headers; without them here the
        // browser's preflight is refused (403) and every protected action fails cross-site.
        configuration.setAllowedHeaders(List.of("Authorization", "Content-Type", StepUpService.HEADER, StepUpService.CONFIRM_HEADER,
                // V118 (FR-118-02): the number of a save.
                SavedOnceAspect.HEADER));
        // V33: Location on a 201 (D-33-6), and the old-path notice (D-33-2).
        configuration.setExposedHeaders(List.of("Authorization", "Location", "Deprecation", "Sunset",
                SavedOnceAspect.SAVED_AT, SavedOnceAspect.CHANGED));
        configuration.setAllowCredentials(false);
        // Without a time, browsers forget a preflight after 5 seconds and repeat it on almost every call.
        // Two hours is the longest Chrome keeps one.
        configuration.setMaxAge(Duration.ofHours(2));

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**", configuration);
        return source;
    }

    /** SEC-04-02: 4 to 31 anywhere (BCrypt's range), and at least 12 outside the local and test profiles. */
    static void checkBcryptCost(int cost, String[] activeProfiles) {
        if (cost < 4 || cost > 31) {
            throw new IllegalStateException("BCRYPT_COST must be between 4 and 31.");
        }
        boolean relaxed = Arrays.stream(activeProfiles).anyMatch(profile -> profile.equals("local") || profile.equals("test"));
        if (cost < MIN_PRODUCTION_BCRYPT_COST && !relaxed) {
            throw new IllegalStateException("BCRYPT_COST must be at least 12 outside the local/test profiles (SEC-04-02).");
        }
    }

    private static RequestMatcher docsPaths() {
        PathPatternRequestMatcher.Builder paths = PathPatternRequestMatcher.withDefaults();
        return new OrRequestMatcher(Arrays.stream(DOCS_PATHS).map(paths::matcher).map(RequestMatcher.class::cast).toList());
    }
}
