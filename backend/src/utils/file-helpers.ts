import * as fs from 'fs';
import * as path from 'path';
import * as https from 'https';
import * as http from 'http';
import { Logger } from '@nestjs/common';

const logger = new Logger('FileHelpers');

/**
 * 🛡️ SSRF koruması: İç ağ IP'lerini ve localhost'u engeller
 */
function isUrlSafe(url: string): boolean {
  try {
    const parsed = new URL(url);
    const hostname = parsed.hostname.toLowerCase();

    // Engellenen hostnames
    const blockedHosts = ['localhost', '127.0.0.1', '0.0.0.0', '::1', '[::1]'];
    if (blockedHosts.includes(hostname)) return false;

    // Engellenen IP aralıkları (private/internal)
    const ipParts = hostname.split('.').map(Number);
    if (ipParts.length === 4 && ipParts.every(p => !isNaN(p))) {
      // 10.0.0.0/8
      if (ipParts[0] === 10) return false;
      // 172.16.0.0/12
      if (ipParts[0] === 172 && ipParts[1] >= 16 && ipParts[1] <= 31) return false;
      // 192.168.0.0/16
      if (ipParts[0] === 192 && ipParts[1] === 168) return false;
      // 169.254.0.0/16 (AWS metadata)
      if (ipParts[0] === 169 && ipParts[1] === 254) return false;
      // 0.0.0.0/8
      if (ipParts[0] === 0) return false;
    }

    // Sadece http/https protokolüne izin ver
    if (!['http:', 'https:'].includes(parsed.protocol)) return false;

    return true;
  } catch {
    return false;
  }
}

export function downloadExternalImage(url: string, targetFolder: string): Promise<string | null> {
  return new Promise((resolve) => {
    try {
      // 🛡️ SSRF koruması
      if (!isUrlSafe(url)) {
        logger.warn(`SSRF engellendi — güvensiz URL: ${url}`);
        resolve(null);
        return;
      }

      const dir = path.join(process.cwd(), targetFolder);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
      const ext = url.toLowerCase().includes('.png') ? '.png' : '.jpg';
      const filename = `oauth-avatar-${uniqueSuffix}${ext}`;
      const filePath = path.join(dir, filename);

      const file = fs.createWriteStream(filePath);
      const client = url.startsWith('https') ? https : http;

      client.get(url, (response) => {
        if (response.statusCode === 200) {
          response.pipe(file);
          file.on('finish', () => {
            file.close();
            resolve(`/${targetFolder}/${filename}`);
          });
        }
        else {
          file.close();
          fs.unlink(filePath, () => {});
          resolve(null);
        }
      }).on('error', (err) => {
        fs.unlink(filePath, () => {});
        logger.error(`Dış resim indirme hatası: ${err.message}`);
        resolve(null);
      });
    }
    catch (error) {
      logger.error('Dosya işlemi hatası:', error);
      resolve(null);
    }
  });
}