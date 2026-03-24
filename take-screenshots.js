const puppeteer = require('puppeteer');
const path = require('path');
const fs = require('fs');

const OUT = path.join('D:\\Teraform tool', 'screenshots');
fs.mkdirSync(OUT, { recursive: true });

const BASE = 'http://localhost:62014';

async function shot(page, name, selector = null, clip = null) {
  const file = path.join(OUT, name + '.png');
  if (selector) {
    const el = await page.$(selector);
    if (el) { await el.screenshot({ path: file }); }
    else { await page.screenshot({ path: file, clip }); }
  } else if (clip) {
    await page.screenshot({ path: file, clip });
  } else {
    await page.screenshot({ path: file, fullPage: false });
  }
  console.log('Saved:', name + '.png');
}

async function wait(ms) { return new Promise(r => setTimeout(r, ms)); }

(async () => {
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--window-size=1400,800'],
    defaultViewport: { width: 1400, height: 800 }
  });
  const page = await browser.newPage();

  // ── 01: Full Interface (empty state) ───────────────────────────────────
  await page.goto(BASE, { waitUntil: 'networkidle2' });
  await wait(800);
  await shot(page, '01_full_interface');

  // ── 02: Top Bar ────────────────────────────────────────────────────────
  await shot(page, '02_top_bar', null, { x: 0, y: 0, width: 1400, height: 52 });

  // ── 03: Left Sidebar (files + templates) ──────────────────────────────
  await shot(page, '03_left_sidebar', null, { x: 0, y: 52, width: 220, height: 700 });

  // ── 04: Right Sidebar (commands) – scroll to show all ──────────────────
  await shot(page, '04_right_sidebar', null, { x: 1175, y: 52, width: 225, height: 700 });

  // ── 05: Center Welcome Screen ──────────────────────────────────────────
  await shot(page, '05_welcome_screen', null, { x: 220, y: 52, width: 955, height: 700 });

  // ── 06: Terminal Panel ─────────────────────────────────────────────────
  await shot(page, '06_terminal_panel', null, { x: 0, y: 600, width: 1400, height: 200 });

  // ── 07: New Project Modal ──────────────────────────────────────────────
  await page.click('button[onclick*="newProject"], .btn-icon');
  await wait(400);
  // Find the + button next to project dropdown
  const projPlusBtn = await page.$('#new-project-btn, button[title*="new project"], .topbar button');
  // Use JS click on the new project button
  await page.evaluate(() => {
    // Find the + button in the top bar (after project dropdown)
    const buttons = document.querySelectorAll('.topbar .btn-icon');
    for (const b of buttons) {
      if (b.textContent.trim() === '+') { b.click(); break; }
    }
  });
  await wait(500);
  // Check if modal is open
  const modal06 = await page.$('.modal.active, .modal[style*="flex"], #new-project-modal');
  if (modal06) {
    await shot(page, '07_new_project_modal');
  } else {
    // Try direct click
    await page.evaluate(() => { window.App && App.showNewProjectModal && App.showNewProjectModal(); });
    await wait(400);
    await shot(page, '07_new_project_modal');
  }

  // Close any modal
  await page.keyboard.press('Escape');
  await wait(300);

  // ── 08: Create a demo project via API ─────────────────────────────────
  const projRes = await page.evaluate(async () => {
    const r = await fetch('/api/projects', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ name: 'demo-aws-project' }) });
    return r.status;
  });
  console.log('Project create status:', projRes);

  // Select the project in UI
  await page.reload({ waitUntil: 'networkidle2' });
  await wait(600);

  // Select project from dropdown
  await page.select('#project-select, select', 'demo-aws-project').catch(() => {});
  await page.evaluate(() => {
    const sel = document.querySelector('#project-select, select');
    if (sel) {
      sel.value = 'demo-aws-project';
      sel.dispatchEvent(new Event('change'));
    }
  });
  await wait(600);

  // ── 09: New File Modal ─────────────────────────────────────────────────
  await page.evaluate(() => {
    const btns = document.querySelectorAll('.sidebar-header .btn-icon, #files-header button');
    for (const b of btns) {
      if (b.textContent.includes('+')) { b.click(); break; }
    }
    // fallback
    if (window.App && App.showNewFileModal) App.showNewFileModal();
  });
  await wait(400);
  await shot(page, '08_new_file_modal');
  await page.keyboard.press('Escape');
  await wait(200);

  // Create demo files via API
  const files = [
    ['main.tf', `terraform {
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

provider "aws" {
  region = var.aws_region
}

resource "aws_vpc" "main" {
  cidr_block           = "10.0.0.0/16"
  enable_dns_hostnames = true
  tags = { Name = "\${var.prefix}-vpc" }
}

resource "aws_instance" "web" {
  ami           = "ami-0c02fb55956c7d316"
  instance_type = "t3.micro"
  tags = { Name = "\${var.prefix}-web" }
}`],
    ['variables.tf', `variable "aws_region" {
  type    = string
  default = "us-east-1"
}

variable "prefix" {
  type    = string
  default = "demo"
}`],
    ['outputs.tf', `output "vpc_id" {
  value = aws_vpc.main.id
}

output "instance_ip" {
  value = aws_instance.web.public_ip
}`],
  ];

  for (const [name, content] of files) {
    await page.evaluate(async (n, c) => {
      await fetch(`/api/projects/demo-aws-project/files/${n}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: c })
      });
    }, name, content);
  }

  // Reload to show files
  await page.reload({ waitUntil: 'networkidle2' });
  await wait(800);

  // Select project
  await page.evaluate(() => {
    const sel = document.querySelector('#project-select, select');
    if (sel) {
      const opt = [...sel.options].find(o => o.value === 'demo-aws-project');
      if (opt) { sel.value = 'demo-aws-project'; sel.dispatchEvent(new Event('change')); }
    }
  });
  await wait(800);

  // ── 10: Interface with Project Loaded ──────────────────────────────────
  await shot(page, '09_interface_with_project');

  // ── 11: File Explorer (left sidebar with files) ────────────────────────
  await shot(page, '10_file_explorer', null, { x: 0, y: 52, width: 220, height: 400 });

  // ── 12: Open a file in editor ──────────────────────────────────────────
  await page.evaluate(() => {
    const links = document.querySelectorAll('.file-item, .file-link, [data-file]');
    if (links.length > 0) links[0].click();
  });
  await wait(500);
  await shot(page, '11_editor_with_code');

  // ── 13: Editor tabs ────────────────────────────────────────────────────
  await shot(page, '12_editor_tabs', null, { x: 220, y: 52, width: 955, height: 60 });

  // ── 14: Templates panel ────────────────────────────────────────────────
  await shot(page, '13_templates_panel', null, { x: 0, y: 180, width: 220, height: 500 });

  // ── 15: Right sidebar - commands full ─────────────────────────────────
  await shot(page, '14_commands_panel', null, { x: 1175, y: 52, width: 225, height: 750 });

  // ── 16: Environment Variables Modal ──────────────────────────────────
  await page.evaluate(() => {
    const btns = document.querySelectorAll('.topbar button, .topbar .btn-icon');
    for (const b of btns) {
      if (b.innerHTML.includes('lock') || b.innerHTML.includes('🔒') || b.title && b.title.toLowerCase().includes('env')) {
        b.click(); break;
      }
    }
    if (window.App && App.showEnvModal) App.showEnvModal();
  });
  await wait(500);
  await shot(page, '15_env_vars_modal');
  await page.keyboard.press('Escape');
  await wait(200);

  // ── 17: Help Modal ─────────────────────────────────────────────────────
  await page.evaluate(() => {
    if (window.App && App.showHelp) App.showHelp();
    else {
      const btns = document.querySelectorAll('.topbar button');
      for (const b of btns) {
        if (b.textContent.includes('?')) { b.click(); break; }
      }
    }
  });
  await wait(500);
  await shot(page, '16_help_modal');
  await page.keyboard.press('Escape');
  await wait(200);

  // ── 18: Workspace Modal ────────────────────────────────────────────────
  await page.evaluate(() => {
    const btns = document.querySelectorAll('.topbar button');
    for (const b of btns) {
      if (b.textContent.trim() === '+' && b.closest && b.closest('[class*="workspace"]')) {
        b.click(); break;
      }
    }
    // fallback
    const allBtns = document.querySelectorAll('.topbar .btn-icon');
    if (allBtns.length >= 3) allBtns[2].click();
  });
  await wait(400);
  await shot(page, '17_workspace_modal');
  await page.keyboard.press('Escape');
  await wait(200);

  // ── 19: Apply Confirmation Modal ─────────────────────────────────────
  await page.evaluate(() => {
    if (window.App && App.runCommand) {
      App.runCommand('apply');
    } else {
      const btns = document.querySelectorAll('.cmd-btn, button');
      for (const b of btns) {
        if (b.textContent.toLowerCase().includes('apply')) { b.click(); break; }
      }
    }
  });
  await wait(500);
  await shot(page, '18_apply_confirm_modal');
  await page.keyboard.press('Escape');
  await wait(200);

  // ── 20: State tab ─────────────────────────────────────────────────────
  await page.evaluate(() => {
    const tabs = document.querySelectorAll('.editor-tabs button, .tab-btn, [role="tab"]');
    for (const t of tabs) {
      if (t.textContent.toLowerCase().includes('state')) { t.click(); break; }
    }
  });
  await wait(400);
  await shot(page, '19_state_tab', null, { x: 220, y: 52, width: 955, height: 700 });

  // ── 21: Outputs tab ───────────────────────────────────────────────────
  await page.evaluate(() => {
    const tabs = document.querySelectorAll('.editor-tabs button, .tab-btn, [role="tab"]');
    for (const t of tabs) {
      if (t.textContent.toLowerCase().includes('output')) { t.click(); break; }
    }
  });
  await wait(400);
  await shot(page, '20_outputs_tab', null, { x: 220, y: 52, width: 955, height: 700 });

  // ── 22: Variables tab ─────────────────────────────────────────────────
  await page.evaluate(() => {
    const tabs = document.querySelectorAll('.editor-tabs button, .tab-btn, [role="tab"]');
    for (const t of tabs) {
      if (t.textContent.toLowerCase().includes('var')) { t.click(); break; }
    }
  });
  await wait(400);
  await shot(page, '21_variables_tab', null, { x: 220, y: 52, width: 955, height: 700 });

  // ── 23: Template Insert Modal ─────────────────────────────────────────
  await page.evaluate(() => {
    const items = document.querySelectorAll('.template-item, .tmpl-item, [class*="template"]');
    if (items.length > 0) items[0].click();
  });
  await wait(500);
  await shot(page, '22_template_insert_modal');
  await page.keyboard.press('Escape');
  await wait(200);

  // ── 24: Full interface final state ────────────────────────────────────
  await page.evaluate(() => {
    const tabs = document.querySelectorAll('.editor-tabs button, .tab-btn, [role="tab"]');
    for (const t of tabs) {
      if (t.textContent.toLowerCase().includes('editor')) { t.click(); break; }
    }
  });
  await wait(300);
  const links = await page.$$('.file-item, .file-link');
  if (links.length > 0) await links[0].click();
  await wait(400);
  await shot(page, '23_full_interface_with_code');

  // ── 25: Commands scrolled to show more ────────────────────────────────
  await page.evaluate(() => {
    const sidebar = document.querySelector('.right-sidebar, #right-sidebar');
    if (sidebar) sidebar.scrollTop = 200;
  });
  await wait(300);
  await shot(page, '24_commands_panel_scrolled', null, { x: 1175, y: 52, width: 225, height: 750 });

  await browser.close();
  console.log('\nAll screenshots saved to:', OUT);
  console.log('Files:', fs.readdirSync(OUT).join(', '));
})();
