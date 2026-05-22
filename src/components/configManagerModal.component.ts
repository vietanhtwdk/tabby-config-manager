import { Component, OnInit } from '@angular/core'
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap'
import { HostAppService } from 'tabby-core'
import { ConfigProfile, ConfigManagerService } from '../services/configManager.service'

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
        private configManager: ConfigManagerService,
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
}
