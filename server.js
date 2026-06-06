import Fastify from 'fastify';
import cors from '@fastify/cors';
import dotenv from 'dotenv';
import initUserRoutes from './routes/users.js';
import { initDb } from './db.js';

dotenv.config();

const app = Fastify({ logger: true });
const db = initDb();
app.decorate('db', db);

await app.register(cors, {
  origin: (origin, callback) => {
    callback(null, true);
  },
  methods: ['GET', 'POST', 'OPTIONS'],
});

app.register(initUserRoutes, { prefix: '/users' });

const port = parseInt(process.env.PORT ?? '4000', 10);
const host = process.env.HOST ?? '0.0.0.0';

const start = async () => {
  try {
    await app.listen({ port, host });
    app.log.info(`Server is running at http://${host}:${port}`);
  } catch (error) {
    app.log.error(error);
    process.exit(1);
  }
};

start();
