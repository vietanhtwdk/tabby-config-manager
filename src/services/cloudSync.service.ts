import { Injectable } from '@angular/core'
import { PlatformService } from 'tabby-core'
import * as fs from 'fs'
import * as path from 'path'
import { SyncProvider, SyncSettings, ProfileSyncMeta, ProviderSettings } from '../providers/syncProvider'
import { GitHubGistProvider } from '../providers/githubGist.provider'
import { GitLabSnippetProvider } from '../providers/gitlabSnippet.provider'
import { GiteeGistProvider } from '../providers/giteeGist.provider'
import { S3Provider } from '../providers/s3.provider'
import { ConfigProfile } from './configManager.service'

const PROVIDERS: SyncProvider[] = [
    new GitHubGistProvider(),
    new GitLabSnippetProvider(),
    new GiteeGistProvider(),
    new S3Provider(),
]

@Injectable({ providedIn: 'root' })
export class CloudSyncService {
    readonly providers = PROVIDERS
    private settingsPath: string

    constructor (private platform: PlatformService) {
        const configPath = this.platform.getConfigPath()
        if (!configPath) throw new Error('[tabby-config-manager] Could not resolve config path')
        this.settingsPath = path.join(path.dirname(configPath), 'config-profiles', '.sync-settings.json')
    }

    loadSettings (): SyncSettings | null {
        if (!fs.existsSync(this.settingsPath)) return null
        try {
            return JSON.parse(fs.readFileSync(this.settingsPath, 'utf-8')) as SyncSettings
        } catch {
            return null
        }
    }

    saveSettings (settings: SyncSettings): void {
        fs.writeFileSync(this.settingsPath, JSON.stringify(settings, null, 2), 'utf-8')
    }

    getProvider (providerId?: string): SyncProvider | null {
        const id = providerId ?? this.loadSettings()?.provider
        return PROVIDERS.find(p => p.id === id) ?? null
    }

    private buildProviderSettings (settings: SyncSettings, remoteId?: string): ProviderSettings {
        return {
            token: settings.token,
            remoteId,
            bucket: settings.bucket,
            region: settings.region,
            endpoint: settings.endpoint,
            accessKeyId: settings.accessKeyId,
            secretAccessKey: settings.secretAccessKey,
        }
    }

    async testConnection (): Promise<void> {
        const settings = this.loadSettings()
        if (!settings) throw new Error('No sync settings configured.')
        const provider = this.getProvider(settings.provider)
        if (!provider) throw new Error(`Unknown provider: ${settings.provider}`)
        await provider.testConnection(this.buildProviderSettings(settings))
    }

    async pushProfile (profile: ConfigProfile, content: string): Promise<void> {
        const settings = this.loadSettings()
        if (!settings) throw new Error('No sync settings configured.')
        const provider = this.getProvider(settings.provider)
        if (!provider) throw new Error(`Unknown provider: ${settings.provider}`)

        const existing = settings.profiles?.[profile.id]
        const providerSettings = this.buildProviderSettings(settings, existing?.remoteId)

        const remoteId = await provider.push(profile.name, content, providerSettings)

        settings.profiles = settings.profiles ?? {}
        settings.profiles[profile.id] = {
            remoteId,
            lastSynced: new Date().toISOString(),
        }
        this.saveSettings(settings)
    }

    async pullProfile (profile: ConfigProfile): Promise<string> {
        const settings = this.loadSettings()
        if (!settings) throw new Error('No sync settings configured.')
        const provider = this.getProvider(settings.provider)
        if (!provider) throw new Error(`Unknown provider: ${settings.provider}`)

        const meta = settings.profiles?.[profile.id]
        if (!meta?.remoteId) throw new Error(`No remote ID saved for profile "${profile.name}". Push first.`)

        const content = await provider.pull(meta.remoteId, this.buildProviderSettings(settings, meta.remoteId))

        settings.profiles[profile.id] = {
            remoteId: meta.remoteId,
            lastSynced: new Date().toISOString(),
        }
        this.saveSettings(settings)
        return content
    }

    getProfileMeta (profileId: string): ProfileSyncMeta | null {
        return this.loadSettings()?.profiles?.[profileId] ?? null
    }
}
