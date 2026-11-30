import "server-only";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

let client: S3Client | null = null;

export function isR2Configured() {
  return Boolean(
    process.env.R2_ACCESS_KEY_ID?.trim() &&
      process.env.R2_SECRET_ACCESS_KEY?.trim() &&
      process.env.R2_BUCKET?.trim() &&
      process.env.R2_ENDPOINT?.trim(),
  );
}

function getR2Client() {
  if (!isR2Configured()) {
    throw new Error("R2 non configurato.");
  }
  if (!client) {
    client = new S3Client({
      region: "auto",
      endpoint: process.env.R2_ENDPOINT!.trim(),
      forcePathStyle: true,
      credentials: {
        accessKeyId: process.env.R2_ACCESS_KEY_ID!.trim(),
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!.trim(),
      },
      // Required for R2: default SDK checksum headers break browser/presigned PUTs.
      requestChecksumCalculation: "WHEN_REQUIRED",
      responseChecksumValidation: "WHEN_REQUIRED",
    });
  }
  return client;
}

function getBucket() {
  return process.env.R2_BUCKET!.trim();
}

/** URL firmato a tempo per scaricare un oggetto privato dal bucket eserciziari. */
export async function createR2DownloadUrl(objectKey: string, fileName?: string) {
  const bucket = getBucket();
  const ttl = Number(process.env.R2_DOWNLOAD_TTL_SECONDS ?? "3600");
  const expiresIn = Number.isFinite(ttl) && ttl > 60 ? Math.min(ttl, 86_400) : 3600;

  const command = new GetObjectCommand({
    Bucket: bucket,
    Key: objectKey,
    ResponseContentDisposition: `attachment; filename="${(fileName ?? objectKey).replace(/"/g, "")}"`,
    ResponseContentType: "application/pdf",
  });

  return getSignedUrl(getR2Client(), command, { expiresIn });
}

/**
 * Presigned PUT for browser uploads.
 * ContentType is omitted from the signature so the browser can PUT with only the body
 * (avoids Content-Type / checksum header mismatches).
 */
export async function createR2UploadUrl(
  objectKey: string,
  _contentType: string,
  expiresInSeconds = 900,
) {
  const command = new PutObjectCommand({
    Bucket: getBucket(),
    Key: objectKey,
  });
  return getSignedUrl(getR2Client(), command, { expiresIn: expiresInSeconds });
}

/** Server-side upload to R2 (bypasses browser CORS). */
export async function putR2Object(input: {
  key: string;
  body: Buffer | Uint8Array;
  contentType?: string;
}) {
  await getR2Client().send(
    new PutObjectCommand({
      Bucket: getBucket(),
      Key: input.key,
      Body: input.body,
      ContentType: input.contentType || "application/octet-stream",
    }),
  );
}

/** Scarica un oggetto R2 come Buffer (server-side → DeepSeek). */
export async function getR2ObjectBuffer(objectKey: string): Promise<{
  buffer: Buffer;
  contentType: string | undefined;
}> {
  const res = await getR2Client().send(
    new GetObjectCommand({
      Bucket: getBucket(),
      Key: objectKey,
    }),
  );
  if (!res.Body) throw new Error(`Oggetto R2 vuoto: ${objectKey}`);
  const bytes = await res.Body.transformToByteArray();
  return {
    buffer: Buffer.from(bytes),
    contentType: res.ContentType,
  };
}

export async function deleteR2Object(objectKey: string): Promise<void> {
  await getR2Client().send(
    new DeleteObjectCommand({
      Bucket: getBucket(),
      Key: objectKey,
    }),
  );
}

export async function deleteR2Objects(objectKeys: string[]): Promise<void> {
  await Promise.allSettled(objectKeys.map((key) => deleteR2Object(key)));
}
