const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  Header, Footer, AlignmentType, LevelFormat, HeadingLevel, BorderStyle,
  WidthType, ShadingType, PageNumber, PageBreak, TabStopType, TabStopPosition
} = require('docx');
const fs = require('fs');
const path = require('path');

// ── Theme ──────────────────────────────────────────────────────────────────
const C = {
  accent:   '4F46E5',
  purple:   '6D28D9',
  light:    'EEF2FF',
  mid:      'C7D2FE',
  green:    '065F46',
  greenBg:  'D1FAE5',
  greenBdr: '059669',
  amber:    '92400E',
  amberBg:  'FEF3C7',
  amberBdr: 'D97706',
  red:      '991B1B',
  redBg:    'FEE2E2',
  redBdr:   'DC2626',
  blue:     '1E40AF',
  blueBg:   'DBEAFE',
  dark:     '1E1B4B',
  gray:     'F3F4F6',
  grayText: '374151',
  muted:    '6B7280',
  white:    'FFFFFF',
};

const bdr = (color) => ({ style: BorderStyle.SINGLE, size: 1, color });
const bdrs = (color) => ({ top: bdr(color), bottom: bdr(color), left: bdr(color), right: bdr(color) });
const CM = { top: 80, bottom: 80, left: 140, right: 140 };

// ── Helpers ────────────────────────────────────────────────────────────────
function h1(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    children: [new TextRun({ text, font: 'Arial', size: 36, bold: true, color: C.dark })]
  });
}
function h2(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    children: [new TextRun({ text, font: 'Arial', size: 28, bold: true, color: C.purple })]
  });
}
function h3(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_3,
    children: [new TextRun({ text, font: 'Arial', size: 24, bold: true, color: C.accent })]
  });
}
function para(runs) {
  if (typeof runs === 'string') {
    return new Paragraph({ children: [new TextRun({ text: runs, font: 'Arial', size: 22, color: C.grayText })] });
  }
  return new Paragraph({ children: runs });
}
function gap(n = 120) {
  return new Paragraph({ spacing: { before: n, after: n }, children: [] });
}
function bul(text, bold = false) {
  return new Paragraph({
    numbering: { reference: 'bullets', level: 0 },
    children: [new TextRun({ text, font: 'Arial', size: 22, bold, color: C.grayText })]
  });
}
function num(ref, text) {
  return new Paragraph({
    numbering: { reference: ref, level: 0 },
    children: [new TextRun({ text, font: 'Arial', size: 22, color: C.grayText })]
  });
}
function code(text) {
  return new Paragraph({
    shading: { fill: C.gray, type: ShadingType.CLEAR },
    indent: { left: 360 },
    children: [new TextRun({ text, font: 'Courier New', size: 20, color: C.accent })]
  });
}
function label(text) {
  return new TextRun({ text, font: 'Arial', size: 22, bold: true, color: C.dark });
}
function normal(text) {
  return new TextRun({ text, font: 'Arial', size: 22, color: C.grayText });
}

// Coloured callout boxes
function callout(icon, title, body, fill, borderColor, textColor) {
  return new Table({
    width: { size: 9360, type: WidthType.DXA },
    columnWidths: [9360],
    rows: [new TableRow({ children: [new TableCell({
      borders: bdrs(borderColor),
      width: { size: 9360, type: WidthType.DXA },
      shading: { fill, type: ShadingType.CLEAR },
      margins: { top: 100, bottom: 100, left: 180, right: 180 },
      children: [new Paragraph({ children: [
        new TextRun({ text: icon + ' ' + title + ': ', font: 'Arial', size: 22, bold: true, color: textColor }),
        new TextRun({ text: body, font: 'Arial', size: 22, color: textColor })
      ]})]
    })]
    })]
  });
}
const tip     = (t, b) => callout('\u2714', t, b, C.greenBg, C.greenBdr, C.green);
const warning = (t, b) => callout('\u26A0', t, b, C.amberBg, C.amberBdr, C.amber);
const danger  = (t, b) => callout('\u2716', t, b, C.redBg,   C.redBdr,   C.red);
const info    = (t, b) => callout('\u2139', t, b, C.blueBg,  C.accent,   C.blue);

// Step box — numbered step with colored left border effect via table
function stepBox(num, title, body) {
  return new Table({
    width: { size: 9360, type: WidthType.DXA },
    columnWidths: [540, 8820],
    rows: [new TableRow({ children: [
      new TableCell({
        borders: bdrs(C.accent),
        width: { size: 540, type: WidthType.DXA },
        shading: { fill: C.accent, type: ShadingType.CLEAR },
        margins: { top: 60, bottom: 60, left: 60, right: 60 },
        verticalAlign: 'center',
        children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [
          new TextRun({ text: String(num), font: 'Arial', size: 28, bold: true, color: C.white })
        ]})]
      }),
      new TableCell({
        borders: { top: bdr(C.mid), bottom: bdr(C.mid), left: bdr(C.white), right: bdr(C.mid) },
        width: { size: 8820, type: WidthType.DXA },
        shading: { fill: C.light, type: ShadingType.CLEAR },
        margins: { top: 80, bottom: 80, left: 160, right: 160 },
        children: [
          new Paragraph({ children: [new TextRun({ text: title, font: 'Arial', size: 22, bold: true, color: C.dark })] }),
          new Paragraph({ children: [new TextRun({ text: body,  font: 'Arial', size: 20, color: C.grayText })] })
        ]
      })
    ]})]
  });
}

// Compact table helper
function tbl(headers, rows, widths) {
  const total = widths.reduce((a, b) => a + b, 0);
  const cell = (text, idx, isHdr) => new TableCell({
    borders: isHdr ? bdrs(C.accent) : bdrs(C.mid),
    width: { size: widths[idx], type: WidthType.DXA },
    shading: { fill: isHdr ? C.mid : C.white, type: ShadingType.CLEAR },
    margins: CM,
    children: [new Paragraph({ children: [
      new TextRun({ text, font: 'Arial', size: 20, bold: isHdr, color: isHdr ? C.dark : C.grayText })
    ]})]
  });
  return new Table({
    width: { size: total, type: WidthType.DXA },
    columnWidths: widths,
    rows: [
      new TableRow({ children: headers.map((h, i) => cell(h, i, true)) }),
      ...rows.map(r => new TableRow({ children: r.map((c, i) => cell(c, i, false)) }))
    ]
  });
}

// ── Numbering ──────────────────────────────────────────────────────────────
const refs = [
  'bullets',
  'n-prereq', 'n-install', 'n-proj-create', 'n-proj-open',
  'n-file-create', 'n-file-edit',
  'n-tmpl-use', 'n-env-set',
  'n-init', 'n-validate', 'n-fmt', 'n-plan', 'n-apply', 'n-destroy',
  'n-ws-create', 'n-ws-switch',
  'n-state-view',
  'n-wf-aws', 'n-wf-azure', 'n-wf-gcp', 'n-wf-proxmox', 'n-wf-vsphere', 'n-wf-openstack',
  'n-custom-cmd'
];

const numberingConfig = refs.map(ref => ({
  reference: ref,
  levels: ref === 'bullets'
    ? [{ level: 0, format: LevelFormat.BULLET, text: '\u2022', alignment: AlignmentType.LEFT,
         style: { paragraph: { indent: { left: 720, hanging: 360 } } } }]
    : [{ level: 0, format: LevelFormat.DECIMAL, text: '%1.', alignment: AlignmentType.LEFT,
         style: { paragraph: { indent: { left: 720, hanging: 360 } } } }]
}));

function n(ref) {
  return (text) => num(ref, text);
}
const prereq      = n('n-prereq');
const install     = n('n-install');
const projCreate  = n('n-proj-create');
const projOpen    = n('n-proj-open');
const fileCreate  = n('n-file-create');
const fileEdit    = n('n-file-edit');
const tmplUse     = n('n-tmpl-use');
const envSet      = n('n-env-set');
const stepInit    = n('n-init');
const stepValid   = n('n-validate');
const stepFmt     = n('n-fmt');
const stepPlan    = n('n-plan');
const stepApply   = n('n-apply');
const stepDestroy = n('n-destroy');
const wsCreate    = n('n-ws-create');
const wsSwitch    = n('n-ws-switch');
const stateView   = n('n-state-view');
const wfAws       = n('n-wf-aws');
const wfAzure     = n('n-wf-azure');
const wfGcp       = n('n-wf-gcp');
const wfProxmox   = n('n-wf-proxmox');
const wfVsphere   = n('n-wf-vsphere');
const wfOpenstack = n('n-wf-openstack');
const customCmd   = n('n-custom-cmd');

// ── Document ───────────────────────────────────────────────────────────────
const doc = new Document({
  numbering: { config: numberingConfig },
  styles: {
    default: { document: { run: { font: 'Arial', size: 22, color: C.grayText } } },
    paragraphStyles: [
      { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true,
        run: { size: 36, bold: true, font: 'Arial', color: C.dark },
        paragraph: { spacing: { before: 400, after: 200 }, outlineLevel: 0 } },
      { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true,
        run: { size: 28, bold: true, font: 'Arial', color: C.purple },
        paragraph: { spacing: { before: 280, after: 140 }, outlineLevel: 1 } },
      { id: 'Heading3', name: 'Heading 3', basedOn: 'Normal', next: 'Normal', quickFormat: true,
        run: { size: 24, bold: true, font: 'Arial', color: C.accent },
        paragraph: { spacing: { before: 200, after: 100 }, outlineLevel: 2 } },
    ]
  },

  sections: [

    // ── COVER PAGE ─────────────────────────────────────────────────────────
    {
      properties: { page: { size: { width: 12240, height: 15840 }, margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 } } },
      children: [
        gap(2400),
        new Paragraph({ alignment: AlignmentType.CENTER, children: [
          new TextRun({ text: 'TERRASTUDIO', font: 'Arial', size: 80, bold: true, color: C.accent })
        ]}),
        new Paragraph({ alignment: AlignmentType.CENTER, children: [
          new TextRun({ text: 'Complete Operating Process Guide', font: 'Arial', size: 32, color: C.dark })
        ]}),
        gap(120),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: C.accent, space: 1 } },
          children: []
        }),
        gap(120),
        new Paragraph({ alignment: AlignmentType.CENTER, children: [
          new TextRun({ text: 'Step-by-step guide to deploying infrastructure with Terraform', font: 'Arial', size: 24, color: C.muted })
        ]}),
        gap(480),
        // Feature highlights table
        new Table({
          width: { size: 8640, type: WidthType.DXA },
          columnWidths: [2160, 2160, 2160, 2160],
          rows: [new TableRow({ children: [
            ...['Projects', 'Templates', 'Commands', 'Workspaces'].map(label => new TableCell({
              borders: bdrs(C.accent),
              width: { size: 2160, type: WidthType.DXA },
              shading: { fill: C.light, type: ShadingType.CLEAR },
              margins: { top: 120, bottom: 120, left: 120, right: 120 },
              children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [
                new TextRun({ text: label, font: 'Arial', size: 22, bold: true, color: C.accent })
              ]})]
            }))
          ]})]
        }),
        gap(480),
        new Paragraph({ alignment: AlignmentType.CENTER, children: [
          new TextRun({ text: 'Supports: AWS  \u2022  Azure  \u2022  GCP  \u2022  VMware vSphere  \u2022  Proxmox VE  \u2022  OpenStack', font: 'Arial', size: 22, color: C.muted })
        ]}),
        gap(240),
        new Paragraph({ alignment: AlignmentType.CENTER, children: [
          new TextRun({ text: 'Version 1.0  \u2022  March 2026', font: 'Arial', size: 20, color: C.muted })
        ]}),
        new Paragraph({ children: [new PageBreak()] })
      ]
    },

    // ── MAIN CONTENT ────────────────────────────────────────────────────────
    {
      properties: { page: { size: { width: 12240, height: 15840 }, margin: { top: 1080, right: 1080, bottom: 1080, left: 1080 } } },
      headers: {
        default: new Header({ children: [new Paragraph({
          border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: C.accent, space: 1 } },
          tabStops: [{ type: TabStopType.RIGHT, position: TabStopPosition.MAX }],
          children: [
            new TextRun({ text: 'TerraStudio \u2013 Complete Operating Process Guide', font: 'Arial', size: 18, bold: true, color: C.accent }),
            new TextRun({ text: '\tv1.0', font: 'Arial', size: 18, color: C.muted })
          ]
        })] })
      },
      footers: {
        default: new Footer({ children: [new Paragraph({
          border: { top: { style: BorderStyle.SINGLE, size: 2, color: C.mid, space: 1 } },
          tabStops: [{ type: TabStopType.RIGHT, position: TabStopPosition.MAX }],
          children: [
            new TextRun({ text: 'TerraStudio Operating Guide', font: 'Arial', size: 18, color: C.muted }),
            new TextRun({ text: '\tPage ', font: 'Arial', size: 18, color: C.muted }),
            new TextRun({ children: [PageNumber.CURRENT], font: 'Arial', size: 18, color: C.accent })
          ]
        })] })
      },

      children: [

        // ══ PART 1: SETUP ════════════════════════════════════════════════════
        h1('Part 1: Initial Setup'),
        gap(60),
        para('Before you can use TerraStudio, you need to install the required software and start the server. This section walks you through every step.'),
        gap(80),

        h2('Step 1 \u2013 Install Required Software'),
        gap(60),
        h3('1.1 Install Node.js'),
        para('TerraStudio is built on Node.js. You need version 18 or later.'),
        gap(60),
        prereq('Go to nodejs.org and download the LTS version'),
        prereq('Run the installer and accept defaults'),
        prereq('Open a terminal (Command Prompt or PowerShell) and verify:'),
        code('node --version'),
        prereq('You should see something like: v18.19.0 or higher'),
        gap(80),

        h3('1.2 Install Terraform CLI'),
        para('Terraform is the engine that TerraStudio uses to deploy infrastructure.'),
        gap(60),
        prereq('Go to developer.hashicorp.com/terraform/install'),
        prereq('Download the Windows AMD64 binary (.zip file)'),
        prereq('Extract terraform.exe and place it in a folder (e.g., C:\\terraform)'),
        prereq('Add that folder to your System PATH environment variable'),
        prereq('Open a new terminal and verify:'),
        code('terraform version'),
        prereq('You should see: Terraform v1.5.0 or higher'),
        gap(80),
        tip('PATH Setup', 'Search "Environment Variables" in Windows Start Menu \u2192 System Properties \u2192 Environment Variables \u2192 Edit "Path" \u2192 Add your terraform folder.'),
        gap(80),

        h2('Step 2 \u2013 Start TerraStudio Server'),
        gap(60),
        install('Open Windows File Explorer and navigate to: D:\\Teraform tool'),
        install('Right-click in the folder and select "Open in Terminal" (or use Command Prompt)'),
        install('If running for the first time, install dependencies:'),
        code('npm install'),
        install('Start the TerraStudio server:'),
        code('node server.js'),
        install('You will see the TerraStudio banner in the terminal with the server URL'),
        install('Open your web browser and go to:'),
        code('http://localhost:3000'),
        gap(80),
        tip('Server is Running', 'Leave the terminal window open while using TerraStudio. Closing it will stop the server.'),
        gap(80),
        info('Status Indicator', 'In the top bar, the Terraform status chip shows the installed Terraform version (e.g., "v1.9.5"). If it shows "Not Found", Terraform is not in your PATH.'),
        gap(80),

        new Paragraph({ children: [new PageBreak()] }),

        // ══ PART 2: INTERFACE ═════════════════════════════════════════════════
        h1('Part 2: Understanding the Interface'),
        gap(60),
        para('TerraStudio has five main areas. Understanding each one will help you work efficiently.'),
        gap(80),

        tbl(
          ['Area', 'Location', 'What It Does'],
          [
            ['Top Bar',        'Top of screen',   'Project selection, workspace selection, environment variables, and Terraform status'],
            ['Left Sidebar',   'Left column',      'File explorer (your .tf files) and Template Library with 23 built-in templates'],
            ['Center Editor',  'Middle column',    'Code editor with HCL syntax highlighting; tabs for Editor, State, Outputs, Variables'],
            ['Right Sidebar',  'Right column',     'All Terraform command buttons grouped into SETUP, EXECUTION, STATE, UTILITIES'],
            ['Terminal Panel', 'Bottom of screen', 'Real-time output of every Terraform command with color-coded results'],
          ],
          [1800, 1800, 5760]
        ),
        gap(80),

        h2('Top Bar Controls'),
        gap(60),
        tbl(
          ['Control', 'Description'],
          [
            ['Project Dropdown + [+] button',    'Select the active project or create a new one'],
            ['[trash] button',                   'Delete the currently selected project'],
            ['Workspace Dropdown + [+] button',  'Switch between or create Terraform workspaces (dev, staging, prod)'],
            ['[v1.x.x] chip',                    'Shows installed Terraform version; red if not found'],
            ['[\uD83D\uDD12] lock icon',           'Opens the Environment Variables panel for cloud credentials'],
            ['[?] help button',                  'Opens the built-in help dialog'],
          ],
          [3240, 6120]
        ),
        gap(80),

        h2('Editor Tabs'),
        gap(60),
        tbl(
          ['Tab', 'Contents'],
          [
            ['Editor',    'HCL code editor \u2013 write and edit your .tf files here'],
            ['State',     'Visual view of the Terraform state file (what is currently deployed)'],
            ['Outputs',   'All output values from your last terraform apply'],
            ['Variables', 'Edit terraform.tfvars directly; save with the Save tfvars button'],
          ],
          [1440, 7920]
        ),
        gap(80),

        new Paragraph({ children: [new PageBreak()] }),

        // ══ PART 3: PROJECTS ══════════════════════════════════════════════════
        h1('Part 3: Managing Projects'),
        gap(60),
        para('A Project is a folder that holds all your Terraform configuration files for one deployment. Each cloud environment or infrastructure target should be its own project.'),
        gap(80),

        h2('Creating a New Project'),
        gap(60),
        stepBox(1, 'Click the [+] button', 'Located next to the Project dropdown in the top bar.'),
        gap(80),
        stepBox(2, 'Enter a project name', 'Use lowercase letters, numbers, and hyphens. Examples: aws-production, proxmox-vms, azure-dev'),
        gap(80),
        stepBox(3, 'Click "Create Project"', 'TerraStudio creates a folder at: D:\\Teraform tool\\projects\\[your-project-name]'),
        gap(80),
        stepBox(4, 'Project is now selected', 'The Project dropdown updates to show your new project. The file explorer is empty \u2013 ready for files.'),
        gap(80),

        h2('Opening an Existing Project'),
        gap(60),
        projOpen('Click the Project dropdown in the top bar'),
        projOpen('All your projects are listed \u2013 click the one you want'),
        projOpen('The file explorer loads your .tf files automatically'),
        projOpen('The workspace dropdown updates to show available workspaces'),
        gap(80),

        h2('Deleting a Project'),
        gap(60),
        new Paragraph({ children: [label(''), normal('Select the project in the dropdown, then click the red '), label('trash icon'), normal(' next to it. Confirm in the dialog.')] }),
        gap(80),
        danger('Permanent Deletion', 'Deleting a project removes ALL files in the project folder permanently. There is no undo. Always export or back up important .tf files before deleting.'),
        gap(80),

        new Paragraph({ children: [new PageBreak()] }),

        // ══ PART 4: FILES ═════════════════════════════════════════════════════
        h1('Part 4: Working with Files'),
        gap(60),
        para('Terraform projects consist of one or more .tf files. TerraStudio provides a file explorer to create, edit, and delete these files.'),
        gap(80),

        h2('Creating a New File'),
        gap(60),
        fileCreate('Make sure a project is selected first'),
        fileCreate('In the left sidebar under FILES, click the [+] button'),
        fileCreate('A dialog appears \u2013 type your filename (e.g., main.tf)'),
        fileCreate('Or click one of the Quick buttons: main.tf, variables.tf, outputs.tf, versions.tf, backend.tf'),
        fileCreate('Click "Create File" \u2013 the file appears in the explorer and opens in the editor'),
        gap(80),

        h2('Recommended File Structure'),
        gap(60),
        tbl(
          ['Filename', 'What to Put Inside', 'Required?'],
          [
            ['main.tf',           'All your resource definitions (servers, networks, databases)',   'Yes'],
            ['variables.tf',      'Variable declarations with types, defaults, and descriptions',   'Yes'],
            ['outputs.tf',        'Output values you want to see after apply (IPs, URLs, IDs)',     'Recommended'],
            ['versions.tf',       'Terraform block + required_providers with version constraints',  'Yes'],
            ['backend.tf',        'Remote state backend configuration (S3, Azure Blob, etc.)',      'For teams'],
            ['terraform.tfvars',  'Actual values for your variables (region, VM names, etc.)',      'Yes'],
          ],
          [2160, 5400, 1800]
        ),
        gap(80),

        h2('Editing a File'),
        gap(60),
        fileEdit('Click any file name in the left sidebar to open it in the editor'),
        fileEdit('The editor provides HCL syntax highlighting (keywords in blue/purple, strings in green)'),
        fileEdit('Edit directly in the editor \u2013 it behaves like a standard code editor'),
        fileEdit('Press Ctrl+S to save \u2013 the dot (\u25cf) badge disappears when saved'),
        fileEdit('Unsaved changes show a colored dot badge on the file name'),
        gap(80),
        warning('Save Before Running', 'Always save your files (Ctrl+S) before running terraform plan or apply. Unsaved changes are NOT picked up by Terraform.'),
        gap(80),

        h2('Deleting a File'),
        gap(60),
        para('Hover your mouse over the filename in the explorer. A trash icon appears on the right side. Click it and confirm deletion.'),
        gap(80),

        new Paragraph({ children: [new PageBreak()] }),

        // ══ PART 5: TEMPLATES ════════════════════════════════════════════════
        h1('Part 5: Using the Template Library'),
        gap(60),
        para('Templates are complete, ready-to-use Terraform configurations for common infrastructure patterns. Using templates saves hours of writing boilerplate code.'),
        gap(80),

        h2('How to Use a Template'),
        gap(60),
        tmplUse('In the left sidebar, find the TEMPLATES section'),
        tmplUse('Click a provider filter button to narrow the list: AWS, AZ (Azure), GCP, VS (vSphere), PX (Proxmox), OS (OpenStack), or leave on All'),
        tmplUse('Click the template you want to use'),
        tmplUse('A dialog shows the template details and asks where to insert it'),
        tmplUse('Choose: create a new file (enter a filename) OR append to an existing file'),
        tmplUse('Click "Insert Template"'),
        tmplUse('The template code is inserted and the file opens in the editor'),
        tmplUse('Edit the placeholder values in the template to match your environment'),
        gap(80),
        tip('Start with Provider + Resource', 'Always insert the Provider Config template first (into versions.tf), then add Resource templates (into main.tf). The provider template sets up authentication and version pinning.'),
        gap(80),

        h2('Available Templates by Provider'),
        gap(60),
        tbl(
          ['Provider', 'Templates Available'],
          [
            ['AWS',       'Provider Config, EC2 + VPC, S3 Bucket, RDS Database, EKS Cluster, S3 Backend'],
            ['Azure',     'Provider Config, Virtual Machine, AKS Cluster, Azure Blob Backend'],
            ['GCP',       'Provider Config, Compute Instance, GKE Cluster, GCS Backend'],
            ['vSphere',   'Provider Config, Virtual Machine (clone from template)'],
            ['Proxmox',   'Provider Config, QEMU Virtual Machine, LXC Container'],
            ['OpenStack', 'Provider Config, Compute Instance'],
            ['Utilities', 'Common variables.tf (reusable variables), Common outputs.tf (standard outputs)'],
          ],
          [1440, 7920]
        ),
        gap(80),
        info('Editing Templates', 'After inserting a template, you MUST edit the placeholder values. Look for values like "your-bucket-name", "your-region", "10.0.0.0/16" and replace them with real values for your environment.'),
        gap(80),

        new Paragraph({ children: [new PageBreak()] }),

        // ══ PART 6: ENVIRONMENT VARIABLES ════════════════════════════════════
        h1('Part 6: Setting Up Cloud Credentials'),
        gap(60),
        para('Before running any Terraform commands against a cloud provider, you must provide your credentials. TerraStudio passes these as environment variables to Terraform.'),
        gap(80),

        h2('How to Set Environment Variables'),
        gap(60),
        envSet('Click the lock icon (\uD83D\uDD12) in the top bar (top right area)'),
        envSet('The Environment Variables panel slides open'),
        envSet('Click "+ Add Variable" to add a new row'),
        envSet('Enter the variable NAME in the first field and the VALUE in the second'),
        envSet('Use the preset buttons (AWS, Azure, GCP) to auto-fill the common variable names \u2013 then fill in your actual values'),
        envSet('Click "Save" when done'),
        gap(80),
        danger('Security Warning', 'Never paste credentials into your .tf files or terraform.tfvars and commit them to Git. Always use environment variables for cloud provider secrets.'),
        gap(80),

        h2('Credentials by Provider'),
        gap(60),
        h3('AWS Credentials'),
        tbl(
          ['Variable Name', 'Where to Find It', 'Example Value'],
          [
            ['AWS_ACCESS_KEY_ID',     'AWS Console \u2192 IAM \u2192 Users \u2192 Security Credentials', 'AKIAIOSFODNN7EXAMPLE'],
            ['AWS_SECRET_ACCESS_KEY', 'Same page as above (shown once at creation)',                   'wJalrXUtnFEMI/K7MDENG/...'],
            ['AWS_DEFAULT_REGION',    'Your preferred AWS region',                                     'us-east-1'],
          ],
          [2880, 3600, 2880]
        ),
        gap(80),

        h3('Azure Credentials'),
        tbl(
          ['Variable Name', 'Where to Find It'],
          [
            ['ARM_CLIENT_ID',       'Azure Portal \u2192 App Registrations \u2192 Application (client) ID'],
            ['ARM_CLIENT_SECRET',   'Azure Portal \u2192 App Registrations \u2192 Certificates & secrets'],
            ['ARM_SUBSCRIPTION_ID', 'Azure Portal \u2192 Subscriptions \u2192 Subscription ID'],
            ['ARM_TENANT_ID',       'Azure Portal \u2192 Azure Active Directory \u2192 Tenant ID'],
          ],
          [2880, 6480]
        ),
        gap(80),

        h3('GCP Credentials'),
        tbl(
          ['Variable Name', 'Value'],
          [
            ['GOOGLE_PROJECT',     'Your GCP project ID (e.g., my-project-123456)'],
            ['GOOGLE_CREDENTIALS', 'Full path to your service account JSON key file'],
          ],
          [2160, 7200]
        ),
        gap(80),

        h3('On-Premises Providers (vSphere / Proxmox / OpenStack)'),
        para('For on-premises providers, credentials are set directly in terraform.tfvars (not as environment variables). Use the Variables tab in the editor or create the file manually.'),
        gap(60),
        tbl(
          ['Provider', 'Variables to Set in terraform.tfvars'],
          [
            ['VMware vSphere', 'vsphere_user, vsphere_password, vsphere_server (IP/hostname of vCenter)'],
            ['Proxmox VE',     'proxmox_endpoint (https://your-proxmox-ip:8006), proxmox_api_token'],
            ['OpenStack',      'auth_url, user_name, password, tenant_name, region (or use clouds.yaml)'],
          ],
          [1800, 7560]
        ),
        gap(80),
        info('Session Only', 'Environment variables set in TerraStudio are stored in browser memory only. They disappear when you close the browser tab. You will need to re-enter them each session.'),
        gap(80),

        new Paragraph({ children: [new PageBreak()] }),

        // ══ PART 7: TERRAFORM COMMANDS ════════════════════════════════════════
        h1('Part 7: Running Terraform Commands'),
        gap(60),
        para('All Terraform commands are run from the right sidebar. Click a command button, watch the output in the terminal below, and check the result.'),
        gap(80),

        h2('Command 1: terraform init'),
        gap(60),
        para('The FIRST command you must run in any new project. Downloads all provider plugins defined in versions.tf.'),
        gap(60),
        stepInit('Select your project in the top bar'),
        stepInit('Make sure versions.tf exists and has the required_providers block'),
        stepInit('Click the "init" button in the right sidebar under SETUP'),
        stepInit('Watch the terminal \u2013 you will see Terraform downloading provider plugins'),
        stepInit('Wait for the green "Terraform has been successfully initialized!" message'),
        gap(80),
        tbl(
          ['Output', 'Meaning'],
          [
            ['Terraform has been successfully initialized!', 'Success \u2013 ready to proceed'],
            ['Error: Failed to query available provider packages', 'No internet connection or wrong provider source'],
            ['Error: Required plugins are not installed', 'Run init again; check versions.tf syntax'],
          ],
          [4320, 5040]
        ),
        gap(80),
        info('Re-run Init When', 'You must re-run terraform init whenever you add a new provider, change provider versions, or change the backend configuration.'),
        gap(80),

        h2('Command 2: terraform validate'),
        gap(60),
        para('Checks your .tf files for syntax errors and configuration mistakes WITHOUT contacting any cloud provider.'),
        gap(60),
        stepValid('Click the "validate" button in the right sidebar'),
        stepValid('If valid: Success! The configuration is valid'),
        stepValid('If errors appear: read the error message, note the file and line number, fix the issue in the editor, save, and validate again'),
        gap(80),
        tip('Validate Often', 'Run validate after every significant edit to catch errors early before planning.'),
        gap(80),

        h2('Command 3: terraform fmt'),
        gap(60),
        para('Automatically formats all your .tf files to the canonical Terraform style (correct indentation, alignment).'),
        gap(60),
        stepFmt('Click the "fmt" button in the right sidebar under UTILITIES'),
        stepFmt('All .tf files in the project are reformatted'),
        stepFmt('Reopen your files to see the formatted code'),
        gap(80),
        tip('Good Practice', 'Run fmt before committing code to version control to keep files consistent.'),
        gap(80),

        h2('Command 4: terraform plan'),
        gap(60),
        para('Shows you EXACTLY what Terraform will create, change, or destroy \u2013 without actually doing anything. Always run this before apply.'),
        gap(60),
        stepPlan('Set your credentials (environment variables or tfvars)'),
        stepPlan('Click the "plan" button in the right sidebar under EXECUTION'),
        stepPlan('Terraform contacts your cloud provider and compares desired state with actual state'),
        stepPlan('Read the output carefully in the terminal:'),
        gap(60),
        tbl(
          ['Symbol', 'Meaning'],
          [
            ['+ (green)',  'Resource will be CREATED'],
            ['~ (yellow)', 'Resource will be MODIFIED in place'],
            ['- (red)',    'Resource will be DESTROYED'],
            ['-/+ (red)',  'Resource will be DESTROYED and RECREATED (destructive)'],
          ],
          [1440, 7920]
        ),
        gap(80),
        stepPlan('At the end of the plan output, look for: "Plan: X to add, Y to change, Z to destroy"'),
        stepPlan('Verify this is what you expect before proceeding to apply'),
        gap(80),
        warning('Review the Plan', 'Never skip the plan step. A careless apply can destroy production infrastructure. Read every line of plan output before confirming.'),
        gap(80),

        h2('Command 5: terraform apply'),
        gap(60),
        para('Executes the plan and deploys your infrastructure. This is the command that actually creates or modifies real resources.'),
        gap(60),
        stepApply('After reviewing the plan, click the "apply" button'),
        stepApply('A confirmation dialog appears \u2013 read it carefully'),
        stepApply('Optionally check "Auto-approve" if you want to skip the Terraform confirmation prompt inside the terminal'),
        stepApply('Click "Confirm & Run"'),
        stepApply('Watch the terminal \u2013 Terraform will show each resource being created'),
        stepApply('Wait for: "Apply complete! Resources: X added, Y changed, Z destroyed"'),
        stepApply('Click the Outputs tab to see any output values (IP addresses, URLs, resource IDs)'),
        gap(80),
        info('How Long It Takes', 'Apply time varies widely. Creating an AWS EC2 instance takes ~1 minute. Provisioning an EKS cluster can take 15-20 minutes. Do not close the browser during apply.'),
        gap(80),

        h2('Command 6: terraform destroy'),
        gap(60),
        para('Removes ALL infrastructure resources managed by this Terraform project. Use this to tear down test environments or clean up.'),
        gap(60),
        stepDestroy('Click the "destroy" button in the right sidebar under EXECUTION'),
        stepDestroy('A confirmation dialog appears with a red warning'),
        stepDestroy('Read the dialog carefully \u2013 this will DELETE everything'),
        stepDestroy('Click "Confirm & Run" to proceed'),
        stepDestroy('Watch the terminal \u2013 resources are deleted in reverse dependency order'),
        stepDestroy('Wait for: "Destroy complete! Resources: X destroyed"'),
        gap(80),
        danger('IRREVERSIBLE', 'terraform destroy permanently deletes all managed resources. Data in databases, files in storage buckets, and running VMs will be GONE. Always run terraform plan first and double-check what will be destroyed.'),
        gap(80),

        h2('Other Useful Commands'),
        gap(60),
        tbl(
          ['Command Button', 'What It Does', 'When to Use'],
          [
            ['show',         'Displays the current state in readable format',              'After apply, to see all resource details'],
            ['output',       'Shows all output values from the last apply',                'To get IP addresses, endpoints, IDs'],
            ['state list',   'Lists all resource names tracked in the state file',         'To see what Terraform is managing'],
            ['providers',    'Shows which providers are required and their versions',       'To debug provider configuration issues'],
            ['version',      'Shows the Terraform CLI version installed',                  'To verify your installation'],
            ['graph',        'Outputs a dependency graph in DOT format',                   'Advanced: visualize resource dependencies'],
          ],
          [1800, 4320, 3240]
        ),
        gap(80),

        h2('Using Custom Commands'),
        gap(60),
        para('At the bottom of the COMMANDS panel, there is a text input for custom commands. Use this to run Terraform with specific flags.'),
        gap(60),
        customCmd('Click the text input at the bottom of the right sidebar'),
        customCmd('Type the subcommand and flags (do NOT type "terraform" \u2013 just the rest)'),
        customCmd('Press Enter or click the Run button'),
        gap(80),
        tbl(
          ['Example Input', 'What It Runs', 'Use Case'],
          [
            ['plan -out=myplan.tfplan',              'terraform plan -out=myplan.tfplan',              'Save plan to file for later apply'],
            ['apply myplan.tfplan',                   'terraform apply myplan.tfplan',                  'Apply a saved plan file'],
            ['plan -target=aws_instance.web',         'terraform plan -target=aws_instance.web',        'Plan only one specific resource'],
            ['state rm aws_instance.old',             'terraform state rm aws_instance.old',            'Remove a resource from state without deleting it'],
            ['import aws_instance.web i-1234567890', 'terraform import aws_instance.web i-1234567890', 'Import an existing resource into state'],
          ],
          [3240, 3240, 2880]
        ),
        gap(80),

        h2('Stopping a Running Command'),
        gap(60),
        para('While a command is running, a red stop button (\u25a0) appears next to the COMMANDS header in the right sidebar. Click it to terminate the Terraform process immediately.'),
        gap(80),
        warning('Interrupting Apply', 'Stopping terraform apply mid-run can leave your infrastructure in a partial state. The state file may be inconsistent. Always let apply finish if possible, or run terraform plan after stopping to assess the situation.'),
        gap(80),

        new Paragraph({ children: [new PageBreak()] }),

        // ══ PART 8: WORKSPACES ════════════════════════════════════════════════
        h1('Part 8: Working with Workspaces'),
        gap(60),
        para('Workspaces let you manage multiple environments (dev, staging, prod) from the same project files. Each workspace has its own separate state file.'),
        gap(80),

        h2('Creating a New Workspace'),
        gap(60),
        wsCreate('Click the [+] button next to the Workspace dropdown in the top bar'),
        wsCreate('Enter a workspace name (e.g., dev, staging, prod, feature-x)'),
        wsCreate('Click "Create Workspace"'),
        wsCreate('TerraStudio automatically runs: terraform workspace new [name]'),
        wsCreate('The new workspace is now active'),
        gap(80),

        h2('Switching Between Workspaces'),
        gap(60),
        wsSwitch('Click the Workspace dropdown in the top bar'),
        wsSwitch('Select the workspace you want to switch to'),
        wsSwitch('TerraStudio automatically runs: terraform workspace select [name]'),
        wsSwitch('ALL subsequent commands (plan, apply, destroy) now run in that workspace\'s state context'),
        gap(80),
        info('Workspace Isolation', 'Each workspace has its own terraform.tfstate file. Running terraform apply in "dev" does NOT affect "prod" state, and vice versa.'),
        gap(80),

        h2('Workspace Strategy'),
        gap(60),
        tbl(
          ['Strategy', 'How to Use It'],
          [
            ['dev / staging / prod',    'Create three workspaces. Deploy and test in dev first, promote to staging, then prod.'],
            ['Feature branches',        'Create a workspace per feature (feature-auth, feature-api). Destroy when merged.'],
            ['Per-region deployments',  'Create workspaces named us-east-1, eu-west-1 for multi-region infrastructure.'],
            ['Single environment',      'Use the default workspace. No workspace management needed for simple setups.'],
          ],
          [2880, 6480]
        ),
        gap(80),
        warning('Variable Values', 'Workspace names do NOT automatically change variable values. Use terraform.workspace in your code (e.g., var.env = terraform.workspace) to conditionally change resource names or sizes per environment.'),
        gap(80),

        new Paragraph({ children: [new PageBreak()] }),

        // ══ PART 9: STATE & OUTPUTS ════════════════════════════════════════════
        h1('Part 9: Viewing State and Outputs'),
        gap(60),
        para('After running terraform apply, you can inspect the current state of your infrastructure directly in TerraStudio.'),
        gap(80),

        h2('Viewing the State'),
        gap(60),
        stateView('Run terraform apply at least once to create a state file'),
        stateView('Click the "State" tab in the center editor area'),
        stateView('All managed resources are listed grouped by resource type'),
        stateView('Click any resource to expand its full attribute list'),
        stateView('You can see all attributes: IDs, IP addresses, ARNs, DNS names, etc.'),
        gap(80),

        h2('Viewing Outputs'),
        gap(60),
        para('Outputs are defined in your outputs.tf file and show important values after apply.'),
        gap(60),
        new Paragraph({ children: [label('1. '), normal('Click the "Outputs" tab in the center editor area')] }),
        new Paragraph({ children: [label('2. '), normal('All output values are displayed (e.g., EC2 public IP, VPC ID, RDS endpoint)')] }),
        new Paragraph({ children: [label('3. '), normal('Click the copy icon next to any value to copy it to clipboard')] }),
        new Paragraph({ children: [label('4. '), normal('Sensitive outputs are masked with ****** \u2013 click to reveal')] }),
        gap(80),
        tip('Define Useful Outputs', 'Always add outputs for the most important resource identifiers: IP addresses, hostnames, load balancer DNS names, database endpoints. This saves you from digging through state manually.'),
        gap(80),

        h2('Editing Variables'),
        gap(60),
        new Paragraph({ children: [label('1. '), normal('Click the "Variables" tab in the center editor area')] }),
        new Paragraph({ children: [label('2. '), normal('The contents of terraform.tfvars are shown in an editable text area')] }),
        new Paragraph({ children: [label('3. '), normal('Add or edit key = "value" pairs')] }),
        new Paragraph({ children: [label('4. '), normal('Click "Save tfvars" to write the file')] }),
        new Paragraph({ children: [label('5. '), normal('These values are used by all subsequent terraform commands')] }),
        gap(80),

        new Paragraph({ children: [new PageBreak()] }),

        // ══ PART 10: COMPLETE WORKFLOWS ════════════════════════════════════════
        h1('Part 10: Complete Deployment Workflows'),
        gap(60),
        para('This section provides complete end-to-end workflows for each provider. Follow these step-by-step to deploy infrastructure.'),
        gap(80),

        // AWS
        h2('Workflow A: Deploy AWS EC2 + VPC'),
        gap(60),
        wfAws('Create project: Click [+] \u2192 name it "aws-production" \u2192 Create'),
        wfAws('Add versions.tf: Click [+] in FILES \u2192 Quick: versions.tf \u2192 Create'),
        wfAws('Insert AWS Provider template: TEMPLATES \u2192 AWS filter \u2192 "AWS Provider Config" \u2192 Insert into versions.tf'),
        wfAws('Add main.tf: Click [+] in FILES \u2192 Quick: main.tf \u2192 Create'),
        wfAws('Insert EC2+VPC template: TEMPLATES \u2192 AWS filter \u2192 "AWS EC2 + VPC" \u2192 Insert into main.tf'),
        wfAws('Add terraform.tfvars: Click [+] in FILES \u2192 Quick: terraform.tfvars \u2192 Create'),
        wfAws('Edit terraform.tfvars: set aws_region = "us-east-1" and prefix = "prod"'),
        wfAws('Edit main.tf: replace placeholder AMI ID with a real one for your region'),
        wfAws('Set credentials: Click \uD83D\uDD12 \u2192 Enter AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY'),
        wfAws('Run terraform init \u2013 wait for "successfully initialized"'),
        wfAws('Run terraform validate \u2013 fix any errors'),
        wfAws('Run terraform plan \u2013 review what will be created'),
        wfAws('Run terraform apply \u2013 confirm \u2013 wait for completion'),
        wfAws('Check Outputs tab for the EC2 public IP address'),
        gap(80),
        tip('AWS Free Tier', 'Use instance_type = "t2.micro" or "t3.micro" to stay within the AWS Free Tier for testing.'),
        gap(80),

        // Azure
        h2('Workflow B: Deploy Azure Virtual Machine'),
        gap(60),
        wfAzure('Create project: "azure-vm-prod"'),
        wfAzure('Insert Azure Provider Config template into versions.tf'),
        wfAzure('Insert Azure VM template into main.tf'),
        wfAzure('Create terraform.tfvars with: location = "East US", prefix = "myvm"'),
        wfAzure('Set Azure credentials: ARM_CLIENT_ID, ARM_CLIENT_SECRET, ARM_SUBSCRIPTION_ID, ARM_TENANT_ID'),
        wfAzure('Run terraform init \u2192 validate \u2192 plan \u2192 apply'),
        wfAzure('Check Outputs tab for the VM public IP'),
        gap(80),

        // GCP
        h2('Workflow C: Deploy GCP Compute Instance'),
        gap(60),
        wfGcp('Create project: "gcp-instance"'),
        wfGcp('Insert GCP Provider Config template into versions.tf'),
        wfGcp('Insert GCP Compute Instance template into main.tf'),
        wfGcp('Create terraform.tfvars with: project_id = "your-project", region = "us-central1", zone = "us-central1-a"'),
        wfGcp('Set credentials: GOOGLE_PROJECT and GOOGLE_CREDENTIALS (path to JSON key file)'),
        wfGcp('Run terraform init \u2192 validate \u2192 plan \u2192 apply'),
        gap(80),

        // Proxmox
        h2('Workflow D: Deploy Proxmox VM (On-Premises)'),
        gap(60),
        wfProxmox('Create project: "proxmox-vms"'),
        wfProxmox('Insert Proxmox Provider Config template into versions.tf'),
        wfProxmox('Insert Proxmox QEMU VM template into main.tf'),
        wfProxmox('Insert Common variables.tf template into variables.tf'),
        wfProxmox('Edit terraform.tfvars: set proxmox_endpoint = "https://192.168.1.10:8006", proxmox_api_token = "user@pam!token-id=secret", proxmox_node = "pve", template_vm_id = 9000, vm_id = 101'),
        wfProxmox('Run terraform init \u2192 validate \u2192 plan \u2192 apply'),
        wfProxmox('The VM is cloned from your template on the Proxmox host'),
        gap(80),
        info('Proxmox Template', 'You need a VM template on your Proxmox host before running this. The template_vm_id variable should be the ID of that template VM.'),
        gap(80),

        // vSphere
        h2('Workflow E: Deploy VMware vSphere VM (On-Premises)'),
        gap(60),
        wfVsphere('Create project: "vsphere-vms"'),
        wfVsphere('Insert vSphere Provider Config template into versions.tf'),
        wfVsphere('Insert vSphere VM template into main.tf'),
        wfVsphere('Edit terraform.tfvars: set vsphere_server, vsphere_user, vsphere_password, datacenter, cluster, datastore, network, template_name'),
        wfVsphere('Run terraform init \u2192 validate \u2192 plan \u2192 apply'),
        wfVsphere('The VM is cloned from the specified template in vCenter'),
        gap(80),

        // OpenStack
        h2('Workflow F: Deploy OpenStack Instance (Private Cloud)'),
        gap(60),
        wfOpenstack('Create project: "openstack-instances"'),
        wfOpenstack('Insert OpenStack Provider Config template into versions.tf'),
        wfOpenstack('Insert OpenStack Instance template into main.tf'),
        wfOpenstack('Edit terraform.tfvars: set auth_url, user_name, password, tenant_name, region, image_id, flavor_id, network_id'),
        wfOpenstack('Run terraform init \u2192 validate \u2192 plan \u2192 apply'),
        gap(80),

        new Paragraph({ children: [new PageBreak()] }),

        // ══ PART 11: MULTI-ENVIRONMENT ════════════════════════════════════════
        h1('Part 11: Multi-Environment Deployment'),
        gap(60),
        para('Use Terraform workspaces to manage dev, staging, and production environments from a single project.'),
        gap(80),

        h2('Complete Multi-Environment Workflow'),
        gap(60),
        tbl(
          ['Phase', 'Actions'],
          [
            ['1. Setup',         'Create project with main.tf, variables.tf, versions.tf, outputs.tf'],
            ['2. Dev deploy',    'Create workspace "dev" \u2192 set dev tfvars \u2192 init \u2192 plan \u2192 apply'],
            ['3. Test in dev',   'Verify deployment works, check outputs, test your application'],
            ['4. Stage deploy',  'Switch workspace to "staging" \u2192 update tfvars for staging \u2192 plan \u2192 apply'],
            ['5. Stage test',    'Run full QA testing in staging environment'],
            ['6. Prod deploy',   'Switch workspace to "prod" \u2192 update tfvars for prod \u2192 plan \u2192 CAREFULLY apply'],
            ['7. Monitor',       'Check Outputs tab for production endpoints \u2192 verify in cloud console'],
          ],
          [1800, 7560]
        ),
        gap(80),
        warning('Production Apply', 'ALWAYS run terraform plan and read EVERY line before applying to production. Consider having a second person review the plan output before clicking apply.'),
        gap(80),

        new Paragraph({ children: [new PageBreak()] }),

        // ══ PART 12: TROUBLESHOOTING ══════════════════════════════════════════
        h1('Part 12: Troubleshooting'),
        gap(60),

        h2('Common Errors and Solutions'),
        gap(60),
        tbl(
          ['Error / Symptom', 'Cause', 'Solution'],
          [
            ['Status bar shows "Terraform: Not Found"',
             'Terraform binary not in system PATH',
             'Install Terraform and add it to PATH. Restart the TerraStudio server.'],
            ['"WebSocket not connected" at top of page',
             'Server is not running or connection dropped',
             'Check that node server.js is still running in the terminal. Refresh the browser page.'],
            ['"Error: No configuration files" on init',
             'Project folder is empty or no .tf files exist',
             'Create at least one .tf file with a terraform block before running init.'],
            ['init fails with "Failed to query available provider packages"',
             'No internet connection or firewall blocking registry.terraform.io',
             'Check internet connectivity. Check if registry.terraform.io is reachable.'],
            ['plan fails with "Error: Invalid provider configuration"',
             'Provider credentials are missing or wrong',
             'Check environment variables (click \uD83D\uDD12). Verify credentials are correct.'],
            ['apply fails with "Error: Access Denied"',
             'Cloud credentials lack required permissions',
             'Check IAM permissions. The user/role needs full access for the resources being created.'],
            ['apply fails with "Error: resource already exists"',
             'Resource with same name already exists in cloud',
             'Change the resource name/prefix in tfvars, or import the existing resource.'],
            ['"State file locked" error',
             'Previous apply was interrupted and left a lock',
             'Run: terraform force-unlock [LOCK_ID] using the custom command input.'],
            ['Port 3000 already in use on startup',
             'Another process is using port 3000',
             'Use: PORT=3001 node server.js to start on a different port.'],
            ['Editor appears empty or very small',
             'Browser window height too small',
             'Maximize the browser window. The editor sizes itself to the available height.'],
          ],
          [2700, 2340, 4320]
        ),
        gap(80),

        h2('Reading Error Messages'),
        gap(60),
        para('Terraform error messages always contain:'),
        bul('Error type (e.g., "InvalidAMIID.NotFound", "AuthorizationError")'),
        bul('The resource that caused the error (e.g., "aws_instance.web")'),
        bul('A description of what went wrong'),
        bul('Sometimes: a suggestion for how to fix it'),
        gap(80),
        para('Read the FULL error message in the terminal. The most important information is usually near the bottom of the output.'),
        gap(80),
        tbl(
          ['Error Contains...', 'Likely Fix'],
          [
            ['credentials', 'Check your environment variables or tfvars credentials'],
            ['permission / access denied / unauthorized', 'Check IAM roles and permissions in your cloud console'],
            ['not found / does not exist', 'The resource ID, AMI, template, or name in your .tf file is wrong'],
            ['already exists', 'Rename the resource or import the existing one'],
            ['quota / limit exceeded', 'Request a quota increase in your cloud provider console'],
            ['timeout', 'Network issue or cloud provider is slow \u2013 try running the command again'],
          ],
          [2880, 6480]
        ),
        gap(80),

        new Paragraph({ children: [new PageBreak()] }),

        // ══ PART 13: BEST PRACTICES ════════════════════════════════════════════
        h1('Part 13: Best Practices'),
        gap(60),

        h2('The Golden Rules'),
        gap(60),
        tbl(
          ['Rule', 'Why It Matters'],
          [
            ['Always run plan before apply',               'You see exactly what will change before it happens'],
            ['Never edit .tfstate manually',               'Manual edits corrupt the state file and cause chaos'],
            ['Store credentials in env vars, not .tf files', 'Prevents secrets from being committed to Git'],
            ['Pin provider versions in versions.tf',       'Prevents unexpected breaking changes when providers update'],
            ['Use remote backends for team work',          'Multiple team members need shared state (S3, Azure Blob)'],
            ['Use one workspace per environment',          'Dev/staging/prod each get their own state and can\'t interfere'],
            ['Add .terraform/ and *.tfstate to .gitignore', 'These files are large and contain secrets'],
            ['Name resources consistently',                'Use a prefix variable for all resource names to avoid conflicts'],
          ],
          [4320, 5040]
        ),
        gap(80),

        h2('Recommended Project Structure'),
        gap(60),
        new Paragraph({
          shading: { fill: C.gray, type: ShadingType.CLEAR },
          children: [new TextRun({ text: 'my-project/', font: 'Courier New', size: 20, bold: true, color: C.dark })]
        }),
        new Paragraph({
          shading: { fill: C.gray, type: ShadingType.CLEAR },
          children: [new TextRun({ text: '\u251c\u2500\u2500 versions.tf    \u2190 terraform block + required_providers', font: 'Courier New', size: 20, color: C.grayText })]
        }),
        new Paragraph({
          shading: { fill: C.gray, type: ShadingType.CLEAR },
          children: [new TextRun({ text: '\u251c\u2500\u2500 main.tf        \u2190 all resource blocks', font: 'Courier New', size: 20, color: C.grayText })]
        }),
        new Paragraph({
          shading: { fill: C.gray, type: ShadingType.CLEAR },
          children: [new TextRun({ text: '\u251c\u2500\u2500 variables.tf   \u2190 variable declarations', font: 'Courier New', size: 20, color: C.grayText })]
        }),
        new Paragraph({
          shading: { fill: C.gray, type: ShadingType.CLEAR },
          children: [new TextRun({ text: '\u251c\u2500\u2500 outputs.tf     \u2190 output values', font: 'Courier New', size: 20, color: C.grayText })]
        }),
        new Paragraph({
          shading: { fill: C.gray, type: ShadingType.CLEAR },
          children: [new TextRun({ text: '\u251c\u2500\u2500 backend.tf     \u2190 remote state (teams only)', font: 'Courier New', size: 20, color: C.grayText })]
        }),
        new Paragraph({
          shading: { fill: C.gray, type: ShadingType.CLEAR },
          children: [new TextRun({ text: '\u2514\u2500\u2500 terraform.tfvars \u2190 actual variable values (do NOT commit!)', font: 'Courier New', size: 20, color: C.red })]
        }),
        gap(80),

        new Paragraph({ children: [new PageBreak()] }),

        // ══ APPENDIX ══════════════════════════════════════════════════════════
        h1('Appendix: Quick Reference'),
        gap(60),

        h2('The Complete Terraform Workflow'),
        gap(60),
        stepBox(1, 'terraform init',     'One-time setup \u2013 downloads providers. Re-run after changing providers.'),
        gap(80),
        stepBox(2, 'terraform validate', 'Syntax check. Fix errors before continuing.'),
        gap(80),
        stepBox(3, 'terraform fmt',      'Auto-format code. Run before committing to Git.'),
        gap(80),
        stepBox(4, 'terraform plan',     'Preview changes. Read carefully. Verify what will happen.'),
        gap(80),
        stepBox(5, 'terraform apply',    'Deploy infrastructure. Confirm in dialog. Wait for completion.'),
        gap(80),
        stepBox(6, 'terraform output',   'View results. Copy IPs, endpoints, IDs from Outputs tab.'),
        gap(80),
        stepBox(7, 'terraform destroy',  'Remove everything. Use only to tear down environments.'),
        gap(80),

        h2('Keyboard Shortcuts'),
        gap(60),
        tbl(
          ['Shortcut', 'Action'],
          [
            ['Ctrl+S',  'Save the current file in the editor'],
            ['Ctrl+/',  'Toggle comment on selected lines'],
            ['Escape',  'Close any open modal or dialog'],
          ],
          [1440, 7920]
        ),
        gap(80),

        h2('Provider Quick Reference'),
        gap(60),
        tbl(
          ['Provider', 'Auth Method', 'Key Config Variables'],
          [
            ['AWS',       'Environment Variables',          'AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_DEFAULT_REGION'],
            ['Azure',     'Service Principal (env vars)',   'ARM_CLIENT_ID, ARM_CLIENT_SECRET, ARM_SUBSCRIPTION_ID, ARM_TENANT_ID'],
            ['GCP',       'Service Account JSON (env var)', 'GOOGLE_PROJECT, GOOGLE_CREDENTIALS'],
            ['vSphere',   'terraform.tfvars',               'vsphere_server, vsphere_user, vsphere_password'],
            ['Proxmox',   'terraform.tfvars',               'proxmox_endpoint, proxmox_api_token'],
            ['OpenStack', 'terraform.tfvars or clouds.yaml','auth_url, user_name, password, tenant_name'],
          ],
          [1440, 2880, 5040]
        ),
        gap(80),

        gap(240),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          border: { top: { style: BorderStyle.SINGLE, size: 4, color: C.accent, space: 1 } },
          children: [new TextRun({ text: 'TerraStudio v1.0  \u2014  Complete Operating Process Guide  \u2014  March 2026', font: 'Arial', size: 18, color: C.muted })]
        }),
      ]
    }
  ]
});

Packer.toBuffer(doc).then(buffer => {
  const outPath = path.join('D:\\Teraform tool', 'TerraStudio Operating Guide.docx');
  fs.writeFileSync(outPath, buffer);
  console.log('Created:', outPath);
}).catch(err => {
  console.error('Error:', err);
  process.exit(1);
});
