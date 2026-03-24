const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  Header, Footer, AlignmentType, LevelFormat, HeadingLevel, BorderStyle,
  WidthType, ShadingType, PageNumber, PageBreak, TableOfContents,
  TabStopType, TabStopPosition
} = require('docx');
const fs = require('fs');
const path = require('path');

// ── Helpers ────────────────────────────────────────────────────────────────

const ACCENT  = '4F46E5'; // indigo
const ACCENT2 = '6D28D9'; // purple
const LIGHT   = 'EEF2FF'; // light indigo bg
const MID     = 'C7D2FE'; // header row bg
const WHITE   = 'FFFFFF';
const DARK    = '1E1B4B';

const border  = { style: BorderStyle.SINGLE, size: 1, color: 'C7D2FE' };
const borders = { top: border, bottom: border, left: border, right: border };
const hBorder = { style: BorderStyle.SINGLE, size: 2, color: ACCENT };
const hBorders= { top: hBorder, bottom: hBorder, left: hBorder, right: hBorder };

const CM = { top: 80, bottom: 80, left: 120, right: 120 };

function p(text, opts = {}) {
  return new Paragraph({
    ...opts,
    children: [new TextRun({ text, font: 'Arial', size: opts.size || 24, ...opts.run })]
  });
}

function heading1(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    children: [new TextRun({ text, font: 'Arial', size: 32, bold: true, color: DARK })]
  });
}

function heading2(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    children: [new TextRun({ text, font: 'Arial', size: 28, bold: true, color: ACCENT2 })]
  });
}

function heading3(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_3,
    children: [new TextRun({ text, font: 'Arial', size: 24, bold: true, color: ACCENT })]
  });
}

function bullet(text) {
  return new Paragraph({
    numbering: { reference: 'bullets', level: 0 },
    children: [new TextRun({ text, font: 'Arial', size: 22 })]
  });
}

function numItem(text, restart = false) {
  return new Paragraph({
    numbering: { reference: restart ? 'numbers-restart-' + Math.random().toString(36).slice(2,6) : 'numbers', level: 0 },
    children: [new TextRun({ text, font: 'Arial', size: 22 })]
  });
}

function noteBox(text) {
  return new Table({
    width: { size: 9360, type: WidthType.DXA },
    columnWidths: [9360],
    rows: [new TableRow({ children: [new TableCell({
      borders: hBorders,
      width: { size: 9360, type: WidthType.DXA },
      shading: { fill: LIGHT, type: ShadingType.CLEAR },
      margins: CM,
      children: [new Paragraph({ children: [
        new TextRun({ text: 'Warning: ', font: 'Arial', size: 22, bold: true, color: 'B91C1C' }),
        new TextRun({ text, font: 'Arial', size: 22, color: '7C2D12' })
      ]})]
    })]
    })]
  });
}

function space(before = 120, after = 120) {
  return new Paragraph({ spacing: { before, after }, children: [] });
}

function makeTable(headers, rows, colWidths) {
  const total = colWidths.reduce((a, b) => a + b, 0);
  const makeCell = (text, isHeader) => new TableCell({
    borders: isHeader ? hBorders : borders,
    width: { size: colWidths[0], type: WidthType.DXA },
    shading: { fill: isHeader ? MID : WHITE, type: ShadingType.CLEAR },
    margins: CM,
    children: [new Paragraph({ children: [
      new TextRun({ text, font: 'Arial', size: 20, bold: isHeader, color: isHeader ? DARK : '374151' })
    ]})]
  });

  const makeCellW = (text, isHeader, w) => new TableCell({
    borders: isHeader ? hBorders : borders,
    width: { size: w, type: WidthType.DXA },
    shading: { fill: isHeader ? MID : WHITE, type: ShadingType.CLEAR },
    margins: CM,
    children: [new Paragraph({ children: [
      new TextRun({ text, font: 'Arial', size: 20, bold: isHeader, color: isHeader ? DARK : '374151' })
    ]})]
  });

  const headerRow = new TableRow({
    children: headers.map((h, i) => makeCellW(h, true, colWidths[i]))
  });

  const dataRows = rows.map(row => new TableRow({
    children: row.map((cell, i) => makeCellW(cell, false, colWidths[i]))
  }));

  return new Table({
    width: { size: total, type: WidthType.DXA },
    columnWidths: colWidths,
    rows: [headerRow, ...dataRows]
  });
}

// ── Numbering references (each section gets its own ref to restart) ─────────

function numRef(ref) {
  return (text) => new Paragraph({
    numbering: { reference: ref, level: 0 },
    children: [new TextRun({ text, font: 'Arial', size: 22 })]
  });
}

// ── Document ───────────────────────────────────────────────────────────────

const s2  = numRef('s2-install');
const s3a = numRef('s3-create');
const s3b = numRef('s3-open');
const s3c = numRef('s3-delete');
const s4a = numRef('s4-create');
const s4c = numRef('s4-edit');
const s4d = numRef('s4-del');
const s5a = numRef('s5-insert');
const s6a = numRef('s6-run');
const s7a = numRef('s7-create');
const s7b = numRef('s7-switch');
const s9a = numRef('s9-set');
const s10a= numRef('s10-aws');
const s10b= numRef('s10-prox');
const s10c= numRef('s10-ws');

const numberingConfig = [
  'bullets','numbers',
  's2-install','s3-create','s3-open','s3-delete',
  's4-create','s4-edit','s4-del',
  's5-insert','s6-run',
  's7-create','s7-switch',
  's9-set','s10-aws','s10-prox','s10-ws'
].map(ref => ({
  reference: ref,
  levels: ref === 'bullets'
    ? [{ level: 0, format: LevelFormat.BULLET, text: '\u2022', alignment: AlignmentType.LEFT,
         style: { paragraph: { indent: { left: 720, hanging: 360 } } } }]
    : [{ level: 0, format: LevelFormat.DECIMAL, text: '%1.', alignment: AlignmentType.LEFT,
         style: { paragraph: { indent: { left: 720, hanging: 360 } } } }]
}));

const doc = new Document({
  numbering: { config: numberingConfig },

  styles: {
    default: { document: { run: { font: 'Arial', size: 24, color: '1F2937' } } },
    paragraphStyles: [
      { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true,
        run: { size: 36, bold: true, font: 'Arial', color: DARK },
        paragraph: { spacing: { before: 320, after: 160 }, outlineLevel: 0 } },
      { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true,
        run: { size: 28, bold: true, font: 'Arial', color: ACCENT2 },
        paragraph: { spacing: { before: 240, after: 120 }, outlineLevel: 1 } },
      { id: 'Heading3', name: 'Heading 3', basedOn: 'Normal', next: 'Normal', quickFormat: true,
        run: { size: 24, bold: true, font: 'Arial', color: ACCENT },
        paragraph: { spacing: { before: 180, after: 80 }, outlineLevel: 2 } },
    ]
  },

  sections: [
    // ── Cover Page ─────────────────────────────────────────────────────────
    {
      properties: {
        page: {
          size: { width: 12240, height: 15840 },
          margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 }
        }
      },
      children: [
        space(2880),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [new TextRun({ text: 'TerraStudio', font: 'Arial', size: 72, bold: true, color: ACCENT })]
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [new TextRun({ text: 'Web-Based Terraform Management Tool', font: 'Arial', size: 32, color: DARK })]
        }),
        space(240),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: ACCENT, space: 1 } },
          children: []
        }),
        space(240),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [new TextRun({ text: 'Complete User Guide', font: 'Arial', size: 36, bold: true, color: ACCENT2 })]
        }),
        space(480),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [new TextRun({ text: 'Version 1.0  \u2022  March 2026', font: 'Arial', size: 24, color: '6B7280' })]
        }),
        space(480),
        new Table({
          width: { size: 5040, type: WidthType.DXA },
          columnWidths: [5040],
          rows: [new TableRow({ children: [new TableCell({
            borders: hBorders,
            width: { size: 5040, type: WidthType.DXA },
            shading: { fill: LIGHT, type: ShadingType.CLEAR },
            margins: { top: 160, bottom: 160, left: 240, right: 240 },
            children: [
              new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Supported Providers', font: 'Arial', size: 22, bold: true, color: DARK })] }),
              space(80),
              new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'AWS  \u2022  Azure  \u2022  GCP  \u2022  vSphere  \u2022  Proxmox  \u2022  OpenStack', font: 'Arial', size: 20, color: ACCENT2 })] }),
            ]
          })]
          })]
        }),
        new Paragraph({ alignment: AlignmentType.CENTER, children: [new PageBreak()] })
      ]
    },

    // ── Main Content ───────────────────────────────────────────────────────
    {
      properties: {
        page: {
          size: { width: 12240, height: 15840 },
          margin: { top: 1080, right: 1080, bottom: 1080, left: 1080 }
        }
      },
      headers: {
        default: new Header({ children: [new Paragraph({
          border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: ACCENT, space: 1 } },
          tabStops: [{ type: TabStopType.RIGHT, position: TabStopPosition.MAX }],
          children: [
            new TextRun({ text: 'TerraStudio User Guide', font: 'Arial', size: 18, bold: true, color: ACCENT }),
            new TextRun({ text: '\tv1.0', font: 'Arial', size: 18, color: '9CA3AF' })
          ]
        })] })
      },
      footers: {
        default: new Footer({ children: [new Paragraph({
          border: { top: { style: BorderStyle.SINGLE, size: 2, color: MID, space: 1 } },
          tabStops: [{ type: TabStopType.RIGHT, position: TabStopPosition.MAX }],
          children: [
            new TextRun({ text: 'TerraStudio \u2013 Web-Based Terraform Management', font: 'Arial', size: 18, color: '9CA3AF' }),
            new TextRun({ text: '\tPage ', font: 'Arial', size: 18, color: '9CA3AF' }),
            new TextRun({ children: [PageNumber.CURRENT], font: 'Arial', size: 18, color: ACCENT })
          ]
        })] })
      },
      children: [

        // TOC
        heading1('Table of Contents'),
        new TableOfContents('Table of Contents', { hyperlink: true, headingStyleRange: '1-3' }),
        new Paragraph({ children: [new PageBreak()] }),

        // ── Section 1 ──────────────────────────────────────────────────────
        heading1('1. Introduction'),
        space(80),

        heading2('1.1 What is TerraStudio?'),
        p('TerraStudio is a web-based Terraform IDE (Integrated Development Environment) that allows you to manage infrastructure as code from your browser. It supports both on-premises and cloud infrastructure providers, eliminating the need to use the command line for Terraform operations.'),
        space(80),

        heading2('1.2 What is Terraform?'),
        p('Terraform is an open-source Infrastructure as Code (IaC) tool by HashiCorp. It lets you define, provision, and manage infrastructure using human-readable configuration files written in HCL (HashiCorp Configuration Language). Terraform works in three stages:'),
        bullet('Write \u2013 Define resources in .tf files'),
        bullet('Plan \u2013 Preview changes before applying'),
        bullet('Apply \u2013 Deploy infrastructure automatically'),
        space(80),

        heading2('1.3 Supported Providers'),
        makeTable(
          ['Provider', 'Type', 'Use Case'],
          [
            ['AWS (Amazon Web Services)', 'Cloud', 'EC2, VPC, S3, RDS, EKS, Lambda'],
            ['Microsoft Azure', 'Cloud', 'VMs, VNets, AKS, Storage, SQL'],
            ['Google Cloud Platform (GCP)', 'Cloud', 'Compute, GKE, Cloud Storage, SQL'],
            ['VMware vSphere', 'On-Premises', 'Virtual Machine cloning and management'],
            ['Proxmox VE', 'On-Premises', 'QEMU VMs and LXC Containers'],
            ['OpenStack', 'Private Cloud', 'Instances, Networks, Volumes, Floating IPs'],
          ],
          [3120, 1680, 4560]
        ),
        space(80),

        new Paragraph({ children: [new PageBreak()] }),

        // ── Section 2 ──────────────────────────────────────────────────────
        heading1('2. Getting Started'),
        space(80),

        heading2('2.1 Prerequisites'),
        p('Before using TerraStudio, ensure the following are installed:'),
        s2('Node.js (version 18 or later)'),
        s2('Terraform CLI (version 1.5 or later)'),
        s2('Git (optional, for version control)'),
        space(80),
        p('To verify Terraform is installed, open a terminal and run:'),
        new Paragraph({
          shading: { fill: 'F3F4F6', type: ShadingType.CLEAR },
          children: [new TextRun({ text: 'terraform version', font: 'Courier New', size: 20, color: ACCENT })]
        }),
        space(80),

        heading2('2.2 Installation'),
        s2('Download or clone the TerraStudio project to your computer'),
        s2('Open a terminal or command prompt in the project folder (D:\\Teraform tool)'),
        s2('Run: npm install'),
        s2('Start the TerraStudio server: node server.js'),
        s2('Open your web browser and navigate to: http://localhost:3000'),
        s2('TerraStudio is now running and ready to use'),
        space(80),

        heading2('2.3 Interface Overview'),
        makeTable(
          ['Area', 'Description'],
          [
            ['Top Bar', 'TerraStudio logo, project selector, workspace selector, Terraform version status, environment variables button, and help button'],
            ['Left Sidebar', 'File explorer with .tf file list and template library with provider filter buttons'],
            ['Center Editor', 'Main HCL code editor with syntax highlighting; tabs for Editor, State, Outputs, Variables'],
            ['Right Sidebar', 'All Terraform command buttons grouped by category, plus a status panel'],
            ['Bottom Terminal', 'Real-time terminal output showing Terraform command results with color-coded output'],
          ],
          [2160, 7200]
        ),
        space(80),

        new Paragraph({ children: [new PageBreak()] }),

        // ── Section 3 ──────────────────────────────────────────────────────
        heading1('3. Working with Projects'),
        space(80),

        heading2('3.1 Creating a New Project'),
        s3a('Click the "+" button next to the Project dropdown in the top bar'),
        s3a('Enter a project name (e.g., my-aws-infrastructure)'),
        s3a('Click "Create Project"'),
        s3a('The project folder is created inside the projects/ directory'),
        space(80),

        heading2('3.2 Opening an Existing Project'),
        s3b('Click the Project dropdown in the top bar'),
        s3b('Select your project from the list'),
        s3b('The file explorer and workspace information will load automatically'),
        space(80),

        heading2('3.3 Deleting a Project'),
        s3c('Select the project you want to delete'),
        s3c('Click the red trash icon next to the Project dropdown'),
        s3c('Confirm the deletion in the dialog box'),
        space(80),
        noteBox('Deleting a project removes all files permanently. Back up your .tf files before deleting.'),
        space(80),

        new Paragraph({ children: [new PageBreak()] }),

        // ── Section 4 ──────────────────────────────────────────────────────
        heading1('4. Managing Files'),
        space(80),

        heading2('4.1 Creating a New File'),
        s4a('Select your project first'),
        s4a('Click the "+" button in the FILES section of the left sidebar'),
        s4a('Enter a filename (e.g., main.tf, variables.tf)'),
        s4a('Use the Quick buttons to select standard Terraform filenames'),
        s4a('Click "Create File"'),
        space(80),

        heading2('4.2 Standard Terraform Files'),
        makeTable(
          ['Filename', 'Purpose'],
          [
            ['main.tf', 'Primary resource definitions'],
            ['variables.tf', 'Input variable declarations'],
            ['outputs.tf', 'Output value declarations'],
            ['versions.tf', 'Terraform and provider version constraints'],
            ['backend.tf', 'Remote state backend configuration'],
            ['terraform.tfvars', 'Variable values (not committed to version control)'],
            ['.terraform.lock.hcl', 'Provider dependency lock file (auto-generated)'],
          ],
          [2880, 6480]
        ),
        space(80),

        heading2('4.3 Editing Files'),
        s4c('Click any file in the file explorer to open it in the editor'),
        s4c('Edit the HCL code with full syntax highlighting'),
        s4c('Press Ctrl+S to save the file'),
        s4c('A dot (\u25cf) appears in the file badge when there are unsaved changes'),
        space(80),

        heading2('4.4 Deleting Files'),
        s4d('Hover over the file in the file explorer'),
        s4d('Click the trash icon that appears on the right'),
        s4d('Confirm the deletion'),
        space(80),

        new Paragraph({ children: [new PageBreak()] }),

        // ── Section 5 ──────────────────────────────────────────────────────
        heading1('5. Using Templates'),
        space(80),

        heading2('5.1 What Are Templates?'),
        p('Templates are pre-written, ready-to-use Terraform configuration files for common infrastructure patterns. TerraStudio includes 23 built-in templates covering all supported providers.'),
        space(80),

        heading2('5.2 Template Categories'),
        makeTable(
          ['Category', 'Templates Available'],
          [
            ['Provider Configs', 'AWS, Azure, GCP, vSphere, Proxmox, OpenStack provider blocks'],
            ['Compute', 'AWS EC2+VPC, Azure VM, GCP Compute Instance, vSphere VM, Proxmox VM, Proxmox LXC, OpenStack Instance'],
            ['Storage', 'AWS S3 Bucket with versioning and encryption'],
            ['Databases', 'AWS RDS (MySQL/PostgreSQL)'],
            ['Kubernetes', 'AWS EKS, Azure AKS, GCP GKE clusters'],
            ['Backends', 'AWS S3 Backend, Azure Blob Backend, GCP GCS Backend'],
            ['Utilities', 'Common variables.tf, Common outputs.tf'],
          ],
          [2160, 7200]
        ),
        space(80),

        heading2('5.3 Inserting a Template'),
        s5a('In the left sidebar, click a provider filter button (AWS, AZ, GCP, VS, PX, OS) or leave on "All"'),
        s5a('Browse the template list and click the template you want'),
        s5a('In the dialog, choose the target file (create new or append to existing)'),
        s5a('Click "Insert Template"'),
        s5a('The template code is inserted into the file and opened in the editor'),
        space(80),

        heading2('5.4 Provider Filter Buttons'),
        makeTable(
          ['Button', 'Provider'],
          [
            ['All', 'Show all templates'],
            ['AWS', 'Amazon Web Services templates'],
            ['AZ', 'Microsoft Azure templates'],
            ['GCP', 'Google Cloud Platform templates'],
            ['VS', 'VMware vSphere templates'],
            ['PX', 'Proxmox VE templates'],
            ['OS', 'OpenStack templates'],
          ],
          [1440, 7920]
        ),
        space(80),

        new Paragraph({ children: [new PageBreak()] }),

        // ── Section 6 ──────────────────────────────────────────────────────
        heading1('6. Running Terraform Commands'),
        space(80),

        heading2('6.1 Command Panel Overview'),
        p('All Terraform commands are available in the right sidebar under the COMMANDS section. Commands are grouped into: SETUP, EXECUTION, STATE, and UTILITIES.'),
        space(80),

        heading2('6.2 Command Reference'),
        makeTable(
          ['Command', 'Description', 'When to Use'],
          [
            ['terraform init', 'Initialize working directory, download providers', 'First time, or after changing providers'],
            ['terraform validate', 'Check configuration syntax and validity', 'Before planning to catch errors'],
            ['terraform fmt', 'Auto-format all .tf files to canonical style', 'Keep code clean and consistent'],
            ['terraform plan', 'Preview infrastructure changes', 'Before applying to review what will change'],
            ['terraform apply', 'Create or update infrastructure', 'Deploy changes to infrastructure'],
            ['terraform destroy', 'Remove all managed infrastructure', 'Tear down environments'],
            ['terraform show', 'Display current state in human-readable form', 'Inspect deployed resources'],
            ['terraform output', 'Show output values from state', 'Get IP addresses, endpoints, etc.'],
            ['terraform state list', 'List all resources tracked in state', 'See what Terraform manages'],
            ['terraform providers', 'Show required providers and versions', 'Debug provider configuration'],
            ['terraform version', 'Show Terraform version information', 'Verify installation'],
            ['terraform graph', 'Output dependency graph in DOT format', 'Visualize resource relationships'],
          ],
          [2160, 3600, 3600]
        ),
        space(80),

        heading2('6.3 Running a Command'),
        s6a('Select your project from the dropdown'),
        s6a('Click the desired command button in the right sidebar'),
        s6a('Watch the real-time output in the Terminal panel at the bottom'),
        s6a('Green output indicates success; red indicates errors'),
        space(80),

        heading2('6.4 Apply and Destroy Confirmation'),
        p('For terraform apply and terraform destroy, a confirmation dialog appears:'),
        bullet('Review the command description carefully'),
        bullet('Check "Auto-approve" to skip the interactive prompt (recommended for scripted use)'),
        bullet('Click "Confirm & Run" to proceed or "Cancel" to abort'),
        space(80),
        noteBox('terraform destroy permanently removes all infrastructure. Always run terraform plan first to review what will be deleted.'),
        space(80),

        heading2('6.5 Custom Commands'),
        p('Use the custom command input at the bottom of the COMMANDS panel to run any terraform command with specific flags. Example:'),
        new Paragraph({
          shading: { fill: 'F3F4F6', type: ShadingType.CLEAR },
          children: [new TextRun({ text: 'plan -target=aws_instance.web -out=myplan.tfplan', font: 'Courier New', size: 20, color: ACCENT })]
        }),
        space(80),

        heading2('6.6 Stopping a Running Command'),
        p('Click the red stop button (\u25a0) that appears next to the COMMANDS header while a command is running. This sends a termination signal to the Terraform process.'),
        space(80),

        new Paragraph({ children: [new PageBreak()] }),

        // ── Section 7 ──────────────────────────────────────────────────────
        heading1('7. Managing Workspaces'),
        space(80),

        heading2('7.1 What Are Workspaces?'),
        p('Terraform workspaces allow you to maintain separate state files for the same configuration. This is ideal for managing multiple environments (dev, staging, prod) without duplicating code.'),
        space(80),

        heading2('7.2 Creating a New Workspace'),
        s7a('Click the "+" button next to the Workspace dropdown'),
        s7a('Enter a workspace name (e.g., dev, staging, prod)'),
        s7a('Click "Create Workspace"'),
        s7a('TerraStudio runs terraform workspace new automatically'),
        space(80),

        heading2('7.3 Switching Workspaces'),
        s7b('Click the Workspace dropdown in the top bar'),
        s7b('Select the target workspace'),
        s7b('TerraStudio runs terraform workspace select automatically'),
        s7b('All subsequent commands run in the selected workspace context'),
        space(80),

        heading2('7.4 Common Workspace Names'),
        makeTable(
          ['Name', 'Purpose'],
          [
            ['default', 'Standard single-environment setup'],
            ['dev', 'Development environment'],
            ['staging', 'Pre-production testing environment'],
            ['prod', 'Production environment'],
          ],
          [1800, 7560]
        ),
        space(80),

        new Paragraph({ children: [new PageBreak()] }),

        // ── Section 8 ──────────────────────────────────────────────────────
        heading1('8. State Management'),
        space(80),

        heading2('8.1 Viewing State'),
        p('Click the "State" tab in the center editor area after running terraform apply. The state viewer shows all managed resources grouped by type with their full attribute lists.'),
        space(80),

        heading2('8.2 Viewing Outputs'),
        p('Click the "Outputs" tab to see all terraform output values defined in your configuration. Each output shows its name, value (with copy button), and sensitive outputs are masked.'),
        space(80),

        heading2('8.3 Managing Variables'),
        p('Click the "Variables" tab to edit your terraform.tfvars file directly. Enter key-value pairs and click "Save tfvars" to persist them. These values are automatically passed to all terraform commands.'),
        space(80),

        heading2('8.4 Remote State Backends'),
        p('For team environments, configure a remote backend using the provided templates:'),
        bullet('AWS S3 Backend \u2013 Stores state in S3 with DynamoDB locking'),
        bullet('Azure Blob Storage \u2013 Stores state in Azure Storage with blob leasing'),
        bullet('GCP Cloud Storage \u2013 Stores state in a GCS bucket'),
        space(80),

        new Paragraph({ children: [new PageBreak()] }),

        // ── Section 9 ──────────────────────────────────────────────────────
        heading1('9. Environment Variables'),
        space(80),

        heading2('9.1 Setting Environment Variables'),
        p('Cloud provider credentials are passed as environment variables to Terraform commands. To configure:'),
        s9a('Click the lock icon (\ud83d\udd12) in the top right of the toolbar'),
        s9a('Click "+ Add Variable" to add a new key-value pair'),
        s9a('Use the preset buttons to pre-fill common credential fields'),
        s9a('Click "Save" to store the variables for the session'),
        space(80),

        heading2('9.2 Provider Credential Variables'),
        makeTable(
          ['Provider', 'Environment Variables Required'],
          [
            ['AWS', 'AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_DEFAULT_REGION'],
            ['Azure', 'ARM_CLIENT_ID, ARM_CLIENT_SECRET, ARM_SUBSCRIPTION_ID, ARM_TENANT_ID'],
            ['GCP', 'GOOGLE_PROJECT, GOOGLE_CREDENTIALS (path to service account JSON)'],
            ['vSphere', 'Set credentials in terraform.tfvars (vsphere_user, vsphere_password, vsphere_server)'],
            ['Proxmox', 'Set credentials in terraform.tfvars (proxmox_endpoint, proxmox_api_token)'],
            ['OpenStack', 'Set credentials in terraform.tfvars or use clouds.yaml'],
          ],
          [1800, 7560]
        ),
        space(80),
        new Paragraph({
          shading: { fill: LIGHT, type: ShadingType.CLEAR },
          children: [
            new TextRun({ text: 'Note: ', font: 'Arial', size: 20, bold: true, color: ACCENT }),
            new TextRun({ text: 'Environment variables are stored in memory only and are cleared when you close the browser tab.', font: 'Arial', size: 20, color: ACCENT2 })
          ]
        }),
        space(80),

        new Paragraph({ children: [new PageBreak()] }),

        // ── Section 10 ────────────────────────────────────────────────────
        heading1('10. Typical Workflows'),
        space(80),

        heading2('10.1 Deploy AWS Infrastructure (Example)'),
        s10a('Create a new project: Click "+" and name it "aws-production"'),
        s10a('Insert AWS Provider template: Click AWS filter, select "AWS Provider", insert into versions.tf'),
        s10a('Insert EC2+VPC template: Click AWS filter, select "AWS EC2 + VPC", insert into main.tf'),
        s10a('Set credentials: Click lock icon, add AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY'),
        s10a('Set variables: Click Variables tab, enter aws_region = "us-east-1" and prefix = "prod"'),
        s10a('Save tfvars: Click "Save tfvars"'),
        s10a('Initialize: Click "terraform init" to download the AWS provider'),
        s10a('Validate: Click "terraform validate" to check for syntax errors'),
        s10a('Plan: Click "terraform plan" to review changes in the terminal'),
        s10a('Apply: Click "terraform apply", confirm in the dialog, infrastructure is deployed'),
        s10a('View outputs: Click the Outputs tab to see the EC2 public IP'),
        space(80),

        heading2('10.2 Deploy Proxmox VM (On-Premises Example)'),
        s10b('Create a new project: "proxmox-vms"'),
        s10b('Insert Proxmox Provider template into versions.tf'),
        s10b('Insert Proxmox QEMU VM template into main.tf'),
        s10b('Edit variables.tf: Set proxmox_endpoint, proxmox_node, template_vm_id, vm_id'),
        s10b('Create terraform.tfvars with your Proxmox API token'),
        s10b('Run terraform init, then terraform plan, then terraform apply'),
        space(80),

        heading2('10.3 Multi-Environment with Workspaces'),
        s10c('Create a project with your infrastructure code'),
        s10c('Create workspace "dev": Click "+", type dev, click Create'),
        s10c('Run terraform apply to create dev environment resources'),
        s10c('Switch workspace to "prod" using the Workspace dropdown'),
        s10c('Run terraform apply to create identical prod resources with separate state'),
        space(80),

        new Paragraph({ children: [new PageBreak()] }),

        // ── Section 11 ────────────────────────────────────────────────────
        heading1('11. Troubleshooting'),
        space(80),

        makeTable(
          ['Problem', 'Cause', 'Solution'],
          [
            ['"Terraform not found" in status bar', 'Terraform CLI not installed or not in PATH', 'Install Terraform and restart the server'],
            ['"WebSocket not connected" message', 'Server not running or browser disconnected', 'Refresh the page or restart node server.js'],
            ['terraform init fails', 'No internet connection or provider registry unreachable', 'Check internet connection; verify provider source in versions.tf'],
            ['terraform apply requires confirmation', 'Auto-approve not checked', 'Check the "Auto-approve" checkbox in the confirmation dialog'],
            ['State file not found', 'terraform apply has not been run yet', 'Run terraform init then terraform apply first'],
            ['Provider authentication error', 'Incorrect credentials', 'Verify environment variables or tfvars credentials are correct'],
            ['Port 3000 already in use', 'Another process using the port', 'Run: PORT=3001 node server.js'],
          ],
          [2800, 2480, 4080]
        ),
        space(80),

        new Paragraph({ children: [new PageBreak()] }),

        // ── Section 12 ────────────────────────────────────────────────────
        heading1('12. Keyboard Shortcuts'),
        space(80),

        makeTable(
          ['Shortcut', 'Action'],
          [
            ['Ctrl+S', 'Save the current file'],
            ['Ctrl+/', 'Toggle comment on selected lines'],
            ['Escape', 'Close any open modal dialog'],
          ],
          [2160, 7200]
        ),
        space(80),

        new Paragraph({ children: [new PageBreak()] }),

        // ── Section 13 ────────────────────────────────────────────────────
        heading1('13. File Structure Reference'),
        space(80),

        p('The TerraStudio server stores all projects in the projects/ subdirectory:'),
        space(80),
        new Paragraph({
          shading: { fill: 'F3F4F6', type: ShadingType.CLEAR },
          children: [new TextRun({ text: 'D:\\Teraform tool\\', font: 'Courier New', size: 20, bold: true, color: DARK })]
        }),
        new Paragraph({
          shading: { fill: 'F3F4F6', type: ShadingType.CLEAR },
          children: [new TextRun({ text: '\u251c\u2500\u2500 server.js          (Backend server)', font: 'Courier New', size: 20, color: '374151' })]
        }),
        new Paragraph({
          shading: { fill: 'F3F4F6', type: ShadingType.CLEAR },
          children: [new TextRun({ text: '\u251c\u2500\u2500 templates.js       (Template library)', font: 'Courier New', size: 20, color: '374151' })]
        }),
        new Paragraph({
          shading: { fill: 'F3F4F6', type: ShadingType.CLEAR },
          children: [new TextRun({ text: '\u251c\u2500\u2500 package.json       (Node.js dependencies)', font: 'Courier New', size: 20, color: '374151' })]
        }),
        new Paragraph({
          shading: { fill: 'F3F4F6', type: ShadingType.CLEAR },
          children: [new TextRun({ text: '\u251c\u2500\u2500 public\\', font: 'Courier New', size: 20, color: '374151' })]
        }),
        new Paragraph({
          shading: { fill: 'F3F4F6', type: ShadingType.CLEAR },
          children: [new TextRun({ text: '\u2502   \u251c\u2500\u2500 index.html     (Web interface)', font: 'Courier New', size: 20, color: '374151' })]
        }),
        new Paragraph({
          shading: { fill: 'F3F4F6', type: ShadingType.CLEAR },
          children: [new TextRun({ text: '\u2502   \u251c\u2500\u2500 style.css      (Styles)', font: 'Courier New', size: 20, color: '374151' })]
        }),
        new Paragraph({
          shading: { fill: 'F3F4F6', type: ShadingType.CLEAR },
          children: [new TextRun({ text: '\u2502   \u2514\u2500\u2500 app.js         (Frontend logic)', font: 'Courier New', size: 20, color: '374151' })]
        }),
        new Paragraph({
          shading: { fill: 'F3F4F6', type: ShadingType.CLEAR },
          children: [new TextRun({ text: '\u2514\u2500\u2500 projects\\', font: 'Courier New', size: 20, color: '374151' })]
        }),
        new Paragraph({
          shading: { fill: 'F3F4F6', type: ShadingType.CLEAR },
          children: [new TextRun({ text: '    \u2514\u2500\u2500 my-project\\', font: 'Courier New', size: 20, color: '374151' })]
        }),
        new Paragraph({
          shading: { fill: 'F3F4F6', type: ShadingType.CLEAR },
          children: [new TextRun({ text: '        \u251c\u2500\u2500 main.tf', font: 'Courier New', size: 20, color: '374151' })]
        }),
        new Paragraph({
          shading: { fill: 'F3F4F6', type: ShadingType.CLEAR },
          children: [new TextRun({ text: '        \u251c\u2500\u2500 variables.tf', font: 'Courier New', size: 20, color: '374151' })]
        }),
        new Paragraph({
          shading: { fill: 'F3F4F6', type: ShadingType.CLEAR },
          children: [new TextRun({ text: '        \u251c\u2500\u2500 outputs.tf', font: 'Courier New', size: 20, color: '374151' })]
        }),
        new Paragraph({
          shading: { fill: 'F3F4F6', type: ShadingType.CLEAR },
          children: [new TextRun({ text: '        \u251c\u2500\u2500 versions.tf', font: 'Courier New', size: 20, color: '374151' })]
        }),
        new Paragraph({
          shading: { fill: 'F3F4F6', type: ShadingType.CLEAR },
          children: [new TextRun({ text: '        \u2514\u2500\u2500 terraform.tfvars', font: 'Courier New', size: 20, color: '374151' })]
        }),
        space(80),

        new Paragraph({ children: [new PageBreak()] }),

        // ── Section 14 ────────────────────────────────────────────────────
        heading1('14. Best Practices'),
        space(80),

        heading2('14.1 File Organization'),
        bullet('Always create separate files for resources, variables, and outputs'),
        bullet('Use versions.tf to pin provider versions for reproducibility'),
        bullet('Never commit terraform.tfvars with sensitive values to version control'),
        bullet('Add .terraform/ and *.tfstate to your .gitignore file'),
        space(80),

        heading2('14.2 State Management'),
        bullet('Use a remote backend (S3, Azure Blob, GCS) for team environments'),
        bullet('Enable state file versioning for recovery from corruption'),
        bullet('Use separate workspaces for separate environments'),
        bullet('Never manually edit the terraform.tfstate file'),
        space(80),

        heading2('14.3 Security'),
        bullet('Store credentials in environment variables, not in .tf files'),
        bullet('Mark sensitive variables with sensitive = true in variables.tf'),
        bullet('Use IAM roles and least-privilege access for cloud credentials'),
        bullet('Rotate API tokens regularly for Proxmox and OpenStack'),
        space(80),

        new Paragraph({ children: [new PageBreak()] }),

        // ── Appendix ──────────────────────────────────────────────────────
        heading1('Appendix: Quick Reference Card'),
        space(80),

        heading2('Terraform Workflow (in order)'),
        makeTable(
          ['Step', 'Command', 'Purpose'],
          [
            ['1', 'terraform init', 'One-time setup per project, downloads providers'],
            ['2', 'terraform validate', 'Check for configuration errors'],
            ['3', 'terraform fmt', 'Format code to canonical style'],
            ['4', 'terraform plan', 'Preview changes before applying'],
            ['5', 'terraform apply', 'Deploy infrastructure'],
            ['6', 'terraform output', 'View results and exported values'],
            ['7', 'terraform destroy', 'Remove all resources when done'],
          ],
          [720, 2880, 5760]
        ),
        space(80),

        heading2('Provider Registry URLs'),
        makeTable(
          ['Provider', 'Registry URL'],
          [
            ['AWS', 'registry.terraform.io/providers/hashicorp/aws'],
            ['Azure', 'registry.terraform.io/providers/hashicorp/azurerm'],
            ['GCP', 'registry.terraform.io/providers/hashicorp/google'],
            ['vSphere', 'registry.terraform.io/providers/hashicorp/vsphere'],
            ['Proxmox', 'registry.terraform.io/providers/bpg/proxmox'],
            ['OpenStack', 'registry.terraform.io/providers/terraform-provider-openstack/openstack'],
          ],
          [1440, 7920]
        ),
        space(80),

        space(240),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          border: { top: { style: BorderStyle.SINGLE, size: 4, color: ACCENT, space: 1 } },
          children: [new TextRun({ text: 'TerraStudio v1.0  \u2014  Complete User Guide  \u2014  March 2026', font: 'Arial', size: 18, color: '9CA3AF' })]
        }),
      ]
    }
  ]
});

Packer.toBuffer(doc).then(buffer => {
  const outPath = path.join('D:\\Teraform tool', 'TerraStudio User Guide.docx');
  fs.writeFileSync(outPath, buffer);
  console.log('Created:', outPath);
}).catch(err => {
  console.error('Error:', err);
  process.exit(1);
});
