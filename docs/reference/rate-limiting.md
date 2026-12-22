# Rate Limiting

The API applies several limits on top of each other (`src/api/pipeline.ts`,
`src/middlewares/httpRateLimit.middleware.ts`):

| Limit              | Where                            | Window | Limit          |
| ------------------ | -------------------------------- | ------ | -------------- |
| `globalApiLimiter` | every request                    | 1 min  | 300 per IP     |
| Token bucket       | every request                    | –      | 10/s, burst 30 |
| `routerLimiter`    | all CRUD + feature routers       | 1 min  | 120 per IP     |
| `authLimiter`      | OAuth entry points/callbacks     | 15 min | 30 per IP      |
| `paymentLimiter`   | payment routes (no webhook)      | 1 min  | 30 per IP      |
| `monitorLimiter`   | `/system` health, ready, metrics | 1 min  | 60 per IP      |

The Stripe webhook (`/api/v1/payments/webhook`) is skipped by the window
limiters because Stripe sends bursts from a pool of IPs and the request is
verified by signature.

## CORS and 429 responses

For an allowed origin `Access-Control-Allow-Origin` is set before the
limiters run, so a `429` still carries the header and the browser shows the
real status instead of a CORS error. The limiters run before the CORS origin
check, so rejected origins and preflights are counted too; a foreign origin
gets `403` without `Access-Control-Allow-Origin` (#91, #110).

## Shared store

`express-rate-limit` uses an in-memory store per process by default. The API
is deployed as a single PM2 instance (`scripts/start.sh`), so the counters
are consistent for all clients of that instance.

As soon as the API runs with more than one instance (PM2 cluster, several
containers), each instance counts on its own and the effective limit
multiplies by the number of instances. In that case configure a shared store
(for example Redis via `rate-limit-redis`) for all limiters. No Redis
instance is required or configured today, so the memory store stays (#91,
finding 47-4).
