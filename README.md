# TerraStudio — Web-Based Terraform Management Tool

![TerraStudio](screenshots/01_full_interface.png)

A fully-featured, browser-based Terraform management studio for both **on-premises** (VMware vSphere, Proxmox, OpenStack) and **cloud** (AWS, Azure, GCP) infrastructure. Manage your entire Terraform workflow — write HCL, run commands, view state, manage workspaces — all from a single web interface.

---

## Features

- **Multi-Provider Support** — AWS, Azure, GCP, VMware vSphere, Proxmox, OpenStack
- **HCL Code Editor** — Syntax highlighting powered by CodeMirror 5 with a custom HCL mode
- **Real-Time Terminal** — Live streaming of `terraform init`, `plan`, `apply`, `destroy` output via WebSocket
- **Project Management** — Create and switch between multiple Terraform projects
- **Template Library** — 23 ready-to-use HCL templates for common infrastructure patterns
- **Workspace Management** — Create, list, and switch Terraform workspaces
- **State Viewer** — Browse and inspect Terraform state in-browser
- **Environment Variables** — Inject cloud credentials and provider variables per session
- **Multi-File Editor** — Open and edit multiple `.tf` files with tabbed navigation
- **Outputs & Variables Viewer** — View Terraform outputs and variable definitions

---

## Screenshots

| Interface | Projects & Files | Editor |
|-----------|-----------------|--------|
| ![Full Interface](screenshots/01_full_interface.png) | ![File Explorer](screenshots/10_file_explorer.png) | ![Editor with Code](screenshots/11_editor_with_code.png) |

| Templates | Commands | Terminal |
|-----------|----------|----------|
| ![Templates Panel](screenshots/13_templates_panel.png) | ![Commands Panel](screenshots/14_commands_panel.png) | ![Terminal](screenshots/06_terminal_panel.png) |

| New Project | Environment Variables | Help |
|------------|----------------------|------|
| ![New Project](screenshots/07_new_project_modal.png) | ![Env Vars](screenshots/15_env_vars_modal.png) | ![Help](screenshots/16_help_modal.png) |

---

## Prerequisites

- [Node.js](https://nodejs.org/) v16 or higher
- [Terraform CLI](https://developer.hashicorp.com/terraform/install) installed and available in `PATH`
- Git (optional, for cloning)

---

## Installation

```bash
# Clone the repository
git clone https://github.com/adeelshaheen/terrastudio.git
cd terrastudio

# Install dependencies
npm install

# Start the server
npm start
```

Then open your browser and go to: **http://localhost:3000**

For development with auto-reload:
```bash
npm run dev
```

---

## Project Structure

```
terrastudio/
├── server.js          # Express + WebSocket backend
├── templates.js       # 23 HCL template definitions
├── package.json
├── public/
│   ├── index.html     # Single-page application
│   ├── app.js         # Frontend logic + CodeMirror HCL mode
│   └── style.css      # Light theme UI styles
├── projects/          # Terraform project files (created at runtime)
└── screenshots/       # UI screenshots for documentation
```

---

## Supported Providers & Templates

### Cloud Providers
| Provider | Templates |
|----------|-----------|
| **AWS** | Provider config, EC2 + VPC, S3 bucket, RDS instance, EKS cluster |
| **Azure** | Provider config, Virtual Machine, AKS cluster |
| **GCP** | Provider config, Compute Instance, GKE cluster |

### On-Premises Providers
| Provider | Templates |
|----------|-----------|
| **VMware vSphere** | Virtual Machine |
| **Proxmox** | Virtual Machine, LXC Container |
| **OpenStack** | Compute Instance |

### Backend Configurations
| Backend | Templates |
|---------|-----------|
| AWS S3 | Remote state with DynamoDB locking |
| Azure Blob | Remote state storage |
| Google Cloud Storage | Remote state |

### Utilities
- `variables.tf` — Input variable definitions
- `outputs.tf` — Output value definitions

---

## Usage Overview

### 1. Create a Project
Click **+ New Project** in the left sidebar, enter a name, and click Create.

### 2. Add Files
Click **+ New File** in the left sidebar to create `.tf` files inside your project.

### 3. Insert a Template
Click the **Templates** tab in the right panel → select a provider → click **Insert** on any template to load it into the editor.

### 4. Set Environment Variables
Click the **Env Vars** button in the top bar to set cloud credentials (e.g. `AWS_ACCESS_KEY_ID`, `ARM_CLIENT_ID`).

### 5. Run Terraform Commands
Click the **Commands** tab in the right panel or use the top bar buttons:
- **Init** — Initialize providers and modules
- **Validate** — Check HCL syntax
- **Plan** — Preview infrastructure changes
- **Apply** — Deploy infrastructure (requires confirmation)
- **Destroy** — Tear down infrastructure (requires confirmation)
- **Output** — Show Terraform outputs

### 6. Manage Workspaces
Click **Workspaces** in the right panel to create, list, and switch between named environments (dev, staging, prod).

### 7. View State
Click the **State** tab in the right panel to browse the current Terraform state file.

---

## Typical Workflows

### New AWS Deployment
1. Create project → New file `main.tf`
2. Insert **AWS Provider** template → configure region
3. Insert **EC2 + VPC** template → adjust instance type
4. Create `variables.tf` → use **Variables** template
5. Set `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY` in Env Vars
6. Run **Init** → **Plan** → **Apply**

### Multi-Environment Setup
1. Create your base project and configure `.tf` files
2. Open **Workspaces** panel → create `dev`, `staging`, `prod`
3. Switch workspace → run **Plan** / **Apply** per environment
4. View **State** tab to inspect per-workspace resources

---

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl+S` | Save current file |
| `Ctrl+Z` | Undo |
| `Ctrl+Y` | Redo |
| `Ctrl+/` | Toggle line comment |
| `Ctrl+F` | Find in editor |
| `F11` | Toggle fullscreen |

---

## API Reference

The backend exposes REST endpoints:

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/status` | Server health check |
| GET | `/api/projects` | List all projects |
| GET | `/api/projects/:name/files` | List files in a project |
| GET | `/api/projects/:name/state` | Get Terraform state |
| GET | `/api/projects/:name/workspaces` | List workspaces |
| GET | `/api/projects/:name/outputs` | Get Terraform outputs |
| GET | `/api/templates` | List all templates |

WebSocket endpoint: `ws://localhost:3000` — streams real-time Terraform command output.

---

## Technology Stack

| Layer | Technology |
|-------|-----------|
| Backend | Node.js, Express 4, ws (WebSocket) |
| Frontend | Vanilla JS, CSS Grid, CSS Custom Properties |
| Editor | CodeMirror 5 (custom HCL mode) |
| Terminal | ANSI → HTML conversion, WebSocket streaming |
| Terraform | HashiCorp Terraform CLI (any version) |

---

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/my-feature`
3. Commit your changes: `git commit -m 'Add my feature'`
4. Push to the branch: `git push origin feature/my-feature`
5. Open a Pull Request

---

## License

MIT License — see [LICENSE](LICENSE) for details.

---

## Author

Built with Claude Code + Anthropic AI.

> **TerraStudio** makes Terraform accessible to everyone — from DevOps engineers managing cloud infrastructure to sysadmins provisioning on-prem VMs.
