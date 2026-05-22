# tabby-config-manager

A [Tabby](https://tabby.sh) terminal plugin that lets you manage multiple `config.yaml` profiles — create, switch, rename, and delete configurations without manually copying files.

![config-manager](images/config-manager.png)

## Features

- **Create** a new profile from the current configuration with one click
- **Switch** between profiles (Tabby restarts automatically to apply the new config)
- **Rename** profiles inline
- **Delete** profiles you no longer need
- Toolbar button for quick access from any window
- Profiles are stored as plain YAML files — fully portable and version-controllable

## How it works

Profiles are stored alongside your main config file:

```
~/.config/tabby/
├── config.yaml              ← active configuration (managed by Tabby)
└── config-profiles/
    ├── work.yaml
    ├── home.yaml
    └── minimal.yaml
```

When you **switch** to a profile, the plugin:
1. Saves the current `config.yaml` back into the previously active profile slot
2. Copies the selected profile over `config.yaml`
3. Relaunches Tabby so the new config takes effect

## Installation

### Via Tabby Plugin Manager (recommended)

1. Open Tabby → **Settings → Plugins**
2. Search for `tabby-config-manager`
3. Click **Install** and restart Tabby

### Manual installation

```bash
cd ~/.config/tabby/plugins
npm install tabby-config-manager
```

Then restart Tabby.

## Usage

1. Click the **layers icon** in the Tabby toolbar to open the Config Manager
2. The panel shows all saved profiles; the currently active one is highlighted in green
3. Use the buttons on each profile row to **Switch**, **Rename**, or **Delete**
4. Click **New Profile** at the bottom to snapshot the current config as a new profile

> **Note:** Switching profiles requires a Tabby restart. The plugin triggers this automatically.

## Development

```bash
# Clone and install dev dependencies
git clone https://github.com/your-username/tabby-config-manager
cd tabby-config-manager
npm install

# Build (production)
npm run build

# Build (development, with source maps)
npm run build:dev

# Watch mode
npm run watch
```

### Link to a local Tabby installation for testing

```bash
# In the plugin directory
npm link

# In ~/.config/tabby/plugins, add to package.json dependencies:
# "tabby-config-manager": "file:/path/to/tabby-config-manager"
# then run:
npm install
```

Restart Tabby after each build to pick up changes.

## Publishing to npm

Make sure you have an npm account and are logged in:

```bash
npm login
```

Update the `version` field in `package.json` following [semver](https://semver.org), then:

```bash
npm run build
npm publish
```

The `"tabby-plugin"` keyword in `package.json` makes the plugin discoverable in Tabby's built-in plugin marketplace.

## Project structure

```
src/
├── index.ts                              # Public exports entry point
├── module.ts                             # Angular module & provider registration
├── buttonProvider.ts                     # Toolbar button (SVG icon + click handler)
├── services/
│   └── configManager.service.ts         # Profile CRUD logic (fs operations)
└── components/
    ├── configManagerModal.component.ts   # Modal controller
    ├── configManagerModal.component.html # Modal template
    └── configManagerModal.component.scss # Styles
```

## Requirements

- Tabby ≥ 1.0.0
- Node.js ≥ 16 (for building from source)

## License

MIT

## Author's Note

I create this plugins because i use tabby to save ssh credential for both my personal devices and company devices, and i want to share company ssh credentials to my coworker. This plugins is written 100% by claude in 3 hours since i start prompting and im pretty sure it took way more time to write the code myself. Im surprise that when the module failed to load, claude just pull whole source code of tabby-terminal, find the load plugin function and run it to know what went wrong with custom plugin, goat claude.

Claude skill link: https://lobehub.com/skills/nthplusio-functional-claude-tabby-plugins
