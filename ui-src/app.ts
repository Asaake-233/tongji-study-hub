import {
  App,
  applyDocumentTheme,
  applyHostStyleVariables,
} from '@modelcontextprotocol/ext-apps';

type Tab = 'today' | 'campus' | 'files' | 'workflows' | 'maintenance';
type CampusSubView = 'links' | 'live';
type WorkflowSubView = 'overview' | 'prompts';

interface UnitSummary {
  id: string;
  name: string;
  group: string;
  groupLabel: string;
  kind: string;
  absPath: string;
  hasFourLayers: boolean;
  totalFiles: number;
  totalMb: number;
  lastModified?: string;
  nbDirect: number;
  nbOffice: number;
  nbOverLimit: boolean;
  hasHandoff: boolean;
}

interface LayerFile {
  name: string;
  isDir: boolean;
  count?: number;
  mb: number;
  rel: string;
}

interface UnitDetail {
  id: string;
  name: string;
  absPath: string;
  hasFourLayers: boolean;
  layerFiles: Record<string, LayerFile[]>;
  handoff: string;
  notebooklm: {
    directCount: number;
    officeCount: number;
    skippedPrivate?: number;
    totalMb: number;
    overLimit: boolean;
    direct?: { rel: string; name: string; mb: number }[];
    office?: { rel: string; name: string; mb: number }[];
  };
  packExists: boolean;
  packRel: string;
}

interface InboxProposal {
  name: string;
  isDir: boolean;
  srcRel: string;
  dstDirRel: string;
  reason: string;
  mb: number;
}

interface PromptItem {
  id: string;
  title: string;
  scope: string;
  setting: string;
  prompt: string;
  relPath: string;
}

interface CacheItem {
  rel: string;
  count: number;
  mb: number;
}

interface LinkItem {
  id: string;
  name: string;
  description: string;
  url: string;
  openUrl?: string;
  isTemplate?: boolean;
  keywords?: string;
  pinned?: boolean;
  thirdParty?: boolean;
  intranet?: boolean;
  groupTitle?: string;
}

interface LinkCategory {
  id: string;
  title: string;
  note: string;
  thirdParty?: boolean;
  items: LinkItem[];
}

interface LinksView {
  authEntry: { name: string; url: string };
  totalCount: number;
  pinned: LinkItem[];
  categories: LinkCategory[];
}

interface LessonItem {
  course: string;
  code: string;
  teacher: string;
  place: string;
  weekday: number | null;
  startUnit: number | null;
  endUnit: number | null;
  weeks: number[];
  note?: string;
}

interface CanvasCourse {
  id: number;
  name: string;
  code: string;
  term: string;
  teachers: string[];
  linkedUnit?: string;
}

interface CanvasAssignment {
  id: number;
  courseId: number;
  courseName?: string;
  title: string;
  dueAt: string | null;
  points: number | null;
  submitted: boolean;
  htmlUrl: string;
  linkedUnit?: string;
}

interface LibraryLoan {
  title: string;
  author: string;
  callNo: string;
  location: string;
  borrowedAt: string;
  dueAt: string;
  renewable: number;
}

interface CampusState {
  todayIso: string;
  todayWeekday: number;
  currentWeek: number | null;
  updatedAt: string | null;
  auth: {
    loggedIn: boolean;
    hasLocalSession?: boolean;
    cookieCount?: number;
    updatedAt: string | null;
    services: Record<string, { authenticated: boolean | null; reason?: string }>;
  };
  term: { name?: string; week?: number | null; totalWeeks?: number | null; startDate?: string } | null;
  todayLessons: LessonItem[];
  timetable: LessonItem[];
  notices: { title: string; publishedAt: string; publisher: string; url?: string }[];
  courses: CanvasCourse[];
  upcoming: CanvasAssignment[];
  loans: LibraryLoan[];
  seats: {
    campus: string;
    floor?: string | null;
    category?: string;
    free: number;
    seats: number;
    checkedAt?: string;
    rooms?: { name: string; floor: string; free: number; total: number | null }[];
  } | null;
  card: {
    total: number | null;
    accounts?: { name: string; balance: number }[];
    checkedAtDisplay?: string;
    transactions?: { header: string[]; rows: string[][]; count: number } | null;
  } | null;
  errors: Record<string, string>;
  links: LinksView;
}

interface DashboardState {
  tab: Tab;
  workflowSubtab?: WorkflowSubView;
  selectedUnit: string;
  units: UnitSummary[];
  recentUnits: UnitSummary[];
  detail: UnitDetail | null;
  prompts: PromptItem[];
  caches: { items: CacheItem[]; totalFiles: number; totalMb: number };
  inbox: { count: number; proposals: InboxProposal[] };
  campus: CampusState;
  docsRoot: string;
}

type IconName =
  | 'key'
  | 'refresh'
  | 'external'
  | 'folder'
  | 'file'
  | 'search'
  | 'plus'
  | 'star'
  | 'starFilled'
  | 'x'
  | 'check'
  | 'copy'
  | 'inbox'
  | 'trash'
  | 'git'
  | 'download'
  | 'send'
  | 'alert'
  | 'book'
  | 'calendar'
  | 'creditCard'
  | 'arrowUpRight'
  | 'chevronRight'
  | 'shield';

const ICON_PATHS: Record<IconName, string> = {
  key: '<circle cx="7.5" cy="15.5" r="4.5"/><path d="M10.7 12.3L20 3M16 7l3 3M18.5 4.5L21 7"/>',
  refresh: '<path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M3 21v-5h5M21 3v5h-5"/>',
  external: '<path d="M15 3h6v6M10 14L21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  folder: '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
  file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="M21 21l-4.3-4.3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
  starFilled: '<polygon fill="currentColor" points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
  x: '<path d="M18 6L6 18M6 6l12 12"/>',
  check: '<path d="M20 6L9 17l-5-5"/>',
  copy: '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  inbox: '<polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
  trash: '<path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
  git: '<circle cx="12" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><circle cx="18" cy="6" r="3"/><path d="M18 9v2c0 .6-.4 1-1 1H7c-.6 0-1-.4-1-1V9M12 12v3"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  send: '<path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"/>',
  alert: '<path d="M12 9v4M12 17h.01"/><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>',
  book: '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>',
  calendar: '<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  creditCard: '<rect width="20" height="14" x="2" y="5" rx="2"/><path d="M2 10h20"/>',
  arrowUpRight: '<line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/>',
  chevronRight: '<polyline points="9 18 15 12 9 6"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
};

function ico(name: IconName, size = 15): string {
  return `<svg class="ico" style="width:${size}px;height:${size}px" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name]}</svg>`;
}

function tongjiEmblemSvg(size = 32, cls = ''): string {
  return `<svg class="${cls}" width="${size}" height="${size}" viewBox="-1.4232 -1.4232 50.2864 50.5514" role="img" aria-label="同济大学校徽"><use href="#tj-crest"/></svg>`;
}

const WEEKDAY_NAMES = ['', '周一', '周二', '周三', '周四', '周五', '周六', '周日'];

const NB_PROMPTS = [
  {
    id: 'nb-audio',
    title: '音频概览自定义聚焦（Audio Overview）',
    text: '请聚焦本笔记本中“最新复习讲义”和对应教材章节，用中文做 10 分钟考前串讲：1) 先串联核心概念因果关系，不照念定义；2) 重点对比最易混淆的 3 组概念/公式；3) 结合真题或作业，点出 2 个最高频计算陷阱。',
  },
  {
    id: 'nb-qa',
    title: '跨源溯源问答（作业卡壳时）',
    text: '我在做 [某知识点/某题型] 时卡住了。请仅依据本笔记本中的教材与讲义：1) 给出最核心的定理条件与适用边界（附出处与页码）；2) 对比教材原话与课堂讲义的强调重点；3) 给我 3 道由浅入深的自测小题（先不给答案）。',
  },
  {
    id: 'nb-consistency',
    title: '论文与 PPT 一致性核查（答辩前）',
    text: '请交叉比对本笔记本中的“研究报告/学术重写稿”与“PPT讲稿/选题报告”，列出所有不一致之处：1) 实验参数、测量数值、不确定度或公式符号前后不统一的地方；2) PPT 出现但论文未充分论证的结论；3) 提出 5 个评委最可能追问的细节问题。',
  },
  {
    id: 'nb-exam',
    title: '考前 48 小时速刷清单',
    text: '请综合本笔记本中的全部复习讲义、错题本与真题，生成一份“考前 48 小时速刷清单”，按【必背公式/结论】【高频大题套路】【易错概念辨析】三栏整理，每条不超过 2 行并标注来源文件名。',
  },
];

const LAYER_META: Record<string, { label: string; hint: string }> = {
  '01 资料 Sources': { label: '01 资料 Sources · 原材料', hint: '教材、课件、通知与书库软链接（可传 NotebookLM）' },
  '02 工作区 Workspace': { label: '02 工作区 Workspace · 干活台', hint: '代码、作业与草稿（Antigravity 主工作区）' },
  '03 成品 Deliverables': { label: '03 成品 Deliverables · 成品柜', hint: '定稿报告、讲义与错题本（可回流 NotebookLM）' },
  '_build': { label: '_build · 临时区', hint: '预览图与打包暂存（不上传云端）' },
};

const EMPTY_CAMPUS: CampusState = {
  todayIso: '',
  todayWeekday: 1,
  currentWeek: null,
  updatedAt: null,
  auth: { loggedIn: false, updatedAt: null, services: {} },
  term: null,
  todayLessons: [],
  timetable: [],
  notices: [],
  courses: [],
  upcoming: [],
  loans: [],
  seats: null,
  card: null,
  errors: {},
  links: {
    authEntry: { name: '同济大学统一认证', url: 'https://iam.tongji.edu.cn' },
    totalCount: 39,
    pinned: [],
    categories: [],
  },
};

const app = new App({ name: 'study-hub', version: '2.0.0' }, {});

let state: DashboardState = {
  tab: 'today',
  workflowSubtab: 'overview',
  selectedUnit: '',
  units: [],
  recentUnits: [],
  detail: null,
  prompts: [],
  caches: { items: [], totalFiles: 0, totalMb: 0 },
  inbox: { count: 0, proposals: [] },
  campus: EMPTY_CAMPUS,
  docsRoot: '',
};

let loading = true;
let busy = false;
let busyText = '';
let loginRunning = false;
let loginMessage = '';
let loginPollTimer: ReturnType<typeof setInterval> | null = null;
let pendingAfterLogin: null | 'seats' | 'card' = null;
let toast: { text: string; isErr?: boolean } | null = null;

type LiveSection = 'canvas' | 'timetable' | 'library' | 'life';
type WorkflowFocus = 'wf-01' | 'wf-02' | 'wf-03' | 'wf-04' | 'all-prompts';

const TAB_ORDER: Record<Tab, number> = {
  today: 0,
  campus: 1,
  files: 2,
  workflows: 3,
  maintenance: 4,
};

// UI view states
let campusSubView: CampusSubView = 'links';
let activeCampusCat = 'pinned';
let activeLiveSection: LiveSection = 'canvas';
let activeLifeFocus: 'seats' | 'card' = 'seats';
let manageLinksMode = false;
let activeFileLayer = 'all';
let workflowSubView: WorkflowSubView = 'overview';
let activeWorkflow: WorkflowFocus = 'wf-01';
let lastTabIndex = 0;
let pendingViewAnim: '' | 'view-enter-right' | 'view-enter-left' | 'view-enter-fade' = '';
let linkSearch = '';
let showBookmarkForm = false;
let bmName = '';
let bmUrl = '';
let bmDesc = '';
let bmGroup = '个人收藏';
let bmPin = true;

let seatCampus = '嘉定';
let seatFloor = '';
let seatCategory = 'normal';
let timetableWeekdayFilter = 0;

let libQuery = '';
let libField = 'keyword';
let libSearchResults: {
  total: number;
  items: { recordId: number | string; title: string; author: string; publisher: string; isbn: string; year: string }[];
} | null = null;
let libHoldingsMap: Record<string, { callNo: string; location: string; status: string; shelf: string }[]> = {};

let showNewForm = false;
let newKind = 'course';
let newName = '';
let selectedPromptId = '';
let confirmCleanRel = '';
let confirmPackUnit = '';
let confirmLogout = false;
let confirmDeleteLinkUrl = '';
let confirmDeleteLinkId = '';
let confirmDeleteScope = '';
let selectedInboxSrcs = new Set<string>();

const root = document.getElementById('app')!;
const scrollPositions = new Map<string, { top: number; left: number }>();

interface SegSpringState {
  x: number;
  w: number;
  vx: number;
  vw: number;
  rafId: number;
}
const segStates = new Map<string, SegSpringState>();

function syncScrollChrome() {
  const tb = document.getElementById('topbar');
  if (tb) tb.classList.toggle('scrolled', window.scrollY > 4);
}

function syncSegmentedControls(instant = false) {
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  for (const container of root.querySelectorAll<HTMLElement>('[data-seg-group]')) {
    const group = container.dataset.segGroup || '';
    const thumb = container.querySelector<HTMLElement>('.nav-indicator');
    const activeBtn = container.querySelector<HTMLElement>('.nav-link.active');
    if (!thumb || !activeBtn) continue;

    const tx = activeBtn.offsetLeft;
    const tw = activeBtn.offsetWidth;
    if (tw <= 0) continue;

    const prev = segStates.get(group);
    if (!prev || instant || reduced) {
      if (prev?.rafId) cancelAnimationFrame(prev.rafId);
      segStates.set(group, { x: tx, w: tw, vx: 0, vw: 0, rafId: 0 });
      thumb.style.opacity = '1';
      thumb.style.width = `${tw}px`;
      thumb.style.transform = `translateX(${tx}px)`;
      container.dataset.segReady = '1';
      continue;
    }

    if (prev.rafId) cancelAnimationFrame(prev.rafId);

    // Paint live presentation value immediately so DOM rebuilds never flash back to 0
    thumb.style.opacity = '1';
    thumb.style.width = `${prev.w}px`;
    thumb.style.transform = `translateX(${prev.x}px)`;
    container.dataset.segReady = '1';

    if (Math.abs(tx - prev.x) < 0.25 && Math.abs(tw - prev.w) < 0.25 && Math.abs(prev.vx) < 0.5) {
      prev.x = tx;
      prev.w = tw;
      prev.vx = 0;
      prev.vw = 0;
      prev.rafId = 0;
      thumb.style.width = `${tw}px`;
      thumb.style.transform = `translateX(${tx}px)`;
      continue;
    }

    // Critically damped spring (Apple default: damping = 1.0, response = 0.32s)
    const response = 0.32;
    const omega = (2 * Math.PI) / response;
    const k = omega * omega;
    const c = 2 * omega;
    let lastT = performance.now();

    const step = (now: number) => {
      if (!thumb.isConnected) {
        prev.rafId = 0;
        return;
      }
      const dt = Math.min(0.032, Math.max(0.001, (now - lastT) / 1000));
      lastT = now;

      const ax = k * (tx - prev.x) - c * prev.vx;
      prev.vx += ax * dt;
      prev.x += prev.vx * dt;

      const aw = k * (tw - prev.w) - c * prev.vw;
      prev.vw += aw * dt;
      prev.w += prev.vw * dt;

      const done =
        Math.abs(tx - prev.x) < 0.2 &&
        Math.abs(prev.vx) < 1.5 &&
        Math.abs(tw - prev.w) < 0.2 &&
        Math.abs(prev.vw) < 1.5;

      if (done) {
        prev.x = tx;
        prev.w = tw;
        prev.vx = 0;
        prev.vw = 0;
        prev.rafId = 0;
        thumb.style.width = `${tw}px`;
        thumb.style.transform = `translateX(${tx}px)`;
        return;
      }

      thumb.style.width = `${prev.w}px`;
      thumb.style.transform = `translateX(${prev.x}px)`;
      prev.rafId = requestAnimationFrame(step);
    };

    prev.rafId = requestAnimationFrame(step);
  }
}

window.addEventListener('scroll', syncScrollChrome, { passive: true });
window.addEventListener('resize', () => syncSegmentedControls(true), { passive: true });

function saveScrollPositions() {
  for (const el of root.querySelectorAll<HTMLElement>('[data-scroll-key]')) {
    const key = el.dataset.scrollKey;
    if (key) {
      scrollPositions.set(key, { top: el.scrollTop, left: el.scrollLeft });
    }
  }
}

function restoreScrollPositions() {
  for (const el of root.querySelectorAll<HTMLElement>('[data-scroll-key]')) {
    const key = el.dataset.scrollKey;
    const pos = key ? scrollPositions.get(key) : undefined;
    if (pos) {
      el.scrollTop = pos.top;
      el.scrollLeft = pos.left;
    }
  }
}

function esc(s: unknown): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function cleanCopy(s: unknown): string {
  return String(s ?? '').replace(/[!！]+/g, '').trim();
}

function showToast(text: string, isErr = false) {
  toast = { text: cleanCopy(text), isErr };
  render();
  setTimeout(() => {
    if (toast && toast.text === cleanCopy(text)) {
      toast = null;
      render();
    }
  }, 4500);
}

async function copyText(text: string, label = '已复制') {
  try {
    await navigator.clipboard.writeText(text);
    showToast(`${label}，直接粘贴即可`);
    return;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast(`${label}，直接粘贴即可`);
    } catch {
      showToast('复制失败，请手动选中文本框复制', true);
    } finally {
      document.body.removeChild(ta);
    }
  }
}

async function openExternal(url: string) {
  if (!url) return;
  const caps = app.getHostCapabilities();
  if (caps?.openLinks) {
    try {
      await app.openLink({ url });
      return;
    } catch {
      // Fallback to server-side macOS open
    }
  }
  const res = await callTool('app_open_web', { url });
  if (!res) {
    await copyText(url, `已复制链接 ${url}`);
  }
}

async function sendToChat(text: string) {
  const caps = app.getHostCapabilities();
  if (!caps?.message) {
    await copyText(text, '当前为独立侧栏视图，已复制指令');
    return;
  }
  try {
    await app.sendMessage({ role: 'user', content: [{ type: 'text', text }] });
    showToast('已发送到当前对话');
  } catch (e: any) {
    showToast(`发送失败：${e?.message || e}`, true);
  }
}

async function callTool(name: string, args: Record<string, unknown> = {}, loadingHint = '') {
  busy = true;
  busyText = loadingHint;
  render();
  try {
    const res = await app.callServerTool({ name, arguments: args }, { timeout: 130000 });
    if (res.isError) {
      const msg = res.content?.map((c: any) => c.text).join(' ') || '操作失败';
      showToast(msg, true);
      return null;
    }
    return (res as any).structuredContent || null;
  } catch (e: any) {
    showToast(`调用失败：${e?.message || e}`, true);
    return null;
  } finally {
    busy = false;
    busyText = '';
    render();
  }
}

async function runSeatsQuery(allowLoginFallback = true) {
  const res = await callTool(
    'app_campus_seats',
    { campus: seatCampus, floor: seatFloor, category: seatCategory },
    `正在读取${seatCampus}图书馆实时空位`,
  );
  if (res?.needsLogin && allowLoginFallback) {
    await triggerCampusLogin(res.needsLogin, 'seats', '座位预约需要统一认证，请在弹出窗口扫码后自动读取');
    return;
  }
  if (res?.campus) {
    state.campus = res.campus;
    render();
    showToast(res.message || '座位数据已更新');
  }
}

async function runCardQuery(allowLoginFallback = true) {
  const res = await callTool('app_campus_card', { includeTransactions: true }, '正在读取一卡通余额与流水');
  if (res?.needsLogin && allowLoginFallback) {
    await triggerCampusLogin(res.needsLogin, 'card', '一卡通需要统一认证，请在弹出窗口扫码后自动读取');
    return;
  }
  if (res?.campus) {
    state.campus = res.campus;
    render();
    showToast(res.message || '一卡通数据已更新');
  }
}

async function triggerCampusLogin(service: string, after: null | 'seats' | 'card' = null, customHint = '') {
  pendingAfterLogin = after;
  const res = await callTool('app_campus_login', { service, timeout: 240 }, '正在启动独立 Chrome 扫码窗口');
  if (res?.loginTask) {
    loginRunning = res.loginTask.status === 'running';
    loginMessage = customHint || res.loginTask.message || '请在弹出的独立 Chrome 窗口中微信扫码';
    render();
    if (loginRunning) {
      startLoginPolling();
    } else if (res.loginTask.status === 'done' && after) {
      const next = after;
      pendingAfterLogin = null;
      if (next === 'seats') await runSeatsQuery(false);
      else if (next === 'card') await runCardQuery(false);
    }
  } else {
    pendingAfterLogin = null;
  }
}

function stopLoginPolling() {
  if (loginPollTimer) {
    clearInterval(loginPollTimer);
    loginPollTimer = null;
  }
}

function startLoginPolling() {
  stopLoginPolling();
  loginPollTimer = setInterval(async () => {
    try {
      const res = await app.callServerTool({ name: 'app_campus_login_poll', arguments: {} }, { timeout: 20000 });
      const sc = (res as any)?.structuredContent;
      const task = sc?.loginTask;
      if (!task) return;
      if (task.status === 'running') {
        loginRunning = true;
        loginMessage = task.message || '请在弹出的独立 Chrome 窗口中微信扫码';
        return;
      }
      stopLoginPolling();
      loginRunning = false;
      loginMessage = '';
      if (task.status === 'done') {
        if (sc?.campus) state.campus = sc.campus;
        const next = pendingAfterLogin;
        pendingAfterLogin = null;
        if (next === 'seats') {
          await runSeatsQuery(false);
        } else if (next === 'card') {
          await runCardQuery(false);
        } else {
          showToast(task.message || '统一认证登录完成');
        }
      } else if (task.status === 'error') {
        pendingAfterLogin = null;
        showToast(task.error || '扫码登录未完成', true);
      } else {
        pendingAfterLogin = null;
        render();
      }
    } catch {
      // ignore transient poll hiccup
    }
  }, 2000);
}

function formatDueBadge(dueIso: string | null, submitted: boolean): {
  dueText: string;
  badgeText: string;
  badgeClass: string;
  ruleClass: string;
} {
  if (submitted) {
    const d = dueIso ? new Date(dueIso) : null;
    const dueText =
      d && !isNaN(d.getTime())
        ? `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
        : '';
    return { dueText, badgeText: '已提交', badgeClass: 'green', ruleClass: 'rule-green' };
  }
  if (!dueIso) {
    return { dueText: '无截止日期', badgeText: '待办', badgeClass: '', ruleClass: '' };
  }
  const d = new Date(dueIso);
  if (isNaN(d.getTime())) {
    return { dueText: dueIso, badgeText: '待提交', badgeClass: 'amber', ruleClass: 'rule-amber' };
  }
  const dueText = `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  const diffHours = (d.getTime() - Date.now()) / 3600000;
  if (diffHours < 0) {
    return { dueText, badgeText: '刚逾期', badgeClass: 'red', ruleClass: 'rule-red' };
  }
  if (diffHours <= 24) {
    return { dueText, badgeText: `剩 ${Math.max(1, Math.round(diffHours))} 小时`, badgeClass: 'red', ruleClass: 'rule-red' };
  }
  if (diffHours <= 72) {
    return { dueText, badgeText: `剩 ${Math.round(diffHours / 24)} 天`, badgeClass: 'amber', ruleClass: 'rule-amber' };
  }
  return { dueText, badgeText: `${Math.ceil(diffHours / 24)} 天后`, badgeClass: 'blue', ruleClass: 'rule-blue' };
}

function applyDashboard(data: any) {
  if (!data) return;
  state = {
    tab: (data.tab as Tab) || state.tab || 'today',
    workflowSubtab: (data.workflowSubtab as WorkflowSubView) || state.workflowSubtab || 'overview',
    selectedUnit: data.selectedUnit ?? state.selectedUnit,
    units: data.units ?? state.units,
    recentUnits: data.recentUnits ?? state.recentUnits,
    detail: data.detail ?? state.detail,
    prompts: data.prompts ?? state.prompts,
    caches: data.caches ?? state.caches,
    inbox: data.inbox ?? state.inbox,
    campus: data.campus ?? state.campus,
    docsRoot: data.docsRoot ?? state.docsRoot,
  };
  if (data.workflowSubtab === 'prompts') {
    workflowSubView = 'prompts';
    activeWorkflow = 'all-prompts';
  }
  lastTabIndex = TAB_ORDER[state.tab] ?? 0;
  if (data.inbox?.proposals) {
    selectedInboxSrcs = new Set(
      data.inbox.proposals.filter((p: InboxProposal) => !!p.dstDirRel).map((p: InboxProposal) => p.srcRel),
    );
  }
  if (!selectedPromptId && state.prompts.length > 0) {
    selectedPromptId = state.prompts[0].id;
  }
  loading = false;
  render();
}

// ==================== TAB 1: 今日 ====================

function renderTodayTab(): string {
  const cp = state.campus || EMPTY_CAMPUS;
  const authed = !!(cp.auth?.loggedIn || cp.auth?.hasLocalSession);
  const wkName = WEEKDAY_NAMES[cp.todayWeekday] || '';
  const weekTag = cp.currentWeek ? `第 ${cp.currentWeek} 教学周` : cp.term?.name || '';
  const pinned = cp.links?.pinned || [];
  const inboxCnt = state.inbox?.count || 0;

  const seatSub = cp.seats
    ? `${esc(cp.seats.campus)} 空 <span class="num">${cp.seats.free}/${cp.seats.seats}</span>`
    : '实时余量查询';
  const cardSub = cp.card?.total != null
    ? `余额 <span class="num">¥${cp.card.total}</span>`
    : '校园消费流水';
  const eduSub = cp.todayLessons.length > 0
    ? `今日 <span class="num">${cp.todayLessons.length}</span> 节排课`
    : '课表、成绩与选课';
  const canvasSub = cp.courses.length > 0
    ? `<span class="num">${cp.courses.length}</span> 门课程 · <span class="num">${cp.upcoming.length}</span> 项作业`
    : '更新本地课件目录';

  const courseUnits = state.units.filter((u) => u.group === '10 课程 Courses');
  const totalCourseFiles = courseUnits.reduce((sum, u) => sum + u.totalFiles, 0);

  let todoRowsHtml = '';
  if (!authed && cp.courses.length === 0) {
    todoRowsHtml = `
      <div class="ed-row">
        <div class="ed-left">
          <span class="ed-dot amber"></span>
          <div style="min-width:0">
            <div class="ed-title">Canvas 近期截止任务</div>
            <div class="ed-sub">点击右上角「统一认证」扫码后自动拉取未来 14 天作业</div>
          </div>
        </div>
        <button class="text-link" data-action="campus-login" data-service="core" ${busy || loginRunning ? 'disabled' : ''}>扫码连接</button>
      </div>
    `;
  } else if (cp.upcoming.length === 0) {
    todoRowsHtml = `
      <div class="ed-row">
        <div class="ed-left">
          <span class="ed-dot green"></span>
          <div style="min-width:0">
            <div class="ed-title">Canvas 近期截止任务</div>
            <div class="ed-sub">未来 14 天内暂无待提交作业</div>
          </div>
        </div>
        <span class="ed-tag green">已清空</span>
      </div>
    `;
  } else {
    todoRowsHtml = cp.upcoming
      .slice(0, 6)
      .map((a) => {
        const fb = formatDueBadge(a.dueAt, a.submitted);
        const dotCls =
          fb.badgeClass === 'red'
            ? 'red'
            : fb.badgeClass === 'amber'
              ? 'amber'
              : fb.badgeClass === 'green'
                ? 'green'
                : '';
        return `
          <div class="ed-row">
            <div class="ed-left">
              <span class="ed-dot ${dotCls}"></span>
              <div style="min-width:0;flex:1">
                <div class="ed-title" title="${esc(a.title)}">${esc(a.title)}</div>
                <div class="ed-sub num">${esc(a.courseName || '')} · 截止 ${esc(fb.dueText)}</div>
              </div>
            </div>
            <div class="row" style="flex-shrink:0;gap:8px">
              <span class="ed-tag ${fb.badgeClass} num">${esc(fb.badgeText)}</span>
              ${
                a.linkedUnit
                  ? `<button class="text-link" data-action="jump-unit" data-unit="${esc(a.linkedUnit)}" title="打开本地课程目录">目录</button>`
                  : `<button class="text-link" data-action="sync-canvas-course" data-course-id="${a.courseId}" data-course-name="${esc(a.courseName || '')}" data-download="false" ${busy ? 'disabled' : ''} title="建立本地目录并导入作业">建课</button>`
              }
              ${
                a.htmlUrl
                  ? `<button class="icon-btn" data-action="open-link" data-url="${esc(a.htmlUrl)}" title="在浏览器打开">${ico('arrowUpRight', 13)}</button>`
                  : ''
              }
            </div>
          </div>
        `;
      })
      .join('');
  }

  return `
    <div class="stack-lg">
      <!-- 居中校徽舞台：Apple 官网留白视觉中心 -->
      <section class="hero-stage">
        <div class="crest-halo">${tongjiEmblemSvg(52)}</div>
        <div class="hero-title">同济大学 · 学习工作台</div>
        <div class="hero-meta">
          <span class="num">${esc(cp.todayIso || '')} ${esc(wkName)}</span>
          ${weekTag ? `<span class="num">· ${esc(weekTag)}</span>` : ''}
          <span>· 四平路 / 嘉定校区</span>
          ${!authed ? `<span>·</span><span style="color:var(--amber)">未连接统一认证</span>` : ''}
        </div>
      </section>

      <!-- 4 栏扁平毛玻璃快捷条（无边框） -->
      <section class="glass-bar" aria-label="高频功能快捷入口">
        <button class="gb-item" data-action="goto-campus-live-section" data-section="life">
          <div>
            <div class="gb-title">图书馆空位</div>
            <div class="gb-sub">${seatSub}</div>
          </div>
          <span class="gb-arrow">${ico('arrowUpRight', 14)}</span>
        </button>
        <button class="gb-item" data-action="goto-campus-live-section" data-section="life">
          <div>
            <div class="gb-title">一卡通余额</div>
            <div class="gb-sub">${cardSub}</div>
          </div>
          <span class="gb-arrow">${ico('arrowUpRight', 14)}</span>
        </button>
        <button class="gb-item" data-action="open-link" data-url="https://1.tongji.edu.cn">
          <div>
            <div class="gb-title">1系统教务</div>
            <div class="gb-sub">${eduSub}</div>
          </div>
          <span class="gb-arrow">${ico('arrowUpRight', 14)}</span>
        </button>
        <button class="gb-item" data-action="goto-campus-live-section" data-section="canvas">
          <div>
            <div class="gb-title">Canvas 同步</div>
            <div class="gb-sub">${canvasSub}</div>
          </div>
          <span class="gb-arrow">${ico('arrowUpRight', 14)}</span>
        </button>
      </section>

      <!-- 无边框双栏编辑流 -->
      <section class="editorial-grid">
        <!-- 左栏：今日课表与待办 -->
        <div class="ed-section">
          <div class="ed-head">
            <h2 class="ed-h2">今日课表与待办</h2>
            <button class="text-link num" data-action="goto-campus-live-section" data-section="timetable">
              ${cp.todayLessons.length > 0 ? `${cp.todayLessons.length} 节课 · 周课表` : '查看周课表'}
            </button>
          </div>
          <div>
            ${
              !authed && cp.timetable.length === 0
                ? `<div class="ed-row">
                     <div class="ed-left">
                       <span class="ed-dot muted"></span>
                       <div>
                         <div class="ed-title">今日排课未同步</div>
                         <div class="ed-sub">完成统一认证扫码后自动读取本学期 1系统课表</div>
                       </div>
                     </div>
                     <button class="text-link" data-action="campus-login" data-service="core" ${busy || loginRunning ? 'disabled' : ''}>去登录</button>
                   </div>`
                : cp.todayLessons.length === 0
                  ? `<div class="ed-row">
                       <div class="ed-left">
                         <span class="ed-dot muted"></span>
                         <div>
                           <div class="ed-title">今日暂无排课</div>
                           <div class="ed-sub">${cp.timetable.length > 0 ? `本学期共读取到 ${cp.timetable.length} 个排课时段` : '如刚登录可在右上角点击刷新'}</div>
                         </div>
                       </div>
                       <span class="ed-tag muted">无课</span>
                     </div>`
                  : cp.todayLessons
                      .map(
                        (les, idx) => `
                          <div class="ed-row">
                            <div class="ed-left">
                              <span class="ed-dot ${idx === cp.todayLessons.length - 1 ? 'live' : ''}"></span>
                              <div style="min-width:0">
                                <div class="ed-title">${esc(les.course)}</div>
                                <div class="ed-sub">${esc(les.place || '地点待定')}${les.teacher ? ` · ${esc(les.teacher)}` : ''}</div>
                              </div>
                            </div>
                            <span class="ed-tag num">第 ${les.startUnit ?? '?'}-${les.endUnit ?? '?'} 节</span>
                          </div>
                        `,
                      )
                      .join('')
            }

            ${todoRowsHtml}

            ${
              inboxCnt > 0
                ? `<div class="ed-row">
                     <div class="ed-left">
                       <span class="ed-dot amber"></span>
                       <div>
                         <div class="ed-title">00 收件箱待归类</div>
                         <div class="ed-sub num">发现 ${inboxCnt} 项待整理文件，需确认后归位</div>
                       </div>
                     </div>
                     <button class="text-link" data-action="tab" data-tab="maintenance">去整理</button>
                   </div>`
                : ''
            }

            ${
              cp.notices.length > 0
                ? `<div class="stack-sm" style="padding-top:10px">
                     <div class="muted" style="font-weight:600">最新教务公告</div>
                     ${cp.notices
                       .slice(0, 2)
                       .map(
                         (n) => `
                           <div class="file-row" style="padding:4px 0">
                             <span class="file-name" title="${esc(n.title)}">${esc(n.title)}</span>
                             <span class="muted num" style="flex-shrink:0">${esc((n.publishedAt || '').slice(0, 10))}</span>
                           </div>
                         `,
                       )
                       .join('')}
                   </div>`
                : ''
            }
          </div>
        </div>

        <!-- 右栏：活跃课程目录 -->
        <div class="ed-section">
          <div class="ed-head">
            <h2 class="ed-h2">活跃课程目录</h2>
            <button class="text-link" data-action="tab" data-tab="files">全部 (<span class="num">${state.units.length}</span>)</button>
          </div>
          <div>
            ${
              state.recentUnits.length === 0
                ? `<div class="ed-row">
                     <div class="ed-left">
                       <span class="ed-dot muted"></span>
                       <div>
                         <div class="ed-title">暂无课程或项目目录</div>
                         <div class="ed-sub">可在「文件」页新建三层目录或从 Canvas 同步课程</div>
                       </div>
                     </div>
                     <button class="text-link" data-action="tab" data-tab="files">去建立</button>
                   </div>`
                : state.recentUnits
                    .map(
                      (u) => `
                        <div class="ed-row">
                          <button class="ed-row-main" data-action="jump-unit" data-unit="${esc(u.id)}" title="进入「${esc(u.name)}」目录">
                            <div style="min-width:0;flex:1">
                              <div class="ed-title" style="white-space:nowrap">${esc(u.name)}</div>
                              <div class="ed-sub num">${u.lastModified ? `更新于 ${esc(u.lastModified)}` : esc(u.groupLabel)}</div>
                            </div>
                          </button>
                          <div class="row" style="flex-shrink:0;gap:6px">
                            <button class="text-link num" style="color:var(--text-secondary)" data-action="jump-unit" data-unit="${esc(u.id)}">
                              <span>${u.totalFiles} 文件</span>
                              ${ico('chevronRight', 13)}
                            </button>
                            <button class="icon-btn" data-action="open-finder" data-path="${esc(u.id)}" title="在 Finder 中打开">${ico('folder', 14)}</button>
                          </div>
                        </div>
                      `,
                    )
                    .join('')
            }
          </div>
        </div>
      </section>

      <!-- 开放式底部校园数据条（无外框，点击直达对应查询） -->
      <section class="status-band" aria-label="校园状态与归档概览">
        <button class="stat-pair" data-action="goto-campus-live-section" data-section="library">
          <span class="stat-k">在借图书</span>
          <span class="stat-v num">${cp.loans.length} 册</span>
        </button>
        <button class="stat-pair" data-action="quick-seats" ${busy ? 'disabled' : ''} title="点击立即查询${esc(seatCampus)}校区空位">
          <span class="stat-k">图书馆空位</span>
          <span class="stat-v num ${cp.seats ? '' : 'muted'}">${cp.seats ? `${cp.seats.free}/${cp.seats.seats}` : '待查询'}</span>
        </button>
        <button class="stat-pair" data-action="query-card" ${busy ? 'disabled' : ''} title="点击立即查询一卡通余额">
          <span class="stat-k">一卡通余额</span>
          <span class="stat-v num ${cp.card?.total != null ? '' : 'muted'}">${cp.card?.total != null ? `¥${cp.card.total}` : '待查询'}</span>
        </button>
        <button class="stat-pair" data-action="tab" data-tab="files">
          <span class="stat-k">本地归档课程</span>
          <span class="stat-v num">${courseUnits.length} 门 / ${totalCourseFiles} 文件</span>
        </button>
      </section>

      ${
        pinned.length > 0
          ? `<div class="pin-strip">
               <span class="muted">置顶直达</span>
               ${pinned
                 .map(
                   (item) => `
                     <button class="pin-chip" data-action="open-link" data-url="${esc(item.openUrl || item.url)}" title="${esc(item.description)}">
                       <span>${esc(item.name)}</span>
                       ${ico('arrowUpRight', 12)}
                     </button>
                   `,
                 )
                 .join('')}
               <button class="pin-chip" data-action="goto-campus-links">全部网址 (<span class="num">${cp.links?.totalCount || 39}</span>)</button>
             </div>`
          : ''
      }
    </div>
  `;
}

// ==================== TAB 2: 校园 ====================

function renderDeleteConfirmInline(item: LinkItem): string {
  return `
    <div class="between panel-reveal" style="padding:8px 0 4px;border-top:1px dashed var(--border-hairline);gap:8px">
      <span class="muted" style="color:var(--red);font-weight:500">确认删除「${esc(item.name)}」？</span>
      <div class="row" style="gap:4px">
        <button class="btn btn-sm btn-danger" data-action="confirm-remove-bookmark" data-url="${esc(item.url)}" data-id="${esc(item.id)}" ${busy ? 'disabled' : ''}>确认</button>
        <button class="btn btn-sm" data-action="cancel-remove-bookmark">取消</button>
      </div>
    </div>
  `;
}

function renderLinkCard(item: LinkItem): string {
  const targetUrl = item.openUrl || item.url;
  const isConfirming = confirmDeleteLinkUrl === item.url && (!confirmDeleteScope || confirmDeleteScope === 'search');
  return `
    <div class="link-card">
      <div class="between" style="align-items:flex-start;gap:8px;flex-wrap:nowrap">
        <button class="link-main" data-action="open-link" data-url="${esc(targetUrl)}" title="${esc(item.url)}">
          <div class="link-title">
            <span>${esc(item.name)}</span>
            ${item.intranet ? `<span class="badge" title="此站点通常需连接校园网或同济校外 VPN">内网/VPN</span>` : ''}
            ${item.thirdParty ? `<span class="badge amber">第三方</span>` : ''}
          </div>
          <div class="link-desc">${esc(item.description || item.url)}</div>
        </button>
        <div class="link-actions">
          <button class="icon-btn ${item.pinned ? 'pinned' : ''}" data-action="pin-bookmark" data-url="${esc(item.url)}" title="${item.pinned ? '取消置顶' : '置顶到常用快捷栏'}">
            ${item.pinned ? ico('starFilled', 14) : ico('star', 14)}
          </button>
          <button class="icon-btn" data-action="ask-remove-bookmark" data-url="${esc(item.url)}" data-id="${esc(item.id)}" data-scope="search" title="删除此网址">
            ${ico('x', 14)}
          </button>
        </div>
      </div>
      ${isConfirming ? renderDeleteConfirmInline(item) : ''}
    </div>
  `;
}

function pickFeaturedPortalLinks(cp: CampusState): LinkItem[] {
  const lv = cp.links;
  const seen = new Set<string>();
  const picked: LinkItem[] = [];

  const pushUnique = (item: LinkItem) => {
    if (!item?.url || seen.has(item.url) || picked.length >= 4) return;
    seen.add(item.url);
    picked.push(item);
  };

  for (const it of lv.pinned || []) {
    pushUnique(it);
  }

  if (picked.length < 4) {
    const allItems = lv.categories.flatMap((c) => c.items);
    const preferredPatterns = [/1\.tongji\.edu\.cn/i, /canvas\.tongji\.edu\.cn/i, /(lib|webpac)\.tongji\.edu\.cn/i, /iam\.tongji\.edu\.cn/i];
    for (const re of preferredPatterns) {
      const match = allItems.find((it) => re.test(it.url) && !seen.has(it.url));
      if (match) pushUnique(match);
    }
    for (const it of allItems) {
      if (picked.length >= 4) break;
      pushUnique(it);
    }
  }
  return picked;
}

function renderFeaturedTile(item: LinkItem, authed: boolean): string {
  const targetUrl = item.openUrl || item.url;
  const isConfirming = confirmDeleteLinkUrl === item.url && confirmDeleteScope === 'feat';
  const isAuthEntry = /iam\.tongji\.edu\.cn/i.test(item.url);
  let tagText = item.pinned ? '常用' : '精选';
  let tagCls = 'blue';
  if (isAuthEntry) {
    tagText = authed ? '已连接' : '统一认证';
    tagCls = authed ? 'green' : 'amber';
  } else if (item.thirdParty) {
    tagText = '第三方';
    tagCls = 'amber';
  } else if (item.intranet) {
    tagText = '内网/VPN';
    tagCls = '';
  } else if (/lib|webpac/i.test(item.url)) {
    tagText = '检索';
  }

  return `
    <div class="f-tile">
      <div class="between" style="flex-wrap:nowrap;gap:8px">
        <span class="badge ${tagCls}">${tagText}</span>
        <div class="row" style="gap:2px;flex-wrap:nowrap">
          <div class="dir-hover-acts">
            <button class="icon-btn ${item.pinned ? 'pinned' : ''}" data-action="pin-bookmark" data-url="${esc(item.url)}" title="${item.pinned ? '取消置顶' : '置顶'}">
              ${item.pinned ? ico('starFilled', 13) : ico('star', 13)}
            </button>
            <button class="icon-btn" data-action="ask-remove-bookmark" data-url="${esc(item.url)}" data-id="${esc(item.id)}" data-scope="feat" title="删除此网址">
              ${ico('x', 13)}
            </button>
          </div>
          <span class="dir-arrow">${ico('arrowUpRight', 13)}</span>
        </div>
      </div>
      <button class="f-tile-main" data-action="open-link" data-url="${esc(targetUrl)}" title="${esc(item.url)}">
        <div>
          <div class="f-title">${esc(item.name)}</div>
          <div class="ed-sub" style="margin-top:3px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(item.description || item.url)}</div>
        </div>
      </button>
      ${isConfirming ? renderDeleteConfirmInline(item) : ''}
    </div>
  `;
}

function renderDirLinkRow(item: LinkItem): string {
  const targetUrl = item.openUrl || item.url;
  const isConfirming = confirmDeleteLinkUrl === item.url && confirmDeleteScope === 'dir';
  return `
    <div class="dir-link-wrap">
      <div class="dir-link">
        <button class="dir-link-btn" data-action="open-link" data-url="${esc(targetUrl)}" title="${esc(item.description ? `${item.description} (${item.url})` : item.url)}">
          <span class="dir-link-name">${esc(item.name)}</span>
          ${item.intranet ? `<span class="badge" style="font-size:10.5px;padding:1px 6px">内网</span>` : ''}
          ${item.thirdParty ? `<span class="badge amber" style="font-size:10.5px;padding:1px 6px">第三方</span>` : ''}
        </button>
        <div class="row" style="gap:2px;flex-wrap:nowrap;flex-shrink:0">
          <div class="dir-hover-acts">
            <button class="icon-btn ${item.pinned ? 'pinned' : ''}" data-action="pin-bookmark" data-url="${esc(item.url)}" title="${item.pinned ? '取消置顶' : '置顶'}">
              ${item.pinned ? ico('starFilled', 13) : ico('star', 13)}
            </button>
            <button class="icon-btn" data-action="ask-remove-bookmark" data-url="${esc(item.url)}" data-id="${esc(item.id)}" data-scope="dir" title="删除此网址">
              ${ico('x', 13)}
            </button>
          </div>
          <span class="dir-arrow">${ico('arrowUpRight', 13)}</span>
        </div>
      </div>
      ${isConfirming ? renderDeleteConfirmInline(item) : ''}
    </div>
  `;
}

function renderCampusLinksSubView(cp: CampusState): string {
  const lv = cp.links;
  const authed = !!(cp.auth?.loggedIn || cp.auth?.hasLocalSession);
  const q = linkSearch.trim().toLowerCase();
  const featured = pickFeaturedPortalLinks(cp);

  if (q) {
    const matched: LinkItem[] = [];
    for (const cat of lv.categories) {
      for (const it of cat.items) {
        const hay = `${it.name} ${it.description} ${it.url} ${it.keywords || ''} ${cat.title}`.toLowerCase();
        if (hay.includes(q)) {
          matched.push({ ...it, groupTitle: cat.title });
        }
      }
    }
    return `
      <section class="ed-section">
        <div class="ed-head">
          <h2 class="ed-h2">搜索结果 <span class="muted num">(${matched.length})</span></h2>
          <button class="text-link" data-action="clear-link-search">返回目录索引</button>
        </div>
        ${
          matched.length === 0
            ? `<div class="muted" style="padding:14px 0">没有匹配「${esc(linkSearch)}」的网址，可点击右上角「添加网址」加入个人书签</div>`
            : `<div class="links-grid">
                 ${matched
                   .map((it) => renderLinkCard({ ...it, description: `${it.groupTitle || ''} · ${it.description || it.url}` }))
                   .join('')}
               </div>`
        }
      </section>
    `;
  }

  return `
    <div class="stack-lg ${manageLinksMode ? 'dir-managing' : ''}">
      ${
        featured.length > 0
          ? `<section class="featured-grid" aria-label="精选高频入口">
               ${featured.map((it) => renderFeaturedTile(it, authed)).join('')}
             </section>`
          : ''
      }

      <section class="dir-cols" aria-label="全部分类网站索引">
        ${lv.categories
          .map(
            (cat) => `
              <div>
                <div class="dir-head">
                  <span>${esc(cat.title)} · <span class="num">${cat.items.length}</span></span>
                  ${cat.thirdParty ? `<span style="color:var(--amber);font-weight:500">勿输统一密码</span>` : ''}
                </div>
                <div>
                  ${cat.items.map(renderDirLinkRow).join('')}
                </div>
              </div>
            `,
          )
          .join('')}
      </section>

      <div class="muted" style="text-align:center;padding-top:4px">
        共收录 <span class="num">${lv.totalCount}</span> 个分类网址 · 悬停条目或点击右上角「${manageLinksMode ? '完成管理' : '管理'}」可置顶与删除
      </div>
    </div>
  `;
}

function renderCampusLiveSubView(cp: CampusState): string {
  const svcs = cp.auth?.services || {};
  const svcDot = (key: string, label: string) => {
    const st = svcs[key];
    const dotCls = st?.authenticated === true ? 'green' : st?.authenticated === null ? 'blue' : '';
    return `<span class="row" style="gap:6px;font-size:12px;color:var(--text-secondary)"><span class="dot ${dotCls}"></span><span>${label}</span></span>`;
  };

  const filteredLessons =
    timetableWeekdayFilter > 0
      ? cp.timetable.filter((l) => l.weekday === timetableWeekdayFilter)
      : cp.timetable.filter((l) => !cp.currentWeek || !l.weeks?.length || l.weeks.includes(cp.currentWeek));

  filteredLessons.sort((a, b) => (a.weekday || 9) - (b.weekday || 9) || (a.startUnit || 99) - (b.startUnit || 99));

  let sectionHtml = '';

  if (activeLiveSection === 'canvas') {
    sectionHtml = `
      <section class="ed-section">
        <div class="ed-head">
          <div>
            <h2 class="ed-h2">Canvas 课程同步至本地「10 课程 Courses」</h2>
            <div class="muted">自动建立三层目录，增量导入作业要求与新课件至 01 资料 / 02 工作区（不覆盖本地已有文件）</div>
          </div>
          <button class="text-link" data-action="campus-login" data-service="canvas" ${busy || loginRunning ? 'disabled' : ''}>单独登录 Canvas</button>
        </div>
        ${
          cp.courses.length === 0
            ? `<div class="muted" style="padding:12px 0">暂无已缓存的 Canvas 课程，请先登录统一认证后点击「静默刷新」</div>`
            : `<div>
                 ${cp.courses
                   .map(
                     (c) => `
                       <div class="ed-row">
                         <div class="ed-left">
                           <span class="ed-dot ${c.linkedUnit ? 'green' : 'muted'}"></span>
                           <div style="min-width:0;flex:1">
                             <div class="row">
                               <span class="ed-title">${esc(c.name)}</span>
                               ${c.linkedUnit ? `<span class="badge green">已关联：${esc(c.linkedUnit)}</span>` : `<span class="badge">未建本地目录</span>`}
                             </div>
                             <div class="ed-sub">${esc(c.teachers?.join('、') || '教师未列')}${c.term ? ` · ${esc(c.term)}` : ''}</div>
                           </div>
                         </div>
                         <div class="row" style="flex-shrink:0">
                           ${
                             c.linkedUnit
                               ? `<button class="btn btn-sm" data-action="jump-unit" data-unit="${esc(c.linkedUnit)}">${ico('folder', 13)}<span>打开目录</span></button>`
                               : ''
                           }
                           <button class="btn btn-sm" data-action="sync-canvas-course" data-course-id="${c.id}" data-course-name="${esc(c.name)}" data-download="false" data-stay="campus" ${busy ? 'disabled' : ''}>
                             同步作业说明
                           </button>
                           <button class="btn btn-sm btn-primary" data-action="sync-canvas-course" data-course-id="${c.id}" data-course-name="${esc(c.name)}" data-download="true" data-stay="files" ${busy ? 'disabled' : ''}>
                             ${ico('download', 13)}
                             <span>同步作业与新课件</span>
                           </button>
                         </div>
                       </div>
                     `,
                   )
                   .join('')}
               </div>`
        }
      </section>
    `;
  } else if (activeLiveSection === 'timetable') {
    sectionHtml = `
      <div class="editorial-grid">
        <section class="ed-section">
          <div class="ed-head">
            <h2 class="ed-h2">本学期课表 ${cp.currentWeek ? `<span class="num muted">(第 ${cp.currentWeek} 周)</span>` : ''}</h2>
            <div class="row" style="gap:4px">
              ${[0, 1, 2, 3, 4, 5, 6, 7]
                .map(
                  (d) => `
                    <button class="btn btn-sm ${timetableWeekdayFilter === d ? 'btn-primary' : ''}" style="padding:0 8px;height:24px" data-action="filter-weekday" data-day="${d}">
                      ${d === 0 ? '本周' : WEEKDAY_NAMES[d].slice(1)}
                    </button>
                  `,
                )
                .join('')}
            </div>
          </div>
          ${
            filteredLessons.length === 0
              ? `<div class="muted" style="padding:10px 0">当前筛选下无排课记录</div>`
              : `<div style="max-height:360px;overflow-y:auto">
                   ${filteredLessons
                     .map(
                       (l) => `
                         <div class="ed-row">
                           <div class="ed-left">
                             <span class="ed-dot"></span>
                             <div>
                               <div class="ed-title">${esc(l.course)}</div>
                               <div class="ed-sub">${esc(l.place || '')}${l.teacher ? ` · ${esc(l.teacher)}` : ''}</div>
                             </div>
                           </div>
                           <span class="ed-tag num">${esc(WEEKDAY_NAMES[l.weekday || 0] || '')} ${l.startUnit ?? '?'}-${l.endUnit ?? '?'} 节</span>
                         </div>
                       `,
                     )
                     .join('')}
                 </div>`
          }
        </section>

        <section class="ed-section">
          <div class="ed-head">
            <h2 class="ed-h2">1系统教务公告</h2>
            <button class="text-link" data-action="open-link" data-url="https://1.tongji.edu.cn">
              <span>打开 1系统</span>
              ${ico('arrowUpRight', 13)}
            </button>
          </div>
          ${
            cp.notices.length === 0
              ? `<div class="muted" style="padding:10px 0">暂无已缓存公告，登录 1系统后点刷新即可查看</div>`
              : `<div style="max-height:360px;overflow-y:auto">
                   ${cp.notices
                     .map(
                       (n) => `
                         <div class="ed-row">
                           <div style="min-width:0">
                             <div class="ed-title">${esc(n.title)}</div>
                             <div class="ed-sub num">${esc(n.publisher || '教务')} · ${esc(n.publishedAt || '')}</div>
                           </div>
                         </div>
                       `,
                     )
                     .join('')}
                 </div>`
          }
        </section>
      </div>
    `;
  } else if (activeLiveSection === 'library') {
    sectionHtml = `
      <section class="ed-section stack">
        <div class="ed-head">
          <div>
            <h2 class="ed-h2">图书馆馆藏检索与在借书目</h2>
            <div class="muted">馆藏检索无需登录即可实时查索书号与在架状态；在借图书需统一认证登录</div>
          </div>
          <button class="text-link" data-action="open-link" data-url="https://webpac.tongji.edu.cn">
            <span>打开 WebPAC</span>
            ${ico('arrowUpRight', 13)}
          </button>
        </div>
        <div class="row">
          <select class="select" id="lib-field">
            <option value="keyword" ${libField === 'keyword' ? 'selected' : ''}>关键词</option>
            <option value="title" ${libField === 'title' ? 'selected' : ''}>题名</option>
            <option value="author" ${libField === 'author' ? 'selected' : ''}>作者</option>
            <option value="isbn" ${libField === 'isbn' ? 'selected' : ''}>ISBN</option>
          </select>
          <input class="input" id="lib-query" style="flex:1;min-width:180px" placeholder="输入教材或参考书名" value="${esc(libQuery)}" />
          <button class="btn btn-sm btn-primary" data-action="lib-search" ${busy ? 'disabled' : ''}>
            ${ico('search', 14)}
            <span>检索馆藏</span>
          </button>
        </div>
        ${
          libSearchResults
            ? `<div style="max-height:320px;overflow-y:auto" data-scroll-key="lib-results">
                 <div class="muted num" style="margin-bottom:6px">共检索到 ${libSearchResults.total} 条结果（显示前 ${libSearchResults.items.length} 条）</div>
                 ${libSearchResults.items
                   .map((b) => {
                     const rid = String(b.recordId);
                     const holds = libHoldingsMap[rid];
                     return `
                       <div class="ed-row" style="flex-direction:column;align-items:stretch;gap:8px">
                         <div class="between">
                           <div style="min-width:0;flex:1">
                             <div class="ed-title">${esc(b.title)}</div>
                             <div class="ed-sub">${esc(b.author)} · ${esc(b.publisher)}${b.year ? ` (${esc(b.year)})` : ''}${b.isbn ? ` · ISBN <span class="num">${esc(b.isbn)}</span>` : ''}</div>
                           </div>
                           <button class="btn btn-sm" data-action="lib-holdings" data-record-id="${esc(rid)}" ${busy ? 'disabled' : ''}>
                             ${holds ? '刷新在架' : '查在架状态'}
                           </button>
                         </div>
                         ${
                           holds
                             ? holds.length === 0
                               ? `<div class="muted">暂无实体单册记录</div>`
                               : `<div class="surface-soft stack-sm" style="padding:10px 12px;gap:4px">
                                    ${holds
                                      .slice(0, 8)
                                      .map(
                                        (h) => `
                                          <div class="file-row">
                                            <span>索书号 <strong class="num">${esc(h.callNo)}</strong> · ${esc(h.location)}${h.shelf ? ` (${esc(h.shelf)})` : ''}</span>
                                            <span class="badge ${/在架|可借/.test(h.status) ? 'green' : 'amber'}">${esc(h.status)}</span>
                                          </div>
                                        `,
                                      )
                                      .join('')}
                                  </div>`
                             : ''
                         }
                       </div>
                     `;
                   })
                   .join('')}
               </div>`
            : ''
        }
        ${
          cp.loans.length > 0
            ? `<div style="padding-top:8px">
                 <div class="ed-head"><h3 class="ed-h2" style="font-size:14.5px">我的当前借阅 (<span class="num">${cp.loans.length}</span>)</h3></div>
                 ${cp.loans
                   .map(
                     (ln) => `
                       <div class="ed-row">
                         <div>
                           <div class="ed-title">${esc(ln.title)}</div>
                           <div class="ed-sub">${esc(ln.location)} · 索书号 <span class="num">${esc(ln.callNo)}</span></div>
                         </div>
                         <span class="ed-tag amber num">应还 ${esc(ln.dueAt)}</span>
                       </div>
                     `,
                   )
                   .join('')}
               </div>`
            : `<div class="muted">当前无在借图书记录（需统一认证登录后同步）</div>`
        }
      </section>
    `;
  } else {
    sectionHtml = `
      <div class="editorial-grid">
        <section class="ed-section stack">
          <div class="ed-head">
            <h2 class="ed-h2">图书馆空闲座位</h2>
            <button class="text-link" data-action="campus-login" data-service="space" ${busy || loginRunning ? 'disabled' : ''}>空间扫码</button>
          </div>
          <div class="row">
            <select class="select" id="seat-campus">
              ${['嘉定', '四平', '沪西', '沪北'].map((c) => `<option value="${c}" ${seatCampus === c ? 'selected' : ''}>${c}校区</option>`).join('')}
            </select>
            <input class="input" id="seat-floor" style="width:108px" placeholder="楼层（可选）" value="${esc(seatFloor)}" />
            <select class="select" id="seat-cat">
              <option value="normal" ${seatCategory === 'normal' ? 'selected' : ''}>普通座位</option>
              <option value="research" ${seatCategory === 'research' ? 'selected' : ''}>研学室</option>
              <option value="all" ${seatCategory === 'all' ? 'selected' : ''}>全部类型</option>
            </select>
            <button class="btn btn-sm btn-primary" data-action="query-seats" ${busy ? 'disabled' : ''}>查询</button>
          </div>
          ${
            cp.seats
              ? `<div class="stack-sm" style="max-height:260px;overflow-y:auto">
                   <div class="row">
                     <span class="badge green num">${esc(cp.seats.campus)} 空闲 ${cp.seats.free} / 总计 ${cp.seats.seats}</span>
                     ${cp.seats.checkedAt ? `<span class="muted num">更新于 ${esc(cp.seats.checkedAt)}</span>` : ''}
                   </div>
                   ${(cp.seats.rooms || [])
                     .map(
                       (r) => `
                         <div class="file-row">
                           <span>${esc(r.floor ? `${r.floor} · ` : '')}${esc(r.name)}</span>
                           <span class="badge num ${r.free > 10 ? 'green' : r.free > 0 ? 'amber' : ''}">空 ${r.free}${r.total ? `/${r.total}` : ''}</span>
                         </div>
                       `,
                     )
                     .join('')}
                 </div>`
              : `<div class="muted">点击「查询」通过后台独立浏览器读取当前空闲座位（约需 5-8 秒）</div>`
          }
        </section>

        <section class="ed-section stack">
          <div class="ed-head">
            <h2 class="ed-h2">一卡通余额与最近流水</h2>
            <div class="row" style="gap:12px">
              <button class="text-link" data-action="campus-login" data-service="card" ${busy || loginRunning ? 'disabled' : ''}>一卡通扫码</button>
              <button class="text-link" data-action="query-card" ${busy ? 'disabled' : ''}>查余额与流水</button>
            </div>
          </div>
          ${
            cp.card
              ? `<div class="stack-sm">
                   <div class="row">
                     <span class="badge green num" style="font-size:13px">账户余额 ¥${cp.card.total ?? '--'}</span>
                     ${cp.card.checkedAtDisplay ? `<span class="muted num">更新于 ${esc(cp.card.checkedAtDisplay)}</span>` : ''}
                   </div>
                   ${
                     (cp.card.transactions?.rows || []).length > 0
                       ? `<div class="file-list" style="max-height:220px">
                            ${(cp.card.transactions?.rows || [])
                              .slice(0, 12)
                              .map((r) => `<div class="file-row"><span>${esc(r.slice(0, 3).join(' · '))}</span><span class="muted num">${esc(r.slice(3).join(' '))}</span></div>`)
                              .join('')}
                          </div>`
                       : `<div class="muted">已获取账户余额（当前页无最近消费流水表格行）</div>`
                   }
                 </div>`
              : `<div class="muted">一卡通无公开直连接口，点击「查余额与流水」将通过后台浏览器自动读取</div>`
          }
        </section>
      </div>
    `;
  }

  return `
    <div class="stack-lg">
      <div class="surface-soft between" style="padding:10px 16px">
        <div class="row" style="gap:14px">
          ${svcDot('canvas', 'Canvas')}
          ${svcDot('education', '1系统教务')}
          ${svcDot('library', '图书馆借阅')}
          ${svcDot('space', '空间座位')}
          ${svcDot('card', '一卡通')}
        </div>
        <div class="row" style="gap:12px">
          <button class="text-link" data-action="campus-login" data-service="core" ${busy || loginRunning ? 'disabled' : ''}>
            ${ico('key', 13)}
            <span>${loginRunning ? '等待扫码' : '扫码登录核心站点'}</span>
          </button>
          <button class="text-link" data-action="campus-refresh" ${busy || loginRunning ? 'disabled' : ''}>
            ${ico('refresh', 13)}
            <span>静默刷新</span>
          </button>
        </div>
      </div>

      ${sectionHtml}
    </div>
  `;
}

function renderCampusTab(): string {
  const cp = state.campus || EMPTY_CAMPUS;
  const lv = cp.links;
  const groupOptions = ['个人收藏', ...lv.categories.filter((c) => c.id !== 'custom').map((c) => c.title)];
  const isLive = campusSubView === 'live';

  return `
    <div class="stack-lg">
      <div class="portal-top">
        <div class="svc-links">
          ${
            isLive
              ? `<button class="text-link" data-action="campus-subview" data-sub="links">← 网址门户 (<span class="num">${lv.totalCount}</span>)</button>
                 <span class="muted">·</span>`
              : `<span class="svc-label">实时工具</span>`
          }
          <button class="svc-link ${isLive && activeLiveSection === 'canvas' ? 'active' : ''}" data-action="goto-live-sec" data-section="canvas">Canvas 同步</button>
          <button class="svc-link ${isLive && activeLiveSection === 'timetable' ? 'active' : ''}" data-action="goto-live-sec" data-section="timetable">课表与公告</button>
          <button class="svc-link ${isLive && activeLiveSection === 'library' ? 'active' : ''}" data-action="goto-live-sec" data-section="library">图书馆检索</button>
          <button class="svc-link ${isLive && activeLiveSection === 'life' && activeLifeFocus === 'seats' ? 'active' : ''}" data-action="goto-live-sec" data-section="life" data-focus="seats">空位查询</button>
          <button class="svc-link ${isLive && activeLiveSection === 'life' && activeLifeFocus === 'card' ? 'active' : ''}" data-action="goto-live-sec" data-section="life" data-focus="card">一卡通余额</button>
        </div>

        <div class="row" style="gap:10px">
          ${
            !isLive
              ? `<input class="search-pill" id="campus-search" placeholder="快速过滤 ${lv.totalCount} 项…" value="${esc(linkSearch)}" />
                 ${linkSearch ? `<button class="text-link" data-action="clear-link-search">清空</button>` : ''}
                 <button class="text-link" data-action="toggle-manage-links">${manageLinksMode ? '完成' : '管理'}</button>
                 <button class="pill-btn primary" data-action="toggle-bm-form">
                   ${showBookmarkForm ? '' : ico('plus', 13)}
                   <span>${showBookmarkForm ? '收起' : '添加网址'}</span>
                 </button>`
              : `<button class="text-link" data-action="open-link" data-url="https://iam.tongji.edu.cn">统一认证入口 ${ico('arrowUpRight', 13)}</button>`
          }
        </div>
      </div>

      ${
        !isLive && showBookmarkForm
          ? `<div class="surface-soft stack panel-reveal">
               <div style="font-weight:600;font-size:13.5px">新增常用网址</div>
               <div class="grid-2" style="gap:10px">
                 <input class="input" id="bm-name" placeholder="名称（如 Overleaf / GitHub）" value="${esc(bmName)}" />
                 <div>
                   <input class="input ${bmUrl.trim() && !/^https?:\/\/.+/i.test(bmUrl.trim()) ? 'invalid' : ''}" id="bm-url" style="width:100%" placeholder="https://" value="${esc(bmUrl)}" />
                   <div class="field-hint" id="bm-url-hint">${bmUrl.trim() && !/^https?:\/\/.+/i.test(bmUrl.trim()) ? '请输入以 http:// 或 https:// 开头的完整链接' : ''}</div>
                 </div>
                 <input class="input" id="bm-desc" placeholder="用途备注（可选）" value="${esc(bmDesc)}" />
                 <select class="select" id="bm-group">
                   ${groupOptions.map((g) => `<option value="${esc(g)}" ${bmGroup === g ? 'selected' : ''}>分组：${esc(g)}</option>`).join('')}
                 </select>
               </div>
               <div class="between">
                 <label class="row" style="cursor:pointer;font-size:12.5px;color:var(--text-secondary)">
                   <input type="checkbox" id="bm-pin" ${bmPin ? 'checked' : ''} />
                   <span>同时置顶到精选入口</span>
                 </label>
                 <button class="btn btn-sm btn-primary" data-action="add-bookmark" ${busy ? 'disabled' : ''}>保存网址</button>
               </div>
             </div>`
          : ''
      }

      ${isLive ? renderCampusLiveSubView(cp) : renderCampusLinksSubView(cp)}
    </div>
  `;
}

// ==================== TAB 3: 文件 ====================

function renderFilesTab(): string {
  const groups = ['10 课程 Courses', '20 书库与自学 Library', '30 竞赛 Competitions', '40 科研 Research', '50 校园与个人 Campus'];
  const groupLabels: Record<string, string> = {
    '10 课程 Courses': '10 课程 Courses',
    '20 书库与自学 Library': '20 书库与自学 Library',
    '30 竞赛 Competitions': '30 竞赛与 40 科研',
    '40 科研 Research': '40 科研 Research',
    '50 校园与个人 Campus': '50 校园与个人 Campus',
  };

  let sidebarHtml = `
    <div class="between" style="margin-bottom:8px">
      <span style="font-size:12px;font-weight:600;color:var(--text-muted)">目录导航</span>
      <button class="text-link" data-action="toggle-new">
        ${showNewForm ? '' : ico('plus', 13)}
        <span>${showNewForm ? '取消' : '新建'}</span>
      </button>
    </div>
  `;

  if (showNewForm) {
    sidebarHtml += `
      <div class="surface-soft stack-sm panel-reveal" style="margin-bottom:12px;padding:12px">
        <select class="select" id="new-kind">
          <option value="course" ${newKind === 'course' ? 'selected' : ''}>新课程 (10 课程 Courses)</option>
          <option value="project" ${newKind === 'project' ? 'selected' : ''}>新竞赛 (30 竞赛 Competitions)</option>
          <option value="research" ${newKind === 'research' ? 'selected' : ''}>新科研课题 (40 科研 Research)</option>
          <option value="campus" ${newKind === 'campus' ? 'selected' : ''}>新校园事务 (50 校园与个人 Campus)</option>
        </select>
        <input class="input" id="new-name" placeholder="输入名称，如 电磁学" value="${esc(newName)}" />
        <button class="btn btn-sm btn-primary" data-action="create-unit" ${busy ? 'disabled' : ''}>一键建三层目录</button>
      </div>
    `;
  }

  sidebarHtml += `<div class="unit-list" data-scroll-key="files-unit-list">`;
  for (const g of groups) {
    const items = state.units.filter((u) => u.group === g);
    if (!items.length) continue;
    sidebarHtml += `<div class="group-title">${g === '30 竞赛 Competitions' ? '30 竞赛 Competitions' : groupLabels[g]}</div>`;
    for (const u of items) {
      const active = u.id === state.selectedUnit ? 'active' : '';
      sidebarHtml += `
        <button class="unit-item ${active}" data-action="select-unit" data-unit="${esc(u.id)}">
          <span class="unit-name" title="${esc(u.name)}">${esc(u.name)}</span>
          <span class="unit-count num">${u.totalFiles}</span>
        </button>
      `;
    }
  }
  sidebarHtml += `</div>`;

  const d = state.detail;
  let mainHtml = '';
  if (!d) {
    mainHtml = `<div class="muted" style="padding:18px 0">点击左侧任意课程或项目查看文件结构</div>`;
  } else {
    const canMsg = !!app.getHostCapabilities()?.message;
    const isGitUnit = d.id.startsWith('30 竞赛 Competitions/') || d.id === '40 科研 Research' || d.id.startsWith('40 科研 Research/');
    const canPackNb = d.hasFourLayers || d.id.startsWith('20 书库与自学 Library/');
    const matchedCanvas = (state.campus?.courses || []).find((c) => c.linkedUnit === d.id);

    const orderedLayers = ['01 资料 Sources', '02 工作区 Workspace', '03 成品 Deliverables', '_build'].filter(
      (l) => l in d.layerFiles,
    );
    if (d.hasFourLayers && activeFileLayer !== 'all' && !orderedLayers.includes(activeFileLayer)) {
      activeFileLayer = 'all';
    }

    const totalLayerCount = d.hasFourLayers
      ? orderedLayers.reduce((sum, l) => sum + (d.layerFiles[l]?.length || 0), 0)
      : (d.layerFiles['root']?.length || 0);

    const flatRows: { layerLabel: string; f: LayerFile }[] = [];
    if (d.hasFourLayers) {
      const targetLayers = activeFileLayer === 'all' ? orderedLayers : [activeFileLayer];
      for (const l of targetLayers) {
        for (const f of d.layerFiles[l] || []) {
          flatRows.push({ layerLabel: l, f });
        }
      }
    } else {
      for (const f of d.layerFiles['root'] || []) {
        flatRows.push({ layerLabel: '目录根层', f });
      }
    }

    mainHtml = `
      <div class="between" style="align-items:flex-end">
        <div style="min-width:0">
          <h1 style="font-size:23px">${esc(d.name)}</h1>
          <div class="muted" style="margin-top:2px">${esc(d.id)}${matchedCanvas ? ' · 已关联 Canvas' : ''}</div>
        </div>
        <div class="row" style="max-width:100%">
          <button class="pill-btn" data-action="open-finder" data-path="${esc(d.id)}">${ico('folder', 13)}<span>Finder</span></button>
          ${
            matchedCanvas
              ? `<button class="pill-btn" data-action="sync-canvas-course" data-course-id="${matchedCanvas.id}" data-course-name="${esc(matchedCanvas.name)}" data-target-unit="${esc(d.id)}" data-download="true" data-stay="files" ${busy ? 'disabled' : ''}>
                   ${ico('refresh', 13)}
                   <span>同步 Canvas</span>
                 </button>`
              : ''
          }
          ${
            isGitUnit
              ? `<button class="pill-btn" data-action="git-snapshot" data-unit="${esc(d.id)}" ${busy ? 'disabled' : ''}>${ico('git', 13)}<span>Git 快照</span></button>`
              : ''
          }
          ${
            canPackNb
              ? `<button class="pill-btn primary" data-action="ask-pack-nb" data-unit="${esc(d.id)}" ${busy ? 'disabled' : ''}>${ico('book', 13)}<span>打包去 NotebookLM</span></button>`
              : ''
          }
          ${
            d.packExists
              ? `<button class="pill-btn success" data-action="open-web" data-target="notebooklm" data-reveal="${esc(d.packRel)}">${ico('arrowUpRight', 13)}<span>打开投喂包</span></button>`
              : ''
          }
        </div>
      </div>

      ${
        confirmPackUnit === d.id
          ? `<div class="surface-soft stack-sm panel-reveal">
               <div class="between">
                 <strong style="font-size:13px">打包前文件清单确认（已剔除 _private / [LOCAL]）</strong>
                 <div class="row">
                   <button class="btn btn-sm btn-primary" data-action="confirm-pack-nb" data-unit="${esc(d.id)}" ${busy ? 'disabled' : ''}>${ico('check', 13)}<span>确认打包并打开 NotebookLM</span></button>
                   <button class="btn btn-sm" data-action="cancel-pack-nb">取消</button>
                 </div>
               </div>
               <div class="file-list" style="max-height:132px">
                 ${
                   (d.notebooklm.direct || []).length === 0
                     ? `<div class="muted">当前无可直传文件</div>`
                     : (d.notebooklm.direct || [])
                         .map((x) => `<div class="file-row"><span class="file-name">${ico('file', 13)}<span>${esc(x.rel)}</span></span><span class="muted num">${x.mb} MB</span></div>`)
                         .join('')
                 }
               </div>
             </div>`
          : ''
      }

      ${
        d.hasFourLayers
          ? `<div class="layer-tabs">
               <div class="sub-nav" data-seg-group="file-layer" data-seg-ready="0" role="tablist" aria-label="层级筛选">
                 <span class="nav-indicator" aria-hidden="true"></span>
                 <button class="nav-link ${activeFileLayer === 'all' ? 'active' : ''}" data-action="select-file-layer" data-layer="all">
                   全部 <span class="num muted" style="margin-left:4px">${totalLayerCount}</span>
                 </button>
                 ${orderedLayers
                   .map((l) => {
                     const shortLabel = l.split(' ').slice(0, 2).join(' ').replace(' _build', '_build');
                     return `
                       <button class="nav-link ${activeFileLayer === l ? 'active' : ''}" data-action="select-file-layer" data-layer="${esc(l)}" title="${esc(l)}">
                         ${esc(shortLabel)} <span class="num muted" style="margin-left:4px">${(d.layerFiles[l] || []).length}</span>
                       </button>
                     `;
                   })
                   .join('')}
               </div>
               ${
                 activeFileLayer !== 'all'
                   ? `<button class="text-link" data-action="open-finder" data-path="${esc(d.id + '/' + activeFileLayer)}">打开此层 ${ico('arrowUpRight', 12)}</button>`
                   : ''
               }
             </div>`
          : ''
      }

      <div class="finder-table" data-scroll-key="finder-${esc(d.id)}">
        <div class="finder-row header">
          <span>名称</span>
          <span class="finder-layer-col">所属层级</span>
          <span style="text-align:right">大小</span>
        </div>
        ${
          flatRows.length === 0
            ? `<div class="muted" style="padding:18px 0">当前筛选层级下暂无文件</div>`
            : flatRows
                .map(
                  ({ layerLabel, f }) => `
                    <div class="finder-row">
                      <span class="file-name" title="${esc(f.name)}">${f.isDir ? ico('folder', 14) : ico('file', 14)}<span>${esc(f.name)}</span></span>
                      <span class="muted finder-layer-col" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(layerLabel)}</span>
                      <span class="muted num" style="text-align:right">${f.isDir ? `${f.count} 项` : `${f.mb} MB`}</span>
                    </div>
                  `,
                )
                .join('')
        }
      </div>

      ${
        d.handoff
          ? `<section class="ed-section stack">
               <div class="ed-head">
                 <h3 class="ed-h2">HANDOFF.md 历史进度</h3>
                 <span class="badge green">已读取</span>
               </div>
               <pre class="pre" data-scroll-key="handoff-${esc(d.id)}">${esc(d.handoff)}</pre>
             </section>`
          : ''
      }

      <div class="finder-footer">
        <div class="row" style="gap:10px">
          ${
            canPackNb
              ? `<span class="row" style="gap:6px;color:var(--green)">
                   ${ico('shield', 14)}
                   <span>隐私过滤已就绪：可直传 <span class="num">${d.notebooklm.directCount}</span> 源 (<span class="num">${d.notebooklm.totalMb}</span> MB)${(d.notebooklm.skippedPrivate || 0) > 0 ? `，已排除 ${d.notebooklm.skippedPrivate} 个隐私项` : '，已隔离 _private 与 [LOCAL]'}</span>
                 </span>
                 ${d.notebooklm.officeCount > 0 ? `<span class="badge amber num">另有 ${d.notebooklm.officeCount} 个 Office 文档建议转 PDF</span>` : ''}
                 ${d.notebooklm.overLimit ? `<span class="badge amber">超过 50 源上限</span>` : ''}`
              : `<span class="muted">共 <span class="num">${totalLayerCount}</span> 项本地文件</span>`
          }
        </div>
        <button class="text-link" data-action="send-unit" data-unit="${esc(d.id)}" data-name="${esc(d.name)}">
          ${canMsg ? ico('send', 13) : ico('copy', 13)}
          <span>${canMsg ? '在对话中规划' : '复制对话指令'}</span>
        </button>
      </div>
    `;
  }

  return `
    <div class="layout">
      <div class="side-rail">${sidebarHtml}</div>
      <div class="stack-lg">${mainHtml}</div>
    </div>
  `;
}

// ==================== TAB 4: 工作流 ====================

interface WorkflowDef {
  id: 'wf-01' | 'wf-02' | 'wf-03' | 'wf-04';
  tabLabel: string;
  title: string;
  subtitle: string;
  tag: string;
  promptKeys: string[];
  nbIds: string[];
  steps: [string, string][];
}

const WORKFLOW_DEFS: WorkflowDef[] = [
  {
    id: 'wf-01',
    tabLabel: 'WF-01 知识求解',
    title: 'WF-01 · 知识吸收与求解流',
    subtitle: '适用：微积分 / 线性代数 / 大学物理 / 编程与数据分析 / 学科竞赛',
    tag: '直接出完整解答与验算',
    promptKeys: ['01_'],
    nbIds: ['nb-audio', 'nb-qa', 'nb-exam'],
    steps: [
      ['Canvas → NotebookLM', '从 Canvas 同步课件至 01 资料 Sources，确认清单打包传 NotebookLM 零幻觉溯源问答。'],
      ['DSH 低成本主力推演', '数理推导与一题多解交给 DSH 直接给出完整解答步骤（仅要求提示时才切换启发）。'],
      ['Antigravity / Codex 验算', 'Antigravity 用 Python SymPy 与数值硬验算并沉淀错题草稿；复杂代码 Bug 叫 Codex。'],
    ],
  },
  {
    id: 'wf-02',
    tabLabel: 'WF-02 实验与竞赛',
    title: 'WF-02 · 实验建模与竞赛冲刺流',
    subtitle: '适用：物理学术竞赛 / 数学建模 / 大学物理实验 / 科研项目',
    tag: 'Git 快照与团队防覆盖',
    promptKeys: ['02_', '03_', '04_'],
    nbIds: ['nb-consistency', 'nb-qa'],
    steps: [
      ['NotebookLM + AI Studio', 'NotebookLM 锁死参考文献（拒绝编造）；AI Studio 看实验视频/光谱图诊断误差源。'],
      ['DSH + Codex + Git 快照', '改前先存本地 Git 快照；DSH 推模型，Codex 攻核心算法与排错，Antigravity 编译 LaTeX。'],
      ['AI Studio 终审与队友同步', '队友压缩包先放 00 收件箱 Inbox 比对再合入；终稿 PDF 丢 AI Studio 按评委标准打分。'],
    ],
  },
  {
    id: 'wf-03',
    tabLabel: 'WF-03 文档审阅',
    title: 'WF-03 · 文档写作与多模态审阅流',
    subtitle: '适用：Word / LaTeX / PPT 交付 / 通识思政 / 英语 / 生涯规划 / 奖学金',
    tag: '直接出成稿供审核',
    promptKeys: ['05_', '06_'],
    nbIds: ['nb-consistency', 'nb-audio'],
    steps: [
      ['DSH 初稿润色', '低成本完成中文长文、奖学金陈述或汇报文书初稿与多轮语言润色。'],
      ['Antigravity 官方模板排版', '检索 70 AI配置 Config/templates/ 官方模板，生成 Word / PPT / LaTeX PDF（版本号递增）。'],
      ['AI Studio 终审与防泄密', '剔除 _private 与 [LOCAL] 后进 AI Studio 评委终审；需背诵顺稿再进 NotebookLM。'],
    ],
  },
  {
    id: 'wf-04',
    tabLabel: 'WF-04 收件箱维护',
    title: 'WF-04 · 收件箱整理与行政工具流',
    subtitle: '适用：00 收件箱 Inbox 归类 / 校园与个人事务 / 开发项目与 AI 配置维护',
    tag: '全程本地自动化',
    promptKeys: [],
    nbIds: ['nb-qa'],
    steps: [
      ['00 收件箱暂存与扫描', '微信/QQ/企微/网页下载文件先放 00 收件箱 Inbox，扫描生成《拟移动清单》确认后归位。'],
      ['Antigravity + Codex 闭环', '校园事务 Excel 统计与开发项目全程本地闭环；关键重构叫 Codex 独立审计并留 Git 快照。'],
      ['跨端状态卡无缝接力', '切换 DSH 或 Codex 时更新 TASK_CARD.md，零背景重复直接续接任务。'],
    ],
  },
];

function renderPromptsSection(): string {
  const active = state.prompts.find((p) => p.id === selectedPromptId) || state.prompts[0];
  return `
    <div class="layout">
      <div class="side-rail">
        <div class="group-title" style="margin-top:4px">AI Studio 角色模板</div>
        <div class="unit-list" data-scroll-key="prompts-unit-list">
          ${state.prompts
            .map(
              (p) => `
              <button class="unit-item ${active && p.id === active.id ? 'active' : ''}" data-action="select-prompt" data-prompt="${esc(p.id)}">
                <span class="unit-name">${esc(p.title.replace(/^AI Studio 模板 \d+\s*·\s*/, ''))}</span>
              </button>
            `,
            )
            .join('')}
        </div>
      </div>
      <div class="stack-lg">
        ${
          active
            ? `<section class="ed-section stack">
                 <div class="ed-head">
                   <div>
                     <h2 class="ed-h2">${esc(active.title)}</h2>
                     <div class="muted">${esc(active.scope)}</div>
                     ${active.setting ? `<div class="muted">推荐设置：${esc(active.setting)}</div>` : ''}
                   </div>
                   <button class="btn btn-sm btn-primary" data-action="copy-ai-prompt" data-prompt="${esc(active.id)}">
                     ${ico('copy', 13)}
                     <span>一键复制模板</span>
                   </button>
                 </div>
                 <pre class="pre" data-scroll-key="prompt-${esc(active.id)}">${esc(active.prompt)}</pre>
               </section>`
            : `<div class="muted">未找到 AI Studio 模板文件</div>`
        }
        <section class="ed-section">
          <div class="ed-head"><h2 class="ed-h2">NotebookLM 常用提问模板</h2></div>
          ${NB_PROMPTS.map(
            (np) => `
            <div class="ed-row">
              <div style="min-width:0;flex:1">
                <div class="ed-title" style="font-size:13.5px">${np.title}</div>
                <div class="ed-sub">${esc(np.text)}</div>
              </div>
              <button class="btn btn-sm" data-action="copy-nb-prompt" data-id="${np.id}">${ico('copy', 13)}<span>复制</span></button>
            </div>
          `,
          ).join('')}
        </section>
      </div>
    </div>
  `;
}

function renderFocusedWorkflow(wf: WorkflowDef): string {
  const matchedPrompts = state.prompts.filter((p) => wf.promptKeys.some((k) => p.id.startsWith(k) || p.title.includes(k)));
  const matchedNb = NB_PROMPTS.filter((np) => wf.nbIds.includes(np.id));

  return `
    <div class="stack-lg">
      <section>
        <div class="between" style="align-items:baseline">
          <div>
            <h1 style="font-size:24px">${esc(wf.title)}</h1>
            <div class="muted" style="margin-top:4px">${esc(wf.subtitle)}</div>
          </div>
          <span class="badge blue">${esc(wf.tag)}</span>
        </div>

        <div class="step-rail">
          ${wf.steps
            .map(
              ([title, desc], idx) => `
                <div>
                  <div class="sr-num num">0${idx + 1}</div>
                  <div class="sr-title">${esc(title)}</div>
                  <div class="sr-desc">${esc(desc)}</div>
                </div>
              `,
            )
            .join('')}
        </div>
      </section>

      <section class="ed-section">
        <div class="ed-head">
          <h2 class="ed-h2">配套提示词与快捷入口</h2>
          <span class="muted">点击直接复制并粘贴至对应平台</span>
        </div>
        <div>
          ${matchedPrompts
            .map(
              (p) => `
                <div class="ed-row">
                  <div style="min-width:0;flex:1">
                    <div class="ed-title">${esc(p.title)}</div>
                    <div class="ed-sub">${esc(p.scope)}${p.setting ? ` · ${esc(p.setting)}` : ''}</div>
                  </div>
                  <div class="row" style="flex-shrink:0;gap:14px">
                    <button class="text-link" style="color:var(--text-secondary)" data-action="goto-prompt" data-prompt="${esc(p.id)}">查看全文</button>
                    <button class="text-link" data-action="copy-ai-prompt" data-prompt="${esc(p.id)}">${ico('copy', 13)}<span>复制模板</span></button>
                  </div>
                </div>
              `,
            )
            .join('')}
          ${matchedNb
            .map(
              (np) => `
                <div class="ed-row">
                  <div style="min-width:0;flex:1">
                    <div class="ed-title">NotebookLM · ${esc(np.title)}</div>
                    <div class="ed-sub">${esc(np.text)}</div>
                  </div>
                  <button class="text-link" data-action="copy-nb-prompt" data-id="${np.id}">${ico('copy', 13)}<span>复制提问</span></button>
                </div>
              `,
            )
            .join('')}
          ${
            wf.id === 'wf-04'
              ? `<div class="ed-row">
                   <div style="min-width:0;flex:1">
                     <div class="ed-title">00 收件箱 Inbox 智能扫描与归位</div>
                     <div class="ed-sub">跳转到「维护」页，一键扫描拟移动文件清单并确认整理</div>
                   </div>
                   <button class="text-link" data-action="tab" data-tab="maintenance">前往收件箱 ${ico('chevronRight', 13)}</button>
                 </div>`
              : ''
          }
        </div>
      </section>
    </div>
  `;
}

function renderWorkflowsTab(): string {
  const totalTemplates = state.prompts.length + NB_PROMPTS.length;
  const focusedWf = WORKFLOW_DEFS.find((w) => w.id === activeWorkflow);

  return `
    <div class="stack-lg">
      <div class="wf-bar">
        <div class="sub-nav" data-seg-group="wf-sub" data-seg-ready="0" role="tablist" aria-label="工作流切换">
          <span class="nav-indicator" aria-hidden="true"></span>
          ${WORKFLOW_DEFS.map(
            (wf) => `
              <button class="nav-link ${activeWorkflow === wf.id ? 'active' : ''}" data-action="select-wf" data-wf="${wf.id}">${wf.tabLabel}</button>
            `,
          ).join('')}
          <button class="nav-link ${activeWorkflow === 'all-prompts' ? 'active' : ''}" data-action="select-wf" data-wf="all-prompts">
            全部模板库 (<span class="num">${totalTemplates}</span>)
          </button>
        </div>
        <div class="row" style="gap:14px;padding-bottom:6px">
          <button class="text-link" data-action="open-web" data-target="notebooklm"><span>NotebookLM</span>${ico('arrowUpRight', 13)}</button>
          <button class="text-link" data-action="open-web" data-target="aistudio"><span>AI Studio</span>${ico('arrowUpRight', 13)}</button>
        </div>
      </div>
      ${focusedWf ? renderFocusedWorkflow(focusedWf) : renderPromptsSection()}
    </div>
  `;
}

// ==================== TAB 5: 维护 ====================

function renderMaintenanceTab(): string {
  const c = state.caches;
  const ib = state.inbox || { count: 0, proposals: [] };
  const cp = state.campus || EMPTY_CAMPUS;
  const authed = !!(cp.auth?.loggedIn || cp.auth?.hasLocalSession || (cp.auth?.cookieCount || 0) > 0);
  const matchedCount = ib.proposals.filter((p) => p.dstDirRel && selectedInboxSrcs.has(p.srcRel)).length;

  return `
    <div class="settings-col">
      <header class="settings-head">
        <h1 style="font-size:24px">维护、收件箱与隐私隔离</h1>
        <div class="muted">所有整理与清理动作均需确认，绝不触碰 _private 与源代码</div>
      </header>

      <section class="ed-section">
        <div class="ed-head">
          <div>
            <h2 class="ed-h2">00 收件箱 Inbox</h2>
            <div class="muted">微信、QQ 与网页下载暂存区，勾选确认后批量归位</div>
          </div>
          <div class="row" style="gap:14px">
            <button class="text-link" data-action="open-finder" data-path="00 收件箱 Inbox">打开 Finder</button>
            <button class="text-link" data-action="scan-inbox" ${busy ? 'disabled' : ''}>扫描收件箱</button>
            ${
              matchedCount > 0
                ? `<button class="text-link" style="font-weight:600" data-action="apply-inbox" ${busy ? 'disabled' : ''}>确认归位 (<span class="num">${matchedCount}</span>)</button>`
                : ''
            }
          </div>
        </div>
        ${
          ib.proposals.length === 0
            ? `<div class="muted" style="padding:12px 0">00 收件箱 Inbox 当前为空，收到新文件拖入后点击「扫描收件箱」即可</div>`
            : `<div>
                 ${ib.proposals
                   .map(
                     (p) => `
                       <div class="ed-row">
                         <label style="display:flex;align-items:center;gap:10px;cursor:pointer;min-width:0;flex:1">
                           <input type="checkbox" data-inbox-src="${esc(p.srcRel)}" ${p.dstDirRel && selectedInboxSrcs.has(p.srcRel) ? 'checked' : ''} ${!p.dstDirRel ? 'disabled' : ''} />
                           <div style="min-width:0">
                             <div class="ed-title" style="font-size:13.5px">${esc(p.name)}</div>
                             <div class="ed-sub">${p.dstDirRel ? `拟移至：${esc(p.dstDirRel)}` : '未匹配课程关键词，请手动拖放'}${p.reason ? ` · ${esc(p.reason)}` : ''}</div>
                           </div>
                         </label>
                         <span class="muted num" style="flex-shrink:0">${p.mb} MB</span>
                       </div>
                     `,
                   )
                   .join('')}
               </div>`
        }
      </section>

      <section class="ed-section">
        <div class="ed-head">
          <h2 class="ed-h2">同济统一认证与本地隔离</h2>
          <span class="badge green">权限 0700</span>
        </div>
        <div class="ed-row">
          <div class="ed-left" style="align-items:center">
            <span class="dot ${authed ? 'green' : 'amber'}"></span>
            <div style="min-width:0">
              <div class="ed-title" style="font-size:13.5px">独立登录态存储</div>
              <div class="ed-sub">
                ${cp.auth?.cookieCount ? `已保存 <span class="num">${cp.auth.cookieCount}</span> 条校内 Cookie，` : '当前无本地登录态，'}保存于 ~/.gemini/antigravity/plugin_data/study-hub/tongji，绝不进入 Documents 或上传云端
              </div>
            </div>
          </div>
          <div class="row" style="gap:14px;flex-shrink:0">
            <button class="text-link" data-action="campus-login" data-service="core" ${busy || loginRunning ? 'disabled' : ''}>${loginRunning ? '等待扫码' : '扫码续期'}</button>
            ${
              confirmLogout
                ? `<button class="btn btn-sm btn-danger" data-action="confirm-logout" ${busy ? 'disabled' : ''}>确认清空</button>
                   <button class="btn btn-sm" data-action="cancel-logout">取消</button>`
                : `<button class="text-danger" data-action="ask-logout" ${busy ? 'disabled' : ''}>清除</button>`
            }
          </div>
        </div>
      </section>

      <section class="ed-section">
        <div class="ed-head">
          <div>
            <h2 class="ed-h2">临时构建缓存体检</h2>
            <div class="muted">仅扫描 _build / _work / _构建 / __pycache__ · 共 <span class="num">${c.totalFiles}</span> 文件 / <span class="num">${c.totalMb}</span> MB</div>
          </div>
          <button class="text-link" data-action="refresh" ${busy ? 'disabled' : ''}>重新扫描</button>
        </div>
        ${
          c.items.length === 0
            ? `<div class="muted" style="padding:12px 0">当前没有非空临时缓存目录</div>`
            : `<div>
                 ${c.items
                   .map(
                     (item) => `
                       <div class="ed-row">
                         <div>
                           <div class="ed-title" style="font-size:13.5px">${esc(item.rel)}</div>
                           <div class="ed-sub num">${item.count} 个文件 · ${item.mb} MB</div>
                         </div>
                         <div class="row" style="gap:14px;flex-shrink:0">
                           <button class="text-link" style="color:var(--text-secondary)" data-action="open-finder" data-path="${esc(item.rel)}">查看</button>
                           ${
                             confirmCleanRel === item.rel
                               ? `<button class="btn btn-sm btn-danger" data-action="confirm-clean" data-path="${esc(item.rel)}" ${busy ? 'disabled' : ''}>确认清空</button>
                                  <button class="btn btn-sm" data-action="cancel-clean">取消</button>`
                               : `<button class="text-link" data-action="ask-clean" data-path="${esc(item.rel)}">清空</button>`
                           }
                         </div>
                       </div>
                     `,
                   )
                   .join('')}
               </div>`
        }
      </section>
    </div>
  `;
}

// ==================== Main Render & Event Delegation ====================

function render(resetWindowScroll = false) {
  const activeEl = document.activeElement as HTMLInputElement | null;
  const activeId = activeEl?.id || '';
  const selStart = activeEl && 'selectionStart' in activeEl ? activeEl.selectionStart : null;
  const selEnd = activeEl && 'selectionEnd' in activeEl ? activeEl.selectionEnd : null;

  const winX = window.scrollX;
  const winY = window.scrollY;
  saveScrollPositions();

  if (loading) {
    root.innerHTML = `<div class="shell"><div class="view-stage muted" style="padding-top:48px;text-align:center">正在加载学习工作台</div></div>`;
    return;
  }

  let bodyHtml = '';
  if (state.tab === 'today') bodyHtml = renderTodayTab();
  else if (state.tab === 'campus') bodyHtml = renderCampusTab();
  else if (state.tab === 'files') bodyHtml = renderFilesTab();
  else if (state.tab === 'workflows') bodyHtml = renderWorkflowsTab();
  else bodyHtml = renderMaintenanceTab();

  const viewAnim = pendingViewAnim;
  pendingViewAnim = '';

  const cp = state.campus || EMPTY_CAMPUS;
  const authed = !!(cp.auth?.loggedIn || cp.auth?.hasLocalSession);
  const refreshAction = (state.tab === 'today' || state.tab === 'campus') && authed ? 'campus-refresh' : 'refresh';
  const hasAlerts = loginRunning || (busy && !!busyText) || !!toast;

  root.innerHTML = `
    <div class="shell">
      <header class="topbar" id="topbar">
        <div class="nav-left">
          ${tongjiEmblemSvg(16, 'ico')}
          <span class="num">Tongji · 1907</span>
        </div>
        <nav class="nav-center" data-seg-group="main" data-seg-ready="0" aria-label="主导航">
          <span class="nav-indicator" aria-hidden="true"></span>
          <button class="nav-link ${state.tab === 'today' ? 'active' : ''}" data-action="tab" data-tab="today">今日</button>
          <button class="nav-link ${state.tab === 'campus' ? 'active' : ''}" data-action="tab" data-tab="campus">校园</button>
          <button class="nav-link ${state.tab === 'files' ? 'active' : ''}" data-action="tab" data-tab="files">文件</button>
          <button class="nav-link ${state.tab === 'workflows' ? 'active' : ''}" data-action="tab" data-tab="workflows">工作流</button>
          <button class="nav-link ${state.tab === 'maintenance' ? 'active' : ''}" data-action="tab" data-tab="maintenance">维护</button>
        </nav>
        <div class="nav-right">
          <button class="nav-action" data-action="campus-login" data-service="core" ${busy || loginRunning ? 'disabled' : ''}>
            <span class="dot ${authed ? 'green' : 'amber'}"></span>
            <span>${loginRunning ? '等待扫码' : '统一认证'}</span>
          </button>
          <button class="nav-action" data-action="${refreshAction}" ${busy || loginRunning ? 'disabled' : ''}>
            <span>刷新</span>
          </button>
        </div>
      </header>
      ${
        hasAlerts
          ? `<div class="toast-stack">
               ${
                 loginRunning
                   ? `<div class="toast">
                        <span>${esc(cleanCopy(loginMessage) || '已弹出独立 Chrome 扫码窗口，请使用微信扫码，完成后窗口自动收起')}</span>
                        <button class="btn btn-sm" data-action="campus-login-cancel">取消扫码</button>
                      </div>`
                   : ''
               }
               ${busy && busyText ? `<div class="toast"><span>${esc(cleanCopy(busyText))}</span></div>` : ''}
               ${toast ? `<div class="toast ${toast.isErr ? 'err' : ''}"><span>${esc(toast.text)}</span></div>` : ''}
             </div>`
          : ''
      }
      <main class="view-stage ${viewAnim}">
        ${bodyHtml}
      </main>
      <footer class="shell-footer">
        <span class="num">同舟共济 · 1907</span>
        <span>Documents 协同工作台</span>
      </footer>
    </div>
  `;

  restoreScrollPositions();
  if (resetWindowScroll) {
    window.scrollTo(0, 0);
  } else {
    window.scrollTo(winX, winY);
  }
  syncScrollChrome();
  syncSegmentedControls();

  if (activeId) {
    const nextInput = document.getElementById(activeId) as HTMLInputElement | null;
    if (nextInput) {
      nextInput.focus();
      if (selStart !== null && selEnd !== null && 'setSelectionRange' in nextInput) {
        try {
          nextInput.setSelectionRange(selStart, selEnd);
        } catch {
          // ignore non-text inputs
        }
      }
    }
  }
}

root.addEventListener('input', (ev) => {
  const el = ev.target as HTMLElement;
  if (el.id === 'new-name') newName = (el as HTMLInputElement).value;
  else if (el.id === 'new-kind') newKind = (el as HTMLSelectElement).value;
  else if (el.id === 'campus-search') {
    linkSearch = (el as HTMLInputElement).value;
    render();
  } else if (el.id === 'bm-name') bmName = (el as HTMLInputElement).value;
  else if (el.id === 'bm-url') {
    bmUrl = (el as HTMLInputElement).value;
    const valid = !bmUrl.trim() || /^https?:\/\/.+/i.test(bmUrl.trim());
    el.classList.toggle('invalid', !valid);
    const hint = document.getElementById('bm-url-hint');
    if (hint) hint.textContent = valid ? '' : '请输入以 http:// 或 https:// 开头的完整链接';
  } else if (el.id === 'bm-desc') bmDesc = (el as HTMLInputElement).value;
  else if (el.id === 'bm-group') bmGroup = (el as HTMLSelectElement).value;
  else if (el.id === 'lib-query') libQuery = (el as HTMLInputElement).value;
  else if (el.id === 'lib-field') libField = (el as HTMLSelectElement).value;
  else if (el.id === 'seat-campus') seatCampus = (el as HTMLSelectElement).value;
  else if (el.id === 'seat-floor') seatFloor = (el as HTMLInputElement).value;
  else if (el.id === 'seat-cat') seatCategory = (el as HTMLSelectElement).value;
});

root.addEventListener('keydown', async (ev) => {
  const el = ev.target as HTMLElement;
  if (ev.key === 'Enter' && el.id === 'lib-query' && !busy) {
    ev.preventDefault();
    if (!libQuery.trim()) return;
    const res = await callTool('app_library_search', { query: libQuery.trim(), field: libField, limit: 12 }, '正在检索同济图书馆馆藏');
    if (res?.searchResult) {
      libSearchResults = res.searchResult;
      render();
    }
  }
});

root.addEventListener('change', (ev) => {
  const el = ev.target as HTMLInputElement;
  if (el.id === 'bm-pin') {
    bmPin = el.checked;
    return;
  }
  const src = el.dataset?.inboxSrc;
  if (src) {
    if (el.checked) selectedInboxSrcs.add(src);
    else selectedInboxSrcs.delete(src);
    render();
  }
});

root.addEventListener('click', async (ev) => {
  const btn = (ev.target as HTMLElement).closest<HTMLElement>('[data-action]');
  if (!btn) return;
  const action = btn.dataset.action;

  if (action === 'tab') {
    const nextTab = (btn.dataset.tab as Tab) || 'today';
    const nextIdx = TAB_ORDER[nextTab] ?? 0;
    if (nextTab !== state.tab) {
      pendingViewAnim = nextIdx > lastTabIndex ? 'view-enter-right' : 'view-enter-left';
      lastTabIndex = nextIdx;
    }
    state.tab = nextTab;
    confirmCleanRel = '';
    confirmLogout = false;
    confirmDeleteLinkUrl = '';
    confirmDeleteLinkId = '';
    render(true);
  } else if (action === 'campus-subview') {
    const nextSub = (btn.dataset.sub as CampusSubView) || 'links';
    if (nextSub !== campusSubView) pendingViewAnim = 'view-enter-fade';
    campusSubView = nextSub;
    render();
  } else if (action === 'goto-live-sec') {
    if (campusSubView !== 'live') pendingViewAnim = 'view-enter-fade';
    campusSubView = 'live';
    activeLiveSection = (btn.dataset.section as LiveSection) || 'canvas';
    if (btn.dataset.focus === 'card' || btn.dataset.focus === 'seats') {
      activeLifeFocus = btn.dataset.focus;
    }
    render();
  } else if (action === 'toggle-manage-links') {
    manageLinksMode = !manageLinksMode;
    confirmDeleteLinkUrl = '';
    confirmDeleteLinkId = '';
    confirmDeleteScope = '';
    render();
  } else if (action === 'select-file-layer') {
    activeFileLayer = btn.dataset.layer || 'all';
    render();
  } else if (action === 'select-wf') {
    const nextWf = (btn.dataset.wf as WorkflowFocus) || 'wf-01';
    if (nextWf !== activeWorkflow) pendingViewAnim = 'view-enter-fade';
    activeWorkflow = nextWf;
    render();
  } else if (action === 'select-campus-cat') {
    activeCampusCat = btn.dataset.cat || 'pinned';
    confirmDeleteLinkUrl = '';
    confirmDeleteLinkId = '';
    render();
  } else if (action === 'select-live-section') {
    activeLiveSection = (btn.dataset.section as LiveSection) || 'canvas';
    render();
  } else if (action === 'goto-campus-links') {
    if (state.tab !== 'campus') {
      pendingViewAnim = 'view-enter-right';
      lastTabIndex = TAB_ORDER.campus;
    }
    state.tab = 'campus';
    campusSubView = 'links';
    render(true);
  } else if (action === 'goto-campus-live') {
    if (state.tab !== 'campus') {
      pendingViewAnim = 'view-enter-right';
      lastTabIndex = TAB_ORDER.campus;
    }
    state.tab = 'campus';
    campusSubView = 'live';
    render(true);
  } else if (action === 'goto-campus-live-section') {
    if (state.tab !== 'campus') {
      pendingViewAnim = 'view-enter-right';
      lastTabIndex = TAB_ORDER.campus;
    }
    state.tab = 'campus';
    campusSubView = 'live';
    activeLiveSection = (btn.dataset.section as LiveSection) || 'canvas';
    render(true);
  } else if (action === 'wf-subview') {
    const nextWf = (btn.dataset.sub as WorkflowSubView) || 'overview';
    if (nextWf !== workflowSubView) pendingViewAnim = 'view-enter-fade';
    workflowSubView = nextWf;
    render();
  } else if (action === 'clear-link-search') {
    linkSearch = '';
    render();
  } else if (action === 'toggle-bm-form') {
    showBookmarkForm = !showBookmarkForm;
    render();
  } else if (action === 'add-bookmark') {
    if (!bmName.trim() || !bmUrl.trim()) {
      showToast('请填写网址名称和 http(s):// 链接', true);
      return;
    }
    const res = await callTool('app_bookmark_add', {
      name: bmName.trim(),
      url: bmUrl.trim(),
      description: bmDesc.trim(),
      group: bmGroup,
      pin: bmPin,
    });
    if (res?.links) {
      state.campus.links = res.links;
      bmName = '';
      bmUrl = '';
      bmDesc = '';
      showBookmarkForm = false;
      render();
      showToast(res.message || '已添加书签');
    }
  } else if (action === 'pin-bookmark') {
    const url = btn.dataset.url || '';
    const res = await callTool('app_bookmark_pin', { url });
    if (res?.links) {
      state.campus.links = res.links;
      render();
    }
  } else if (action === 'ask-remove-bookmark') {
    const url = btn.dataset.url || '';
    const id = btn.dataset.id || '';
    const scope = btn.dataset.scope || '';
    if (confirmDeleteLinkUrl === url && confirmDeleteScope === scope) {
      confirmDeleteLinkUrl = '';
      confirmDeleteLinkId = '';
      confirmDeleteScope = '';
    } else {
      confirmDeleteLinkUrl = url;
      confirmDeleteLinkId = id;
      confirmDeleteScope = scope;
    }
    render();
  } else if (action === 'cancel-remove-bookmark') {
    confirmDeleteLinkUrl = '';
    confirmDeleteLinkId = '';
    confirmDeleteScope = '';
    render();
  } else if (action === 'confirm-remove-bookmark') {
    const url = btn.dataset.url || confirmDeleteLinkUrl;
    const id = btn.dataset.id || confirmDeleteLinkId;
    confirmDeleteLinkUrl = '';
    confirmDeleteLinkId = '';
    confirmDeleteScope = '';
    const res = await callTool('app_bookmark_remove', { url, id });
    if (res?.links) {
      state.campus.links = res.links;
      render();
      showToast(res.message || '已删除网址');
    }
  } else if (action === 'campus-login') {
    const service = btn.dataset.service || 'core';
    await triggerCampusLogin(service, null);
  } else if (action === 'campus-login-cancel') {
    stopLoginPolling();
    pendingAfterLogin = null;
    loginRunning = false;
    loginMessage = '';
    const res = await callTool('app_campus_login_cancel', {});
    if (res?.message) showToast(res.message);
  } else if (action === 'ask-logout') {
    confirmLogout = true;
    render();
  } else if (action === 'cancel-logout') {
    confirmLogout = false;
    render();
  } else if (action === 'confirm-logout') {
    confirmLogout = false;
    const res = await callTool('app_campus_logout', {}, '正在清除本地登录态与独立浏览器 Profile');
    if (res?.campus) {
      state.campus = res.campus;
      render();
      showToast(res.message || '已清除本地登录态');
    }
  } else if (action === 'campus-refresh') {
    const res = await callTool('app_campus_refresh', {}, '正在静默刷新课表、Canvas 作业与借阅状态');
    if (res?.campus) {
      state.campus = res.campus;
      render();
      showToast(res.message || '已刷新校内数据');
    }
  } else if (action === 'quick-seats' || action === 'query-seats') {
    await runSeatsQuery(true);
  } else if (action === 'query-card') {
    await runCardQuery(true);
  } else if (action === 'lib-search') {
    if (!libQuery.trim()) {
      showToast('请先输入检索词', true);
      return;
    }
    const res = await callTool('app_library_search', { query: libQuery.trim(), field: libField, limit: 12 }, '正在检索同济图书馆馆藏');
    if (res?.searchResult) {
      libSearchResults = res.searchResult;
      render();
    }
  } else if (action === 'lib-holdings') {
    const recordId = btn.dataset.recordId || '';
    const res = await callTool('app_library_holdings', { recordId }, '正在查询单册索书号与在架状态');
    if (res?.holdings) {
      libHoldingsMap[recordId] = res.holdings;
      render();
    }
  } else if (action === 'filter-weekday') {
    timetableWeekdayFilter = Number(btn.dataset.day || 0);
    render();
  } else if (action === 'sync-canvas-course') {
    const courseId = btn.dataset.courseId || '';
    const courseName = btn.dataset.courseName || '';
    const targetUnitRel = btn.dataset.targetUnit || '';
    const downloadFiles = btn.dataset.download === 'true';
    const stayOnTab = btn.dataset.stay || state.tab;
    const res = await callTool(
      'app_canvas_sync_course',
      { courseId, courseName, targetUnitRel, downloadFiles, stayOnTab },
      downloadFiles ? `正在将「${courseName}」的作业与新课件同步至本地课程目录` : `正在为「${courseName}」建课并导入作业说明`,
    );
    if (res) {
      applyDashboard(res);
      showToast(res.message || '已同步至本地课程目录');
    }
  } else if (action === 'jump-unit') {
    const unitPath = btn.dataset.unit || '';
    if (!unitPath) return;
    if (state.tab !== 'files') {
      pendingViewAnim = TAB_ORDER.files > lastTabIndex ? 'view-enter-right' : 'view-enter-left';
      lastTabIndex = TAB_ORDER.files;
    }
    state.tab = 'files';
    state.selectedUnit = unitPath;
    activeFileLayer = 'all';
    render(true);
    const res = await callTool('app_get_unit_detail', { unitPath });
    if (res?.detail) {
      state.detail = res.detail;
      render();
    }
  } else if (action === 'refresh') {
    const data = await callTool('app_refresh', { tab: state.tab, unitPath: state.selectedUnit });
    if (data) {
      applyDashboard(data);
      showToast('已刷新工作台状态');
    }
  } else if (action === 'select-unit') {
    const unitPath = btn.dataset.unit || '';
    state.selectedUnit = unitPath;
    activeFileLayer = 'all';
    render();
    const res = await callTool('app_get_unit_detail', { unitPath });
    if (res?.detail) {
      state.detail = res.detail;
      render();
    }
  } else if (action === 'open-finder') {
    const relPath = btn.dataset.path || '';
    const res = await callTool('app_open_in_finder', { relPath });
    if (res) showToast(`已在 Finder 打开 ${relPath}`);
  } else if (action === 'ask-pack-nb') {
    const unitPath = btn.dataset.unit || '';
    confirmPackUnit = confirmPackUnit === unitPath ? '' : unitPath;
    render();
  } else if (action === 'cancel-pack-nb') {
    confirmPackUnit = '';
    render();
  } else if (action === 'confirm-pack-nb') {
    const unitPath = btn.dataset.unit || '';
    confirmPackUnit = '';
    const res = await callTool('app_pack_notebooklm', { unitPath, includeOffice: false });
    if (res) {
      if (res.detail) state.detail = res.detail;
      render();
      showToast(res.message || '投喂包已生成');
      if (res.packRel) {
        await callTool('app_open_web', { target: 'notebooklm', revealRel: res.packRel });
      }
    }
  } else if (action === 'open-web') {
    const target = btn.dataset.target || 'notebooklm';
    const revealRel = btn.dataset.reveal || '';
    const res = await callTool('app_open_web', { target, revealRel });
    if (res?.message) showToast(res.message);
  } else if (action === 'git-snapshot') {
    const unitPath = btn.dataset.unit || '';
    const res = await callTool('app_git_snapshot', { unitPath, message: '面板一键存档' });
    if (res?.message) showToast(res.message);
  } else if (action === 'scan-inbox') {
    const res = await callTool('app_triage_inbox', {});
    if (res?.inbox) {
      state.inbox = res.inbox;
      selectedInboxSrcs = new Set(
        res.inbox.proposals.filter((p: InboxProposal) => !!p.dstDirRel).map((p: InboxProposal) => p.srcRel),
      );
      render();
      showToast(`扫描完成，共 ${res.inbox.count} 项`);
    }
  } else if (action === 'apply-inbox') {
    const moves = (state.inbox?.proposals || [])
      .filter((p) => p.dstDirRel && selectedInboxSrcs.has(p.srcRel))
      .map((p) => ({ srcRel: p.srcRel, dstDirRel: p.dstDirRel }));
    if (!moves.length) {
      showToast('请先勾选至少一个已匹配文件', true);
      return;
    }
    const res = await callTool('app_apply_inbox_moves', { moves });
    if (res) {
      if (res.inbox) {
        state.inbox = res.inbox;
        selectedInboxSrcs = new Set(
          res.inbox.proposals.filter((p: InboxProposal) => !!p.dstDirRel).map((p: InboxProposal) => p.srcRel),
        );
      }
      render();
      showToast(res.message || '已批量归位');
    }
  } else if (action === 'toggle-new') {
    showNewForm = !showNewForm;
    render();
  } else if (action === 'create-unit') {
    if (!newName.trim()) {
      showToast('请先输入名称', true);
      return;
    }
    const res = await callTool('app_create_unit', { kind: newKind, name: newName.trim() });
    if (res) {
      showNewForm = false;
      newName = '';
      applyDashboard(res);
      showToast(res.message || '创建完成');
    }
  } else if (action === 'send-unit') {
    const unit = btn.dataset.unit || '';
    const name = btn.dataset.name || unit;
    await sendToChat(`我要推进「${name}」（目录：${unit}）。请先识别所属工作流并给出简短的《工具分工计划》，停下来等我确认指令后再执行。`);
  } else if (action === 'open-link') {
    const url = btn.dataset.url || '';
    if (url) await openExternal(url);
  } else if (action === 'goto-prompt') {
    selectedPromptId = btn.dataset.prompt || '';
    if (state.tab !== 'workflows') {
      pendingViewAnim = TAB_ORDER.workflows > lastTabIndex ? 'view-enter-right' : 'view-enter-left';
      lastTabIndex = TAB_ORDER.workflows;
    }
    state.tab = 'workflows';
    workflowSubView = 'prompts';
    activeWorkflow = 'all-prompts';
    render(true);
  } else if (action === 'select-prompt') {
    selectedPromptId = btn.dataset.prompt || '';
    render();
  } else if (action === 'copy-ai-prompt') {
    const p = state.prompts.find((x) => x.id === btn.dataset.prompt);
    if (p) await copyText(p.prompt, `已复制「${p.title}」`);
  } else if (action === 'copy-nb-prompt') {
    const np = NB_PROMPTS.find((x) => x.id === btn.dataset.id);
    if (np) await copyText(np.text, `已复制「${np.title}」`);
  } else if (action === 'ask-clean') {
    confirmCleanRel = btn.dataset.path || '';
    render();
  } else if (action === 'cancel-clean') {
    confirmCleanRel = '';
    render();
  } else if (action === 'confirm-clean') {
    const cacheRel = btn.dataset.path || '';
    confirmCleanRel = '';
    const res = await callTool('app_clean_cache', { cacheRel });
    if (res) {
      if (res.caches) state.caches = res.caches;
      render();
      showToast(res.message || '清理完成');
    }
  }
});

// Register MCP App handlers BEFORE connect()
app.ontoolinput = () => {
  loading = true;
  render();
};

app.ontoolresult = (result: any) => {
  if (result?.structuredContent) {
    applyDashboard(result.structuredContent);
  }
};

app.onhostcontextchanged = (ctx: any) => {
  if (ctx?.theme) applyDocumentTheme(ctx.theme);
  if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
};

async function boot() {
  render();
  await app.connect();
  const ctx = app.getHostContext();
  if (ctx?.theme) applyDocumentTheme(ctx.theme);
  if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
  if (loading) {
    const data = await callTool('app_refresh', { tab: 'today' });
    if (data) applyDashboard(data);
  }
}

boot().catch((err) => {
  loading = false;
  showToast(`初始化失败：${err?.message || err}`, true);
});
