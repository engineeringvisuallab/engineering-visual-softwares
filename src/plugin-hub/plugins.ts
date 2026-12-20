import registry from '@/data/registries/plugins.json'

export interface PluginTool {
  name: string
  detail: string
}

export interface Plugin {
  id: string
  name: string
  tagline: string
  description: string
  version: string
  author: string
  hostSoftware: string[]
  category: string
  tags: string[]
  downloadUrl: string
  fileName: string
  fileSize: string
  manualUrl: string
  installSteps: string[]
  menuName: string
  tools: PluginTool[]
  comingNext: string[]
  notes: string[]
}

/** All plugins, built from src/data/registries/plugins.json (no code change needed to add one). */
export const PLUGINS: Plugin[] = Object.values(registry as Record<string, Plugin>)

export function getPlugin(id: string): Plugin | undefined {
  return PLUGINS.find((p) => p.id === id)
}

/** Turns a path from the registry (e.g. "downloads/X.rbz") into a URL that works under the site's base path. */
export function assetUrl(path: string): string {
  return `${import.meta.env.BASE_URL}${path.replace(/^\/+/, '')}`
}
