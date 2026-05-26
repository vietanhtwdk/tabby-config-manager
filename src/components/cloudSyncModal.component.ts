import { Component, OnInit, Input } from '@angular/core'
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap'
import { CloudSyncService } from '../services/cloudSync.service'
import { ConfigManagerService, ConfigProfile } from '../services/configManager.service'
import { SyncSettings, ProfileSyncMeta } from '../providers/syncProvider'

declare const require: any

interface SyncForm {
    provider: string
    token: string
    accessKeyId: string
    secretAccessKey: string
    bucket: string
    region: string
    endpoint: string
}

@Component({
    selector: 'cloud-sync-modal',
    template: require('./cloudSyncModal.component.html'),
    styles: [require('./cloudSyncModal.component.scss')],
})
export class CloudSyncModalComponent implements OnInit {
    @Input() initialTab: 'settings' | 'profiles' = 'settings'

    activeTab: 'settings' | 'profiles' = 'settings'
    profiles: ConfigProfile[] = []
    providers = this.cloudSync.providers

    form: SyncForm = {
        provider: 'github',
        token: '',
        accessKeyId: '',
        secretAccessKey: '',
        bucket: '',
        region: 'us-east-1',
        endpoint: '',
    }

    hasSettings = false
    testing = false
    busyId: string | null = null
    statusMessage: string | null = null
    statusType: 'success' | 'error' = 'success'

    constructor (
        private activeModal: NgbActiveModal,
        private cloudSync: CloudSyncService,
        private configManager: ConfigManagerService,
    ) {}

    ngOnInit (): void {
        this.activeTab = this.initialTab
        this.profiles = this.configManager.getProfiles()
        const existing = this.cloudSync.loadSettings()
        if (existing) {
            this.hasSettings = true
            this.form.provider = existing.provider
            this.form.token = existing.token ?? ''
            this.form.accessKeyId = existing.accessKeyId ?? ''
            this.form.secretAccessKey = existing.secretAccessKey ?? ''
            this.form.bucket = existing.bucket ?? ''
            this.form.region = existing.region ?? 'us-east-1'
            this.form.endpoint = existing.endpoint ?? ''
        }
    }

    close (): void {
        this.activeModal.dismiss()
    }

    getMeta (profileId: string): ProfileSyncMeta | null {
        return this.cloudSync.getProfileMeta(profileId)
    }

    saveSettings (): void {
        const settings: SyncSettings = {
            provider: this.form.provider as SyncSettings['provider'],
            token: this.form.token,
            accessKeyId: this.form.accessKeyId || undefined,
            secretAccessKey: this.form.secretAccessKey || undefined,
            bucket: this.form.bucket || undefined,
            region: this.form.region || undefined,
            endpoint: this.form.endpoint || undefined,
            profiles: this.cloudSync.loadSettings()?.profiles ?? {},
        }
        this.cloudSync.saveSettings(settings)
        this.hasSettings = true
        this.showStatus('Settings saved.', 'success')
    }

    async testConnection (): Promise<void> {
        this.saveSettings()
        this.testing = true
        this.statusMessage = null
        try {
            await this.cloudSync.testConnection()
            this.showStatus('Connection successful!', 'success')
        } catch (e: any) {
            this.showStatus(e.message ?? String(e), 'error')
        } finally {
            this.testing = false
        }
    }

    async pushProfile (profile: ConfigProfile): Promise<void> {
        this.busyId = profile.id
        this.statusMessage = null
        try {
            const content = require('fs').readFileSync(
                require('path').join(this.configManager.getProfilesDir(), profile.filename),
                'utf-8',
            )
            await this.cloudSync.pushProfile(profile, content)
            this.showStatus(`"${profile.name}" pushed successfully.`, 'success')
        } catch (e: any) {
            this.showStatus(e.message ?? String(e), 'error')
        } finally {
            this.busyId = null
        }
    }

    async pullProfile (profile: ConfigProfile): Promise<void> {
        this.busyId = profile.id
        this.statusMessage = null
        try {
            const content = await this.cloudSync.pullProfile(profile)
            const dest = require('path').join(this.configManager.getProfilesDir(), profile.filename)
            require('fs').writeFileSync(dest, content, 'utf-8')
            this.showStatus(`"${profile.name}" pulled and updated locally.`, 'success')
        } catch (e: any) {
            this.showStatus(e.message ?? String(e), 'error')
        } finally {
            this.busyId = null
        }
    }

    private showStatus (msg: string, type: 'success' | 'error'): void {
        this.statusMessage = msg
        this.statusType = type
    }
}
