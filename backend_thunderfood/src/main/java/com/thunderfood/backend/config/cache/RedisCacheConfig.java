package com.thunderfood.backend.config.cache;

import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.cache.Cache;
import org.springframework.cache.annotation.CachingConfigurer;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.cache.interceptor.CacheErrorHandler;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.redis.cache.RedisCacheConfiguration;
import org.springframework.data.redis.cache.RedisCacheManager;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.data.redis.serializer.RedisSerializationContext;
import org.springframework.data.redis.serializer.RedisSerializer;

import java.time.Duration;
import java.util.Map;

/**
 * Cấu hình Redis Cache cho toàn bộ ứng dụng kèm CacheErrorHandler
 * để tự động fallback về DB khi Redis gặp sự cố.
 */
@Slf4j
@Configuration
@EnableCaching
@ConditionalOnProperty(name = "spring.cache.type", havingValue = "redis")
public class RedisCacheConfig implements CachingConfigurer {

    @Bean
    public RedisCacheManager cacheManager(RedisConnectionFactory connectionFactory) {
        RedisCacheConfiguration defaultConfig = RedisCacheConfiguration.defaultCacheConfig()
                .entryTtl(Duration.ofMinutes(30))
                .disableCachingNullValues()
                .prefixCacheNameWith("thunderfood:")
                .serializeKeysWith(RedisSerializationContext.SerializationPair.fromSerializer(RedisSerializer.string()))
                .serializeValuesWith(RedisSerializationContext.SerializationPair.fromSerializer(RedisSerializer.json()));

        Map<String, RedisCacheConfiguration> cacheConfigurations = Map.of(
                CacheNames.WARDS_ACTIVE, defaultConfig.entryTtl(Duration.ofHours(24)),
                CacheNames.WARDS_DISTRICTS, defaultConfig.entryTtl(Duration.ofHours(24)),
                CacheNames.CATEGORIES_ACTIVE, defaultConfig.entryTtl(Duration.ofHours(6)),
                CacheNames.BANNERS_ACTIVE, defaultConfig.entryTtl(Duration.ofHours(6)),
                CacheNames.SETTINGS_MAP, defaultConfig.entryTtl(Duration.ofHours(6)),
                CacheNames.PRODUCTS_LIST, defaultConfig.entryTtl(Duration.ofMinutes(15)),
                CacheNames.PRODUCT_DETAIL_BY_ID, defaultConfig.entryTtl(Duration.ofMinutes(15)),
                CacheNames.PRODUCT_DETAIL_BY_SLUG, defaultConfig.entryTtl(Duration.ofMinutes(15))
        );

        return RedisCacheManager.builder(connectionFactory)
                .cacheDefaults(defaultConfig)
                .withInitialCacheConfigurations(cacheConfigurations)
                .build();
    }

    @Override
    public CacheErrorHandler errorHandler() {
        return new CacheErrorHandler() {
            @Override
            public void handleCacheGetError(RuntimeException exception, Cache cache, Object key) {
                log.warn("Redis GET lỗi tại cache={}, key={}. Fallback sang DB: {}",
                        cacheName(cache), key, exception.getMessage());
            }

            @Override
            public void handleCachePutError(RuntimeException exception, Cache cache, Object key, Object value) {
                log.warn("Redis PUT lỗi tại cache={}, key={}: {}",
                        cacheName(cache), key, exception.getMessage());
            }

            @Override
            public void handleCacheEvictError(RuntimeException exception, Cache cache, Object key) {
                log.warn("Redis EVICT lỗi tại cache={}, key={}: {}",
                        cacheName(cache), key, exception.getMessage());
            }

            @Override
            public void handleCacheClearError(RuntimeException exception, Cache cache) {
                log.warn("Redis CLEAR lỗi tại cache={}: {}",
                        cacheName(cache), exception.getMessage());
            }

            private String cacheName(Cache cache) {
                return cache != null ? cache.getName() : "unknown";
            }
        };
    }
}
