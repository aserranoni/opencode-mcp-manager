import { describe, expect, test } from "vitest"
import { dedupeNames, parseSelectorYaml, resolveMcpSelection } from "../src/mcp-profile"

describe("dedupeNames", () => {
  test("preserves first occurrence order", () => {
    expect(dedupeNames(["zotero", "filesystem", "zotero", "railway"]))
      .toEqual(["zotero", "filesystem", "railway"])
  })
})

describe("parseSelectorYaml", () => {
  test("parses list of mcp names", () => {
    const input = "mcps:\n  - zotero\n  - filesystem\n"
    expect(parseSelectorYaml(input, ".opencode/mcps.yaml")).toEqual({
      mcps: ["zotero", "filesystem"],
    })
  })

  test("fails when mcps is missing", () => {
    expect(() => parseSelectorYaml("foo: bar\n", ".opencode/mcps.yaml")).toThrow(
      "'mcps' must be an array"
    )
  })

  test("fails when mcps contains non-string value", () => {
    expect(() => parseSelectorYaml("mcps:\n  - zotero\n  - 42\n", ".opencode/mcps.yaml")).toThrow(
      "MCP names must be non-empty strings"
    )
  })
})

describe("resolveMcpSelection", () => {
  test("keeps only selected names", () => {
    const registry = {
      zotero: { type: "local", command: ["uvx", "zotero-mcp"], enabled: true },
      filesystem: { type: "local", command: ["npx", "@modelcontextprotocol/server-filesystem"], enabled: true },
      railway: { type: "local", command: ["railway", "mcp"], enabled: true },
    }

    expect(resolveMcpSelection(".opencode/mcps.yaml", ["zotero", "railway"], registry)).toEqual({
      zotero: registry.zotero,
      railway: registry.railway,
    })
  })

  test("fails on unknown mcp names in strict mode", () => {
    const registry = {
      zotero: { type: "local", command: ["uvx", "zotero-mcp"], enabled: true },
    }

    expect(() => resolveMcpSelection(".opencode/mcps.yaml", ["zotero", "ghost"], registry)).toThrow(
      "Unknown MCP name(s)"
    )
  })
})
