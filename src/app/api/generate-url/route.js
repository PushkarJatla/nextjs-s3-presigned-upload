import { s3 } from "@/lib/s3";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export async function POST(req) {
    try {
        const { fileName, fileType } = await req.json();

        const command = new PutObjectCommand({
            Bucket: process.env.AWS_BUCKET_NAME,
            Key: `uploads/${Date.now()}-${fileName}`,
            ContentType: fileType,
        });

        const signedUrl = await getSignedUrl(s3, command, {
            expiresIn: 60, // 1 minute
        });

        return Response.json({ url: signedUrl });

    } catch (err) {
        console.error(err);
        return Response.json({ error: "Failed to generate URL" }, { status: 500 });
    }
}