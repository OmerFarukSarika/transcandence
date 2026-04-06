import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getSystemStatus() {
    return {
      name: 'ft_transcendence API',
      status: 'online',
      version: '1.0.0',
      message: 'Sistem tüm modülleriyle aktif ve çalışıyor! 🚀'
    };
  }
}