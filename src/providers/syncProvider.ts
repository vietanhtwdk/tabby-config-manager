export interface ProviderSettings {
    token: string
    remoteId?: string
    // S3-specific
    bucket?: string
    region?: string
    endpoint?: string
    accessKeyId?: string
    secretAccessKey?: string
}

export interface SyncSettings {
    provider: 'github' | 'gitlab' | 'gitee' | 's3'
    token: string
    // S3-specific
    accessKeyId?: string
    secretAccessKey?: string
    bucket?: string
    region?: string
    endpoint?: string
    // remoteId per profile: profileId → remoteId (gist ID or S3 key suffix)
    profiles: Record<string, ProfileSyncMeta>
}

export interface ProfileSyncMeta {
    remoteId: string
    lastSynced: string  // ISO timestamp
}

export interface SyncProvider {
    readonly id: string
    readonly name: string
    push(profileName: string, content: string, settings: ProviderSettings): Promise<string>
    pull(remoteId: string, settings: ProviderSettings): Promise<string>
    testConnection(settings: ProviderSettings): Promise<void>
}
