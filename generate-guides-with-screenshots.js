const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, ImageRun,
  Header, Footer, AlignmentType, LevelFormat, HeadingLevel, BorderStyle,
  WidthType, ShadingType, PageNumber, PageBreak, TabStopType, TabStopPosition,
  TableOfContents
} = require('docx');
const fs = require('fs');
const path = require('path');

const SHOTS = 'D:\\Teraform tool\\screenshots';
const OUT   = 'D:\\Teraform tool';

// ── Theme ──────────────────────────────────────────────────────────────────
const C = {
  accent:  '4F46E5', purple: '6D28D9', light: 'EEF2FF', mid: 'C7D2FE',
  green:   '065F46', greenBg: 'D1FAE5', greenBdr: '059669',
  amber:   '92400E', amberBg: 'FEF3C7', amberBdr: 'D97706',
  red:     '991B1B', redBg: 'FEE2E2',   redBdr: 'DC2626',
  blue:    '1E40AF', blueBg: 'DBEAFE',
  dark:    '1E1B4B', gray: 'F3F4F6',   grayText: '374151', muted: '6B7280',
  white:   'FFFFFF',
};

const bdr  = (c) => ({ style: BorderStyle.SINGLE, size: 1, color: c });
const bdrs = (c) => ({ top: bdr(c), bottom: bdr(c), left: bdr(c), right: bdr(c) });
const CM   = { top: 80, bottom: 80, left: 140, right: 140 };

// ── Image helper ──────────────────────────────────────────────────────────
function img(filename, captionText, targetW = 620) {
  const imgPath = path.join(SHOTS, filename);
  if (!fs.existsSync(imgPath)) { console.warn('Missing:', filename); return gap(40); }
  // Hardcoded sizes from PIL inspection
  const sizes = {
    '01_full_interface.png':    [1400, 800],
    '02_top_bar.png':           [1400, 52],
    '03_left_sidebar.png':      [220,  700],
    '04_right_sidebar.png':     [225,  700],
    '05_welcome_screen.png':    [955,  700],
    '06_terminal_panel.png':    [1400, 200],
    '07_new_project_modal.png': [1400, 800],
    '08_new_file_modal.png':    [1400, 800],
    '09_interface_with_project.png': [1400, 800],
    '10_file_explorer.png':     [220,  400],
    '11_editor_with_code.png':  [1400, 800],
    '12_editor_tabs.png':       [955,  60],
    '13_templates_panel.png':   [220,  500],
    '14_commands_panel.png':    [225,  750],
    '15_env_vars_modal.png':    [1400, 800],
    '16_help_modal.png':        [1400, 800],
    '17_workspace_modal.png':   [1400, 800],
    '18_apply_confirm_modal.png':[1400, 800],
    '19_state_tab.png':         [955,  700],
    '20_outputs_tab.png':       [955,  700],
    '21_variables_tab.png':     [955,  700],
    '22_template_insert_modal.png': [1400, 800],
  };
  const [nW, nH] = sizes[filename] || [800, 500];
  const w = Math.min(targetW, nW);
  const h = Math.round(w * nH / nW);
  const data = fs.readFileSync(imgPath);
  const items = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [new ImageRun({
        type: 'png', data,
        transformation: { width: w, height: h },
        altText: { title: captionText, description: captionText, name: captionText }
      })]
    })
  ];
  if (captionText) {
    items.push(new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [new TextRun({ text: captionText, font: 'Arial', size: 18, italics: true, color: C.muted })]
    }));
  }
  items.push(gap(80));
  return items;
}

// ── Common helpers ─────────────────────────────────────────────────────────
function h1(t) { return new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text: t, font: 'Arial', size: 36, bold: true, color: C.dark })] }); }
function h2(t) { return new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: t, font: 'Arial', size: 28, bold: true, color: C.purple })] }); }
function h3(t) { return new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun({ text: t, font: 'Arial', size: 24, bold: true, color: C.accent })] }); }
function para(t) { return new Paragraph({ children: [new TextRun({ text: t, font: 'Arial', size: 22, color: C.grayText })] }); }
function gap(n = 100) { return new Paragraph({ spacing: { before: n, after: n }, children: [] }); }
function bul(t) { return new Paragraph({ numbering: { reference: 'bul', level: 0 }, children: [new TextRun({ text: t, font: 'Arial', size: 22, color: C.grayText })] }); }
function num(ref) { return (t) => new Paragraph({ numbering: { reference: ref, level: 0 }, children: [new TextRun({ text: t, font: 'Arial', size: 22, color: C.grayText })] }); }
function code(t) { return new Paragraph({ shading: { fill: C.gray, type: ShadingType.CLEAR }, indent: { left: 360 }, children: [new TextRun({ text: t, font: 'Courier New', size: 20, color: C.accent })] }); }
function pb() { return new Paragraph({ children: [new PageBreak()] }); }

function callout(icon, title, body, fill, bc, tc) {
  return new Table({ width: { size: 9360, type: WidthType.DXA }, columnWidths: [9360],
    rows: [new TableRow({ children: [new TableCell({
      borders: bdrs(bc), width: { size: 9360, type: WidthType.DXA },
      shading: { fill, type: ShadingType.CLEAR },
      margins: { top: 100, bottom: 100, left: 180, right: 180 },
      children: [new Paragraph({ children: [
        new TextRun({ text: icon + ' ' + title + ': ', font: 'Arial', size: 22, bold: true, color: tc }),
        new TextRun({ text: body, font: 'Arial', size: 22, color: tc })
      ]})]
    })]
    })]
  });
}
const tip     = (t, b) => callout('\u2714', t, b, C.greenBg, C.greenBdr, C.green);
const warning = (t, b) => callout('\u26A0', t, b, C.amberBg, C.amberBdr, C.amber);
const danger  = (t, b) => callout('\u2716', t, b, C.redBg,   C.redBdr,   C.red);
const info    = (t, b) => callout('\u2139', t, b, C.blueBg,  C.accent,   C.blue);

function tbl(headers, rows, widths) {
  const total = widths.reduce((a,b)=>a+b,0);
  const cell = (t,i,hdr) => new TableCell({
    borders: hdr ? bdrs(C.accent) : bdrs(C.mid),
    width: { size: widths[i], type: WidthType.DXA },
    shading: { fill: hdr ? C.mid : C.white, type: ShadingType.CLEAR },
    margins: CM,
    children: [new Paragraph({ children: [new TextRun({ text: t, font: 'Arial', size: 20, bold: hdr, color: hdr ? C.dark : C.grayText })] })]
  });
  return new Table({
    width: { size: total, type: WidthType.DXA }, columnWidths: widths,
    rows: [
      new TableRow({ children: headers.map((h,i)=>cell(h,i,true)) }),
      ...rows.map(r => new TableRow({ children: r.map((c,i)=>cell(c,i,false)) }))
    ]
  });
}

function stdSection(title) {
  return {
    headers: { default: new Header({ children: [new Paragraph({
      border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: C.accent, space: 1 } },
      tabStops: [{ type: TabStopType.RIGHT, position: TabStopPosition.MAX }],
      children: [
        new TextRun({ text: 'TerraStudio \u2013 ' + title, font: 'Arial', size: 18, bold: true, color: C.accent }),
        new TextRun({ text: '\tv1.0', font: 'Arial', size: 18, color: C.muted })
      ]
    })] }) },
    footers: { default: new Footer({ children: [new Paragraph({
      border: { top: { style: BorderStyle.SINGLE, size: 2, color: C.mid, space: 1 } },
      tabStops: [{ type: TabStopType.RIGHT, position: TabStopPosition.MAX }],
      children: [
        new TextRun({ text: title, font: 'Arial', size: 18, color: C.muted }),
        new TextRun({ text: '\tPage ', font: 'Arial', size: 18, color: C.muted }),
        new TextRun({ children: [PageNumber.CURRENT], font: 'Arial', size: 18, color: C.accent })
      ]
    })] }) }
  };
}

// ── Numbering ──────────────────────────────────────────────────────────────
const numRefs = ['bul','n1','n2','n3','n4','n5','n6','n7','n8','n9','n10','n11','n12','n13','n14','n15','n16','n17','n18','n19','n20'];
const numCfg = numRefs.map(ref => ({
  reference: ref,
  levels: ref === 'bul'
    ? [{ level:0, format: LevelFormat.BULLET, text:'\u2022', alignment: AlignmentType.LEFT, style:{ paragraph:{ indent:{ left:720, hanging:360 } } } }]
    : [{ level:0, format: LevelFormat.DECIMAL, text:'%1.', alignment: AlignmentType.LEFT, style:{ paragraph:{ indent:{ left:720, hanging:360 } } } }]
}));

const styles = {
  default: { document: { run: { font: 'Arial', size: 22, color: C.grayText } } },
  paragraphStyles: [
    { id:'Heading1', name:'Heading 1', basedOn:'Normal', next:'Normal', quickFormat:true,
      run:{ size:36, bold:true, font:'Arial', color:C.dark },
      paragraph:{ spacing:{ before:400, after:200 }, outlineLevel:0 } },
    { id:'Heading2', name:'Heading 2', basedOn:'Normal', next:'Normal', quickFormat:true,
      run:{ size:28, bold:true, font:'Arial', color:C.purple },
      paragraph:{ spacing:{ before:280, after:140 }, outlineLevel:1 } },
    { id:'Heading3', name:'Heading 3', basedOn:'Normal', next:'Normal', quickFormat:true,
      run:{ size:24, bold:true, font:'Arial', color:C.accent },
      paragraph:{ spacing:{ before:200, after:100 }, outlineLevel:2 } },
  ]
};

// ── Flatten helper (img returns array) ────────────────────────────────────
function flat(...items) {
  return items.flat(Infinity).filter(Boolean);
}

// ══════════════════════════════════════════════════════════════════════════
//  USER GUIDE
// ══════════════════════════════════════════════════════════════════════════
function buildUserGuide() {
  const n = (ref) => num(ref);
  const n1=n('n1'),n2=n('n2'),n3=n('n3'),n4=n('n4'),n5=n('n5'),n6=n('n6');
  const n7=n('n7'),n8=n('n8'),n9=n('n9'),n10=n('n10'),n11=n('n11'),n12=n('n12');
  const n13=n('n13'),n14=n('n14'),n15=n('n15'),n16=n('n16'),n17=n('n17'),n18=n('n18');

  const children = flat(
    // TOC
    h1('Table of Contents'),
    new TableOfContents('Table of Contents', { hyperlink:true, headingStyleRange:'1-3' }),
    pb(),

    // ── 1. Introduction ────────────────────────────────────────────────
    h1('1. Introduction'),
    gap(60),
    h2('1.1 What is TerraStudio?'),
    para('TerraStudio is a web-based Terraform IDE that lets you manage infrastructure as code from your browser, supporting both on-premises and cloud providers.'),
    gap(80),
    ...img('01_full_interface.png', 'Figure 1 \u2013 TerraStudio main interface', 620),

    h2('1.2 What is Terraform?'),
    para('Terraform is an open-source Infrastructure as Code tool by HashiCorp. It uses HCL files to define, provision, and manage infrastructure. The workflow is:'),
    bul('Write \u2013 Define resources in .tf files'),
    bul('Plan \u2013 Preview changes before applying'),
    bul('Apply \u2013 Deploy infrastructure automatically'),
    gap(80),

    h2('1.3 Supported Providers'),
    tbl(['Provider','Type','Use Case'],[
      ['AWS (Amazon Web Services)','Cloud','EC2, VPC, S3, RDS, EKS, Lambda'],
      ['Microsoft Azure','Cloud','VMs, VNets, AKS, Storage, SQL'],
      ['Google Cloud Platform','Cloud','Compute, GKE, Cloud Storage, SQL'],
      ['VMware vSphere','On-Premises','Virtual Machine cloning & management'],
      ['Proxmox VE','On-Premises','QEMU VMs and LXC Containers'],
      ['OpenStack','Private Cloud','Instances, Networks, Volumes, Floating IPs'],
    ],[2880,1440,4320]),
    gap(80), pb(),

    // ── 2. Getting Started ──────────────────────────────────────────────
    h1('2. Getting Started'),
    gap(60),
    h2('2.1 Prerequisites'),
    para('Ensure the following are installed before starting:'),
    n1('Node.js v18 or later'),
    n1('Terraform CLI v1.5 or later'),
    n1('Git (optional, for version control)'),
    gap(60),
    para('Verify Terraform in a terminal:'), code('terraform version'), gap(80),

    h2('2.2 Installation'),
    n2('Navigate to the TerraStudio project folder: D:\\Teraform tool'),
    n2('Install dependencies:'), code('npm install'),
    n2('Start the server:'), code('node server.js'),
    n2('Open browser at: http://localhost:3000'),
    gap(80),

    h2('2.3 Interface Overview'),
    para('The interface has five main areas shown below:'),
    gap(60),
    ...img('01_full_interface.png', 'Figure 2 \u2013 Five main interface areas: Top Bar, Left Sidebar, Center Editor, Right Sidebar, Terminal', 620),
    tbl(['Area','Location','What It Does'],[
      ['Top Bar','Top of screen','Project/workspace selection, credentials, status, help'],
      ['Left Sidebar','Left column','File explorer + 23 built-in Terraform templates'],
      ['Center Editor','Middle','HCL code editor with State, Outputs, Variables tabs'],
      ['Right Sidebar','Right column','All Terraform command buttons (init, plan, apply, etc.)'],
      ['Terminal Panel','Bottom','Real-time Terraform output with color coding'],
    ],[1440,1440,5760]),
    gap(80),

    h3('Top Bar'),
    ...img('02_top_bar.png', 'Figure 3 \u2013 Top bar controls', 620),
    gap(80),

    h3('Left Sidebar \u2013 Files & Templates'),
    ...img('03_left_sidebar.png', 'Figure 4 \u2013 Left sidebar: file explorer (top) and template library (below)', 200),
    gap(80),

    h3('Right Sidebar \u2013 Commands'),
    ...img('04_right_sidebar.png', 'Figure 5 \u2013 Commands panel with all Terraform buttons', 200),
    gap(80), pb(),

    // ── 3. Projects ────────────────────────────────────────────────────
    h1('3. Working with Projects'),
    gap(60),
    h2('3.1 Creating a New Project'),
    n3('Click the [+] button next to the Project dropdown in the top bar'),
    n3('Enter a project name (e.g., my-aws-infrastructure)'),
    n3('Click "Create Project"'),
    gap(60),
    ...img('07_new_project_modal.png', 'Figure 6 \u2013 New Project dialog', 620),

    h2('3.2 Opening an Existing Project'),
    n4('Click the Project dropdown in the top bar'),
    n4('Select your project from the list'),
    n4('The file explorer and workspace information load automatically'),
    gap(60),
    ...img('09_interface_with_project.png', 'Figure 7 \u2013 Interface with a project loaded showing files in the sidebar', 620),

    h2('3.3 Deleting a Project'),
    para('Select the project, click the red trash icon next to the dropdown, then confirm in the dialog.'),
    danger('Permanent Deletion', 'Deleting a project removes ALL files permanently. Back up .tf files first.'),
    gap(80), pb(),

    // ── 4. Managing Files ──────────────────────────────────────────────
    h1('4. Managing Files'),
    gap(60),
    h2('4.1 Creating a New File'),
    n5('Select your project first'),
    n5('Click [+] in the FILES section of the left sidebar'),
    n5('Enter a filename or click a Quick button (main.tf, variables.tf, etc.)'),
    n5('Click "Create File"'),
    gap(60),
    ...img('08_new_file_modal.png', 'Figure 8 \u2013 New File dialog with Quick filename buttons', 620),

    h2('4.2 Standard Terraform Files'),
    tbl(['Filename','Purpose'],[
      ['main.tf','Primary resource definitions'],
      ['variables.tf','Input variable declarations'],
      ['outputs.tf','Output value declarations'],
      ['versions.tf','Terraform and provider version constraints'],
      ['backend.tf','Remote state backend configuration'],
      ['terraform.tfvars','Variable values (do not commit to version control)'],
      ['.terraform.lock.hcl','Provider dependency lock file (auto-generated)'],
    ],[2160,6480]),
    gap(80),

    h2('4.3 Editing Files'),
    n6('Click any file in the explorer to open it in the editor'),
    n6('The editor provides HCL syntax highlighting'),
    n6('Press Ctrl+S to save'),
    n6('A dot (\u25cf) badge indicates unsaved changes'),
    gap(60),
    ...img('10_file_explorer.png', 'Figure 9 \u2013 File explorer showing project files', 200),
    ...img('11_editor_with_code.png', 'Figure 10 \u2013 HCL code editor with syntax highlighting', 620),
    gap(40),
    ...img('12_editor_tabs.png', 'Figure 11 \u2013 Editor tabs: Editor, State, Outputs, Variables', 620),
    gap(80), pb(),

    // ── 5. Templates ───────────────────────────────────────────────────
    h1('5. Using the Template Library'),
    gap(60),
    para('Templates are complete, ready-to-use Terraform configurations for common patterns. TerraStudio includes 23 built-in templates covering all supported providers.'),
    gap(60),
    ...img('13_templates_panel.png', 'Figure 12 \u2013 Template library with provider filter buttons (AWS, AZ, GCP, VS, PX, OS)', 200),

    h2('5.1 Template Categories'),
    tbl(['Category','Templates'],[
      ['Provider Configs','AWS, Azure, GCP, vSphere, Proxmox, OpenStack provider blocks'],
      ['Compute','EC2+VPC, Azure VM, GCP Compute, vSphere VM, Proxmox VM, Proxmox LXC, OpenStack Instance'],
      ['Storage','AWS S3 Bucket with versioning & encryption'],
      ['Databases','AWS RDS (MySQL/PostgreSQL)'],
      ['Kubernetes','AWS EKS, Azure AKS, GCP GKE clusters'],
      ['Backends','AWS S3, Azure Blob, GCP GCS backends'],
      ['Utilities','Common variables.tf, Common outputs.tf'],
    ],[1800,6840]),
    gap(80),

    h2('5.2 Inserting a Template'),
    n7('Click a provider filter button (AWS, AZ, GCP, VS, PX, OS) or leave on All'),
    n7('Click the template you want'),
    n7('In the dialog, choose the target file (new or existing)'),
    n7('Click "Insert Template"'),
    gap(60),
    ...img('22_template_insert_modal.png', 'Figure 13 \u2013 Template Insert dialog showing target file selection', 620),
    tip('Best Practice', 'Always insert the Provider Config template first (into versions.tf), then add Resource templates (into main.tf).'),
    gap(80), pb(),

    // ── 6. Commands ────────────────────────────────────────────────────
    h1('6. Running Terraform Commands'),
    gap(60),
    para('All Terraform commands are in the right sidebar under COMMANDS, grouped into SETUP, EXECUTION, STATE, and UTILITIES.'),
    gap(60),
    ...img('14_commands_panel.png', 'Figure 14 \u2013 Commands panel showing all available Terraform commands', 200),

    h2('6.1 Command Reference'),
    tbl(['Command','Description','When to Use'],[
      ['terraform init','Initialize directory, download providers','First run, or after changing providers'],
      ['terraform validate','Check syntax & validity','Before planning to catch errors early'],
      ['terraform fmt','Auto-format all .tf files','Before committing to keep code clean'],
      ['terraform plan','Preview infrastructure changes','Before apply to review what will change'],
      ['terraform apply','Create or update infrastructure','Deploy changes to real infrastructure'],
      ['terraform destroy','Remove all managed resources','Tear down environments when done'],
      ['terraform show','Display state in readable form','Inspect deployed resource details'],
      ['terraform output','Show output values','Get IPs, endpoints, IDs after apply'],
      ['terraform state list','List tracked resources','See what Terraform manages'],
      ['terraform providers','Show required providers','Debug provider configuration'],
      ['terraform version','Show Terraform version','Verify installation'],
      ['terraform graph','Output dependency graph','Visualize resource relationships'],
    ],[1800,3360,3240]),
    gap(80),

    h2('6.2 Apply and Destroy Confirmation'),
    para('For terraform apply and terraform destroy, a confirmation dialog appears before execution:'),
    ...img('18_apply_confirm_modal.png', 'Figure 15 \u2013 Apply confirmation dialog with Auto-approve option', 620),
    danger('terraform destroy', 'Permanently removes ALL infrastructure. Always review terraform plan output carefully before confirming destroy.'),
    gap(80), pb(),

    // ── 7. Workspaces ──────────────────────────────────────────────────
    h1('7. Managing Workspaces'),
    gap(60),
    para('Workspaces let you maintain separate state files for the same configuration \u2013 ideal for dev, staging, and production environments.'),
    gap(60),
    ...img('17_workspace_modal.png', 'Figure 16 \u2013 New Workspace dialog', 620),
    h2('7.1 Creating & Switching Workspaces'),
    n8('Click [+] next to the Workspace dropdown'),
    n8('Enter a workspace name (dev, staging, prod)'),
    n8('Click Create \u2013 TerraStudio runs terraform workspace new automatically'),
    n8('Switch by clicking the Workspace dropdown and selecting a workspace'),
    gap(80),
    tbl(['Workspace','Purpose'],[
      ['default','Single-environment setup'],
      ['dev','Development environment'],
      ['staging','Pre-production testing'],
      ['prod','Production environment'],
    ],[1440,7200]),
    gap(80), pb(),

    // ── 8. State & Outputs ─────────────────────────────────────────────
    h1('8. State, Outputs & Variables'),
    gap(60),
    h2('8.1 State Tab'),
    para('After running terraform apply, click the State tab to see all managed resources with their full attributes.'),
    ...img('19_state_tab.png', 'Figure 17 \u2013 State tab showing managed resources after apply', 450),
    gap(80),

    h2('8.2 Outputs Tab'),
    para('Click the Outputs tab to see all defined output values (IP addresses, URLs, resource IDs).'),
    ...img('20_outputs_tab.png', 'Figure 18 \u2013 Outputs tab showing terraform output values', 450),
    gap(80),

    h2('8.3 Variables Tab'),
    para('Click the Variables tab to edit terraform.tfvars directly. Click "Save tfvars" to persist your values.'),
    ...img('21_variables_tab.png', 'Figure 19 \u2013 Variables tab for editing terraform.tfvars', 450),
    gap(80), pb(),

    // ── 9. Environment Variables ───────────────────────────────────────
    h1('9. Environment Variables (Credentials)'),
    gap(60),
    para('Click the lock icon (\uD83D\uDD12) in the top bar to open the credentials panel. Add your cloud provider credentials here.'),
    ...img('15_env_vars_modal.png', 'Figure 20 \u2013 Environment Variables panel for cloud credentials', 620),
    tbl(['Provider','Required Variables'],[
      ['AWS','AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_DEFAULT_REGION'],
      ['Azure','ARM_CLIENT_ID, ARM_CLIENT_SECRET, ARM_SUBSCRIPTION_ID, ARM_TENANT_ID'],
      ['GCP','GOOGLE_PROJECT, GOOGLE_CREDENTIALS (path to JSON key)'],
      ['vSphere','vsphere_user, vsphere_password, vsphere_server (in terraform.tfvars)'],
      ['Proxmox','proxmox_endpoint, proxmox_api_token (in terraform.tfvars)'],
      ['OpenStack','auth_url, user_name, password, tenant_name (in terraform.tfvars)'],
    ],[1440,7200]),
    gap(80),
    danger('Security', 'Never store credentials in .tf files or commit them to version control. Always use environment variables.'),
    gap(80), pb(),

    // ── 10. Troubleshooting ────────────────────────────────────────────
    h1('10. Troubleshooting'),
    gap(60),
    tbl(['Problem','Cause','Solution'],[
      ['"Terraform not found"','Not in system PATH','Install Terraform and restart server'],
      ['"WebSocket not connected"','Server stopped','Refresh page or restart node server.js'],
      ['init fails','No internet / wrong provider source','Check connectivity; verify versions.tf'],
      ['apply needs confirmation','Auto-approve unchecked','Check Auto-approve in the dialog'],
      ['Authentication error','Wrong credentials','Verify env vars in the credentials panel'],
      ['Port 3000 in use','Another process on port','Run: PORT=3001 node server.js'],
    ],[2520,2520,3960]),
    gap(80),

    h2('Help & Keyboard Shortcuts'),
    ...img('16_help_modal.png', 'Figure 21 \u2013 Built-in Help dialog', 620),
    tbl(['Shortcut','Action'],[
      ['Ctrl+S','Save the current file'],
      ['Ctrl+/','Toggle comment on selected lines'],
      ['Escape','Close any open dialog'],
    ],[1440,7200]),
    gap(80),

    gap(240),
    new Paragraph({ alignment: AlignmentType.CENTER,
      border: { top: { style: BorderStyle.SINGLE, size:4, color:C.accent, space:1 } },
      children: [new TextRun({ text: 'TerraStudio v1.0  \u2014  User Guide  \u2014  March 2026', font:'Arial', size:18, color:C.muted })]
    })
  );

  return new Document({
    numbering: { config: numCfg }, styles,
    sections: [
      // Cover
      {
        properties: { page: { size:{width:12240,height:15840}, margin:{top:1440,right:1440,bottom:1440,left:1440} } },
        children: [
          gap(2400),
          new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text:'TerraStudio', font:'Arial', size:80, bold:true, color:C.accent })] }),
          new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text:'Web-Based Terraform Management Tool', font:'Arial', size:32, color:C.dark })] }),
          gap(120),
          new Paragraph({ alignment:AlignmentType.CENTER, border:{bottom:{style:BorderStyle.SINGLE,size:8,color:C.accent,space:1}}, children:[] }),
          gap(120),
          new Paragraph({ alignment:AlignmentType.CENTER, children:[new TextRun({text:'Complete User Guide', font:'Arial', size:40, bold:true, color:C.purple})] }),
          gap(480),
          new Paragraph({ alignment:AlignmentType.CENTER, children:[new TextRun({text:'Version 1.0  \u2022  March 2026', font:'Arial', size:24, color:C.muted})] }),
          gap(480),
          new Paragraph({ alignment:AlignmentType.CENTER, children:[new TextRun({text:'Supports: AWS  \u2022  Azure  \u2022  GCP  \u2022  VMware vSphere  \u2022  Proxmox VE  \u2022  OpenStack', font:'Arial', size:22, color:C.muted})] }),
          new Paragraph({ children:[new PageBreak()] })
        ]
      },
      // Main content
      {
        properties: { page: { size:{width:12240,height:15840}, margin:{top:1080,right:1080,bottom:1080,left:1080} } },
        ...stdSection('User Guide'),
        children
      }
    ]
  });
}

// ══════════════════════════════════════════════════════════════════════════
//  OPERATING GUIDE
// ══════════════════════════════════════════════════════════════════════════
function buildOpsGuide() {
  const n = (ref) => num(ref);
  const n1=n('n1'),n2=n('n2'),n3=n('n3'),n4=n('n4'),n5=n('n5'),n6=n('n6');
  const n7=n('n7'),n8=n('n8'),n9=n('n9'),n10=n('n10'),n11=n('n11'),n12=n('n12');
  const n13=n('n13'),n14=n('n14'),n15=n('n15'),n16=n('n16'),n17=n('n17'),n18=n('n18');

  const children = flat(
    // TOC
    h1('Table of Contents'),
    new TableOfContents('Table of Contents', { hyperlink:true, headingStyleRange:'1-3' }),
    pb(),

    // ── Part 1: Setup ──────────────────────────────────────────────────
    h1('Part 1: Initial Setup'),
    gap(60),
    h2('Step 1 \u2013 Install Node.js & Terraform'),
    n1('Download Node.js (v18+) from nodejs.org and install'),
    n1('Download Terraform CLI from developer.hashicorp.com/terraform/install'),
    n1('Extract terraform.exe, add to system PATH'),
    n1('Verify in a terminal:'), code('terraform version'),
    gap(80),
    tip('PATH Setup','Search "Environment Variables" in Windows Start \u2192 System Properties \u2192 Edit "Path" \u2192 Add the Terraform folder.'),
    gap(80),

    h2('Step 2 \u2013 Start TerraStudio'),
    n2('Open a terminal in the project folder: D:\\Teraform tool'),
    n2('Install dependencies (first time only):'), code('npm install'),
    n2('Start the server:'), code('node server.js'),
    n2('Open browser at:'), code('http://localhost:3000'),
    gap(60),
    ...img('01_full_interface.png', 'Figure 1 \u2013 TerraStudio ready to use after server starts', 620),
    info('Status Chip', 'The top bar shows "v1.x.x" when Terraform is found. Red "Terraform not found" means it\'s not in your PATH.'),
    gap(80), pb(),

    // ── Part 2: Interface ──────────────────────────────────────────────
    h1('Part 2: Understanding the Interface'),
    gap(60),
    ...img('01_full_interface.png', 'Figure 2 \u2013 Complete interface with all five areas labelled', 620),
    tbl(['Area','Location','Description'],[
      ['Top Bar','Top','Project & workspace selectors, credentials lock, help, Terraform status'],
      ['Left Sidebar','Left','File explorer (your .tf files) + 23 built-in templates with provider filter'],
      ['Center Editor','Middle','HCL code editor with syntax highlighting; tabs: Editor, State, Outputs, Variables'],
      ['Right Sidebar','Right','Terraform command buttons: SETUP, EXECUTION, STATE, UTILITIES groups'],
      ['Terminal','Bottom','Real-time command output with ANSI color coding'],
    ],[1440,1440,5760]),
    gap(80),

    h3('Top Bar Detail'),
    ...img('02_top_bar.png', 'Figure 3 \u2013 Top bar: Project dropdown [+trash], Workspace dropdown [+], Status chip, Lock icon, Help icon', 620),
    gap(80),

    h3('Left Sidebar \u2013 Files'),
    ...img('10_file_explorer.png', 'Figure 4 \u2013 File explorer showing project .tf files', 200),
    gap(80),

    h3('Left Sidebar \u2013 Templates'),
    ...img('13_templates_panel.png', 'Figure 5 \u2013 Template library with provider badges', 200),
    gap(80),

    h3('Center Editor with Code'),
    ...img('11_editor_with_code.png', 'Figure 6 \u2013 HCL editor with syntax highlighting (keywords, strings, comments in different colours)', 620),
    gap(80),

    h3('Editor Tabs'),
    ...img('12_editor_tabs.png', 'Figure 7 \u2013 Editor / State / Outputs / Variables tabs', 620),
    gap(80),

    h3('Commands Panel'),
    ...img('14_commands_panel.png', 'Figure 8 \u2013 All Terraform commands grouped: SETUP, EXECUTION, STATE, UTILITIES, STATUS', 200),
    gap(80), pb(),

    // ── Part 3: Projects ───────────────────────────────────────────────
    h1('Part 3: Creating & Managing Projects'),
    gap(60),
    h2('Creating a New Project'),
    n3('Click [+] next to the Project dropdown in the top bar'),
    n3('Enter a name (lowercase, hyphens OK \u2013 e.g., aws-production)'),
    n3('Click "Create Project" \u2013 the folder is created at projects/[name]'),
    gap(60),
    ...img('07_new_project_modal.png', 'Figure 9 \u2013 New Project dialog', 620),
    gap(80),

    h2('Selecting & Working with a Project'),
    n4('Click the Project dropdown and select your project'),
    n4('The file list and workspace load automatically'),
    gap(60),
    ...img('09_interface_with_project.png', 'Figure 10 \u2013 Interface after selecting a project \u2013 file list populated', 620),
    gap(80), pb(),

    // ── Part 4: Files ──────────────────────────────────────────────────
    h1('Part 4: Creating & Editing Files'),
    gap(60),
    h2('Creating a New File'),
    n5('Select your project'),
    n5('Click [+] in the FILES section'),
    n5('Type a filename or use Quick buttons (main.tf, variables.tf, etc.)'),
    n5('Click "Create File"'),
    gap(60),
    ...img('08_new_file_modal.png', 'Figure 11 \u2013 New File dialog with Quick filename presets', 620),
    gap(80),

    h2('Editing & Saving'),
    n6('Click any file in the explorer to open it'),
    n6('Edit the HCL code \u2013 full syntax highlighting is active'),
    n6('Press Ctrl+S to save (the unsaved dot disappears)'),
    gap(60),
    ...img('11_editor_with_code.png', 'Figure 12 \u2013 Editor showing main.tf with an AWS VPC and EC2 instance definition', 620),
    warning('Save Before Running', 'Always save (Ctrl+S) before running any Terraform command. Unsaved changes are NOT picked up by Terraform.'),
    gap(80), pb(),

    // ── Part 5: Templates ──────────────────────────────────────────────
    h1('Part 5: Using Templates'),
    gap(60),
    para('Templates are ready-made Terraform configurations for common patterns. Use them to avoid writing boilerplate from scratch.'),
    gap(60),
    ...img('13_templates_panel.png', 'Figure 13 \u2013 Template library showing all provider filter buttons and template list', 200),
    gap(80),

    h2('How to Insert a Template'),
    n7('Click a provider filter (AWS, AZ, GCP, VS, PX, OS) or leave on All'),
    n7('Click the template name to open the insert dialog'),
    n7('Choose: create a new file OR append to an existing file'),
    n7('Click "Insert Template"'),
    n7('Edit placeholder values in the inserted code'),
    gap(60),
    ...img('22_template_insert_modal.png', 'Figure 14 \u2013 Template insert dialog \u2013 choose target file and confirm', 620),
    tip('Workflow Tip', 'Start with the Provider Config template (versions.tf), then add Resource templates (main.tf), then the Common variables.tf utility template.'),
    gap(80), pb(),

    // ── Part 6: Credentials ────────────────────────────────────────────
    h1('Part 6: Setting Up Credentials'),
    gap(60),
    para('Click the lock icon (\uD83D\uDD12) in the top bar to open the Environment Variables panel.'),
    ...img('15_env_vars_modal.png', 'Figure 15 \u2013 Environment Variables panel for setting cloud provider credentials', 620),
    n8('Click "+ Add Variable"'),
    n8('Use the preset buttons (AWS, Azure, GCP) to auto-fill variable names'),
    n8('Enter your actual credential values'),
    n8('Click "Save"'),
    gap(80),
    tbl(['Provider','Variables to Set','Where to Find Them'],[
      ['AWS','AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_DEFAULT_REGION','AWS Console \u2192 IAM \u2192 Security Credentials'],
      ['Azure','ARM_CLIENT_ID, ARM_CLIENT_SECRET, ARM_SUBSCRIPTION_ID, ARM_TENANT_ID','Azure Portal \u2192 App Registrations'],
      ['GCP','GOOGLE_PROJECT, GOOGLE_CREDENTIALS','GCP Console \u2192 Service Accounts \u2192 JSON Key'],
      ['vSphere','vsphere_server, vsphere_user, vsphere_password','vCenter server address and credentials'],
      ['Proxmox','proxmox_endpoint, proxmox_api_token','Proxmox UI \u2192 API Tokens'],
      ['OpenStack','auth_url, user_name, password, tenant_name','OpenStack Horizon dashboard'],
    ],[1440,4320,2880]),
    gap(80),
    danger('Never in .tf files', 'Do not put credentials in your .tf files or terraform.tfvars if they will be committed to Git. Always use the Environment Variables panel.'),
    gap(80), pb(),

    // ── Part 7: Commands ───────────────────────────────────────────────
    h1('Part 7: Running Terraform Commands'),
    gap(60),
    ...img('14_commands_panel.png', 'Figure 16 \u2013 Commands panel \u2013 click any button to run the corresponding command', 200),
    gap(80),

    h2('terraform init \u2013 Initialize Project'),
    para('Run this FIRST in any new project. Downloads all provider plugins defined in versions.tf.'),
    n9('Select your project'),
    n9('Click "terraform init" in the SETUP group'),
    n9('Watch the terminal \u2013 wait for "Terraform has been successfully initialized!"'),
    gap(60),
    ...img('06_terminal_panel.png', 'Figure 17 \u2013 Terminal panel showing real-time Terraform command output', 620),
    info('Re-run Init When', 'You must re-run init when you add new providers, change provider versions, or change the backend.'),
    gap(80),

    h2('terraform validate \u2013 Check Syntax'),
    para('Checks .tf files for errors without contacting cloud providers. Run after every significant edit.'),
    n10('Click "terraform validate" in the SETUP group'),
    n10('Success: "Success! The configuration is valid"'),
    n10('Error: note the file and line number, fix in editor, save, validate again'),
    gap(80),

    h2('terraform fmt \u2013 Format Code'),
    para('Auto-formats all .tf files to canonical Terraform style. Run before committing to Git.'),
    n11('Click "terraform fmt" in the SETUP group'),
    n11('All .tf files are formatted; reopen them to see the result'),
    gap(80),

    h2('terraform plan \u2013 Preview Changes'),
    para('Shows EXACTLY what will change without making any real modifications. ALWAYS run before apply.'),
    n12('Set credentials first (lock icon)'),
    n12('Click "terraform plan" in the EXECUTION group'),
    n12('Read the terminal output:'),
    gap(60),
    tbl(['Symbol','Meaning'],[
      ['+ (green)','Resource will be CREATED'],
      ['~ (yellow)','Resource will be MODIFIED in place'],
      ['- (red)','Resource will be DESTROYED'],
      ['-/+ (red)','Resource will be DESTROYED and RECREATED'],
    ],[1440,7200]),
    gap(80),
    warning('Read the Plan', 'Never skip plan. A careless apply can destroy production infrastructure. Read every line before confirming.'),
    gap(80),

    h2('terraform apply \u2013 Deploy Infrastructure'),
    para('Executes the plan and deploys real infrastructure. This is the command that creates/modifies actual cloud resources.'),
    n13('Click "terraform apply" in the EXECUTION group'),
    n13('A confirmation dialog appears'),
    gap(60),
    ...img('18_apply_confirm_modal.png', 'Figure 18 \u2013 Apply confirmation dialog \u2013 review carefully before clicking Confirm & Run', 620),
    n13('Optionally check "Auto-approve" to skip the Terraform interactive prompt'),
    n13('Click "Confirm & Run"'),
    n13('Watch the terminal \u2013 each resource creation is shown in real-time'),
    n13('Wait for: "Apply complete! Resources: X added..."'),
    n13('Click the Outputs tab to see IP addresses, URLs, and resource IDs'),
    gap(80),

    h2('terraform destroy \u2013 Remove Everything'),
    n14('Click "terraform destroy" in the EXECUTION group'),
    n14('Read the confirmation dialog carefully \u2013 this removes ALL resources'),
    n14('Click "Confirm & Run" to proceed'),
    gap(60),
    danger('IRREVERSIBLE', 'terraform destroy permanently deletes all managed resources. Databases, VMs, and storage are GONE. Always run terraform plan first.'),
    gap(80), pb(),

    // ── Part 8: Workspaces ─────────────────────────────────────────────
    h1('Part 8: Managing Workspaces'),
    gap(60),
    para('Workspaces let you manage dev/staging/prod from one set of .tf files. Each workspace has its own state file.'),
    gap(60),
    ...img('17_workspace_modal.png', 'Figure 19 \u2013 Create Workspace dialog', 620),
    gap(80),

    h2('Create & Switch Workspaces'),
    n15('Click [+] next to the Workspace dropdown'),
    n15('Enter workspace name (dev, staging, prod)'),
    n15('Click "Create Workspace" \u2013 runs terraform workspace new automatically'),
    n15('Switch: click the Workspace dropdown and select a different workspace'),
    gap(80),
    info('State Isolation', 'Each workspace keeps its own state. Applying in "dev" has ZERO effect on the "prod" state.'),
    gap(80), pb(),

    // ── Part 9: State & Outputs ────────────────────────────────────────
    h1('Part 9: State, Outputs & Variables'),
    gap(60),
    h2('State Tab \u2013 View Deployed Resources'),
    para('After apply, click the State tab to browse all managed resources and their attributes.'),
    ...img('19_state_tab.png', 'Figure 20 \u2013 State tab showing deployed resources grouped by type', 450),
    gap(80),

    h2('Outputs Tab \u2013 View Results'),
    para('Click the Outputs tab to see all output values (IP addresses, endpoints, IDs) with one-click copy.'),
    ...img('20_outputs_tab.png', 'Figure 21 \u2013 Outputs tab with copy buttons for each output value', 450),
    gap(80),

    h2('Variables Tab \u2013 Edit tfvars'),
    para('Click the Variables tab to edit terraform.tfvars directly in the browser. Click "Save tfvars" when done.'),
    ...img('21_variables_tab.png', 'Figure 22 \u2013 Variables tab for managing terraform.tfvars values', 450),
    gap(80), pb(),

    // ── Part 10: Workflows ─────────────────────────────────────────────
    h1('Part 10: Complete Deployment Workflows'),
    gap(60),

    h2('AWS EC2 + VPC Workflow'),
    tbl(['Step','Action'],[
      ['1','Create project "aws-production"'],
      ['2','Templates \u2192 AWS \u2192 AWS Provider Config \u2192 Insert into versions.tf'],
      ['3','Templates \u2192 AWS \u2192 AWS EC2 + VPC \u2192 Insert into main.tf'],
      ['4','Set AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_DEFAULT_REGION in lock icon panel'],
      ['5','Variables tab \u2192 set aws_region and prefix \u2192 Save tfvars'],
      ['6','terraform init \u2192 terraform validate \u2192 terraform plan'],
      ['7','terraform apply \u2192 confirm \u2192 wait for completion'],
      ['8','Outputs tab \u2192 copy EC2 public IP'],
    ],[720,7920]),
    gap(80),

    h2('Proxmox VM Workflow (On-Premises)'),
    tbl(['Step','Action'],[
      ['1','Create project "proxmox-vms"'],
      ['2','Templates \u2192 PX \u2192 Proxmox Provider Config \u2192 versions.tf'],
      ['3','Templates \u2192 PX \u2192 Proxmox QEMU VM \u2192 main.tf'],
      ['4','Edit terraform.tfvars: proxmox_endpoint, proxmox_api_token, proxmox_node, template_vm_id, vm_id'],
      ['5','terraform init \u2192 terraform plan \u2192 terraform apply'],
    ],[720,7920]),
    gap(80),

    h2('Multi-Environment Workspace Workflow'),
    tbl(['Step','Action'],[
      ['1','Create project with main.tf, variables.tf, versions.tf'],
      ['2','Create workspace "dev" \u2192 apply dev configuration'],
      ['3','Test in dev environment'],
      ['4','Create workspace "staging" \u2192 apply staging configuration'],
      ['5','Full QA in staging'],
      ['6','Create workspace "prod" \u2192 review plan carefully \u2192 apply prod'],
    ],[720,7920]),
    gap(80), pb(),

    // ── Part 11: Troubleshooting ───────────────────────────────────────
    h1('Part 11: Troubleshooting'),
    gap(60),
    tbl(['Error / Symptom','Cause','Fix'],[
      ['"Terraform not found"','Not in PATH','Install Terraform, add to PATH, restart server'],
      ['"WebSocket not connected"','Server stopped','Refresh page; restart node server.js'],
      ['init fails with registry error','No internet','Check connectivity; verify versions.tf provider source'],
      ['Provider authentication error','Wrong credentials','Re-enter credentials in the lock icon panel'],
      ['apply: resource already exists','Name collision','Change prefix/name in tfvars; or import existing resource'],
      ['"State file locked"','Interrupted apply left lock','Custom cmd: state force-unlock [LOCK_ID]'],
      ['Port 3000 in use','Port conflict','Run: PORT=3001 node server.js'],
    ],[2520,2520,3600]),
    gap(80),

    h2('Built-in Help'),
    ...img('16_help_modal.png', 'Figure 23 \u2013 Built-in help dialog accessible from the ? button in the top bar', 620),
    gap(80), pb(),

    // ── Appendix ───────────────────────────────────────────────────────
    h1('Appendix: The Complete Terraform Workflow'),
    gap(60),
    tbl(['Step','Command','Purpose'],[
      ['1','terraform init','One-time setup \u2013 downloads provider plugins'],
      ['2','terraform validate','Syntax check \u2013 fix errors before continuing'],
      ['3','terraform fmt','Format code \u2013 run before committing'],
      ['4','terraform plan','Preview \u2013 read carefully before applying'],
      ['5','terraform apply','Deploy \u2013 creates real infrastructure'],
      ['6','terraform output','View results \u2013 IPs, URLs, IDs'],
      ['7','terraform destroy','Teardown \u2013 removes all managed resources'],
    ],[720,2160,5760]),
    gap(80),

    tbl(['Shortcut','Action'],[
      ['Ctrl+S','Save current file'],
      ['Ctrl+/','Toggle comment on selected lines'],
      ['Escape','Close any dialog'],
    ],[1440,7200]),
    gap(240),
    new Paragraph({ alignment:AlignmentType.CENTER,
      border:{ top:{ style:BorderStyle.SINGLE, size:4, color:C.accent, space:1 } },
      children:[new TextRun({ text:'TerraStudio v1.0  \u2014  Complete Operating Process Guide  \u2014  March 2026', font:'Arial', size:18, color:C.muted })]
    })
  );

  return new Document({
    numbering: { config: numCfg }, styles,
    sections: [
      // Cover
      {
        properties: { page: { size:{width:12240,height:15840}, margin:{top:1440,right:1440,bottom:1440,left:1440} } },
        children: [
          gap(2400),
          new Paragraph({ alignment:AlignmentType.CENTER, children:[new TextRun({text:'TerraStudio', font:'Arial', size:80, bold:true, color:C.accent})] }),
          new Paragraph({ alignment:AlignmentType.CENTER, children:[new TextRun({text:'Complete Operating Process Guide', font:'Arial', size:32, color:C.dark})] }),
          gap(120),
          new Paragraph({ alignment:AlignmentType.CENTER, border:{bottom:{style:BorderStyle.SINGLE,size:8,color:C.accent,space:1}}, children:[] }),
          gap(120),
          new Paragraph({ alignment:AlignmentType.CENTER, children:[new TextRun({text:'Step-by-Step Guide to Deploying Infrastructure', font:'Arial', size:28, bold:true, color:C.purple})] }),
          gap(480),
          new Paragraph({ alignment:AlignmentType.CENTER, children:[new TextRun({text:'Version 1.0  \u2022  March 2026', font:'Arial', size:24, color:C.muted})] }),
          gap(480),
          new Paragraph({ alignment:AlignmentType.CENTER, children:[new TextRun({text:'AWS  \u2022  Azure  \u2022  GCP  \u2022  vSphere  \u2022  Proxmox  \u2022  OpenStack', font:'Arial', size:22, color:C.muted})] }),
          new Paragraph({ children:[new PageBreak()] })
        ]
      },
      // Main content
      {
        properties: { page: { size:{width:12240,height:15840}, margin:{top:1080,right:1080,bottom:1080,left:1080} } },
        ...stdSection('Operating Process Guide'),
        children
      }
    ]
  });
}

// ── Generate both docs ──────────────────────────────────────────────────────
(async () => {
  console.log('Building User Guide...');
  const ugDoc = buildUserGuide();
  const ugBuf = await Packer.toBuffer(ugDoc);
  fs.writeFileSync(path.join(OUT, 'TerraStudio User Guide.docx'), ugBuf);
  console.log('Saved: TerraStudio User Guide.docx');

  console.log('Building Operating Guide...');
  const ogDoc = buildOpsGuide();
  const ogBuf = await Packer.toBuffer(ogDoc);
  fs.writeFileSync(path.join(OUT, 'TerraStudio Operating Guide.docx'), ogBuf);
  console.log('Saved: TerraStudio Operating Guide.docx');

  console.log('\nDone! Both documents updated with screenshots.');
})();
