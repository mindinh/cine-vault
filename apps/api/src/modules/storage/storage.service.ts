import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { BadRequestException, Injectable, ServiceUnavailableException } from '@nestjs/common';

const BUCKET_NAME = 'uploads';

@Injectable()
export class StorageService {
  private client?: S3Client;

  private getClient(): S3Client {
    const endpoint = process.env.AWS_ENDPOINT_URL_S3?.trim();
    const region = process.env.AWS_REGION?.trim();
    const accessKeyId = process.env.AWS_ACCESS_KEY_ID?.trim();
    const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY?.trim();

    if (!endpoint || !region || !accessKeyId || !secretAccessKey) {
      throw new ServiceUnavailableException('Neon Object Storage credentials are not configured.');
    }

    if (!this.client) {
      this.client = new S3Client({
        region,
        endpoint,
        forcePathStyle: true,
        credentials: { accessKeyId, secretAccessKey },
      });
    }

    return this.client;
  }

  private assertSafeKey(key: string): string {
    const normalized = key.trim();
    if (!normalized || normalized.startsWith('/') || normalized.includes('..')) {
      throw new BadRequestException('Invalid object key.');
    }
    return normalized;
  }

  async uploadObject(key: string, contentBase64: string, contentType = 'application/octet-stream') {
    const safeKey = this.assertSafeKey(key);
    const body = Buffer.from(contentBase64, 'base64');

    await this.getClient().send(
      new PutObjectCommand({
        Bucket: BUCKET_NAME,
        Key: safeKey,
        Body: body,
        ContentType: contentType,
      }),
    );

    return { bucket: BUCKET_NAME, key: safeKey, bytes: body.byteLength };
  }

  async getPresignedUrl(key: string, expiresIn = 300) {
    const safeKey = this.assertSafeKey(key);
    const url = await getSignedUrl(
      this.getClient(),
      new GetObjectCommand({ Bucket: BUCKET_NAME, Key: safeKey }),
      { expiresIn },
    );

    return { bucket: BUCKET_NAME, key: safeKey, url, expiresIn };
  }

  async deleteObject(key: string) {
    const safeKey = this.assertSafeKey(key);
    await this.getClient().send(
      new DeleteObjectCommand({
        Bucket: BUCKET_NAME,
        Key: safeKey,
      }),
    );

    return { deleted: true, bucket: BUCKET_NAME, key: safeKey };
  }
}
