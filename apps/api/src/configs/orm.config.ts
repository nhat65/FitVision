import { ConfigService } from '@nestjs/config';
import { DataSource } from 'typeorm';
import { config } from 'dotenv';
import { createDatabaseConfig } from './database.config';

config();

const configService = new ConfigService();

const databaseOptions = createDatabaseConfig(configService);

// Dùng chung glob `__dirname`-relative với app để CLI chạy đúng ở cả
// môi trường dev (src/) và bản build production (dist/).
export default new DataSource({
  ...databaseOptions,
} as any);
