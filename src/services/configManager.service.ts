import { Injectable } from '@angular/core'
import { PlatformService } from 'tabby-core'
import * as fs from 'fs'
import * as path from 'path'

export interface ConfigProfile {
    id: string
    name: string
    filename: string
    createdAt: string
    isActive: boolean
}

interface ProfilesMetadata {
    activeProfile: string | null
}

@Injectable({ providedIn: 'root' })
export class ConfigManagerService {
    private configPath: string
    private profilesDir: string
    private metadataPath: string

    constructor (private platform: PlatformService) {
        const p = this.platform.getConfigPath()
        if (!p) {
            throw new Error('[tabby-config-manager] Could not resolve config path from PlatformService')
        }
        this.configPath = p
        const configDir = path.dirname(this.configPath)
        this.profilesDir = path.join(configDir, 'config-profiles')
        this.metadataPath = path.join(this.profilesDir, '.metadata.json')
        this.ensureProfilesDir()
    }

    private ensureProfilesDir (): void {
        if (!fs.existsSync(this.profilesDir)) {
            fs.mkdirSync(this.profilesDir, { recursive: true })
        }
    }

    private loadMetadata (): ProfilesMetadata {
        if (fs.existsSync(this.metadataPath)) {
            try {
                const raw = fs.readFileSync(this.metadataPath, 'utf-8')
                return JSON.parse(raw)
            } catch {
                return { activeProfile: null }
            }
        }
        return { activeProfile: null }
    }

    private saveMetadata (data: ProfilesMetadata): void {
        fs.writeFileSync(this.metadataPath, JSON.stringify(data, null, 2), 'utf-8')
    }

    getProfiles (): ConfigProfile[] {
        this.ensureProfilesDir()
        const metadata = this.loadMetadata()
        const profiles: ConfigProfile[] = []

        try {
            for (const file of fs.readdirSync(this.profilesDir)) {
                if (!file.endsWith('.yaml') && !file.endsWith('.yml')) {
                    continue
                }
                const id = path.basename(file, path.extname(file))
                const stat = fs.statSync(path.join(this.profilesDir, file))
                profiles.push({
                    id,
                    name: id,
                    filename: file,
                    createdAt: stat.birthtime.toISOString(),
                    isActive: metadata.activeProfile === id,
                })
            }
        } catch (e) {
            console.error('[tabby-config-manager] Failed to read profiles:', e)
        }

        profiles.sort((a, b) => a.createdAt.localeCompare(b.createdAt))
        return profiles
    }

    /** Create a new profile, copying the current config.yaml as its base. */
    createProfile (name: string): void {
        this.validateProfileName(name)
        const filename = `${name}.yaml`
        const profilePath = path.join(this.profilesDir, filename)

        if (fs.existsSync(profilePath)) {
            throw new Error(`Profile "${name}" already exists.`)
        }

        const currentConfig = fs.readFileSync(this.configPath, 'utf-8')
        fs.writeFileSync(profilePath, currentConfig, 'utf-8')
    }

    /**
     * Switch the active config to the given profile.
     * Saves the current config.yaml back to the previously active profile first.
     * Caller must restart Tabby to apply changes.
     */
    switchProfile (profileId: string): void {
        const metadata = this.loadMetadata()
        const profiles = this.getProfiles()

        if (metadata.activeProfile === profileId) {
            throw new Error(`Profile "${profileId}" is already active.`)
        }

        // Persist current config.yaml into the previously active profile slot
        if (metadata.activeProfile) {
            const current = profiles.find(p => p.id === metadata.activeProfile)
            if (current) {
                fs.copyFileSync(
                    this.configPath,
                    path.join(this.profilesDir, current.filename),
                )
            }
        }

        const target = profiles.find(p => p.id === profileId)
        if (!target) {
            throw new Error(`Profile "${profileId}" not found.`)
        }

        fs.copyFileSync(
            path.join(this.profilesDir, target.filename),
            this.configPath,
        )

        this.saveMetadata({ activeProfile: profileId })
    }

    deleteProfile (profileId: string): void {
        const metadata = this.loadMetadata()
        if (metadata.activeProfile === profileId) {
            throw new Error('Cannot delete the currently active profile. Switch to another profile first.')
        }

        const profiles = this.getProfiles()
        const profile = profiles.find(p => p.id === profileId)
        if (!profile) {
            throw new Error(`Profile "${profileId}" not found.`)
        }

        fs.unlinkSync(path.join(this.profilesDir, profile.filename))
    }

    renameProfile (profileId: string, newName: string): void {
        this.validateProfileName(newName)
        const profiles = this.getProfiles()
        const profile = profiles.find(p => p.id === profileId)
        if (!profile) {
            throw new Error(`Profile "${profileId}" not found.`)
        }

        const newFilename = `${newName}.yaml`
        const newPath = path.join(this.profilesDir, newFilename)

        if (fs.existsSync(newPath)) {
            throw new Error(`Profile "${newName}" already exists.`)
        }

        fs.renameSync(path.join(this.profilesDir, profile.filename), newPath)

        const metadata = this.loadMetadata()
        if (metadata.activeProfile === profileId) {
            this.saveMetadata({ activeProfile: newName })
        }
    }

    getActiveProfileId (): string | null {
        return this.loadMetadata().activeProfile
    }

    getConfigPath (): string {
        return this.configPath
    }

    getProfilesDir (): string {
        return this.profilesDir
    }

    private validateProfileName (name: string): void {
        if (!name || !name.trim()) {
            throw new Error('Profile name cannot be empty.')
        }
        if (!/^[\w\- ]+$/.test(name)) {
            throw new Error('Profile name may only contain letters, numbers, spaces, hyphens, and underscores.')
        }
        if (name.startsWith('.')) {
            throw new Error('Profile name cannot start with a dot.')
        }
    }
}
