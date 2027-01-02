package com.visionmapping.config;

import java.util.concurrent.atomic.LongAdder;
import org.springframework.cache.Cache;
import org.springframework.cache.interceptor.LoggingCacheErrorHandler;

/** A cache failure is logged, counted (V130, FR-130-27) and treated as a miss (BR-21). */
class CountingCacheErrorHandler extends LoggingCacheErrorHandler {

    static final LongAdder ERRORS = new LongAdder();

    @Override
    public void handleCacheGetError(RuntimeException exception, Cache cache, Object key) {
        ERRORS.increment();
        super.handleCacheGetError(exception, cache, key);
    }

    @Override
    public void handleCachePutError(RuntimeException exception, Cache cache, Object key, Object value) {
        ERRORS.increment();
        super.handleCachePutError(exception, cache, key, value);
    }

    @Override
    public void handleCacheEvictError(RuntimeException exception, Cache cache, Object key) {
        ERRORS.increment();
        super.handleCacheEvictError(exception, cache, key);
    }

    @Override
    public void handleCacheClearError(RuntimeException exception, Cache cache) {
        ERRORS.increment();
        super.handleCacheClearError(exception, cache);
    }
}
