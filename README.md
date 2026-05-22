# opencode-mcp-manager

Project-scoped MCP activation plugin for opencode.

It keeps full MCP definitions in your global opencode config and lets each repo select only the MCPs it needs via a small `.opencode/mcps.yaml` file.

## How it works

- Global `config.mcp` remains your single MCP registry.
- If `.opencode/mcps.yaml` exists in the current repo (or any parent directory), only listed MCP names are kept.
- Any MCP not listed is omitted from runtime config.
- Strict mode is always on: unknown names throw a startup error.
- If selector file does not exist, plugin leaves `config.mcp` unchanged.

## Install

```bash
npm install opencode-mcp-manager
```

Add plugin to global opencode config (`~/.config/opencode/opencode.json` or `.jsonc`):

```json
{
  "$schema": "https://opencode.ai/config.json",
  "plugin": ["opencode-mcp-manager"],
  "mcp": {
    "filesystem": {
      "type": "local",
      "command": ["npx", "-y", "@modelcontextprotocol/server-filesystem", "/Users/you"]
    },
    "zotero": {
      "type": "local",
      "command": ["uvx", "zotero-mcp"]
    }
  }
}
```

Then add selector file in a project:

`<repo>/.opencode/mcps.yaml`

```yaml
mcps:
  - zotero
```

Restart opencode after config/plugin changes.

## Selector format

Only this shape is supported:

```yaml
mcps:
  - filesystem
  - railway
```

Validation:

- `mcps` must be an array.
- each item must be a non-empty string.
- duplicate names are deduplicated, first occurrence wins.
- unknown MCP names fail startup with available keys listed.

## Development

```bash
npm install
npm run typecheck
npm run test
npm run build
```

Built output is generated in `dist/`.

## License

MIT
