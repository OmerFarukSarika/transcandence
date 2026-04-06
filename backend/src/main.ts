import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path'; 
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { ConfigService } from '@nestjs/config';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const configService = app.get(ConfigService);

  app.use(helmet({ crossOriginResourcePolicy: false }));
  app.set('trust proxy', 1);

  const frontendUrl = configService.get<string>('FRONTEND_URL') || 'http://localhost:5173';
  
  app.enableCors({
    origin: ['http://localhost:5173', 'http://localhost:3000', 'https://localhost', frontendUrl],
    credentials: true,
  });

  app.useStaticAssets(join(__dirname, '..', 'uploads'), { prefix: '/uploads/' });

  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    transformOptions: { enableImplicitConversion: true },
  }));

  const port = configService.get<number>('PORT') || 3000;
  
  const enableSwagger = configService.get<string>('ENABLE_SWAGGER') !== 'false';
  if (enableSwagger) {
    const backendUrl = configService.get<string>('BACKEND_URL') || `http://localhost:${port}`;

    // =========================================================================
    // 1. ANA SWAGGER (İç Sistem)
    // =========================================================================
    const mainConfig = new DocumentBuilder()
      .setTitle('Micro Blog API - İç Sistem') 
      .setDescription('Mikro Blog Uygulaması Ana Backend Dokümantasyonu')
      .setVersion('1.0')
      .addBearerAuth()
      .addServer(backendUrl, 'Mevcut Ortam Sunucusu')
      .addServer('/', 'Göreceli (Relative) Yol')
      .build();

    const mainDocument = SwaggerModule.createDocument(app, mainConfig);
    
    if (mainDocument.paths) {
      Object.keys(mainDocument.paths).forEach((path) => {
        if (path.includes('/api/v1')) {
          delete mainDocument.paths[path];
        }
      });
    }
    
   SwaggerModule.setup('docs', app, mainDocument);


    // =========================================================================
    // 2. PUBLIC API SWAGGER (Geliştiriciler İçin)
    // =========================================================================
    const publicConfig = new DocumentBuilder()
      .setTitle('Micro Blog - Geliştirici API') 
      .setDescription('Dış Geliştiriciler için Public API Dokümantasyonu ve Kullanım Rehberi')
      .setVersion('1.0')
      .addApiKey({ type: 'apiKey', name: 'x-api-key', in: 'header' }, 'api-key')
      .addServer(backendUrl, 'Mevcut Ortam Sunucusu')
      .addServer('/', 'Göreceli (Relative) Yol')
      .build();

    const publicDocument = SwaggerModule.createDocument(app, publicConfig);
    
    if (publicDocument.paths) {
      Object.keys(publicDocument.paths).forEach((path) => {
        if (!path.includes('/api/v1')) {
          delete publicDocument.paths[path];
        }
      });
    }

    SwaggerModule.setup('public-docs', app, publicDocument);
  }

  await app.listen(port, '0.0.0.0');
}
bootstrap();