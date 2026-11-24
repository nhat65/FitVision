import { ConfigService } from '@nestjs/config';
import { DataSource } from 'typeorm';
import { config } from 'dotenv';
import { createDatabaseConfig } from './database.config';

config();

const configService = new ConfigService();

const databaseOptions = createDatabaseConfig(configService);

export default new DataSource({
  ...databaseOptions,
  migrations: ['src/migrations/*.ts'],
  entities: ['src/**/*.entity.ts'],
} as any);
