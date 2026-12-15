# Deployment & PostGIS Setup Guide

## 1. Local / Docker PostGIS Setup

```bash
docker compose up -d
cp .env.example .env
npm run db:migrate
```

This provisions PostgreSQL 16 + PostGIS 3.4 with GIST spatial indexes (`locations`, `aqi_observations`, `analysis_cache`, `government_policies`, `private_initiatives`, `intervention_zones`).

## 2. Production Scaling Recommendations

- **Horizontal Scaling**: Run stateless Next.js containers behind a load balancer / CDN. Set `CACHE_TTL_SECONDS=900` so `analysis_cache` in PostGIS handles shared spatial caching across replicas.
- **Database Pooling**: Tune `PG_POOL_MAX` or place PgBouncer in front of PostgreSQL under high concurrency (>1,000 req/s).
- **Rate Limiting at Scale**: For multi-instance deployments, swap `RateLimiter` or place an edge rate limiter (Cloudflare / NGINX / Redis) in front of `/api/analyze`.
- **Optional Paid APIs**: Set `OPENAQ_API_KEY` or `GEMINI_API_KEY` in `.env` if you want to extend ground-station density or live LLM policy grounding.
