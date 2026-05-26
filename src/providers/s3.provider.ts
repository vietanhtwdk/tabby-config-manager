import { SyncProvider, ProviderSettings } from './syncProvider'
import * as crypto from 'crypto'

const KEY_PREFIX = 'tabby-config-manager'

function hmac (key: Buffer | string, data: string): Buffer {
    return crypto.createHmac('sha256', key).update(data, 'utf8').digest()
}

function hash (data: string): string {
    return crypto.createHash('sha256').update(data, 'utf8').digest('hex')
}

function toHex (buf: Buffer): string {
    return buf.toString('hex')
}

/**
 * Build an AWS Signature Version 4 Authorization header.
 * Supports any S3-compatible endpoint (Minio, Wasabi, etc.) via settings.endpoint.
 */
function signRequest (params: {
    method: string
    url: URL
    headers: Record<string, string>
    body: string
    accessKeyId: string
    secretAccessKey: string
    region: string
    service: string
}): Record<string, string> {
    const { method, url, body, accessKeyId, secretAccessKey, region, service } = params
    const now = new Date()
    const dateStamp = now.toISOString().slice(0, 10).replace(/-/g, '')
    const amzDate = now.toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z'

    const payloadHash = hash(body)

    const headers: Record<string, string> = {
        ...params.headers,
        host: url.host,
        'x-amz-date': amzDate,
        'x-amz-content-sha256': payloadHash,
    }

    // Canonical headers (sorted, lowercase keys)
    const sortedKeys = Object.keys(headers).sort()
    const canonicalHeaders = sortedKeys.map(k => `${k.toLowerCase()}:${headers[k].trim()}`).join('\n') + '\n'
    const signedHeaders = sortedKeys.map(k => k.toLowerCase()).join(';')

    const canonicalRequest = [
        method,
        url.pathname,
        url.search.slice(1),
        canonicalHeaders,
        signedHeaders,
        payloadHash,
    ].join('\n')

    const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`
    const stringToSign = [
        'AWS4-HMAC-SHA256',
        amzDate,
        credentialScope,
        hash(canonicalRequest),
    ].join('\n')

    const signingKey = hmac(
        hmac(
            hmac(
                hmac(`AWS4${secretAccessKey}`, dateStamp),
                region,
            ),
            service,
        ),
        'aws4_request',
    )

    const signature = toHex(hmac(signingKey, stringToSign))

    return {
        ...headers,
        Authorization: `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
    }
}

export class S3Provider implements SyncProvider {
    readonly id = 's3'
    readonly name = 'Amazon S3 / S3-Compatible'

    private endpoint (settings: ProviderSettings): string {
        if (settings.endpoint) {
            return settings.endpoint.replace(/\/$/, '')
        }
        const region = settings.region || 'us-east-1'
        return `https://s3.${region}.amazonaws.com`
    }

    private objectKey (profileName: string): string {
        return `${KEY_PREFIX}/${profileName}.yaml`
    }

    async push (profileName: string, content: string, settings: ProviderSettings): Promise<string> {
        if (!settings.bucket) throw new Error('S3 bucket is required')
        if (!settings.accessKeyId) throw new Error('S3 access key ID is required')
        if (!settings.secretAccessKey) throw new Error('S3 secret access key is required')

        const key = this.objectKey(profileName)
        const base = this.endpoint(settings)
        const url = new URL(`${base}/${settings.bucket}/${key}`)
        const region = settings.region || 'us-east-1'

        const signedHeaders = signRequest({
            method: 'PUT',
            url,
            headers: { 'content-type': 'text/yaml' },
            body: content,
            accessKeyId: settings.accessKeyId,
            secretAccessKey: settings.secretAccessKey,
            region,
            service: 's3',
        })

        const res = await fetch(url.toString(), {
            method: 'PUT',
            headers: signedHeaders,
            body: content,
        })

        if (!res.ok) throw new Error(`S3 PUT failed: ${res.status} ${await res.text()}`)
        return key
    }

    async pull (remoteId: string, settings: ProviderSettings): Promise<string> {
        if (!settings.bucket) throw new Error('S3 bucket is required')
        if (!settings.accessKeyId) throw new Error('S3 access key ID is required')
        if (!settings.secretAccessKey) throw new Error('S3 secret access key is required')

        const base = this.endpoint(settings)
        const url = new URL(`${base}/${settings.bucket}/${remoteId}`)
        const region = settings.region || 'us-east-1'

        const signedHeaders = signRequest({
            method: 'GET',
            url,
            headers: {},
            body: '',
            accessKeyId: settings.accessKeyId,
            secretAccessKey: settings.secretAccessKey,
            region,
            service: 's3',
        })

        const res = await fetch(url.toString(), {
            method: 'GET',
            headers: signedHeaders,
        })

        if (!res.ok) throw new Error(`S3 GET failed: ${res.status} ${await res.text()}`)
        return res.text()
    }

    async testConnection (settings: ProviderSettings): Promise<void> {
        if (!settings.bucket) throw new Error('S3 bucket is required')
        if (!settings.accessKeyId) throw new Error('S3 access key ID is required')
        if (!settings.secretAccessKey) throw new Error('S3 secret access key is required')

        const base = this.endpoint(settings)
        const url = new URL(`${base}/${settings.bucket}?list-type=2&max-keys=1&prefix=${KEY_PREFIX}/`)
        const region = settings.region || 'us-east-1'

        const signedHeaders = signRequest({
            method: 'GET',
            url,
            headers: {},
            body: '',
            accessKeyId: settings.accessKeyId,
            secretAccessKey: settings.secretAccessKey,
            region,
            service: 's3',
        })

        const res = await fetch(url.toString(), {
            method: 'GET',
            headers: signedHeaders,
        })

        if (!res.ok) throw new Error(`S3 connection test failed: ${res.status} ${await res.text()}`)
    }
}
