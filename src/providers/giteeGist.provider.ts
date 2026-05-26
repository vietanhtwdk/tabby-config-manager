import { SyncProvider, ProviderSettings } from './syncProvider'

const API = 'https://gitee.com/api/v5'

export class GiteeGistProvider implements SyncProvider {
    readonly id = 'gitee'
    readonly name = 'Gitee Gist'

    async push (profileName: string, content: string, settings: ProviderSettings): Promise<string> {
        const filename = `${profileName}.yaml`

        if (settings.remoteId) {
            const res = await fetch(`${API}/gists/${settings.remoteId}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    access_token: settings.token,
                    description: `tabby-config-manager: ${profileName}`,
                    files: { [filename]: { content } },
                }),
            })
            if (!res.ok) throw new Error(`Gitee PATCH failed: ${res.status} ${await res.text()}`)
            return settings.remoteId
        } else {
            const res = await fetch(`${API}/gists`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    access_token: settings.token,
                    description: `tabby-config-manager: ${profileName}`,
                    public: false,
                    files: { [filename]: { content } },
                }),
            })
            if (!res.ok) throw new Error(`Gitee POST failed: ${res.status} ${await res.text()}`)
            const data = await res.json() as { id: string }
            return data.id
        }
    }

    async pull (remoteId: string, settings: ProviderSettings): Promise<string> {
        const res = await fetch(`${API}/gists/${remoteId}?access_token=${settings.token}`)
        if (!res.ok) throw new Error(`Gitee GET failed: ${res.status} ${await res.text()}`)
        const data = await res.json() as { files: Record<string, { content: string }> }
        const file = Object.values(data.files)[0]
        if (!file) throw new Error('Gist has no files')
        return file.content
    }

    async testConnection (settings: ProviderSettings): Promise<void> {
        const res = await fetch(`${API}/user?access_token=${settings.token}`)
        if (!res.ok) throw new Error(`Gitee auth failed: ${res.status}`)
    }
}
