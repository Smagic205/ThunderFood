package com.thunderfood.backend.config.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.http.HttpServletResponse;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import java.nio.charset.StandardCharsets;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.*;

class RateLimitingFilterTest {

    @Test
    @DisplayName("AUTH_STRICT giới hạn 10 request/phút và trả về 429 kèm Retry-After ở request thứ 11")
    void authStrictLimitReturns429WithRetryAfter() throws Exception {
        RateLimitingFilter filter = new RateLimitingFilter(true);
        AtomicInteger passedCount = new AtomicInteger(0);
        FilterChain chain = (req, res) -> passedCount.incrementAndGet();

        for (int i = 0; i < 10; i++) {
            MockHttpServletRequest req = new MockHttpServletRequest("POST", "/api/v1/auth/login");
            req.setRemoteAddr("203.0.113.10");
            MockHttpServletResponse res = new MockHttpServletResponse();

            filter.doFilter(req, res, chain);
            assertEquals(200, res.getStatus());
            assertNotNull(res.getHeader("X-RateLimit-Remaining"));
        }

        assertEquals(10, passedCount.get());

        MockHttpServletRequest blockedReq = new MockHttpServletRequest("POST", "/api/v1/auth/login");
        blockedReq.setRemoteAddr("203.0.113.10");
        MockHttpServletResponse blockedRes = new MockHttpServletResponse();

        filter.doFilter(blockedReq, blockedRes, chain);

        assertEquals(429, blockedRes.getStatus());
        assertEquals("0", blockedRes.getHeader("X-RateLimit-Remaining"));
        assertNotNull(blockedRes.getHeader("Retry-After"));
        assertTrue(blockedRes.getContentAsString(StandardCharsets.UTF_8).contains("Bạn thao tác xác thực quá nhanh"));
        assertEquals(10, passedCount.get());

        // IP khác vẫn có bucket độc lập
        MockHttpServletRequest otherIpReq = new MockHttpServletRequest("POST", "/api/v1/auth/login");
        otherIpReq.setRemoteAddr("203.0.113.99");
        MockHttpServletResponse otherIpRes = new MockHttpServletResponse();
        filter.doFilter(otherIpReq, otherIpRes, chain);
        assertEquals(HttpServletResponse.SC_OK, otherIpRes.getStatus());
        assertEquals(11, passedCount.get());
    }

    @Test
    @DisplayName("Webhook SePay, Healthcheck và preflight OPTIONS không bị giới hạn rate limit")
    void bypassesWebhooksHealthAndOptions() throws Exception {
        RateLimitingFilter filter = new RateLimitingFilter(true);
        AtomicInteger passedCount = new AtomicInteger(0);
        FilterChain chain = (req, res) -> passedCount.incrementAndGet();

        String[] exemptedPaths = {
                "/api/v1/payments/sepay/webhook",
                "/api/v1/payments/sepay/ipn",
                "/api/v1/health"
        };

        for (String path : exemptedPaths) {
            for (int i = 0; i < 30; i++) {
                MockHttpServletRequest req = new MockHttpServletRequest("POST", path);
                req.setRemoteAddr("198.51.100.5");
                MockHttpServletResponse res = new MockHttpServletResponse();
                filter.doFilter(req, res, chain);
                assertEquals(200, res.getStatus());
            }
        }

        MockHttpServletRequest optionsReq = new MockHttpServletRequest("OPTIONS", "/api/v1/auth/login");
        optionsReq.setRemoteAddr("198.51.100.5");
        MockHttpServletResponse optionsRes = new MockHttpServletResponse();
        filter.doFilter(optionsReq, optionsRes, chain);
        assertEquals(200, optionsRes.getStatus());
        assertEquals(91, passedCount.get());
    }

    @Test
    @DisplayName("Tin cậy X-Forwarded-For khi đi qua reverse proxy nội bộ và bỏ qua header giả mạo từ IP public")
    void resolvesClientIpSafelyBehindProxyAndRejectsSpoofing() throws Exception {
        RateLimitingFilter filter = new RateLimitingFilter(true);
        AtomicInteger passedCount = new AtomicInteger(0);
        FilterChain chain = (req, res) -> passedCount.incrementAndGet();

        // Request từ proxy nội bộ 127.0.0.1 mang X-Forwarded-For cho client A -> bucket riêng cho client A
        for (int i = 0; i < 10; i++) {
            MockHttpServletRequest proxyReqA = new MockHttpServletRequest("POST", "/api/v1/auth/login");
            proxyReqA.setRemoteAddr("127.0.0.1");
            proxyReqA.addHeader("X-Forwarded-For", "198.51.100.10, 10.0.0.5");
            MockHttpServletResponse resA = new MockHttpServletResponse();
            filter.doFilter(proxyReqA, resA, chain);
            assertEquals(200, resA.getStatus());
        }

        // Request thứ 11 của client A bị chặn 429, nhưng client B qua cùng proxy vẫn đi qua 200
        MockHttpServletRequest blockedA = new MockHttpServletRequest("POST", "/api/v1/auth/login");
        blockedA.setRemoteAddr("127.0.0.1");
        blockedA.addHeader("X-Forwarded-For", "198.51.100.10, 10.0.0.5");
        MockHttpServletResponse blockedResA = new MockHttpServletResponse();
        filter.doFilter(blockedA, blockedResA, chain);
        assertEquals(429, blockedResA.getStatus());

        MockHttpServletRequest proxyReqB = new MockHttpServletRequest("POST", "/api/v1/auth/login");
        proxyReqB.setRemoteAddr("127.0.0.1");
        proxyReqB.addHeader("X-Forwarded-For", "198.51.100.20");
        MockHttpServletResponse resB = new MockHttpServletResponse();
        filter.doFilter(proxyReqB, resB, chain);
        assertEquals(200, resB.getStatus());

        // Client public 203.0.113.55 tự giả mạo X-Forwarded-For khác nhau mỗi request -> vẫn tính theo remoteAddr thật
        for (int i = 0; i < 10; i++) {
            MockHttpServletRequest spoofReq = new MockHttpServletRequest("POST", "/api/v1/auth/login");
            spoofReq.setRemoteAddr("203.0.113.55");
            spoofReq.addHeader("X-Forwarded-For", "198.51.100." + (100 + i));
            MockHttpServletResponse spoofRes = new MockHttpServletResponse();
            filter.doFilter(spoofReq, spoofRes, chain);
            assertEquals(200, spoofRes.getStatus());
        }
        MockHttpServletRequest spoofBlocked = new MockHttpServletRequest("POST", "/api/v1/auth/login");
        spoofBlocked.setRemoteAddr("203.0.113.55");
        spoofBlocked.addHeader("X-Forwarded-For", "198.51.100.250");
        MockHttpServletResponse spoofBlockedRes = new MockHttpServletResponse();
        filter.doFilter(spoofBlocked, spoofBlockedRes, chain);
        assertEquals(429, spoofBlockedRes.getStatus());
    }
}
