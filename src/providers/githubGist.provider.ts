import { SyncProvider, ProviderSettings } from './syncProvider'

const API = 'https://api.github.com'

export class GitHubGistProvider implements SyncProvider {
    readonly id = 'github'
    readonly name = 'GitHub Gist'

    private headers (token: string): Record<string, string> {
        return {
            'Authorization': `token ${token}`,
            'Accept': 'application/vnd.github.v3+json',
            'Content-Type': 'application/json',
        }
    }

    async push (profileName: string, content: string, settings: ProviderSettings): Promise<string> {
        const filename = `${profileName}.yaml`
        const body = JSON.stringify({
            description: `tabby-config-manager: ${profileName}`,
            public: false,
            files: { [filename]: { content } },
        })

        if (settings.remoteId) {
            const res = await fetch(`${API}/gists/${settings.remoteId}`, {
                method: 'PATCH',
                headers: this.headers(settings.token),
                body,
            })
            if (!res.ok) throw new Error(`GitHub PATCH failed: ${res.status} ${await res.text()}`)
            return settings.remoteId
        } else {
            const res = await fetch(`${API}/gists`, {
                method: 'POST',
                headers: this.headers(settings.token),
                body,
            })
            if (!res.ok) throw new Error(`GitHub POST failed: ${res.status} ${await res.text()}`)
            const data = await res.json() as { id: string }
            return data.id
        }
    }

    async pull (remoteId: string, settings: ProviderSettings): Promise<string> {
        const res = await fetch(`${API}/gists/${remoteId}`, {
            headers: this.headers(settings.token),
        })
        if (!res.ok) throw new Error(`GitHub GET failed: ${res.status} ${await res.text()}`)
        const data = await res.json() as { files: Record<string, { content: string }> }
        const file = Object.values(data.files)[0]
        if (!file) throw new Error('Gist has no files')
        return file.content
    }

    async testConnection (settings: ProviderSettings): Promise<void> {
        const res = await fetch(`${API}/user`, {
            headers: this.headers(settings.token),
        })
        if (!res.ok) throw new Error(`GitHub auth failed: ${res.status}`)
    }
}
