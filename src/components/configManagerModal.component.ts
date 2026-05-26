import { Component, OnInit } from '@angular/core'
import { NgbActiveModal, NgbModal } from '@ng-bootstrap/ng-bootstrap'
import { HostAppService } from 'tabby-core'
import { ConfigProfile, ConfigManagerService } from '../services/configManager.service'
import { CloudSyncService } from '../services/cloudSync.service'
import { CloudSyncModalComponent } from './cloudSyncModal.component'

declare const require: any

@Component({
    selector: 'config-manager-modal',
    template: require('./configManagerModal.component.html'),
    styles: [require('./configManagerModal.component.scss')],
})
export class ConfigManagerModalComponent implements OnInit {
    profiles: ConfigProfile[] = []
    configPath = ''
    profilesDir = ''
    errorMessage: string | null = null

    creatingNew = false
    newProfileName = ''

    renamingId: string | null = null
    renameValue = ''

    constructor (
        private activeModal: NgbActiveModal,
        private ngbModal: NgbModal,
        private configManager: ConfigManagerService,
        private cloudSync: CloudSyncService,
        private hostApp: HostAppService,
    ) {}

    ngOnInit (): void {
        this.configPath = this.configManager.getConfigPath()
        this.profilesDir = this.configManager.getProfilesDir()
        this.loadProfiles()
    }

    private loadProfiles (): void {
        this.profiles = this.configManager.getProfiles()
    }

    close (): void {
        this.activeModal.dismiss()
    }

    // ── Create ────────────────────────────────────────────────────────────────

    startCreate (): void {
        this.creatingNew = true
        this.newProfileName = ''
        this.errorMessage = null
        this.cancelRename()
    }

    cancelCreate (): void {
        this.creatingNew = false
        this.newProfileName = ''
    }

    confirmCreate (): void {
        const name = this.newProfileName.trim()
        if (!name) {
            this.errorMessage = 'Please enter a profile name.'
            return
        }
        try {
            this.configManager.createProfile(name)
            this.creatingNew = false
            this.newProfileName = ''
            this.errorMessage = null
            this.loadProfiles()
        } catch (e: any) {
            this.errorMessage = e.message ?? String(e)
        }
    }

    // ── Switch ────────────────────────────────────────────────────────────────

    switchProfile (profile: ConfigProfile): void {
        if (!confirm(`Switch to profile "${profile.name}"?\n\nTabby will restart to apply the new configuration.`)) {
            return
        }
        try {
            this.configManager.switchProfile(profile.id)
            this.errorMessage = null
            this.activeModal.close('switched')
            this.hostApp.relaunch()
        } catch (e: any) {
            this.errorMessage = e.message ?? String(e)
        }
    }

    // ── Rename ────────────────────────────────────────────────────────────────

    startRename (profile: ConfigProfile): void {
        this.renamingId = profile.id
        this.renameValue = profile.name
        this.errorMessage = null
        this.cancelCreate()
    }

    cancelRename (): void {
        this.renamingId = null
        this.renameValue = ''
    }

    confirmRename (profile: ConfigProfile): void {
        const newName = this.renameValue.trim()
        if (!newName) {
            this.errorMessage = 'Profile name cannot be empty.'
            return
        }
        if (newName === profile.name) {
            this.cancelRename()
            return
        }
        try {
            this.configManager.renameProfile(profile.id, newName)
            this.renamingId = null
            this.renameValue = ''
            this.errorMessage = null
            this.loadProfiles()
        } catch (e: any) {
            this.errorMessage = e.message ?? String(e)
        }
    }

    // ── Delete ────────────────────────────────────────────────────────────────

    deleteProfile (profile: ConfigProfile): void {
        if (!confirm(`Delete profile "${profile.name}"? This cannot be undone.`)) {
            return
        }
        try {
            this.configManager.deleteProfile(profile.id)
            this.errorMessage = null
            this.loadProfiles()
        } catch (e: any) {
            this.errorMessage = e.message ?? String(e)
        }
    }

    // ── Cloud Sync ────────────────────────────────────────────────────────────

    openCloudSync (): void {
        this.ngbModal.open(CloudSyncModalComponent, { size: 'lg', backdrop: true })
    }

    async pushProfile (profile: ConfigProfile): Promise<void> {
        if (!this.cloudSync.loadSettings()) {
            this.errorMessage = 'Cloud sync not configured. Click "Cloud Sync" to set it up.'
            return
        }
        try {
            const content = require('fs').readFileSync(
                require('path').join(this.profilesDir, profile.filename),
                'utf-8',
            )
            await this.cloudSync.pushProfile(profile, content)
            this.errorMessage = null
        } catch (e: any) {
            this.errorMessage = e.message ?? String(e)
        }
    }

    async pullProfile (profile: ConfigProfile): Promise<void> {
        if (!this.cloudSync.loadSettings()) {
            this.errorMessage = 'Cloud sync not configured. Click "Cloud Sync" to set it up.'
            return
        }
        if (!this.cloudSync.getProfileMeta(profile.id)) {
            this.errorMessage = `No remote ID for "${profile.name}". Push it first.`
            return
        }
        try {
            const content = await this.cloudSync.pullProfile(profile)
            require('fs').writeFileSync(
                require('path').join(this.profilesDir, profile.filename),
                content,
                'utf-8',
            )
            this.errorMessage = null
        } catch (e: any) {
            this.errorMessage = e.message ?? String(e)
        }
    }
}
