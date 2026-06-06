const ALLOWED_EDUCATION_LEVELS = ['high_school', 'bachelor', 'master', 'phd', 'other'];

export default async function initUserRoutes(app) {
  const pool = app.db;

  app.post('/', async (request, reply) => {
    const { name, age, city, educationLevel, goals, score_selfGrowth } = request.body ?? {};

    if (typeof name !== 'string' || name.trim() === '') {
      return reply.status(400).send({ error: 'name is required and must be a non-empty string' });
    }

    if (!Number.isInteger(age) || age < 0) {
      return reply.status(400).send({ error: 'age is required and must be a non-negative integer' });
    }

    if (typeof city !== 'string' || city.trim() === '') {
      return reply.status(400).send({ error: 'city is required and must be a non-empty string' });
    }

    if (!ALLOWED_EDUCATION_LEVELS.includes(educationLevel)) {
      return reply.status(400).send({ error: `educationLevel must be one of ${ALLOWED_EDUCATION_LEVELS.join(', ')}` });
    }

    if (!Array.isArray(goals) || goals.some((goal) => typeof goal !== 'string')) {
      return reply.status(400).send({ error: 'goals must be an array of strings' });
    }

    if (!Number.isInteger(score_selfGrowth) || score_selfGrowth < 0 || score_selfGrowth > 100) {
      return reply.status(400).send({ error: 'score_selfGrowth must be an integer between 0 and 100' });
    }

    const insertQuery = `
      INSERT INTO users (name, age, city, education_level, goals, score_selfgrowth)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING id, name, age, city, education_level AS "educationLevel", goals, score_selfgrowth AS "score_selfGrowth", created_at
    `;

    const values = [name.trim(), age, city.trim(), educationLevel, goals, score_selfGrowth];

    const result = await pool.query(insertQuery, values);
    return reply.status(201).send(result.rows[0]);
  });

  app.get('/', async () => {
    const result = await pool.query(`
      SELECT id, name, age, city, education_level AS "educationLevel", goals, score_selfgrowth AS "score_selfGrowth", created_at
      FROM users
      ORDER BY created_at DESC
    `);
    return result.rows;
  });

  app.get('/:id/match', async (request, reply) => {
    const { id } = request.params;

    const userResult = await pool.query(
      `SELECT id, name, age, city, education_level AS "educationLevel", goals, score_selfgrowth AS "score_selfGrowth"
       FROM users
       WHERE id = $1`,
      [id]
    );

    if (userResult.rowCount === 0) {
      return reply.status(404).send({ error: 'User not found' });
    }

    const matchQuery = `
      SELECT
        u.id,
        u.name,
        u.age,
        u.city,
        u.education_level AS "educationLevel",
        u.goals,
        u.score_selfgrowth AS "score_selfGrowth",
        (
          (CASE WHEN u.city = t.city THEN 20 ELSE 0 END)
          + GREATEST(0, 20 - LEAST(ABS(u.age - t.age), 20))
          + 30 * COALESCE(
              (SELECT COUNT(*) FROM UNNEST(u.goals) AS g WHERE g = ANY(t.goals)),
              0
            ) / GREATEST(NULLIF(array_length(t.goals, 1), 0), 1)
          + 30 * (1 - LEAST(ABS(u.score_selfgrowth - t.score_selfgrowth), 100) / 100.0)
        )::double precision AS compatibility_score
      FROM users u
      CROSS JOIN (SELECT * FROM users WHERE id = $1) AS t
      WHERE u.id <> $1
      ORDER BY compatibility_score DESC, u.id
      LIMIT 3
    `;

    const matchResult = await pool.query(matchQuery, [id]);

    return {
      user: userResult.rows[0],
      matches: matchResult.rows.map((row) => ({
        ...row,
        compatibilityScore: Number(row.compatibility_score.toFixed(2)),
      })),
    };
  });
}
