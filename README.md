# Prestige Club Matching Service

A small Fastify service for user matching using PostgreSQL.

## Run the service

1. Create a PostgreSQL database:

```bash
createdb prestige_club
```

2. Apply schema:

```bash
psql "$DATABASE_URL" -f sql/init.sql
```

3. Install dependencies:

```bash
cd prestige-club
npm install
```

4. Start the server:

```bash
export DATABASE_URL="postgres://postgres:postgres@localhost:5432/prestige_club"
npm start
```

The API runs on `http://localhost:4000` by default.

## API Endpoints

- `POST /users` - Create a new user
- `GET /users` - Retrieve all users
- `GET /users/:id/match` - Return top 3 compatible users for the specified user

## UI Lab

A Next.js lab UI is available under `prestige-club/ui`. It connects to the API via `NEXT_PUBLIC_API_URL` and runs on port `3000` by default.

To start the UI:

```bash
cd prestige-club/ui
npm install
NEXT_PUBLIC_API_URL="http://localhost:4000" npm run dev
```

Open `http://localhost:3000` and use the dashboard to create users, inspect the dataset, and review matching results.

## Compatibility score logic

The compatibility score is a weighted sum of four components:

- Same city: `20` points when users live in the same city, otherwise `0`.
- Age difference: up to `20` points.
  - `AgeScore = max(0, 20 × (1 - ageDifference / 20))`
  - This gives a smooth decay, so a 10-year gap scores `10` points and a 20-year gap scores `0`.
- Shared goals: up to `30` points.
  - `GoalScore = 30 × JaccardSimilarity`
  - `JaccardSimilarity = |intersection(goalsA, goalsB)| / |union(goalsA, goalsB)|`
  - This is symmetric and fair regardless of how many goals each user has.
- Self-growth score difference: up to `30` points.
  - `GrowthScore = 30 × (1 - abs(score_selfGrowthA - score_selfGrowthB) / 100)`

These components are combined into a final score between `0` and `100`.

## Error handling

- Validate incoming requests and required fields.
- Return `400` for invalid payloads.
- Return `404` when a requested user does not exist.
- Return `500` for unexpected server errors.

## Suggested indexes

```sql
CREATE INDEX idx_users_city
  ON users(city);

CREATE INDEX idx_users_age
  ON users(age);

CREATE INDEX idx_users_score_selfgrowth
  ON users(score_selfgrowth);

CREATE INDEX idx_users_goals_gin
  ON users USING GIN(goals);
```

These indexes improve lookup speed for the common matching dimensions and make candidate selection faster.

## Scaling considerations

As the number of users grows, computing compatibility against every user becomes expensive. To reduce the search space, users can first be grouped by city and age range and then scored only against relevant candidates.

Recommended optimizations for larger datasets:

- Precompute candidate users for matching in advance.
- Use background jobs to refresh scores or candidate lists offline.
- Add Redis caching for frequent match results and repeated read requests.
- Use pagination on user listings to keep UI responses fast.
- Use materialized views or cached query results for expensive joins and aggregations.
- Optimize the SQL query plan before considering sharding.

Sharding should be considered only after a single database instance becomes a bottleneck.

## Where caching is useful

- Cache match results for a user in Redis to avoid recomputing top matches on repeated requests.
- Cache the target user record and static reference data.
- Cache computed scores or candidate lists for frequent matching patterns.

## Notes

- `DATABASE_URL` should point to a PostgreSQL instance.
- The `educationLevel` enum supports: `high_school`, `bachelor`, `master`, `phd`, `other`.
