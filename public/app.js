/* ═══════════════════════════════════════════════════════════
   TerraStudio – Frontend Application
   ═══════════════════════════════════════════════════════════ */

'use strict';

// ── State ──────────────────────────────────────────────────────────────────────
const App = {
  project: null,
  workspace: 'default',
  openFile: null,
  editor: null,
  ws: null,
  wsReady: false,
  isRunning: false,
  pendingCommand: null,
  envVars: {},
  templates: [],
  projects: [],
  dirty: false,
  autoScroll: true
};

// ── DOM shortcuts ──────────────────────────────────────────────────────────────
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

// ══════════════════════════════════════════════════════════
//  INIT
// ══════════════════════════════════════════════════════════

document.addEventListener('DOMContentLoaded', async () => {
  initEditor();
  initWebSocket();
  initEventListeners();
  createToastContainer();
  await checkTerraformStatus();
  await loadProjects();
  await loadTemplates();
});

// ── CodeMirror Editor ─────────────────────────────────────────────────────────

function initEditor() {
  // Define HCL-like mode (based on ruby with HCL keywords)
  CodeMirror.defineMode('hcl', () => {
    const keywords = /^(terraform|resource|data|variable|output|module|provider|locals|lifecycle|provisioner|backend|required_providers)\b/;
    const builtins = /^(var|local|module|path|terraform|self|each|count)\b/;
    const booleans = /^(true|false|null)\b/;
    const types = /^(string|number|bool|list|map|set|object|tuple|any)\b/;

    return {
      startState: () => ({ inString: false, inHeredoc: false, heredocEnd: null }),
      token(stream, state) {
        // Heredoc
        if (state.inHeredoc) {
          const line = stream.string;
          if (line.trim() === state.heredocEnd) {
            state.inHeredoc = false;
            state.heredocEnd = null;
            stream.skipToEnd();
            return 'string';
          }
          stream.skipToEnd();
          return 'string';
        }

        // String
        if (state.inString) {
          while (!stream.eol()) {
            const ch = stream.next();
            if (ch === '\\') { stream.next(); continue; }
            if (ch === '"') { state.inString = false; break; }
            if (ch === '$' && stream.peek() === '{') return 'string';
          }
          return 'string';
        }

        if (stream.eatSpace()) return null;

        // Comments
        if (stream.match('//') || stream.match('#')) {
          stream.skipToEnd();
          return 'comment';
        }
        if (stream.match('/*')) {
          while (!stream.eol()) {
            if (stream.match('*/')) break;
            stream.next();
          }
          return 'comment';
        }

        // Heredoc start
        if (stream.match(/^<<[-~]?(\w+)/)) {
          state.inHeredoc = true;
          state.heredocEnd = stream.string.match(/^<<[-~]?(\w+)/)[1];
          return 'string';
        }

        // Strings
        if (stream.eat('"')) {
          state.inString = true;
          return 'string';
        }

        // Numbers
        if (stream.match(/^-?\d+(\.\d+)?/)) return 'number';

        // Keywords
        if (stream.match(keywords)) return 'keyword';
        if (stream.match(builtins)) return 'builtin';
        if (stream.match(booleans)) return 'atom';
        if (stream.match(types)) return 'type';

        // Attribute names (before =)
        if (stream.match(/^[a-zA-Z_][a-zA-Z0-9_-]*\s*(?==)/)) return 'property';

        // Identifiers
        if (stream.match(/^[a-zA-Z_][a-zA-Z0-9_-]*/)) return 'variable';

        // Brackets
        if (stream.match(/^[{}[\]()]/)) return 'bracket';

        // Operators
        if (stream.match(/^[=<>!&|+\-*/%]/)) return 'operator';

        stream.next();
        return null;
      }
    };
  });

  App.editor = CodeMirror.fromTextArea($('#codeEditor'), {
    mode: 'hcl',
    theme: 'default',
    lineNumbers: true,
    matchBrackets: true,
    autoCloseBrackets: true,
    foldGutter: true,
    gutters: ['CodeMirror-linenumbers', 'CodeMirror-foldgutter'],
    indentUnit: 2,
    tabSize: 2,
    indentWithTabs: false,
    lineWrapping: false,
    extraKeys: {
      'Ctrl-S': () => saveFile(),
      'Cmd-S':  () => saveFile(),
      'Ctrl-/': 'toggleComment',
    }
  });

  App.editor.on('change', () => {
    if (!App.dirty) {
      App.dirty = true;
      updateFileBadge();
    }
  });
}

// ── WebSocket ─────────────────────────────────────────────────────────────────

function initWebSocket() {
  const protocol = location.protocol === 'https:' ? 'wss' : 'ws';
  const ws = new WebSocket(`${protocol}://${location.host}`);

  ws.onopen = () => {
    App.ws = ws;
    App.wsReady = true;
  };

  ws.onclose = () => {
    App.wsReady = false;
    App.ws = null;
    setTimeout(initWebSocket, 3000);
  };

  ws.onmessage = (evt) => {
    const msg = JSON.parse(evt.data);
    handleWSMessage(msg);
  };

  ws.onerror = () => {
    App.wsReady = false;
  };
}

function handleWSMessage(msg) {
  switch (msg.type) {
    case 'connected':
      break;

    case 'start':
      setRunning(true);
      appendTerminalCmd(msg.command);
      break;

    case 'output':
      appendTerminalOutput(msg.data);
      break;

    case 'done':
      setRunning(false);
      appendTerminalDone(msg.code);
      $('#statusLastCmd').textContent = msg.code === 0 ? '✓ Success' : '✗ Failed';
      $('#statusLastCmd').className = `status-value ${msg.code === 0 ? 'ok' : 'error'}`;
      // Refresh state and outputs after apply/destroy
      if (App.project) {
        loadState();
        loadOutputs();
        loadProjectFiles(App.project);
      }
      break;

    case 'stopped':
      setRunning(false);
      appendTerminalLine('Command stopped.', 'ansi-yellow');
      break;

    case 'error':
      setRunning(false);
      appendTerminalLine(`Error: ${msg.message}`, 'ansi-red');
      break;
  }
}

function sendWS(data) {
  if (App.ws && App.wsReady) {
    App.ws.send(JSON.stringify(data));
    return true;
  }
  toast('WebSocket not connected – please wait', 'error');
  return false;
}

// ── Event Listeners ────────────────────────────────────────────────────────────

function initEventListeners() {
  // Project selector
  $('#projectSelect').addEventListener('change', async (e) => {
    const name = e.target.value;
    if (!name) { clearProject(); return; }
    await selectProject(name);
  });

  $('#btnNewProject').addEventListener('click', () => openModal('modalNewProject'));
  $('#btnDeleteProject').addEventListener('click', deleteProject);

  $('#btnCreateProject').addEventListener('click', createProject);
  $('#newProjectName').addEventListener('keydown', e => e.key === 'Enter' && createProject());

  // Workspace
  $('#workspaceSelect').addEventListener('change', async (e) => {
    const ws = e.target.value;
    if (ws === '__new__') { openModal('modalNewWorkspace'); return; }
    await switchWorkspace(ws);
  });

  $('#btnNewWorkspace').addEventListener('click', () => openModal('modalNewWorkspace'));
  $('#btnCreateWorkspace').addEventListener('click', createWorkspace);
  $('#newWorkspaceName').addEventListener('keydown', e => e.key === 'Enter' && createWorkspace());

  // Quick workspace name buttons
  $$('[data-wsname]').forEach(btn => {
    btn.addEventListener('click', () => {
      $('#newWorkspaceName').value = btn.dataset.wsname;
    });
  });

  // Files
  $('#btnNewFile').addEventListener('click', () => openModal('modalNewFile'));
  $('#btnCreateFile').addEventListener('click', createFile);
  $('#newFileName').addEventListener('keydown', e => e.key === 'Enter' && createFile());
  $('#btnRefreshFiles').addEventListener('click', () => App.project && loadProjectFiles(App.project));

  // Quick file name buttons
  $$('[data-filename]').forEach(btn => {
    btn.addEventListener('click', () => {
      $('#newFileName').value = btn.dataset.filename;
    });
  });

  // Save file
  $('#btnSaveFile').addEventListener('click', saveFile);
  $('#btnSaveVars').addEventListener('click', saveVarsFile);

  // Tabs
  $$('.editor-tab').forEach(tab => {
    tab.addEventListener('click', () => switchTab(tab.dataset.tab));
  });

  // State/Outputs refresh
  $('#btnRefreshState').addEventListener('click', loadState);
  $('#btnRefreshOutputs').addEventListener('click', loadOutputs);

  // Commands
  $$('.cmd-btn').forEach(btn => {
    btn.addEventListener('click', () => handleCmdBtn(btn));
  });

  // Custom command
  $('#btnRunCustom').addEventListener('click', runCustomCommand);
  $('#customCmdInput').addEventListener('keydown', e => e.key === 'Enter' && runCustomCommand());

  // Stop
  $('#btnStopCommand').addEventListener('click', stopCommand);

  // Terminal
  $('#btnClearTerminal').addEventListener('click', clearTerminal);
  $('#btnToggleTerminal').addEventListener('click', toggleTerminal);

  // Confirm modal
  $('#btnConfirmRun').addEventListener('click', executeConfirmedCommand);

  // Template filters
  $$('.provider-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      $$('.provider-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderTemplates(btn.dataset.provider);
    });
  });

  // Env vars
  $('#btnEnvVars').addEventListener('click', openEnvVarsModal);
  $('#btnAddEnvVar').addEventListener('click', addEnvVarRow);
  $('#btnSaveEnvVars').addEventListener('click', saveEnvVars);
  $$('[data-preset]').forEach(btn => {
    btn.addEventListener('click', () => loadEnvPreset(btn.dataset.preset));
  });

  // Help
  $('#btnHelp').addEventListener('click', () => openModal('modalHelp'));

  // Template insert
  $('#btnInsertTemplate').addEventListener('click', insertTemplate);
  $('#templateTargetFile').addEventListener('change', e => {
    $('#templateNewFileName').style.display = e.target.value === '__new__' ? 'block' : 'none';
  });

  // Modal close buttons
  $$('.modal-close, [data-modal]').forEach(btn => {
    btn.addEventListener('click', () => closeModal(btn.dataset.modal));
  });
  $$('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', e => {
      if (e.target === overlay) closeModal(overlay.id);
    });
  });

  // Resize editor on window resize
  window.addEventListener('resize', () => resizeEditor());

  // Keyboard shortcuts
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
      e.preventDefault();
      saveFile();
    }
    if (e.key === 'Escape') {
      const open = $$('.modal-overlay.open');
      if (open.length) closeModal(open[open.length - 1].id);
    }
  });
}

// ══════════════════════════════════════════════════════════
//  TERRAFORM STATUS
// ══════════════════════════════════════════════════════════

async function checkTerraformStatus() {
  try {
    const data = await api('/api/status');
    const el = $('#tfStatus');
    if (data.installed) {
      el.className = 'tf-status tf-status--ok';
      $('#tfStatusText').textContent = `Terraform v${data.version}`;
    } else {
      el.className = 'tf-status tf-status--error';
      $('#tfStatusText').textContent = 'Terraform not found';
    }
  } catch (e) {
    $('#tfStatus').className = 'tf-status tf-status--error';
    $('#tfStatusText').textContent = 'Cannot connect';
  }
}

// ══════════════════════════════════════════════════════════
//  PROJECTS
// ══════════════════════════════════════════════════════════

async function loadProjects() {
  const projects = await api('/api/projects');
  App.projects = projects;
  const sel = $('#projectSelect');
  const current = sel.value;
  sel.innerHTML = '<option value="">— select project —</option>';
  projects.forEach(p => {
    const opt = document.createElement('option');
    opt.value = p.name;
    opt.textContent = p.name + (p.initialized ? ' ✓' : '');
    sel.appendChild(opt);
  });
  if (current && projects.find(p => p.name === current)) {
    sel.value = current;
  }
}

async function createProject() {
  const name = $('#newProjectName').value.trim();
  if (!name) { toast('Enter a project name', 'error'); return; }
  try {
    await api('/api/projects', 'POST', { name });
    closeModal('modalNewProject');
    $('#newProjectName').value = '';
    toast(`Project "${name}" created`, 'success');
    await loadProjects();
    $('#projectSelect').value = name;
    await selectProject(name);
  } catch (e) {
    toast(e.message || 'Failed to create project', 'error');
  }
}

async function deleteProject() {
  if (!App.project) { toast('No project selected', 'error'); return; }
  if (!confirm(`Delete project "${App.project}" and ALL its files? This cannot be undone.`)) return;
  await api(`/api/projects/${encodeURIComponent(App.project)}`, 'DELETE');
  toast(`Project "${App.project}" deleted`, 'info');
  clearProject();
  await loadProjects();
}

async function selectProject(name) {
  App.project = name;
  App.openFile = null;
  App.dirty = false;

  $('#statusProject').textContent = name;
  $('#statusProject').className = 'status-value';

  await loadProjectFiles(name);
  await loadWorkspaces(name);
  await loadState();
  await loadOutputs();
  await loadVarsFile();
  updateStatusPanel();
}

function clearProject() {
  App.project = null;
  App.openFile = null;
  App.dirty = false;
  $('#fileList').innerHTML = '<div class="empty-state">Select a project to view files</div>';
  $('#workspaceSelect').innerHTML = '<option value="default">default</option>';
  $('#statusProject').textContent = '—';
  $('#statusInit').textContent = '—';
  $('#statusState').textContent = '—';
  $('#stateView').innerHTML = '<div class="empty-state">No state file found.</div>';
  $('#outputsView').innerHTML = '<div class="empty-state">No outputs found.</div>';
  showEditorPlaceholder(true);
}

// ══════════════════════════════════════════════════════════
//  FILES
// ══════════════════════════════════════════════════════════

async function loadProjectFiles(projectName) {
  const files = await api(`/api/projects/${encodeURIComponent(projectName)}/files`);
  renderFileList(files);
  updateStatusPanel(files);
  // Update template target dropdown
  updateTemplateTargetOptions(files);
}

function renderFileList(files) {
  const list = $('#fileList');
  if (!files.length) {
    list.innerHTML = '<div class="empty-state">No files yet. Create a file or use a template.</div>';
    return;
  }
  list.innerHTML = '';
  files.forEach(f => {
    const div = document.createElement('div');
    div.className = 'file-item' + (f.name === App.openFile ? ' active' : '');
    div.dataset.name = f.name;

    const iconClass = f.isState ? 'state' : f.isLock ? 'lock' : f.isTerraform ? (f.name.endsWith('.tfvars') ? 'tfvars' : 'tf') : '';
    const icon = f.isState ? '📦' : f.isLock ? '🔒' : f.isTerraform ? '📄' : '📁';

    div.innerHTML = `
      <span class="file-icon ${iconClass}">${icon}</span>
      <span class="file-name">${f.name}</span>
      <div class="file-actions">
        <button class="btn btn-icon btn-sm" data-action="delete" data-name="${f.name}" title="Delete">
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>
        </button>
      </div>
    `;

    div.addEventListener('click', (e) => {
      if (e.target.closest('[data-action="delete"]')) {
        deleteFile(f.name);
      } else {
        openFile(f.name);
      }
    });

    list.appendChild(div);
  });
}

function updateTemplateTargetOptions(files) {
  const sel = $('#templateTargetFile');
  const tfFiles = (files || []).filter(f => f.isTerraform);
  sel.innerHTML = '<option value="__new__">Create new file</option>';
  tfFiles.forEach(f => {
    const opt = document.createElement('option');
    opt.value = f.name;
    opt.textContent = f.name;
    sel.appendChild(opt);
  });
}

async function createFile() {
  const name = $('#newFileName').value.trim();
  if (!name) { toast('Enter a file name', 'error'); return; }
  if (!App.project) { toast('Select a project first', 'error'); return; }
  try {
    await api(`/api/projects/${encodeURIComponent(App.project)}/files/${encodeURIComponent(name)}`, 'PUT', {
      content: getDefaultContent(name)
    });
    closeModal('modalNewFile');
    $('#newFileName').value = '';
    toast(`File "${name}" created`, 'success');
    await loadProjectFiles(App.project);
    await openFile(name);
  } catch (e) {
    toast('Failed to create file', 'error');
  }
}

function getDefaultContent(name) {
  if (name === 'main.tf') return '# Main Terraform configuration\n\n';
  if (name === 'variables.tf') return '# Input variables\n\n';
  if (name === 'outputs.tf') return '# Output values\n\n';
  if (name === 'versions.tf') return 'terraform {\n  required_version = ">= 1.5.0"\n\n  required_providers {\n    # Add providers here\n  }\n}\n';
  if (name === 'backend.tf') return '# Backend configuration\nterraform {\n  # backend "s3" {\n  #   bucket = "my-state-bucket"\n  #   key    = "terraform.tfstate"\n  #   region = "us-east-1"\n  # }\n}\n';
  if (name === 'terraform.tfvars') return '# Variable values\n# key = "value"\n';
  return '';
}

async function openFile(name) {
  if (!App.project) return;
  if (App.dirty) {
    if (!confirm(`Discard unsaved changes to "${App.openFile}"?`)) return;
  }
  try {
    const { content } = await api(`/api/projects/${encodeURIComponent(App.project)}/files/${encodeURIComponent(name)}`);
    App.openFile = name;
    App.dirty = false;

    showEditorPlaceholder(false);
    switchTab('editor');
    App.editor.setValue(content);
    App.editor.clearHistory();

    // Mark active file
    $$('.file-item').forEach(el => el.classList.toggle('active', el.dataset.name === name));
    updateFileBadge();
    $('#btnSaveFile').style.display = 'inline-flex';
  } catch (e) {
    toast(`Failed to open ${name}`, 'error');
  }
}

async function saveFile() {
  if (!App.project || !App.openFile) return;
  const content = App.editor.getValue();
  try {
    await api(`/api/projects/${encodeURIComponent(App.project)}/files/${encodeURIComponent(App.openFile)}`, 'PUT', { content });
    App.dirty = false;
    updateFileBadge();
    toast(`Saved ${App.openFile}`, 'success');
  } catch (e) {
    toast('Failed to save file', 'error');
  }
}

async function deleteFile(name) {
  if (!confirm(`Delete "${name}"?`)) return;
  await api(`/api/projects/${encodeURIComponent(App.project)}/files/${encodeURIComponent(name)}`, 'DELETE');
  if (App.openFile === name) {
    App.openFile = null;
    App.dirty = false;
    showEditorPlaceholder(true);
    $('#btnSaveFile').style.display = 'none';
    $('#currentFileName').textContent = 'No file open';
  }
  toast(`Deleted ${name}`, 'info');
  await loadProjectFiles(App.project);
}

async function saveVarsFile() {
  if (!App.project) { toast('Select a project first', 'error'); return; }
  const content = $('#varsEditor').value;
  await api(`/api/projects/${encodeURIComponent(App.project)}/files/terraform.tfvars`, 'PUT', { content });
  toast('terraform.tfvars saved', 'success');
  await loadProjectFiles(App.project);
}

async function loadVarsFile() {
  if (!App.project) return;
  try {
    const { content } = await api(`/api/projects/${encodeURIComponent(App.project)}/files/terraform.tfvars`);
    $('#varsEditor').value = content;
  } catch (e) {
    $('#varsEditor').value = '';
  }
}

// ══════════════════════════════════════════════════════════
//  WORKSPACES
// ══════════════════════════════════════════════════════════

async function loadWorkspaces(projectName) {
  const data = await api(`/api/projects/${encodeURIComponent(projectName)}/workspaces`);
  App.workspace = data.current;
  const sel = $('#workspaceSelect');
  sel.innerHTML = '';
  data.workspaces.forEach(ws => {
    const opt = document.createElement('option');
    opt.value = ws;
    opt.textContent = ws;
    if (ws === data.current) opt.selected = true;
    sel.appendChild(opt);
  });
  const addOpt = document.createElement('option');
  addOpt.value = '__new__';
  addOpt.textContent = '+ New Workspace';
  sel.appendChild(addOpt);
  $('#statusWorkspace').textContent = data.current;
}

async function switchWorkspace(name) {
  if (!App.project) return;
  App.workspace = name;
  $('#statusWorkspace').textContent = name;
  sendWS({ type: 'workspace', project: App.project, workspace: name, create: false });
  expandTerminal();
}

async function createWorkspace() {
  const name = $('#newWorkspaceName').value.trim();
  if (!name) { toast('Enter workspace name', 'error'); return; }
  if (!App.project) { toast('Select a project first', 'error'); return; }
  closeModal('modalNewWorkspace');
  $('#newWorkspaceName').value = '';
  sendWS({ type: 'workspace', project: App.project, workspace: name, create: true });
  expandTerminal();
  App.workspace = name;
  setTimeout(() => loadWorkspaces(App.project), 2000);
}

// ══════════════════════════════════════════════════════════
//  STATE & OUTPUTS
// ══════════════════════════════════════════════════════════

async function loadState() {
  if (!App.project) return;
  const state = await api(`/api/projects/${encodeURIComponent(App.project)}/state`);
  renderState(state);
}

function renderState(state) {
  const view = $('#stateView');
  if (!state || !state.resources || !state.resources.length) {
    view.innerHTML = '<div class="empty-state">No resources in state. Run <code>terraform apply</code> to create resources.</div>';
    return;
  }

  let html = `<div class="state-tree">`;
  html += `<div style="font-size:11px;color:var(--text-muted);padding:4px 0 10px;">
    Terraform v${state.terraform_version || 'unknown'} · ${state.resources.length} resource(s) ·
    Serial: ${state.serial || 0}
  </div>`;

  state.resources.forEach(res => {
    const instances = res.instances || [];
    instances.forEach(inst => {
      const attrs = inst.attributes || {};
      const id = attrs.id || res.name;
      html += `
        <div class="state-resource">
          <div class="state-resource-header" onclick="this.nextElementSibling.classList.toggle('expanded')">
            <span class="state-resource-type">${res.type}</span>
            <span class="state-resource-name">${res.name}</span>
            <span style="margin-left:auto;font-size:11px;color:var(--text-muted)">${id}</span>
          </div>
          <div class="state-resource-body">
            ${Object.entries(attrs)
              .filter(([k, v]) => v !== null && v !== '' && !Array.isArray(v) || (Array.isArray(v) && v.length))
              .slice(0, 20)
              .map(([k, v]) => `
                <div class="state-attr">
                  <span class="state-attr-key">${k}</span>
                  <span class="state-attr-value">${typeof v === 'object' ? JSON.stringify(v) : String(v)}</span>
                </div>
              `).join('')}
          </div>
        </div>
      `;
    });
  });
  html += '</div>';
  view.innerHTML = html;

  updateStatusPanel();
}

async function loadOutputs() {
  if (!App.project) return;
  const outputs = await api(`/api/projects/${encodeURIComponent(App.project)}/outputs`);
  renderOutputs(outputs);
}

function renderOutputs(outputs) {
  const view = $('#outputsView');
  const entries = Object.entries(outputs || {});
  if (!entries.length) {
    view.innerHTML = '<div class="empty-state">No outputs in state.</div>';
    return;
  }
  let html = '<div class="outputs-grid">';
  entries.forEach(([name, val]) => {
    const sensitive = val.sensitive;
    const value = sensitive ? '(sensitive)' : JSON.stringify(val.value, null, 2);
    html += `
      <div class="output-card">
        <div>
          <div class="output-name">${name}</div>
          ${val.description ? `<div style="font-size:11px;color:var(--text-muted)">${val.description}</div>` : ''}
          <div class="output-value ${sensitive ? 'output-sensitive' : ''}">${value}</div>
        </div>
        ${!sensitive ? `<button class="btn btn-sm output-copy" onclick="copyText('${encodeURIComponent(String(val.value))}')">Copy</button>` : ''}
      </div>
    `;
  });
  html += '</div>';
  view.innerHTML = html;
}

function copyText(encoded) {
  navigator.clipboard.writeText(decodeURIComponent(encoded)).then(() => toast('Copied!', 'success'));
}

// ══════════════════════════════════════════════════════════
//  COMMANDS
// ══════════════════════════════════════════════════════════

function handleCmdBtn(btn) {
  if (!App.project) { toast('Select a project first', 'error'); return; }
  if (App.isRunning) { toast('A command is already running', 'error'); return; }

  const cmd = btn.dataset.cmd;
  const base = btn.dataset.base;
  const needConfirm = btn.dataset.confirm === 'true';

  const parts = cmd.split(' ');
  const mainCmd = parts[0];
  const extraArgs = parts.slice(1);

  if (needConfirm) {
    showConfirmModal(mainCmd, extraArgs);
  } else {
    runTerraform(mainCmd, extraArgs);
  }
}

function showConfirmModal(command, extraArgs = []) {
  const isDestroy = command === 'destroy';
  $('#confirmTitle').textContent = isDestroy ? '⚠ Confirm Destroy' : 'Confirm Apply';
  $('#confirmMessage').textContent = isDestroy
    ? `This will DESTROY all infrastructure managed by this project in workspace "${App.workspace}". This action cannot be undone!`
    : `This will apply changes to your infrastructure in workspace "${App.workspace}". Review the plan output before proceeding.`;
  App.pendingCommand = { command, extraArgs };
  $('#confirmAutoApprove').checked = true;
  openModal('modalConfirm');
}

function executeConfirmedCommand() {
  closeModal('modalConfirm');
  if (!App.pendingCommand) return;
  const { command, extraArgs } = App.pendingCommand;
  const autoApprove = $('#confirmAutoApprove').checked;
  runTerraform(command, extraArgs, autoApprove);
  App.pendingCommand = null;
}

function runCustomCommand() {
  if (!App.project) { toast('Select a project first', 'error'); return; }
  if (App.isRunning) { toast('A command is already running', 'error'); return; }
  const input = $('#customCmdInput').value.trim();
  if (!input) return;
  const parts = input.split(/\s+/);
  runTerraform(parts[0], parts.slice(1));
}

function runTerraform(command, args = [], autoApprove = false) {
  if (!App.project) return;
  expandTerminal();
  sendWS({
    type: 'run',
    project: App.project,
    command,
    args,
    env: App.envVars,
    autoApprove
  });
}

function stopCommand() {
  sendWS({ type: 'stop' });
}

function setRunning(running) {
  App.isRunning = running;
  $$('.cmd-btn').forEach(b => b.disabled = running);
  $('#btnRunCustom').disabled = running;
  $('#btnStopCommand').style.display = running ? 'inline-flex' : 'none';

  const status = $('#terminalStatus');
  if (running) {
    status.className = 'terminal-status running';
    status.innerHTML = `<span class="running-indicator"><span></span><span></span><span></span></span> Running...`;
  } else {
    status.className = 'terminal-status';
    status.textContent = '';
  }
}

// ══════════════════════════════════════════════════════════
//  TERMINAL
// ══════════════════════════════════════════════════════════

function appendTerminalCmd(cmd) {
  const out = $('#terminalOutput');
  const sep = document.createElement('div');
  sep.className = 'terminal-separator';
  out.appendChild(sep);

  const line = document.createElement('div');
  line.className = 'terminal-cmd-line';
  line.textContent = cmd;
  out.appendChild(line);
  scrollTerminal();
}

function appendTerminalOutput(text) {
  const out = $('#terminalOutput');
  const span = document.createElement('span');
  span.innerHTML = ansiToHtml(text);
  out.appendChild(span);
  scrollTerminal();
}

function appendTerminalDone(code) {
  const out = $('#terminalOutput');
  const line = document.createElement('div');
  line.style.marginTop = '8px';
  if (code === 0) {
    line.className = 'terminal-success';
    line.textContent = '✓ Command completed successfully (exit code 0)';
  } else {
    line.className = 'terminal-error';
    line.textContent = `✗ Command failed (exit code ${code})`;
  }
  out.appendChild(line);
  scrollTerminal();
}

function appendTerminalLine(text, cssClass) {
  const out = $('#terminalOutput');
  const line = document.createElement('div');
  line.className = cssClass || '';
  line.textContent = text;
  out.appendChild(line);
  scrollTerminal();
}

function scrollTerminal() {
  if (App.autoScroll) {
    const out = $('#terminalOutput');
    out.scrollTop = out.scrollHeight;
  }
}

function clearTerminal() {
  $('#terminalOutput').innerHTML = '<div class="terminal-welcome"><span class="ansi-gray">Terminal cleared.</span></div>';
}

function toggleTerminal() {
  const panel = $('#terminalPanel');
  panel.classList.toggle('collapsed');
}

function expandTerminal() {
  $('#terminalPanel').classList.remove('collapsed');
}

// ANSI to HTML converter
function ansiToHtml(text) {
  const map = {
    '0':  '</span>',
    '1':  '<span class="ansi-bold">',
    '2':  '<span class="ansi-dim">',
    '30': '<span class="ansi-black">',
    '31': '<span class="ansi-red">',
    '32': '<span class="ansi-green">',
    '33': '<span class="ansi-yellow">',
    '34': '<span class="ansi-blue">',
    '35': '<span class="ansi-magenta">',
    '36': '<span class="ansi-cyan">',
    '37': '<span class="ansi-white">',
    '90': '<span class="ansi-gray">',
    '91': '<span class="ansi-red">',
    '92': '<span class="ansi-green">',
    '93': '<span class="ansi-yellow">',
    '94': '<span class="ansi-blue">',
    '95': '<span class="ansi-magenta">',
    '96': '<span class="ansi-cyan">',
    '97': '<span class="ansi-white">',
  };

  // Escape HTML first
  let html = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  // Replace ANSI codes
  html = html.replace(/\x1b\[([0-9;]*)m/g, (_, codes) => {
    if (!codes || codes === '0') return '</span>';
    return codes.split(';').map(c => map[c] || '').join('');
  });

  // Remove other escape sequences
  html = html.replace(/\x1b\[[0-9;]*[A-Za-z]/g, '');
  html = html.replace(/\x1b\]/g, '');

  return html;
}

// ══════════════════════════════════════════════════════════
//  TEMPLATES
// ══════════════════════════════════════════════════════════

async function loadTemplates() {
  App.templates = await api('/api/templates');
  renderTemplates('all');
}

function renderTemplates(provider) {
  const list = $('#templateList');
  const filtered = provider === 'all' ? App.templates : App.templates.filter(t => t.provider === provider);

  if (!filtered.length) {
    list.innerHTML = '<div class="empty-state">No templates</div>';
    return;
  }

  // Group by category
  const groups = {};
  filtered.forEach(t => {
    const cat = t.category || 'other';
    if (!groups[cat]) groups[cat] = [];
    groups[cat].push(t);
  });

  const catOrder = ['provider', 'compute', 'storage', 'database', 'kubernetes', 'backend', 'utility', 'other'];
  const catLabels = {
    provider: 'Providers', compute: 'Compute', storage: 'Storage',
    database: 'Databases', kubernetes: 'Kubernetes', backend: 'Backends',
    utility: 'Utilities', other: 'Other'
  };

  let html = '';
  catOrder.forEach(cat => {
    if (!groups[cat]) return;
    html += `<div class="template-category-label">${catLabels[cat] || cat}</div>`;
    groups[cat].forEach(t => {
      const providerColors = {
        aws: '#f90', azure: '#0078d4', gcp: '#4285f4',
        vsphere: '#5ba4cf', proxmox: '#e6622c', openstack: '#ed1944', all: '#7B42BC'
      };
      const color = providerColors[t.provider] || '#7B42BC';
      html += `
        <div class="template-item" data-id="${t.id}" title="${t.description}">
          <div style="display:flex;align-items:center;gap:6px;">
            <span style="font-size:9px;font-weight:700;color:${color};text-transform:uppercase;width:20px;text-align:center;">${t.provider.slice(0,2).toUpperCase()}</span>
            <span class="template-item-name">${t.name}</span>
          </div>
          <div class="template-item-desc" style="padding-left:26px;">${t.description}</div>
        </div>
      `;
    });
  });

  list.innerHTML = html;

  $$('.template-item', list).forEach(el => {
    el.addEventListener('click', () => openTemplateModal(el.dataset.id));
  });
}

async function openTemplateModal(id) {
  const template = App.templates.find(t => t.id === id);
  if (!template) return;

  $('#templateModalTitle').textContent = template.name;
  $('#templateModalDesc').textContent = template.description;

  // Set suggested filename
  const sel = $('#templateTargetFile');
  const hasFile = [...sel.options].some(o => o.value === template.filename);
  if (hasFile) {
    sel.value = template.filename;
    $('#templateNewFileName').style.display = 'none';
  } else {
    sel.value = '__new__';
    $('#templateNewFileName').value = template.filename;
    $('#templateNewFileName').style.display = 'block';
  }

  App.pendingCommand = { templateId: id };
  openModal('modalTemplate');
}

async function insertTemplate() {
  if (!App.pendingCommand || !App.pendingCommand.templateId) return;
  if (!App.project) { toast('Select a project first', 'error'); return; }

  const id = App.pendingCommand.templateId;
  const data = await api(`/api/templates/${id}`);

  let targetFile = $('#templateTargetFile').value;
  if (targetFile === '__new__') {
    targetFile = $('#templateNewFileName').value.trim() || data.filename;
  }

  try {
    // Read existing content, append template
    let existing = '';
    try {
      const f = await api(`/api/projects/${encodeURIComponent(App.project)}/files/${encodeURIComponent(targetFile)}`);
      existing = f.content;
    } catch (e) {}

    const newContent = existing ? existing + '\n\n' + data.content : data.content;
    await api(`/api/projects/${encodeURIComponent(App.project)}/files/${encodeURIComponent(targetFile)}`, 'PUT', { content: newContent });

    closeModal('modalTemplate');
    App.pendingCommand = null;
    await loadProjectFiles(App.project);
    await openFile(targetFile);
    toast(`Template inserted into ${targetFile}`, 'success');
  } catch (e) {
    toast('Failed to insert template', 'error');
  }
}

// ══════════════════════════════════════════════════════════
//  ENVIRONMENT VARIABLES
// ══════════════════════════════════════════════════════════

function openEnvVarsModal() {
  renderEnvVarsList();
  openModal('modalEnvVars');
}

function renderEnvVarsList() {
  const list = $('#envVarsList');
  list.innerHTML = '';
  const entries = Object.entries(App.envVars);
  if (!entries.length) {
    addEnvVarRow();
    return;
  }
  entries.forEach(([k, v]) => addEnvVarRow(k, v));
}

function addEnvVarRow(key = '', value = '') {
  const list = $('#envVarsList');
  const row = document.createElement('div');
  row.className = 'env-var-row';
  row.innerHTML = `
    <input type="text" placeholder="VARIABLE_NAME" value="${escHtml(key)}" class="env-key" />
    <input type="text" placeholder="value" value="${escHtml(value)}" class="env-val" />
    <button class="btn btn-icon btn-sm btn-danger" onclick="this.closest('.env-var-row').remove()">
      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
    </button>
  `;
  list.appendChild(row);
}

function loadEnvPreset(preset) {
  const presets = {
    aws: [
      ['AWS_ACCESS_KEY_ID', ''],
      ['AWS_SECRET_ACCESS_KEY', ''],
      ['AWS_DEFAULT_REGION', 'us-east-1'],
    ],
    azure: [
      ['ARM_CLIENT_ID', ''],
      ['ARM_CLIENT_SECRET', ''],
      ['ARM_SUBSCRIPTION_ID', ''],
      ['ARM_TENANT_ID', ''],
    ],
    gcp: [
      ['GOOGLE_PROJECT', ''],
      ['GOOGLE_CREDENTIALS', '/path/to/credentials.json'],
    ]
  };
  (presets[preset] || []).forEach(([k, v]) => addEnvVarRow(k, v));
}

function saveEnvVars() {
  const env = {};
  $$('.env-var-row').forEach(row => {
    const key = row.querySelector('.env-key').value.trim();
    const val = row.querySelector('.env-val').value;
    if (key) env[key] = val;
  });
  App.envVars = env;
  closeModal('modalEnvVars');
  toast(`${Object.keys(env).length} environment variable(s) saved`, 'success');
}

// ══════════════════════════════════════════════════════════
//  UI HELPERS
// ══════════════════════════════════════════════════════════

function switchTab(tab) {
  $$('.editor-tab').forEach(t => t.classList.toggle('active', t.dataset.tab === tab));
  $$('.tab-panel').forEach(p => p.classList.toggle('active', p.id === `tab-${tab}`));
  if (tab === 'editor' && App.editor) {
    setTimeout(() => resizeEditor(), 30);
  }
  if (tab === 'state') loadState();
  if (tab === 'outputs') loadOutputs();
  if (tab === 'variables') loadVarsFile();
}

function showEditorPlaceholder(show) {
  const placeholder = $('#editorPlaceholder');
  const wrapper = App.editor ? App.editor.getWrapperElement() : null;
  placeholder.style.display = show ? 'flex' : 'none';
  if (wrapper) wrapper.style.display = show ? 'none' : 'block';
  if (!show && App.editor) {
    setTimeout(() => resizeEditor(), 40);
  }
}

function resizeEditor() {
  if (!App.editor || !App.openFile) return;
  // Compute available height: prefer live DOM measurement, fall back to screen
  const topbar   = $('.topbar')?.offsetHeight   || 48;
  const edHeader = $('.editor-header')?.offsetHeight || 40;
  const terminal = $('.terminal-panel')?.offsetHeight || 240;
  const total    = window.innerHeight > 0
    ? window.innerHeight
    : (document.documentElement.clientHeight > 0
        ? document.documentElement.clientHeight
        : screen.availHeight || 800);
  const h = Math.max(total - topbar - edHeader - terminal, 200);
  App.editor.setSize('100%', h);
  App.editor.refresh();
}

function updateFileBadge() {
  const badge = $('#currentFileName');
  badge.textContent = App.openFile || 'No file open';
  if (App.dirty) {
    badge.textContent += ' ●';
    badge.style.color = 'var(--yellow)';
  } else {
    badge.style.color = '';
  }
}

function updateStatusPanel(files) {
  const project = App.projects.find(p => p.name === App.project);
  if (project) {
    $('#statusInit').textContent = project.initialized ? 'Yes ✓' : 'No';
    $('#statusInit').className = `status-value ${project.initialized ? 'ok' : ''}`;
    $('#statusState').textContent = project.hasState ? 'Exists ✓' : 'None';
    $('#statusState').className = `status-value ${project.hasState ? 'ok' : ''}`;
  }
}

function openModal(id) {
  $(`#${id}`).classList.add('open');
}

function closeModal(id) {
  if (id) $(`#${id}`)?.classList.remove('open');
}

function escHtml(str) {
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// ══════════════════════════════════════════════════════════
//  TOAST NOTIFICATIONS
// ══════════════════════════════════════════════════════════

function createToastContainer() {
  const el = document.createElement('div');
  el.className = 'toast-container';
  el.id = 'toastContainer';
  document.body.appendChild(el);
}

function toast(message, type = 'info') {
  const container = $('#toastContainer');
  const div = document.createElement('div');
  div.className = `toast toast-${type}`;
  div.textContent = message;
  container.appendChild(div);
  setTimeout(() => div.remove(), 3000);
}

// ══════════════════════════════════════════════════════════
//  API HELPER
// ══════════════════════════════════════════════════════════

async function api(url, method = 'GET', body = null) {
  const opts = {
    method,
    headers: { 'Content-Type': 'application/json' }
  };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(url, opts);
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || 'Request failed');
  }
  return res.json();
}
