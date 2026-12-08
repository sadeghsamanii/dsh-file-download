# dsh-file-download

**English** | [Persian](README.fa.md)

A visible one-click **download** button on delivered files, changed-files rows and the workspace file tree.

The official `@deepseek-ai/dsh-client-ui-file-actions` package does have a download action, but it only injects into the `contextMenu.icon` slot — the user has to right-click and pick "download" from the menu. This plugin puts a small, always-visible icon button next to the file itself.

## Features

| Feature | What it does |
|---|---|
| Delivered-file cards | Adds a download button to each presented-file card in the turn tail |
| Changed-files rows | Adds one to every row of the "changed files" list |
| Workspace file tree | Adds one to every file in the right-hand workspace tree, resolving workspace-relative paths against the tree root |
| One click, real bytes | Fetches the file and saves it through an `<a download="…">` element with the original file name |
| No new surface | Uses the same official URL DSH already exposes, so no new authorization route is opened |
| Idempotent | Buttons carry a `data-dsh-download` marker and are never duplicated, even after re-renders |

### Where the button is added

| Surface | DOM selector | Where the absolute path comes from |
|---|---|---|
| Delivered-file card (turn tail) | `[data-presented-file]` | the `title` of the preview button |
| "Changed files" row | `[data-changed-files] li` | a hidden `span[hidden]` in the row |
| Workspace file tree (right sidebar) | `[data-files-entry="file"]` | `data-files-path` + `data-files-root` |

### How the download works

The same official DSH route the file-actions plugin uses:

```
api/file?path=<absolute-path>
```

The bytes are read with `fetch`, turned into a `Blob`, and saved with `<a download="name">`. Nothing else happens: no new authorization route, no server-side service, no data written on the backend.

## Requirements

| | |
|---|---|
| **DSH** | `0.2.x` — `engines.dsh` is `>=0.2.0 <0.3.0` (built and tested against `0.2.2-rc.5`) |
| **DSH surface** | the web UI — this plugin is client-side only |
| **Node.js** | 18 or newer (whatever your DSH install already uses) |
| **npm packages** | none — the plugin ships zero dependencies |
| **Build step** | none — `lib/` is committed |
| **External service / token** | none |

## Install

### Scripted (recommended)

From the repository root:

```bash
./install.sh --only dsh-file-download
```

```powershell
powershell -ExecutionPolicy Bypass -File install.ps1 -Only dsh-file-download
```

Both installers accept the same options:

| `install.sh` | `install.ps1` | Meaning |
|---|---|---|
| `--list` | `-List` | list the bundled plugins and exit |
| `--dry-run` | `-DryRun` | print what would change, change nothing |
| `--only a,b` | `-Only a,b` | install only the named plugin folders |
| `--profile web` | `-Profile web` | target profile (default: `web`, then `desktop`, then the first one found) |
| `--data ~/.dsh` | `-Data <path>` | DSH data directory |

The data directory is auto-detected as `$DSH_HOME` → `$DSH_DATA` → `~/.dsh` → `/home/dsh/.dsh`; on Windows `%USERPROFILE%\.dsh` → `%APPDATA%\dsh`.

Omit `--only` / `-Only` to install all seven plugins. Re-running is safe: a plugin that is already registered is left alone.

For each plugin the installer:

1. copies `packages/<folder>/` to `<dsh>/plugins/<folder>/`
2. links `<dsh>/profiles/<profile>/node_modules/<package-name>` to that folder (a symlink; on Windows it falls back to a junction, then to a plain copy)
3. inserts one block into `<dsh>/profiles/<profile>/cordis.patch.yml`, immediately **before** the `# reload-marker:` line

```yaml
- insert:
 - id: file-download
 name: dsh-file-download
```

`<dsh>` is `~/.dsh` on Linux/macOS and `%USERPROFILE%\.dsh` on Windows.

### Manual

1. **Copy** the folder into the DSH data directory:

```bash
cp -a packages/dsh-file-download ~/.dsh/plugins/
```

2. **Link** it into the profile so DSH resolves the package by name:

```bash
ln -s ~/.dsh/plugins/dsh-file-download ~/.dsh/profiles/web/node_modules/dsh-file-download
```

```powershell
New-Item -ItemType SymbolicLink `
 -Path "$env:USERPROFILE\.dsh\profiles\web\node_modules\dsh-file-download" `
 -Target "$env:USERPROFILE\.dsh\plugins\dsh-file-download"
```

3. **Register** it in `<dsh>/profiles/<profile>/cordis.patch.yml` — add the block shown above **before** the `# reload-marker:` line. The `id` must be unique: a duplicate `id` replaces the earlier block and breaks the configuration.

4. **Restart DSH**, then refresh the browser.

### After installing

A browser refresh is enough for this plugin — it is entirely client-side. Restart DSH only if you changed the profile patch file and want the host half re-loaded.

## Usage

Open any conversation that produced files. A small download icon appears:

- at the end of a **delivered-file card** (next to the preview action),
- on each row of the **changed-files** list,
- on each file in the **workspace file tree** in the right sidebar.

Click it once and the browser saves the original file under its own name. The button is disabled while the download is in flight.

## Configuration

There is nothing to configure — no environment variables, no settings row, no server-side state. The plugin resolves the file URL from the page base and the absolute path found in the DOM.

## Troubleshooting

1. **No button appears anywhere.** The DOM hooks come from the DSH web UI itself (`[data-presented-file]`, `[data-changed-files]`, `[data-files-entry="file"]`). If a DSH release renames them, the plugin silently finds nothing. Check the selectors in your browser's element inspector, and check the browser console for `[dsh-file-download]` warnings.
2. **The button appears but the download fails.** Look at the network tab: `api/file?path=…` must return `200`. A `401/403` means the browser session is not authenticated, or the path lies outside what the workspace allows.
3. **A workspace file has no button.** Only files whose path resolves to an absolute path get one — a relative entry needs a `data-files-root` ancestor. Files outside the workspace root are skipped by design.
4. **Two buttons on one row.** The marker attribute prevents duplicates, so this means the plugin is loaded twice — check `cordis.patch.yml` for two `- insert:` blocks pointing at `dsh-file-download`.
5. **The tooltip is in Persian.** That is expected; see the notes below.

## Notes and limitations

- **Client-side only.** `src/host/index.js` exists but only logs one line at startup; there is no server-side service, and no data is modified on the backend.
- **DOM-dependent.** The plugin works by observing the DOM and matching DSH's own data attributes. A future DSH UI change can break it without any error.
- **The button label and tooltip follow the active DSH language**. They live in `src/client/index.js`.
- To turn it off, set `enabled: false` on the `- insert:` block (or delete the block), or set `ENABLED = false` in `src/client/index.js` and run `node build.mjs`.
- `lib/` is committed. If you edit `src/`, run `node build.mjs` (it writes `lib/index.js` and `lib/client.js`) and commit the output.

## License

[MIT](../../LICENSE)
