import { SyncProvider, ProviderSettings } from './syncProvider'

const API = 'https://gitlab.com/api/v4'

export class GitLabSnippetProvider implements SyncProvider {
    readonly id = 'gitlab'
    readonly name = 'GitLab Snippet'

    private headers (token: string): Record<string, string> {
        return {
            'PRIVATE-TOKEN': token,
            'Content-Type': 'application/json',
        }
    }

    async push (profileName: string, content: string, settings: ProviderSettings): Promise<string> {
        const filename = `${profileName}.yaml`
        const body = JSON.stringify({
            title: `tabby-config-manager: ${profileName}`,
            visibility: 'private',
            files: [{ file_path: filename, content }],
        })

        if (settings.remoteId) {
            // GitLab PATCH snippet: replace all files
            const res = await fetch(`${API}/snippets/${settings.remoteId}`, {
                method: 'PUT',
                headers: this.headers(settings.token),
                body: JSON.stringify({
                    title: `tabby-config-manager: ${profileName}`,
                    files: [{ action: 'update', file_path: filename, content }],
                }),
            })
            if (!res.ok) throw new Error(`GitLab PUT failed: ${res.status} ${await res.text()}`)
            return settings.remoteId
        } else {
            const res = await fetch(`${API}/snippets`, {
                method: 'POST',
                headers: this.headers(settings.token),
                body,
            })
            if (!res.ok) throw new Error(`GitLab POST failed: ${res.status} ${await res.text()}`)
            const data = await res.json() as { id: number }
            return String(data.id)
        }
    }

    async pull (remoteId: string, settings: ProviderSettings): Promise<string> {
        const res = await fetch(`${API}/snippets/${remoteId}/files/main/${encodeURIComponent(remoteId)}.yaml/raw`, {
            headers: this.headers(settings.token),
        })
        // Fallback: get snippet info and find the first file
        if (!res.ok) {
            const infoRes = await fetch(`${API}/snippets/${remoteId}`, {
                headers: this.headers(settings.token),
            })
            if (!infoRes.ok) throw new Error(`GitLab GET failed: ${infoRes.status} ${await infoRes.text()}`)
            const info = await infoRes.json() as { files: Array<{ path: string }> }
            const filePath = info.files[0]?.path
            if (!filePath) throw new Error('Snippet has no files')
            const rawRes = await fetch(`${API}/snippets/${remoteId}/files/main/${encodeURIComponent(filePath)}/raw`, {
                headers: this.headers(settings.token),
            })
            if (!rawRes.ok) throw new Error(`GitLab raw GET failed: ${rawRes.status}`)
            return rawRes.text()
        }
        return res.text()
    }

    async testConnection (settings: ProviderSettings): Promise<void> {
        const res = await fetch(`${API}/user`, {
            headers: this.headers(settings.token),
        })
        if (!res.ok) throw new Error(`GitLab auth failed: ${res.status}`)
    }
}
