package com.visionmapping.config;

import com.visionmapping.web.ApiPaths;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/** V92 (FR-92-34): registers the behaviour check on every API call, apart from the two-step set-up check. */
@Configuration
@RequiredArgsConstructor
public class BehaviourCheckWebConfig implements WebMvcConfigurer {

    private final BehaviourCheckInterceptor behaviourCheckInterceptor;

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(behaviourCheckInterceptor).addPathPatterns(ApiPaths.LEGACY + "/**");
    }
}
