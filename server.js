const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const { spawn, execSync } = require('child_process');
const fs = require('fs-extra');
const path = require('path');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

const PORT = process.env.PORT || 3000;
const PROJECTS_DIR = path.join(__dirname, 'projects');
fs.ensureDirSync(PROJECTS_DIR);

app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// ─── Utilities ────────────────────────────────────────────────────────────────

function sanitizeName(name) {
  return String(name).replace(/[^a-zA-Z0-9_\-. ]/g, '_').trim();
}

function getProjectPath(name) {
  return path.join(PROJECTS_DIR, sanitizeName(name));
}

function send(ws, data) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(data));
  }
}

// ─── Terraform Version Check ───────────────────────────────────────────────────

app.get('/api/status', (req, res) => {
  try {
    const out = execSync('terraform version -json', { timeout: 8000, encoding: 'utf8' });
    const parsed = JSON.parse(out);
    res.json({ installed: true, version: parsed.terraform_version, platform: parsed.platform });
  } catch (e) {
    // Try without -json flag (older terraform)
    try {
      const out2 = execSync('terraform version', { timeout: 8000, encoding: 'utf8' });
      const match = out2.match(/Terraform v([\d.]+)/);
      res.json({ installed: true, version: match ? match[1] : 'unknown' });
    } catch (e2) {
      res.json({ installed: false, error: 'Terraform not found in PATH' });
    }
  }
});

// ─── Projects ─────────────────────────────────────────────────────────────────

app.get('/api/projects', async (req, res) => {
  try {
    const entries = await fs.readdir(PROJECTS_DIR);
    const projects = [];
    for (const name of entries) {
      const p = path.join(PROJECTS_DIR, name);
      const stat = await fs.stat(p);
      if (!stat.isDirectory()) continue;
      const initialized = await fs.pathExists(path.join(p, '.terraform'));
      const hasState = await fs.pathExists(path.join(p, 'terraform.tfstate'));
      const files = await fs.readdir(p).then(f => f.filter(x => x.endsWith('.tf') || x.endsWith('.tfvars')));
      projects.push({ name, initialized, hasState, fileCount: files.length });
    }
    res.json(projects);
  } catch (e) {
    res.json([]);
  }
});

app.post('/api/projects', async (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: 'Project name required' });
  const projectPath = getProjectPath(name);
  if (await fs.pathExists(projectPath)) {
    return res.status(409).json({ error: 'Project already exists' });
  }
  await fs.ensureDir(projectPath);
  res.json({ name: sanitizeName(name), path: projectPath });
});

app.delete('/api/projects/:name', async (req, res) => {
  const projectPath = getProjectPath(req.params.name);
  await fs.remove(projectPath);
  res.json({ success: true });
});

// ─── Files ────────────────────────────────────────────────────────────────────

app.get('/api/projects/:name/files', async (req, res) => {
  const projectPath = getProjectPath(req.params.name);
  try {
    const entries = await fs.readdir(projectPath);
    const files = [];
    for (const filename of entries) {
      const fp = path.join(projectPath, filename);
      const stat = await fs.stat(fp);
      if (stat.isFile()) {
        files.push({
          name: filename,
          size: stat.size,
          modified: stat.mtime,
          isTerraform: filename.endsWith('.tf') || filename.endsWith('.tfvars') || filename.endsWith('.tf.json'),
          isState: filename.startsWith('terraform.tfstate'),
          isLock: filename === '.terraform.lock.hcl'
        });
      }
    }
    res.json(files.sort((a, b) => a.name.localeCompare(b.name)));
  } catch (e) {
    res.json([]);
  }
});

app.get('/api/projects/:name/files/:file', async (req, res) => {
  const filename = path.basename(req.params.file);
  const filePath = path.join(getProjectPath(req.params.name), filename);
  try {
    const content = await fs.readFile(filePath, 'utf8');
    res.json({ name: filename, content });
  } catch (e) {
    res.status(404).json({ error: 'File not found' });
  }
});

app.put('/api/projects/:name/files/:file', async (req, res) => {
  const filename = path.basename(req.params.file);
  const filePath = path.join(getProjectPath(req.params.name), filename);
  const { content } = req.body;
  if (content === undefined) return res.status(400).json({ error: 'Content required' });
  await fs.writeFile(filePath, content, 'utf8');
  res.json({ success: true, name: filename });
});

app.delete('/api/projects/:name/files/:file', async (req, res) => {
  const filename = path.basename(req.params.file);
  const filePath = path.join(getProjectPath(req.params.name), filename);
  await fs.remove(filePath);
  res.json({ success: true });
});

// ─── State ────────────────────────────────────────────────────────────────────

app.get('/api/projects/:name/state', async (req, res) => {
  const projectPath = getProjectPath(req.params.name);
  const statePath = path.join(projectPath, 'terraform.tfstate');
  try {
    const state = await fs.readJson(statePath);
    res.json(state);
  } catch (e) {
    res.json(null);
  }
});

app.get('/api/projects/:name/outputs', async (req, res) => {
  const projectPath = getProjectPath(req.params.name);
  const statePath = path.join(projectPath, 'terraform.tfstate');
  try {
    const state = await fs.readJson(statePath);
    res.json(state.outputs || {});
  } catch (e) {
    res.json({});
  }
});

// ─── Workspaces ───────────────────────────────────────────────────────────────

app.get('/api/projects/:name/workspaces', async (req, res) => {
  const projectPath = getProjectPath(req.params.name);
  let current = 'default';
  try {
    const envFile = path.join(projectPath, '.terraform', 'environment');
    if (await fs.pathExists(envFile)) {
      current = (await fs.readFile(envFile, 'utf8')).trim();
    }
  } catch (e) {}

  const workspaces = new Set(['default']);
  try {
    const stateD = path.join(projectPath, 'terraform.tfstate.d');
    if (await fs.pathExists(stateD)) {
      const dirs = await fs.readdir(stateD);
      for (const d of dirs) {
        const stat = await fs.stat(path.join(stateD, d));
        if (stat.isDirectory()) workspaces.add(d);
      }
    }
  } catch (e) {}

  res.json({ current, workspaces: [...workspaces] });
});

// ─── Templates ────────────────────────────────────────────────────────────────

let TEMPLATES = {};
try {
  TEMPLATES = require('./templates');
} catch (e) {
  console.warn('templates.js not found, templates disabled');
}

app.get('/api/templates', (req, res) => {
  const list = Object.entries(TEMPLATES).map(([id, t]) => ({
    id,
    name: t.name,
    provider: t.provider,
    description: t.description,
    category: t.category || 'resource',
    filename: t.filename
  }));
  res.json(list);
});

app.get('/api/templates/:id', (req, res) => {
  const t = TEMPLATES[req.params.id];
  if (!t) return res.status(404).json({ error: 'Template not found' });
  res.json(t);
});

// ─── WebSocket Command Runner ──────────────────────────────────────────────────

wss.on('connection', (ws) => {
  ws.clientId = Math.random().toString(36).slice(2, 9);
  ws.currentProcess = null;

  send(ws, { type: 'connected', id: ws.clientId });

  ws.on('message', async (raw) => {
    let msg;
    try { msg = JSON.parse(raw); } catch (e) { return; }

    // ── Run Terraform Command ──
    if (msg.type === 'run') {
      const { project, command, args = [], env = {}, autoApprove = false } = msg;

      if (!project || !command) {
        send(ws, { type: 'error', message: 'project and command required' });
        return;
      }

      const projectPath = getProjectPath(project);
      if (!(await fs.pathExists(projectPath))) {
        send(ws, { type: 'error', message: `Project "${project}" not found` });
        return;
      }

      // Build args
      let fullArgs = [command, ...args];

      // Auto-approve dangerous commands when requested
      if (autoApprove && (command === 'apply' || command === 'destroy')) {
        if (!fullArgs.includes('-auto-approve')) fullArgs.push('-auto-approve');
      }

      // Inject input=false for non-interactive commands that don't need stdin
      if (['init', 'validate', 'fmt'].includes(command)) {
        if (!fullArgs.includes('-input=false')) fullArgs.push('-input=false');
      }

      send(ws, {
        type: 'start',
        command: 'terraform ' + fullArgs.join(' '),
        project,
        timestamp: new Date().toISOString()
      });

      try {
        const mergedEnv = { ...process.env, ...env };
        // Ensure color output
        if (command !== 'fmt') mergedEnv.FORCE_COLOR = '1';

        const proc = spawn('terraform', fullArgs, {
          cwd: projectPath,
          env: mergedEnv,
          shell: process.platform === 'win32'
        });

        ws.currentProcess = proc;

        proc.stdout.on('data', (d) => send(ws, { type: 'output', stream: 'stdout', data: d.toString() }));
        proc.stderr.on('data', (d) => send(ws, { type: 'output', stream: 'stderr', data: d.toString() }));

        proc.on('close', (code) => {
          ws.currentProcess = null;
          send(ws, { type: 'done', code, success: code === 0 });
        });

        proc.on('error', (err) => {
          ws.currentProcess = null;
          send(ws, { type: 'error', message: err.message });
        });

      } catch (e) {
        send(ws, { type: 'error', message: e.message });
      }
    }

    // ── Stop Running Process ──
    if (msg.type === 'stop') {
      if (ws.currentProcess) {
        ws.currentProcess.kill('SIGTERM');
        ws.currentProcess = null;
        send(ws, { type: 'stopped' });
      }
    }

    // ── Workspace Switch ──
    if (msg.type === 'workspace') {
      const { project, workspace, create } = msg;
      const projectPath = getProjectPath(project);
      const subCmd = create ? 'new' : 'select';

      send(ws, { type: 'start', command: `terraform workspace ${subCmd} ${workspace}`, project });

      const proc = spawn('terraform', ['workspace', subCmd, workspace], {
        cwd: projectPath,
        env: { ...process.env },
        shell: process.platform === 'win32'
      });

      ws.currentProcess = proc;
      proc.stdout.on('data', (d) => send(ws, { type: 'output', stream: 'stdout', data: d.toString() }));
      proc.stderr.on('data', (d) => send(ws, { type: 'output', stream: 'stderr', data: d.toString() }));
      proc.on('close', (code) => {
        ws.currentProcess = null;
        send(ws, { type: 'done', code, success: code === 0 });
      });
    }
  });

  ws.on('close', () => {
    if (ws.currentProcess) {
      ws.currentProcess.kill('SIGTERM');
    }
  });
});

// ─── Start Server ─────────────────────────────────────────────────────────────

server.listen(PORT, () => {
  console.log('');
  console.log('  ████████╗███████╗██████╗ ██████╗  █████╗ ');
  console.log('  ╚══██╔══╝██╔════╝██╔══██╗██╔══██╗██╔══██╗');
  console.log('     ██║   █████╗  ██████╔╝██████╔╝███████║');
  console.log('     ██║   ██╔══╝  ██╔══██╗██╔══██╗██╔══██║');
  console.log('     ██║   ███████╗██║  ██║██║  ██║██║  ██║');
  console.log('     ╚═╝   ╚══════╝╚═╝  ╚═╝╚═╝  ╚═╝╚═╝  ╚═╝ Studio');
  console.log('');
  console.log(`  Server running → http://localhost:${PORT}`);
  console.log(`  Projects dir   → ${PROJECTS_DIR}`);
  console.log('');
});
