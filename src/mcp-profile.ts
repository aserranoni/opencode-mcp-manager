import type { Plugin } from "@opencode-ai/plugin"
import { existsSync, readFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { parse } from "yaml"

const SELECTOR_RELATIVE_PATH = ".opencode/mcps.yaml"

type MCPConfig = Record<string, unknown>

type SelectorResult = {
  mcps: string[]
}

function findSelectorPath(startDir: string): string | null {
  let current = resolve(startDir)

  while (true) {
    const candidate = join(current, SELECTOR_RELATIVE_PATH)
    if (existsSync(candidate)) {
      return candidate
    }

    const parent = dirname(current)
    if (parent === current) {
      return null
    }
    current = parent
  }
}

function parseSelectorYaml(content: string, selectorPath: string): SelectorResult {
  const parsed = parse(content) as unknown
  if (!parsed || typeof parsed !== "object") {
    throw new Error(`Invalid selector file ${selectorPath}. Expected an object with 'mcps'.`)
  }

  const mcpsValue = (parsed as { mcps?: unknown }).mcps
  if (!Array.isArray(mcpsValue)) {
    throw new Error(`Invalid selector file ${selectorPath}. 'mcps' must be an array.`)
  }

  const mcps: string[] = []
  for (const item of mcpsValue) {
    if (typeof item !== "string" || item.trim() === "") {
      throw new Error(`Invalid selector file ${selectorPath}. MCP names must be non-empty strings.`)
    }
    mcps.push(item.trim())
  }

  return { mcps }
}

function dedupeNames(names: string[]): string[] {
  const seen = new Set<string>()
  const output: string[] = []

  for (const name of names) {
    if (seen.has(name)) {
      continue
    }
    seen.add(name)
    output.push(name)
  }

  return output
}

function resolveMcpSelection(
  selectorPath: string,
  selectorNames: string[],
  registry: MCPConfig
): MCPConfig {
  const resolved: MCPConfig = {}
  const unknown: string[] = []

  for (const name of dedupeNames(selectorNames)) {
    if (!(name in registry)) {
      unknown.push(name)
      continue
    }
    resolved[name] = registry[name]
  }

  if (unknown.length > 0) {
    const available = Object.keys(registry).sort().join(", ") || "(none)"
    throw new Error(
      `Unknown MCP name(s) in ${selectorPath}: ${unknown.join(", ")}. Available MCPs: ${available}`
    )
  }

  return resolved
}

export { dedupeNames, findSelectorPath, parseSelectorYaml, resolveMcpSelection }

export default (async ({ directory }) => {
  return {
    config: async (config: { mcp?: MCPConfig }) => {
      const selectorPath = findSelectorPath(directory)
      if (!selectorPath) {
        return
      }

      const selector = parseSelectorYaml(readFileSync(selectorPath, "utf8"), selectorPath)
      const registry = config.mcp ?? {}
      config.mcp = resolveMcpSelection(selectorPath, selector.mcps, registry)
    },
  }
}) satisfies Plugin
