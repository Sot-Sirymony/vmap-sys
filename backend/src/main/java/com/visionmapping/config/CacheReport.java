package com.visionmapping.config;

import java.util.Properties;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.cache.CacheManager;
import org.springframework.data.redis.cache.RedisCache;
import org.springframework.data.redis.connection.RedisConnection;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * V130 (FR-130-27, D-130-6): one line every 15 minutes with the cache's hits, misses, errors, memory and dropped
 * entries, without any key or content. A dropped entry is a warning: it may have been a sign-in counter.
 */
@Slf4j
@Component
@ConditionalOnProperty(name = "spring.cache.type", havingValue = "redis")
public class CacheReport {

    private final CacheManager cacheManager;
    private final RedisConnectionFactory connectionFactory;

    public CacheReport(CacheManager cacheManager, RedisConnectionFactory connectionFactory) {
        this.cacheManager = cacheManager;
        this.connectionFactory = connectionFactory;
    }

    @Scheduled(fixedDelayString = "${app.cache.report-ms:900000}", initialDelayString = "${app.cache.report-ms:900000}")
    public void report() {
        long hits = 0;
        long misses = 0;
        for (String name : cacheManager.getCacheNames()) {
            if (cacheManager.getCache(name) instanceof RedisCache cache) {
                hits += cache.getStatistics().getHits();
                misses += cache.getStatistics().getMisses();
            }
        }
        try (RedisConnection connection = connectionFactory.getConnection()) {
            String memory = value(connection.serverCommands().info("memory"), "used_memory");
            String dropped = value(connection.serverCommands().info("stats"), "evicted_keys");
            String line = "CACHE hits={} misses={} errors={} memoryBytes={} droppedEntries={}";
            if ("0".equals(dropped)) {
                log.info(line, hits, misses, CountingCacheErrorHandler.ERRORS.sum(), memory, dropped);
            } else {
                log.warn(line, hits, misses, CountingCacheErrorHandler.ERRORS.sum(), memory, dropped);
            }
        } catch (RuntimeException unreachable) {
            log.warn("CACHE hits={} misses={} errors={}: Redis did not answer", hits, misses,
                    CountingCacheErrorHandler.ERRORS.sum());
        }
    }

    private static String value(Properties info, String name) {
        return info == null ? "unknown" : info.getProperty(name, "unknown");
    }
}
