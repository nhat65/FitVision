import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { join } from 'path';
import './configs/cloudinary.config';
import * as express from 'express';
import helmet from 'helmet';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // Render/Railway đứng sau proxy: cần trust proxy để rate limit lấy đúng IP.
  app.set('trust proxy', 1);

  app.use(
    helmet({
      // Cho phép ảnh/video tĩnh trong /public được nhúng từ domain web.
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );
  app.setGlobalPrefix('api');

  // Chỉ cho phép origin của frontend; hỗ trợ nhiều origin cách nhau bởi dấu phẩy.
  const allowedOrigins = (process.env.FRONTEND_URL ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  app.enableCors({
    origin:
      allowedOrigins.length > 0
        ? allowedOrigins
        : process.env.NODE_ENV === 'production'
          ? false
          : true,
    credentials: true,
  });

  app.use('/public', express.static(join(__dirname, '..', 'public')));

  await app.listen(process.env.PORT ?? 3000);
  console.log('Listening on port: ' + process.env.PORT);
}
bootstrap();
