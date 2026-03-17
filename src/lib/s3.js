import { S3Client } from "@aws-sdk/client-s3";

export const s3 = new S3Client({
    region: process.env.AWS_REGION,
    credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    },
    // Prevents SDK v3 from auto-adding x-amz-sdk-checksum-algorithm=CRC32
    // to presigned URLs, which causes browser CORS preflight (OPTIONS) 403s.
    requestChecksumCalculation: "WHEN_REQUIRED",
});
