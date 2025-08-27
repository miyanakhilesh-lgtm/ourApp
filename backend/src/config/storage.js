import { S3Client, PutObjectCommand, HeadObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'

const REGION = process.env.AWS_REGION
const BUCKET = process.env.S3_BUCKET
const CLOUDFRONT_BASE_URL = process.env.CF_BASE_URL // e.g. https://dxxxxx.cloudfront.net

if(!REGION || !BUCKET || !CLOUDFRONT_BASE_URL){
  console.warn('S3 storage not fully configured. Ensure AWS_REGION, S3_BUCKET, CF_BASE_URL are set.')
}

const s3 = new S3Client({ region: REGION })

export async function getPresignedPutUrl({ key, contentType, expiresSeconds = 300, contentLength }){
  const cmd = new PutObjectCommand({ Bucket: BUCKET, Key: key, ContentType: contentType })
  const putUrl = await getSignedUrl(s3, cmd, { expiresIn: expiresSeconds })
  const publicUrl = `${CLOUDFRONT_BASE_URL.replace(/\/$/,'')}/${encodeURI(key)}`
  return { putUrl, publicUrl }
}

export async function headObject(key){
  const res = await s3.send(new HeadObjectCommand({ Bucket: BUCKET, Key: key }))
  return { bytes: Number(res.ContentLength||0), contentType: res.ContentType || '' }
}

export async function deleteObject(key){
  await s3.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: key }))
} 