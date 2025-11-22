import env from '#config/env/env.js';

const k = {
  development: {
    client: 'pg',
    connection: {
      host: env.POSTGRES_HOST,
      port: env.POSTGRES_PORT,
      database: env.POSTGRES_DB,
      user: env.POSTGRES_USER,
      password: env.POSTGRES_PASSWORD
    },
    migrations: {
      directory: './src/postgres/migrations',
      tableName: 'knex_migrations',
      extension: 'js'
    }
  },
  production: {
    client: 'pg',
    connection: {
      host: env.POSTGRES_HOST,
      port: env.POSTGRES_PORT,
      database: env.POSTGRES_DB,
      user: env.POSTGRES_USER,
      password: env.POSTGRES_PASSWORD
    },
    migrations: {
      directory: './dist/postgres/migrations',
      tableName: 'knex_migrations',
      extension: 'js'
    }
  }
};

const nodeEnv = env.NODE_ENV ?? 'development';
export default k[nodeEnv];
