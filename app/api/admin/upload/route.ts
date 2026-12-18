
import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { randomUUID } from 'crypto';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

// Initialize Cloudflare R2 client
const r2 = new S3Client({
  region: 'auto',
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID!,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
  },
});

export async function POST(req: Request) {
  if (!(await requireAdmin())) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    );
  }

  try {
    const bucketName = process.env.R2_BUCKET;
    const publicUrl = process.env.R2_PUBLIC_URL;

    if (
      !process.env.R2_ACCOUNT_ID ||
      !process.env.R2_ACCESS_KEY_ID ||
      !process.env.R2_SECRET_ACCESS_KEY ||
      !bucketName ||
      !publicUrl
    ) {
      return NextResponse.json(
        { error: 'Cloudflare R2 is not configured properly' },
        { status: 500 }
      );
    }

    const formData = await req.formData();
    const file = formData.get('file');

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json(
        { error: 'No valid file provided' },
        { status: 400 }
      );
    }

    // Allow only image formats
    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/gif',
      'image/avif',
    ];

    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: 'Unsupported image format' },
        { status: 400 }
      );
    }

    // Maximum upload size: 10 MB
    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json(
        { error: 'Image size must be less than 10 MB' },
        { status: 400 }
      );
    }

    const extension = file.name.split('.').pop()?.toLowerCase() || 'jpg';

    const allowedExtensions = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'avif'];

    if (!allowedExtensions.includes(extension)) {
      return NextResponse.json(
        { error: 'Invalid file extension' },
        { status: 400 }
      );
    }

    // Generate a unique filename
    const fileName = `${randomUUID()}.${extension}`;
    const key = `synergy3d-articles/${fileName}`;

    // Convert file to buffer
    const buffer = Buffer.from(await file.arrayBuffer());

    // Upload to Cloudflare R2
    await r2.send(
      new PutObjectCommand({
        Bucket: bucketName,
        Key: key,
        Body: buffer,
        ContentType: file.type,
        CacheControl: 'public, max-age=31536000, immutable',
      })
    );

    // Generate public image URL
    const url = `${publicUrl.replace(/\/+$/, '')}/${key
      .split('/')
      .map(encodeURIComponent)
      .join('/')}`;

    return NextResponse.json({ url });

  } catch (error) {
    console.error('R2 Upload Error:', error);

    return NextResponse.json(
      {
        error: error instanceof Error
          ? error.message
          : 'Server error',
      },
      { status: 500 }
    );
  }
}
