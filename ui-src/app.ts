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
  isBuiltin?: boolean;
  isCustom?: boolean;
}

interface NbPromptItem {
  id: string;
  title: string;
  text: string;
}

interface WfQuickItem {
  id: string;
  kind: 'prompt' | 'link';
  title: string;
  desc?: string;
  text?: string;
  url?: string;
}

interface WfConfig {
  aiIds: string[];
  nbIds: string[];
  quickItems: WfQuickItem[];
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
  favicon?: string;
}

interface TodayCardConfig {
  id: string;
  kind: 'builtin' | 'url';
  title?: string;
  url?: string;
  sub?: string;
}

interface CanvasPreviewFile {
  id: string;
  name: string;
  sizeMb: number;
  moduleName: string;
  existingIn: string[];
}

interface CanvasPreviewAssignment {
  id: string;
  title: string;
  dueAt: string;
  submitted: boolean;
  existingIn: string[];
}

interface CanvasSyncPreview {
  courseId: string;
  newFiles: CanvasPreviewFile[];
  existingFilesCount: number;
  newAssignments: CanvasPreviewAssignment[];
  existingAssignmentsCount: number;
  errors: string[];
}

interface LinkCategory {
  id: string;
  title: string;
  note: string;
  thirdParty?: boolean;
  items: LinkItem[];
}

interface AllLinkCategory {
  id: string;
  title: string;
  note: string;
  thirdParty?: boolean;
  count: number;
}

interface LinksView {
  authEntry: { name: string; url: string };
  totalCount: number;
  pinned: LinkItem[];
  categories: LinkCategory[];
  allCategories?: AllLinkCategory[];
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
  linkedUnits?: string[];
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
  linkedUnits?: string[];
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
  nbPrompts: NbPromptItem[];
  wfConfigs: Record<string, WfConfig>;
  caches: { items: CacheItem[]; totalFiles: number; totalMb: number };
  inbox: { count: number; proposals: InboxProposal[] };
  campus: CampusState;
  uiPrefs?: { todayCards: TodayCardConfig[] };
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
  | 'chevronDown'
  | 'arrowUp'
  | 'checkCircle'
  | 'alertCircle'
  | 'eye'
  | 'compass'
  | 'edit'
  | 'arrowDown'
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
  chevronDown: '<polyline points="6 9 12 15 18 9"/>',
  arrowUp: '<path d="M12 19V5M5 12l7-7 7 7"/>',
  arrowDown: '<path d="M12 5v14M19 12l-7 7-7-7"/>',
  arrowLeft: '<path d="M19 12H5M12 19l-7-7 7-7"/>',
  arrowRight: '<path d="M5 12h14M12 5l7 7-7 7"/>',
  checkCircle: '<circle cx="12" cy="12" r="9"/><path d="M9 12l2 2 4-4"/>',
  alertCircle: '<circle cx="12" cy="12" r="9"/><path d="M12 8v4M12 16h.01"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
  compass: '<circle cx="12" cy="12" r="9"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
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
  nbPrompts: NB_PROMPTS.map((x) => ({ ...x })),
  wfConfigs: {},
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

interface ToastState {
  id: number;
  text: string;
  isErr?: boolean;
  exiting?: boolean;
}
let toast: ToastState | null = null;
let toastSeq = 0;
let toastTimer: ReturnType<typeof setTimeout> | null = null;
let toastExitTimer: ReturnType<typeof setTimeout> | null = null;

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
let activeAnchorCat = '';
let activeLiveSection: LiveSection = 'canvas';
let activeLifeFocus: 'seats' | 'card' = 'seats';
let manageLinksMode = false;
let activeFileLayer = 'all';
let workflowSubView: WorkflowSubView = 'overview';
let activeWorkflow: WorkflowFocus = 'wf-01';
let lastTabIndex = 0;
let pendingViewAnim: '' | 'view-enter-right' | 'view-enter-left' | 'view-enter-fade' = '';
let linkSearch = '';
let bmEditId = '';
let bmOldUrl = '';
let bmName = '';
let bmUrl = '';
let bmDesc = '';
let bmGroup = '校园服务';
let bmPin = true;

let newCatTitle = '';
let catEditId = '';
let catEditTitle = '';

let syncModalCourseId = '';
let syncModalCourseName = '';
let syncModalDownload = true;
let syncModalStayTab = 'campus';
let syncModalMode: 'sync' | 'links' = 'sync';
let syncSelectedUnits = new Set<string>();
let syncNewFolderName = '';
let syncPreviewLoading = false;
let syncPreview: CanvasSyncPreview | null = null;
let syncFileRoutes: Record<string, string[]> = {};
let syncAsgRoutes: Record<string, string[]> = {};

let showTodayCardEditor = false;
let customCardTitle = '';
let customCardUrl = '';
let customCardSub = '';
let filesUnitSearch = '';
let faviconsFetchTriggered = false;

let aiEditId = '';
let aiEditTitle = '';
let aiEditScope = '';
let aiEditSetting = '';
let aiEditPrompt = '';

let nbEditId = '';
let nbEditTitle = '';
let nbEditText = '';

let wfAddId = '';
let wfAddMode: 'bind_ai' | 'bind_nb' | 'custom_prompt' | 'custom_link' = 'bind_ai';
let wfAddBindPromptId = '';
let wfAddTitle = '';
let wfAddDesc = '';
let wfAddText = '';
let wfAddUrl = '';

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

let newKind = 'course';
let newName = '';
let selectedPromptId = '';
let selectedInboxSrcs = new Set<string>();

type OverlayState =
  | { type: 'modal-logout' }
  | { type: 'modal-clean'; cacheRel: string; count: number; mb: number }
  | { type: 'modal-delete-link'; url: string; id: string; name: string }
  | { type: 'modal-pack-nb'; unitId: string }
  | { type: 'modal-canvas-sync' }
  | { type: 'modal-delete-prompt'; kind: 'ai' | 'nb'; id: string; title: string }
  | { type: 'drawer-bookmark' }
  | { type: 'drawer-manage-categories' }
  | { type: 'drawer-new-unit' }
  | { type: 'drawer-prompt'; promptId: string }
  | { type: 'drawer-ai-prompt' }
  | { type: 'drawer-nb-prompt' }
  | { type: 'drawer-wf-add' }
  | { type: 'drawer-handoff'; unitName: string; unitId: string; content: string };

let activeOverlay: OverlayState | null = null;
let overlayClosingTimer: ReturnType<typeof setTimeout> | null = null;

interface DropdownItem {
  id: string;
  label: string;
  sub?: string;
  value?: string;
  url?: string;
  target?: string;
  divider?: boolean;
  sectionLabel?: string;
  selected?: boolean;
}
interface DropdownSession {
  id: string;
  items: DropdownItem[];
  focusedIdx: number;
  hoverMode: boolean;
  onSelect: (item: DropdownItem) => void;
}
let activeDropdown: DropdownSession | null = null;
let dropdownCloseTimer: ReturnType<typeof setTimeout> | null = null;
let dropdownHoverOpenTimer: ReturnType<typeof setTimeout> | null = null;
let dropdownHoverCloseTimer: ReturnType<typeof setTimeout> | null = null;

const root = document.getElementById('app')!;
const overlayRoot = document.getElementById('overlay-root')!;
const dropdownRoot = document.getElementById('dropdown-root')!;
const toastRoot = document.getElementById('toast-root')!;
const tooltipRoot = document.getElementById('tooltip-root')!;
const backToTopBtn = document.getElementById('back-to-top') as HTMLButtonElement;
const scrollPositions = new Map<string, { top: number; left: number }>();
const revealedKeys = new Set<string>();
let revealObserver: IntersectionObserver | null = null;

interface SegSpringState {
  x: number;
  w: number;
  vx: number;
  vw: number;
  rafId: number;
}
const segStates = new Map<string, SegSpringState>();

function prefersReducedMotion(): boolean {
  return !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

function isCoarsePointer(): boolean {
  return !!window.matchMedia?.('(pointer: coarse)').matches;
}

function updateAnchorSpy() {
  if (state.tab !== 'campus' || campusSubView !== 'links' || linkSearch.trim()) return;
  const blocks = root.querySelectorAll<HTMLElement>('[data-dir-cat]');
  if (!blocks.length) return;
  let currentId = blocks[0].dataset.dirCat || '';
  for (const b of blocks) {
    const rect = b.getBoundingClientRect();
    if (rect.top <= 140) {
      currentId = b.dataset.dirCat || currentId;
    } else {
      break;
    }
  }
  if (currentId && currentId !== activeAnchorCat) {
    activeAnchorCat = currentId;
    for (const pill of root.querySelectorAll<HTMLElement>('.anchor-pill[data-cat-id]')) {
      pill.classList.toggle('active', pill.dataset.catId === activeAnchorCat);
    }
  }
}

function syncScrollChrome() {
  const tb = document.getElementById('topbar');
  if (tb) tb.classList.toggle('scrolled', window.scrollY > 48);
  if (backToTopBtn) backToTopBtn.classList.toggle('visible', window.scrollY > 360);
  updateAnchorSpy();
}

function syncScrollReveal() {
  const nodes = root.querySelectorAll<HTMLElement>('[data-reveal-key]');
  if (!nodes.length) return;
  const reduced = prefersReducedMotion();
  if (reduced || typeof IntersectionObserver === 'undefined') {
    for (const el of nodes) {
      const k = el.dataset.revealKey || '';
      if (k) revealedKeys.add(k);
      el.classList.add('revealed');
    }
    return;
  }
  if (!revealObserver) {
    revealObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target as HTMLElement;
          const k = el.dataset.revealKey || '';
          if (k) revealedKeys.add(k);
          el.classList.add('revealed');
          revealObserver?.unobserve(el);
        }
      },
      { threshold: 0.12 },
    );
  }
  for (const el of nodes) {
    const k = el.dataset.revealKey || '';
    if (k && revealedKeys.has(k)) {
      el.classList.add('revealed');
    } else {
      revealObserver.observe(el);
    }
  }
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
window.addEventListener('resize', () => {
  syncSegmentedControls(true);
  closeDropdown(true);
  hideTooltip();
}, { passive: true });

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

function renderToastRoot() {
  const hasAlerts = loginRunning || (busy && !!busyText) || !!toast;
  if (!hasAlerts) {
    toastRoot.innerHTML = '';
    return;
  }
  toastRoot.innerHTML = `
    ${
      loginRunning
        ? `<div class="toast">
             <div class="toast-main">
               <span class="spin-ring" aria-hidden="true"></span>
               <span class="toast-text">${esc(cleanCopy(loginMessage) || '已弹出独立 Chrome 扫码窗口，请使用微信扫码，完成后窗口自动收起')}</span>
             </div>
             <button class="btn btn-sm" data-action="campus-login-cancel">取消扫码</button>
           </div>`
        : ''
    }
    ${
      busy && busyText
        ? `<div class="toast">
             <div class="toast-main">
               <span class="spin-ring" aria-hidden="true"></span>
               <span class="toast-text">${esc(cleanCopy(busyText))}</span>
             </div>
           </div>`
        : ''
    }
    ${
      toast
        ? `<div class="toast ${toast.isErr ? 'err' : 'ok'} ${toast.exiting ? 'exiting' : ''}" data-toast-id="${toast.id}">
             <div class="toast-main">
               <span class="toast-icon">${toast.isErr ? ico('alertCircle', 16) : ico('checkCircle', 16)}</span>
               <span class="toast-text">${esc(toast.text)}</span>
             </div>
             <button class="toast-close" type="button" data-action="dismiss-toast" aria-label="关闭提示">${ico('x', 13)}</button>
           </div>`
        : ''
    }
  `;
}

function scheduleToastAutoDismiss(delayMs: number) {
  if (toastTimer) clearTimeout(toastTimer);
  const currentId = toast?.id;
  if (!currentId) return;
  toastTimer = setTimeout(() => {
    if (toast && toast.id === currentId) {
      dismissToast();
    }
  }, delayMs);
}

function dismissToast(immediate = false) {
  if (toastTimer) {
    clearTimeout(toastTimer);
    toastTimer = null;
  }
  if (toastExitTimer) {
    clearTimeout(toastExitTimer);
    toastExitTimer = null;
  }
  if (!toast) return;
  if (immediate || prefersReducedMotion()) {
    toast = null;
    renderToastRoot();
    return;
  }
  const currentId = toast.id;
  toast.exiting = true;
  renderToastRoot();
  toastExitTimer = setTimeout(() => {
    if (toast && toast.id === currentId) {
      toast = null;
      renderToastRoot();
    }
  }, 180);
}

function showToast(text: string, isErr = false) {
  if (toastTimer) {
    clearTimeout(toastTimer);
    toastTimer = null;
  }
  if (toastExitTimer) {
    clearTimeout(toastExitTimer);
    toastExitTimer = null;
  }
  toastSeq += 1;
  toast = { id: toastSeq, text: cleanCopy(text), isErr, exiting: false };
  renderToastRoot();
  scheduleToastAutoDismiss(isErr ? 4800 : 3500);
}

// ==================== Tooltip Engine ====================

let tooltipTarget: HTMLElement | null = null;
let tooltipTimer: ReturnType<typeof setTimeout> | null = null;

function hideTooltip() {
  if (tooltipTimer) {
    clearTimeout(tooltipTimer);
    tooltipTimer = null;
  }
  tooltipTarget = null;
  tooltipRoot.classList.remove('visible');
  tooltipRoot.setAttribute('aria-hidden', 'true');
}

function positionAndShowTooltip(target: HTMLElement) {
  const tip = target.dataset.tip?.trim();
  if (!tip) return;
  tooltipRoot.textContent = tip;
  tooltipRoot.setAttribute('aria-hidden', 'false');
  const anchor = target.classList.contains('chrome-tile-main') ? target.closest<HTMLElement>('.chrome-tile') || target : target;
  const rect = anchor.getBoundingClientRect();
  const tipW = tooltipRoot.offsetWidth || 120;
  const tipH = tooltipRoot.offsetHeight || 28;
  let left = rect.left + rect.width / 2 - tipW / 2;
  left = Math.max(8, Math.min(window.innerWidth - tipW - 8, left));
  let top: number;
  if (target.dataset.tipPlacement === 'bottom') {
    top = rect.bottom + 6;
    if (top + tipH > window.innerHeight - 8) {
      top = Math.max(8, rect.top - tipH - 6);
    }
  } else {
    top = rect.top - tipH - 8;
    if (top < 8) {
      top = Math.min(window.innerHeight - tipH - 8, rect.bottom + 8);
    }
  }
  tooltipRoot.style.left = `${Math.round(left)}px`;
  tooltipRoot.style.top = `${Math.round(top)}px`;
  tooltipRoot.classList.add('visible');
}

document.addEventListener('pointerover', (ev) => {
  if (isCoarsePointer()) return;
  const target = (ev.target as HTMLElement | null)?.closest<HTMLElement>('[data-tip]');
  if (!target || !target.dataset.tip) return;
  if (tooltipTarget === target) return;
  if (tooltipTimer) clearTimeout(tooltipTimer);
  tooltipTarget = target;
  tooltipTimer = setTimeout(() => {
    if (tooltipTarget === target && target.isConnected) {
      positionAndShowTooltip(target);
    }
  }, 120);
});

document.addEventListener('pointerout', (ev) => {
  if (!tooltipTarget) return;
  const related = ev.relatedTarget as HTMLElement | null;
  if (related && tooltipTarget.contains(related)) return;
  hideTooltip();
});

document.addEventListener('focusin', (ev) => {
  const target = (ev.target as HTMLElement | null)?.closest<HTMLElement>('[data-tip]');
  if (!target || !target.dataset.tip) return;
  try {
    if (!target.matches(':focus-visible')) return;
  } catch {
    return;
  }
  tooltipTarget = target;
  positionAndShowTooltip(target);
});

document.addEventListener('focusout', () => hideTooltip());
document.addEventListener('pointerdown', () => hideTooltip(), { passive: true });
window.addEventListener('scroll', () => hideTooltip(), { passive: true });

// ==================== Dropdown Engine ====================

function renderDropdownTrigger(ddId: string, label: string, extraStyle = ''): string {
  const expanded = activeDropdown?.id === ddId ? 'true' : 'false';
  return `<button type="button" class="dd-trigger" data-dd-trigger="${esc(ddId)}" aria-haspopup="listbox" aria-expanded="${expanded}"${extraStyle ? ` style="${extraStyle}"` : ''}>
    <span style="overflow:hidden;text-overflow:ellipsis">${esc(label)}</span>
    <span class="dd-trigger-chevron">${ico('chevronDown', 13)}</span>
  </button>`;
}

function closeDropdown(immediate = false) {
  if (dropdownHoverOpenTimer) {
    clearTimeout(dropdownHoverOpenTimer);
    dropdownHoverOpenTimer = null;
  }
  if (dropdownHoverCloseTimer) {
    clearTimeout(dropdownHoverCloseTimer);
    dropdownHoverCloseTimer = null;
  }
  if (dropdownCloseTimer) {
    clearTimeout(dropdownCloseTimer);
    dropdownCloseTimer = null;
  }
  if (!activeDropdown) {
    dropdownRoot.innerHTML = '';
    return;
  }
  const prevId = activeDropdown.id;
  activeDropdown = null;
  for (const trig of document.querySelectorAll<HTMLElement>(`[data-dd-trigger="${prevId}"]`)) {
    trig.setAttribute('aria-expanded', 'false');
  }
  const menu = dropdownRoot.querySelector<HTMLElement>('.dd-menu');
  if (!menu || immediate || prefersReducedMotion()) {
    dropdownRoot.innerHTML = '';
    return;
  }
  menu.classList.add('closing');
  dropdownCloseTimer = setTimeout(() => {
    if (!activeDropdown) {
      dropdownRoot.innerHTML = '';
    }
  }, 150);
}

function openDropdown(
  ddId: string,
  triggerEl: HTMLElement,
  items: DropdownItem[],
  opts: { align?: 'left' | 'right'; minWidth?: number; hoverMode?: boolean; onSelect: (item: DropdownItem) => void },
) {
  if (dropdownCloseTimer) {
    clearTimeout(dropdownCloseTimer);
    dropdownCloseTimer = null;
  }
  if (dropdownHoverCloseTimer) {
    clearTimeout(dropdownHoverCloseTimer);
    dropdownHoverCloseTimer = null;
  }
  hideTooltip();

  const selectableIndices = items
    .map((it, idx) => (!it.divider && !it.sectionLabel ? idx : -1))
    .filter((i) => i >= 0);
  const selectedIdx = items.findIndex((it) => it.selected);
  const initialFocus = selectedIdx >= 0 ? selectedIdx : (selectableIndices[0] ?? -1);

  for (const trig of document.querySelectorAll<HTMLElement>('[data-dd-trigger]')) {
    trig.setAttribute('aria-expanded', trig === triggerEl ? 'true' : 'false');
  }

  activeDropdown = {
    id: ddId,
    items,
    focusedIdx: initialFocus,
    hoverMode: !!opts.hoverMode,
    onSelect: opts.onSelect,
  };

  dropdownRoot.innerHTML = `
    <div class="dd-menu" role="listbox" data-dd-id="${esc(ddId)}">
      ${items
        .map((it, idx) => {
          if (it.divider) return `<div class="dd-divider"></div>`;
          if (it.sectionLabel) return `<div class="dd-section-label">${esc(it.sectionLabel)}</div>`;
          const cls = [
            'dd-item',
            it.selected ? 'selected' : '',
            idx === initialFocus ? 'focused' : '',
          ]
            .filter(Boolean)
            .join(' ');
          return `<button type="button" class="${cls}" role="option" aria-selected="${it.selected ? 'true' : 'false'}" data-dd-idx="${idx}">
            <span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(it.label)}</span>
            ${it.selected ? ico('check', 13) : it.sub ? `<span class="dd-item-sub">${esc(it.sub)}</span>` : it.url || it.target ? ico('arrowUpRight', 12) : ''}
          </button>`;
        })
        .join('')}
    </div>
  `;

  const menu = dropdownRoot.querySelector<HTMLElement>('.dd-menu');
  if (!menu) return;
  const rect = triggerEl.getBoundingClientRect();
  const minW = Math.max(opts.minWidth || 160, Math.round(rect.width));
  menu.style.minWidth = `${minW}px`;
  const menuW = Math.max(minW, menu.offsetWidth || minW);
  const menuH = menu.offsetHeight || 180;

  let left = opts.align === 'right' ? rect.right - menuW : rect.left;
  left = Math.max(8, Math.min(window.innerWidth - menuW - 8, left));
  let top = opts.hoverMode ? rect.bottom + 2 : rect.bottom + 6;
  if (top + menuH > window.innerHeight - 8 && rect.top - menuH - 6 >= 8) {
    top = rect.top - menuH - 6;
    menu.style.transformOrigin = 'bottom center';
  }
  menu.style.left = `${Math.round(left)}px`;
  menu.style.top = `${Math.round(top)}px`;
}

function getQuickNavItems(): DropdownItem[] {
  return [
    { id: 'sec-ai', label: '', sectionLabel: 'AI 协同平台' },
    { id: 'nb', label: 'NotebookLM', sub: '零幻觉知识库', target: 'notebooklm' },
    { id: 'ai', label: 'Google AI Studio', sub: '多模态终审', target: 'aistudio' },
    { id: 'div-1', label: '', divider: true },
    { id: 'sec-tj', label: '', sectionLabel: '同济高频入口' },
    { id: '1tj', label: '1系统教务', sub: '课表/成绩', url: 'https://1.tongji.edu.cn' },
    { id: 'cvs', label: 'Canvas 课程', sub: '课件与作业', url: 'https://canvas.tongji.edu.cn' },
    { id: 'lib', label: '图书馆 WebPAC', sub: '馆藏检索', url: 'https://webpac.tongji.edu.cn' },
    { id: 'iam', label: '同济统一认证', sub: 'IAM 登录', url: 'https://iam.tongji.edu.cn' },
  ];
}

function openQuickNavDropdown(triggerEl: HTMLElement, hoverMode: boolean) {
  openDropdown('quick-nav', triggerEl, getQuickNavItems(), {
    align: 'right',
    minWidth: 230,
    hoverMode,
    onSelect: async (it) => {
      if (it.target) {
        const res = await callTool('app_open_web', { target: it.target, revealRel: '' });
        if (res?.message) showToast(res.message);
      } else if (it.url) {
        await openExternal(it.url);
      }
    },
  });
}

function openFieldDropdown(ddId: string, triggerEl: HTMLElement) {
  if (ddId === 'lib-field') {
    const opts = [
      { id: 'keyword', label: '关键词' },
      { id: 'title', label: '题名' },
      { id: 'author', label: '作者' },
      { id: 'isbn', label: 'ISBN' },
    ].map((x) => ({ ...x, value: x.id, selected: libField === x.id }));
    openDropdown(ddId, triggerEl, opts, {
      onSelect: (it) => {
        libField = it.value || 'keyword';
        render();
      },
    });
  } else if (ddId === 'seat-campus') {
    const opts = ['嘉定', '四平', '沪西', '沪北'].map((c) => ({
      id: c,
      label: `${c}校区`,
      value: c,
      selected: seatCampus === c,
    }));
    openDropdown(ddId, triggerEl, opts, {
      onSelect: (it) => {
        seatCampus = it.value || '嘉定';
        render();
      },
    });
  } else if (ddId === 'seat-cat') {
    const opts = [
      { id: 'normal', label: '普通座位' },
      { id: 'research', label: '研学室' },
      { id: 'all', label: '全部类型' },
    ].map((x) => ({ ...x, value: x.id, selected: seatCategory === x.id }));
    openDropdown(ddId, triggerEl, opts, {
      onSelect: (it) => {
        seatCategory = it.value || 'normal';
        render();
      },
    });
  } else if (ddId === 'bm-group') {
    const lv = state.campus?.links || EMPTY_CAMPUS.links;
    const allCats = lv.allCategories?.length ? lv.allCategories.map((c) => c.title) : lv.categories.map((c) => c.title);
    const groupOptions = allCats.length ? allCats : ['校园服务'];
    const opts = groupOptions.map((g) => ({
      id: g,
      label: g,
      value: g,
      selected: bmGroup === g,
    }));
    openDropdown(ddId, triggerEl, opts, {
      onSelect: (it) => {
        bmGroup = it.value || groupOptions[0] || '校园服务';
        renderOverlay(false);
      },
    });
  } else if (ddId === 'new-kind') {
    const opts = [
      { id: 'course', label: '新课程', sub: '10 课程 Courses' },
      { id: 'project', label: '新竞赛', sub: '30 竞赛 Competitions' },
      { id: 'research', label: '新科研课题', sub: '40 科研 Research' },
      { id: 'campus', label: '新校园事务', sub: '50 校园与个人 Campus' },
    ].map((x) => ({ ...x, value: x.id, selected: newKind === x.id }));
    openDropdown(ddId, triggerEl, opts, {
      minWidth: 260,
      onSelect: (it) => {
        newKind = it.value || 'course';
        renderOverlay(false);
      },
    });
  } else if (ddId === 'wf-add-mode') {
    const opts = [
      { id: 'bind_ai', label: '关联已有 AI Studio 模板' },
      { id: 'bind_nb', label: '关联已有 NotebookLM 提问' },
      { id: 'custom_prompt', label: '新建自定义快捷提示词' },
      { id: 'custom_link', label: '新建自定义快捷网址' },
    ].map((x) => ({ ...x, value: x.id, selected: wfAddMode === x.id }));
    openDropdown(ddId, triggerEl, opts, {
      minWidth: 260,
      onSelect: (it) => {
        wfAddMode = (it.value as typeof wfAddMode) || 'bind_ai';
        if (wfAddMode === 'bind_ai') {
          wfAddBindPromptId = state.prompts[0]?.id || '';
        } else if (wfAddMode === 'bind_nb') {
          wfAddBindPromptId = state.nbPrompts[0]?.id || '';
        }
        renderOverlay(false);
      },
    });
  } else if (ddId === 'wf-bind-ai') {
    const opts = state.prompts.map((p) => ({
      id: p.id,
      label: p.title,
      value: p.id,
      selected: wfAddBindPromptId === p.id,
    }));
    openDropdown(ddId, triggerEl, opts, {
      minWidth: 280,
      onSelect: (it) => {
        wfAddBindPromptId = it.value || '';
        renderOverlay(false);
      },
    });
  } else if (ddId === 'wf-bind-nb') {
    const opts = state.nbPrompts.map((n) => ({
      id: n.id,
      label: n.title,
      value: n.id,
      selected: wfAddBindPromptId === n.id,
    }));
    openDropdown(ddId, triggerEl, opts, {
      minWidth: 280,
      onSelect: (it) => {
        wfAddBindPromptId = it.value || '';
        renderOverlay(false);
      },
    });
  }
}

// ==================== Modal / Drawer / Bottom Sheet Engine ====================

function openOverlay(next: OverlayState) {
  if (overlayClosingTimer) {
    clearTimeout(overlayClosingTimer);
    overlayClosingTimer = null;
  }
  closeDropdown(true);
  hideTooltip();
  activeOverlay = next;
  document.body.style.overflow = 'hidden';
  renderOverlay(true);
}

function closeOverlay(immediate = false) {
  closeDropdown(true);
  hideTooltip();
  if (overlayClosingTimer) {
    clearTimeout(overlayClosingTimer);
    overlayClosingTimer = null;
  }
  if (!activeOverlay) {
    document.body.style.overflow = '';
    overlayRoot.innerHTML = '';
    return;
  }
  const backdrop = overlayRoot.querySelector<HTMLElement>('.overlay-backdrop');
  if (!backdrop || immediate || prefersReducedMotion()) {
    activeOverlay = null;
    overlayRoot.innerHTML = '';
    document.body.style.overflow = '';
    return;
  }
  backdrop.classList.add('closing');
  overlayClosingTimer = setTimeout(() => {
    activeOverlay = null;
    overlayRoot.innerHTML = '';
    document.body.style.overflow = '';
  }, 180);
}

function renderOverlay(autoFocus = false) {
  if (!activeOverlay) {
    overlayRoot.innerHTML = '';
    return;
  }

  const ov = activeOverlay;
  let html = '';

  if (ov.type === 'modal-logout') {
    html = `
      <div class="overlay-backdrop" role="presentation">
        <div class="modal-dialog" role="dialog" aria-modal="true" aria-labelledby="ov-title">
          <div class="modal-head">
            <div>
              <h3 id="ov-title">清除同济统一认证登录态</h3>
              <div class="muted" style="margin-top:2px">本地隔离 Cookie 与独立浏览器 Profile 将被清空</div>
            </div>
            <button class="modal-close" type="button" data-action="close-overlay" aria-label="关闭">${ico('x', 15)}</button>
          </div>
          <div class="modal-body">
            <div class="secondary">清除后不影响已同步至 Documents 的课程课件与个人文件；下次查询课表、Canvas 或一卡通时需重新扫码登录。</div>
          </div>
          <div class="modal-foot">
            <button class="btn" type="button" data-action="close-overlay">取消</button>
            <button class="btn btn-danger" type="button" data-action="confirm-logout" ${busy ? 'disabled' : ''}>确认清空</button>
          </div>
        </div>
      </div>
    `;
  } else if (ov.type === 'modal-clean') {
    html = `
      <div class="overlay-backdrop" role="presentation">
        <div class="modal-dialog" role="dialog" aria-modal="true" aria-labelledby="ov-title">
          <div class="modal-head">
            <div>
              <h3 id="ov-title">确认清空临时缓存目录</h3>
              <div class="muted mono" style="margin-top:2px">${esc(ov.cacheRel)}</div>
            </div>
            <button class="modal-close" type="button" data-action="close-overlay" aria-label="关闭">${ico('x', 15)}</button>
          </div>
          <div class="modal-body">
            <div class="secondary">将清空该目录下 <strong class="num">${ov.count}</strong> 个临时构建文件（共 <strong class="num">${ov.mb} MB</strong>），不会触碰 01 资料、02 工作区、03 成品或 _private。</div>
          </div>
          <div class="modal-foot">
            <button class="btn" type="button" data-action="close-overlay">取消</button>
            <button class="btn btn-danger" type="button" data-action="confirm-clean" data-path="${esc(ov.cacheRel)}" ${busy ? 'disabled' : ''}>确认清空</button>
          </div>
        </div>
      </div>
    `;
  } else if (ov.type === 'modal-delete-link') {
    html = `
      <div class="overlay-backdrop" role="presentation">
        <div class="modal-dialog" role="dialog" aria-modal="true" aria-labelledby="ov-title">
          <div class="modal-head">
            <div>
              <h3 id="ov-title">删除常用网址</h3>
              <div class="muted" style="margin-top:2px">从校园书签索引中移除</div>
            </div>
            <button class="modal-close" type="button" data-action="close-overlay" aria-label="关闭">${ico('x', 15)}</button>
          </div>
          <div class="modal-body">
            <div class="secondary">确定要移除「<strong>${esc(ov.name)}</strong>」吗？</div>
            <div class="muted mono" style="word-break:break-all">${esc(ov.url)}</div>
          </div>
          <div class="modal-foot">
            <button class="btn" type="button" data-action="close-overlay">取消</button>
            <button class="btn btn-danger" type="button" data-action="confirm-remove-bookmark" data-url="${esc(ov.url)}" data-id="${esc(ov.id)}" ${busy ? 'disabled' : ''}>确认删除</button>
          </div>
        </div>
      </div>
    `;
  } else if (ov.type === 'modal-pack-nb') {
    const d = state.detail;
    const directList = d?.id === ov.unitId ? d.notebooklm.direct || [] : [];
    const skipped = d?.id === ov.unitId ? d.notebooklm.skippedPrivate || 0 : 0;
    const officeCnt = d?.id === ov.unitId ? d.notebooklm.officeCount || 0 : 0;
    const totalMb = d?.id === ov.unitId ? d.notebooklm.totalMb || 0 : 0;
    html = `
      <div class="overlay-backdrop" role="presentation">
        <div class="modal-dialog modal-lg" role="dialog" aria-modal="true" aria-labelledby="ov-title">
          <div class="modal-head">
            <div>
              <h3 id="ov-title">打包至 NotebookLM · 文件清单核对</h3>
              <div class="muted" style="margin-top:2px">${esc(d?.name || ov.unitId)} · 已自动剔除 _private 与 [LOCAL] 文件</div>
            </div>
            <button class="modal-close" type="button" data-action="close-overlay" aria-label="关闭">${ico('x', 15)}</button>
          </div>
          <div class="modal-body">
            <div class="row" style="gap:8px">
              <span class="badge green num">${ico('shield', 12)} 可直传 ${directList.length} 份 (${totalMb} MB)</span>
              ${skipped > 0 ? `<span class="badge blue num">已隔离 ${skipped} 个隐私项</span>` : ''}
              ${officeCnt > 0 ? `<span class="badge amber num">另有 ${officeCnt} 个 Office 文档建议先转 PDF</span>` : ''}
            </div>
            <div class="surface-soft" style="padding:8px 10px">
              <div class="file-list" style="max-height:240px">
                ${
                  directList.length === 0
                    ? `<div class="muted" style="padding:10px">当前无可直传的 PDF / Markdown / 音频文件</div>`
                    : directList
                        .map(
                          (x) => `<div class="file-row">
                            <span class="file-name">${ico('file', 13)}<span>${esc(x.rel)}</span></span>
                            <span class="muted num">${x.mb} MB</span>
                          </div>`,
                        )
                        .join('')
                }
              </div>
            </div>
          </div>
          <div class="modal-foot">
            <button class="btn" type="button" data-action="close-overlay">取消</button>
            <button class="btn btn-primary" type="button" data-action="confirm-pack-nb" data-unit="${esc(ov.unitId)}" ${busy || directList.length === 0 ? 'disabled' : ''}>
              ${ico('check', 14)}
              <span>确认打包并打开 NotebookLM</span>
            </button>
          </div>
        </div>
      </div>
    `;
  } else if (ov.type === 'drawer-bookmark') {
    const isEdit = !!bmEditId || !!bmOldUrl;
    const validUrl = !bmUrl.trim() || /^https?:\/\/.+/i.test(bmUrl.trim());
    html = `
      <div class="overlay-backdrop drawer-mode" role="presentation">
        <div class="drawer-panel" role="dialog" aria-modal="true" aria-labelledby="ov-title">
          <div class="sheet-handle" aria-hidden="true"></div>
          <div class="drawer-head">
            <div>
              <h3 id="ov-title">${isEdit ? '编辑网址与分类' : '添加常用网址'}</h3>
              <div class="muted" style="margin-top:2px">${isEdit ? '修改名称、链接或调整所属分类' : '保存至校园网址索引'}</div>
            </div>
            <button class="modal-close" type="button" data-action="close-overlay" aria-label="关闭">${ico('x', 15)}</button>
          </div>
          <div class="drawer-body">
            <div class="stack-sm">
              <label class="muted" style="font-weight:600" for="bm-name">网址名称</label>
              <input class="input" id="bm-name" placeholder="如 Overleaf / GitHub / 课程主页" value="${esc(bmName)}" />
            </div>
            <div class="stack-sm">
              <label class="muted" style="font-weight:600" for="bm-url">链接地址</label>
              <input class="input ${!validUrl ? 'invalid' : ''}" id="bm-url" placeholder="https://" value="${esc(bmUrl)}" />
              <div class="field-hint" id="bm-url-hint">${!validUrl ? '请输入以 http:// 或 https:// 开头的完整链接' : ''}</div>
            </div>
            <div class="stack-sm">
              <label class="muted" style="font-weight:600" for="bm-desc">用途备注（可选）</label>
              <input class="input" id="bm-desc" placeholder="简短说明用途或是否需校园网" value="${esc(bmDesc)}" />
            </div>
            <div class="stack-sm">
              <span class="muted" style="font-weight:600">所属分类</span>
              ${renderDropdownTrigger('bm-group', `分类：${bmGroup}`, 'width:100%')}
            </div>
            <label class="row" style="cursor:pointer;font-size:13px;color:var(--text-secondary);padding-top:4px">
              <input type="checkbox" id="bm-pin" ${bmPin ? 'checked' : ''} />
              <span>同时置顶到「今日」快捷入口</span>
            </label>
          </div>
          <div class="drawer-foot">
            <button class="btn" type="button" data-action="close-overlay">取消</button>
            <button class="btn btn-primary" type="button" data-action="${isEdit ? 'save-bookmark-edit' : 'add-bookmark'}" ${busy ? 'disabled' : ''}>${isEdit ? '保存修改' : '保存网址'}</button>
          </div>
        </div>
      </div>
    `;
  } else if (ov.type === 'drawer-manage-categories') {
    const lv = state.campus?.links || EMPTY_CAMPUS.links;
    const allCats = lv.allCategories || lv.categories.map((c) => ({ ...c, count: c.items.length }));
    html = `
      <div class="overlay-backdrop drawer-mode" role="presentation">
        <div class="drawer-panel" role="dialog" aria-modal="true" aria-labelledby="ov-title">
          <div class="sheet-handle" aria-hidden="true"></div>
          <div class="drawer-head">
            <div>
              <h3 id="ov-title">管理校园网址分类</h3>
              <div class="muted" style="margin-top:2px">支持新建、重命名、调整顺序或删除分类（删除时网址自动迁移）</div>
            </div>
            <button class="modal-close" type="button" data-action="close-overlay" aria-label="关闭">${ico('x', 15)}</button>
          </div>
          <div class="drawer-body">
            <div class="stack-sm">
              ${allCats
                .map((cat, idx) => {
                  const isEditing = catEditId === cat.id;
                  return `
                    <div class="cat-row">
                      ${
                        isEditing
                          ? `<input class="input" id="cat-edit-input" style="flex:1;height:30px" value="${esc(catEditTitle)}" />
                             <div class="row" style="gap:6px;flex-shrink:0">
                               <button class="btn btn-sm btn-primary" type="button" data-action="save-cat-rename" data-cat-id="${esc(cat.id)}" ${busy ? 'disabled' : ''}>保存</button>
                               <button class="btn btn-sm" type="button" data-action="cancel-cat-rename">取消</button>
                             </div>`
                          : `<div style="min-width:0;flex:1">
                               <div class="row" style="gap:8px">
                                 <strong style="font-size:13.5px">${esc(cat.title)}</strong>
                                 <span class="badge num">${cat.count} 项</span>
                               </div>
                             </div>
                             <div class="row" style="gap:4px;flex-shrink:0">
                               <button class="icon-btn" type="button" data-action="move-cat" data-cat-id="${esc(cat.id)}" data-dir="up" ${idx === 0 || busy ? 'disabled' : ''} data-tip="上移" aria-label="上移">${ico('arrowUp', 13)}</button>
                               <button class="icon-btn" type="button" data-action="move-cat" data-cat-id="${esc(cat.id)}" data-dir="down" ${idx === allCats.length - 1 || busy ? 'disabled' : ''} data-tip="下移" aria-label="下移">${ico('arrowDown', 13)}</button>
                               <button class="icon-btn" type="button" data-action="start-cat-rename" data-cat-id="${esc(cat.id)}" data-title="${esc(cat.title)}" data-tip="重命名" aria-label="重命名">${ico('edit', 13)}</button>
                               <button class="icon-btn" type="button" data-action="delete-cat" data-cat-id="${esc(cat.id)}" data-title="${esc(cat.title)}" ${allCats.length <= 1 || busy ? 'disabled' : ''} data-tip="删除分类" aria-label="删除分类">${ico('trash', 13)}</button>
                             </div>`
                      }
                    </div>
                  `;
                })
                .join('')}
            </div>
            <div class="stack-sm" style="padding-top:8px;border-top:1px solid var(--border-hairline)">
              <label class="muted" style="font-weight:600" for="new-cat-title">新建分类</label>
              <div class="row" style="gap:8px">
                <input class="input" id="new-cat-title" style="flex:1" placeholder="输入新分类名称，如 实验工具" value="${esc(newCatTitle)}" />
                <button class="btn btn-sm btn-primary" type="button" data-action="add-cat" ${busy ? 'disabled' : ''}>${ico('plus', 13)}<span>添加</span></button>
              </div>
            </div>
          </div>
          <div class="drawer-foot">
            <button class="btn btn-primary" type="button" data-action="close-overlay">完成</button>
          </div>
        </div>
      </div>
    `;
  } else if (ov.type === 'modal-canvas-sync') {
    const courseUnits = state.units.filter((u) => u.group === '10 课程 Courses');
    const activeTargetRels = Array.from(syncSelectedUnits);
    if (syncNewFolderName.trim()) {
      const nfRel = `10 课程 Courses/${syncNewFolderName.trim()}`;
      if (!activeTargetRels.includes(nfRel)) activeTargetRels.push(nfRel);
    }
    const shortLabel = (rel: string) => rel.replace(/^10 课程 Courses\//, '');
    const routeCounts: Record<string, number> = {};
    for (const r of activeTargetRels) routeCounts[r] = 0;
    if (syncPreview) {
      if (syncModalDownload) {
        for (const f of syncPreview.newFiles) {
          for (const r of syncFileRoutes[f.id] || []) {
            if (r in routeCounts) routeCounts[r] += 1;
          }
        }
      }
      for (const a of syncPreview.newAssignments) {
        for (const r of syncAsgRoutes[a.id] || []) {
          if (r in routeCounts) routeCounts[r] += 1;
        }
      }
    }

    html = `
      <div class="overlay-backdrop" role="presentation">
        <div class="modal-dialog modal-lg" role="dialog" aria-modal="true" aria-labelledby="ov-title">
          <div class="modal-head">
            <div>
              <h3 id="ov-title">${syncModalMode === 'links' ? '关联本地课程目录' : '确认 Canvas 同步 · 新文件分流'}</h3>
              <div class="muted" style="margin-top:2px">${esc(syncModalCourseName)} · 支持 1 门课按文件分配到多个本地目录（绝不覆盖已有文件）</div>
            </div>
            <button class="modal-close" type="button" data-action="close-overlay" aria-label="关闭">${ico('x', 15)}</button>
          </div>
          <div class="modal-body">
            <div class="stack-sm">
              <div class="between">
                <span class="muted" style="font-weight:600">1. 选择参与同步的本地目录（可多选）</span>
                <span class="muted num">已选 ${syncSelectedUnits.size} 个</span>
              </div>
              <div class="check-list" style="max-height:132px">
                ${
                  courseUnits.length === 0
                    ? `<div class="muted" style="padding:10px">当前「10 课程 Courses」暂无目录，请在下方输入新目录名称</div>`
                    : courseUnits
                        .map(
                          (u) => `
                            <label class="check-row">
                              <span class="check-row-left">
                                <input type="checkbox" data-sync-unit="${esc(u.id)}" ${syncSelectedUnits.has(u.id) ? 'checked' : ''} />
                                <span style="font-weight:500">${esc(u.name)}</span>
                              </span>
                              <span class="muted num" style="font-size:12px">${u.totalFiles} 文件</span>
                            </label>
                          `,
                        )
                        .join('')
                }
              </div>
            </div>
            <div class="stack-sm">
              <label class="muted" style="font-weight:600" for="sync-new-folder">或新建并加入课程目录（可选）</label>
              <input class="input" id="sync-new-folder" placeholder="留空则只同步上面勾选的目录；输入名称将自动建三层目录" value="${esc(syncNewFolderName)}" />
            </div>
            ${
              syncModalMode === 'sync'
                ? `<label class="row" style="cursor:pointer;font-size:13px;color:var(--text-secondary)">
                     <input type="checkbox" id="sync-download-files" ${syncModalDownload ? 'checked' : ''} />
                     <span>同时增量下载新课件至「01 资料 Sources/Canvas课件」</span>
                   </label>
                   <div class="stack-sm" style="padding-top:4px">
                     <div class="between">
                       <span class="muted" style="font-weight:600">2. 新文件与新作业分流清单</span>
                       ${
                         activeTargetRels.length > 0 && syncPreview
                           ? `<div class="row" style="gap:10px">
                                ${activeTargetRels
                                  .map(
                                    (r) =>
                                      `<button class="text-link" type="button" data-action="sync-batch-route" data-target="${esc(r)}">全部→${esc(shortLabel(r))}</button>`,
                                  )
                                  .join('')}
                                ${
                                  activeTargetRels.length > 1
                                    ? `<button class="text-link" type="button" data-action="sync-smart-route">按关键词预选</button>`
                                    : ''
                                }
                              </div>`
                           : ''
                       }
                     </div>
                     ${
                       syncPreviewLoading
                         ? `<div class="surface-soft row" style="padding:12px;gap:10px">
                              <span class="spin-ring" aria-hidden="true"></span>
                              <span class="muted">正在拉取 Canvas 课件与作业列表并比对本地已有文件…</span>
                            </div>`
                         : syncPreview
                           ? `<div class="check-list" style="max-height:210px">
                                ${
                                  syncPreview.errors.length > 0
                                    ? `<div class="muted" style="padding:6px 8px;color:var(--amber)">${esc(syncPreview.errors.join(' · '))}</div>`
                                    : ''
                                }
                                ${
                                  syncModalDownload && syncPreview.newFiles.length > 0
                                    ? syncPreview.newFiles
                                        .map((f) => {
                                          const curTargets = syncFileRoutes[f.id] || [];
                                          return `
                                            <div class="ed-row" style="padding:7px 8px;margin:0">
                                              <div style="min-width:0;flex:1">
                                                <div class="ed-title" style="font-size:13.5px" title="${esc(f.name)}">${esc(f.name)}</div>
                                                <div class="ed-sub num" style="font-size:12px">课件${f.sizeMb ? ` · ${f.sizeMb} MB` : ''}${f.moduleName ? ` · ${esc(f.moduleName)}` : ''}</div>
                                              </div>
                                              <div class="row" style="gap:4px;flex-shrink:0">
                                                ${activeTargetRels
                                                  .map((r) => {
                                                    const on = curTargets.includes(r);
                                                    const exists = f.existingIn.includes(r);
                                                    return `<button type="button" class="route-pill ${on ? 'active' : ''}" data-action="toggle-file-route" data-fid="${esc(f.id)}" data-target="${esc(r)}" ${exists ? 'title="该目录已存在同名文件（将跳过不覆盖）"' : ''}>${on ? '✓ ' : ''}${esc(shortLabel(r))}</button>`;
                                                  })
                                                  .join('')}
                                              </div>
                                            </div>
                                          `;
                                        })
                                        .join('')
                                    : ''
                                }
                                ${
                                  syncPreview.newAssignments.length > 0
                                    ? syncPreview.newAssignments
                                        .map((a) => {
                                          const curTargets = syncAsgRoutes[a.id] || [];
                                          return `
                                            <div class="ed-row" style="padding:7px 8px;margin:0">
                                              <div style="min-width:0;flex:1">
                                                <div class="ed-title" style="font-size:13.5px" title="${esc(a.title)}">作业 · ${esc(a.title)}</div>
                                                <div class="ed-sub num" style="font-size:12px">截止 ${esc(a.dueAt)}</div>
                                              </div>
                                              <div class="row" style="gap:4px;flex-shrink:0">
                                                ${activeTargetRels
                                                  .map((r) => {
                                                    const on = curTargets.includes(r);
                                                    return `<button type="button" class="route-pill ${on ? 'active' : ''}" data-action="toggle-asg-route" data-aid="${esc(a.id)}" data-target="${esc(r)}">${on ? '✓ ' : ''}${esc(shortLabel(r))}</button>`;
                                                  })
                                                  .join('')}
                                              </div>
                                            </div>
                                          `;
                                        })
                                        .join('')
                                    : ''
                                }
                                ${
                                  (!syncModalDownload || syncPreview.newFiles.length === 0) && syncPreview.newAssignments.length === 0
                                    ? `<div class="muted" style="padding:12px;text-align:center">本地已包含全部课件与作业（已有 ${syncPreview.existingFilesCount} 份课件、${syncPreview.existingAssignmentsCount} 份作业说明）</div>`
                                    : ''
                                }
                              </div>`
                           : `<div class="muted">将增量同步该课程的作业说明${syncModalDownload ? '与新课件' : ''}至选定目录</div>`
                     }
                   </div>`
                : ''
            }
          </div>
          <div class="modal-foot">
            ${
              syncModalMode === 'sync' && activeTargetRels.length > 0 && syncPreview
                ? `<span class="muted num" style="margin-right:auto;font-size:12.5px">待写入：${activeTargetRels.map((r) => `${esc(shortLabel(r))} ${routeCounts[r] || 0} 项`).join(' · ')}</span>`
                : ''
            }
            <button class="btn" type="button" data-action="close-overlay">取消</button>
            <button class="btn" type="button" data-action="confirm-canvas-links" ${busy ? 'disabled' : ''}>仅保存关联</button>
            ${
              syncModalMode === 'sync'
                ? `<button class="btn btn-primary" type="button" data-action="confirm-canvas-sync" ${busy || syncPreviewLoading ? 'disabled' : ''}>
                     ${ico('check', 14)}
                     <span>确认按分配同步</span>
                   </button>`
                : ''
            }
          </div>
        </div>
      </div>
    `;
  } else if (ov.type === 'drawer-ai-prompt') {
    const isEdit = !!aiEditId;
    html = `
      <div class="overlay-backdrop drawer-mode" role="presentation">
        <div class="drawer-panel" role="dialog" aria-modal="true" aria-labelledby="ov-title">
          <div class="sheet-handle" aria-hidden="true"></div>
          <div class="drawer-head">
            <div>
              <h3 id="ov-title">${isEdit ? '编辑 AI Studio 角色模板' : '新建 AI Studio 角色模板'}</h3>
              <div class="muted" style="margin-top:2px">保存在本地个人配置目录，不修改插件内置源文件</div>
            </div>
            <button class="modal-close" type="button" data-action="close-overlay" aria-label="关闭">${ico('x', 15)}</button>
          </div>
          <div class="drawer-body">
            <div class="stack-sm">
              <label class="muted" style="font-weight:600" for="ai-edit-title">模板名称</label>
              <input class="input" id="ai-edit-title" placeholder="如：AI Studio 模板 07 · 论文审稿专家" value="${esc(aiEditTitle)}" />
            </div>
            <div class="stack-sm">
              <label class="muted" style="font-weight:600" for="ai-edit-scope">适用场景（可选）</label>
              <input class="input" id="ai-edit-scope" placeholder="如：科研论文 / 竞赛报告终审" value="${esc(aiEditScope)}" />
            </div>
            <div class="stack-sm">
              <label class="muted" style="font-weight:600" for="ai-edit-setting">推荐设置（可选）</label>
              <input class="input" id="ai-edit-setting" placeholder="如：Temperature 0.2 · Thinking High" value="${esc(aiEditSetting)}" />
            </div>
            <div class="stack-sm" style="flex:1;display:flex;flex-direction:column">
              <label class="muted" style="font-weight:600" for="ai-edit-prompt">System Instructions 正文</label>
              <textarea class="textarea" id="ai-edit-prompt" style="flex:1;min-height:180px" placeholder="输入给 Google AI Studio 的角色指令…">${esc(aiEditPrompt)}</textarea>
            </div>
          </div>
          <div class="drawer-foot">
            <button class="btn" type="button" data-action="close-overlay">取消</button>
            <button class="btn btn-primary" type="button" data-action="save-ai-prompt" ${busy ? 'disabled' : ''}>保存模板</button>
          </div>
        </div>
      </div>
    `;
  } else if (ov.type === 'drawer-nb-prompt') {
    const isEdit = !!nbEditId;
    html = `
      <div class="overlay-backdrop drawer-mode" role="presentation">
        <div class="drawer-panel" role="dialog" aria-modal="true" aria-labelledby="ov-title">
          <div class="sheet-handle" aria-hidden="true"></div>
          <div class="drawer-head">
            <div>
              <h3 id="ov-title">${isEdit ? '编辑 NotebookLM 提问模板' : '新建 NotebookLM 提问模板'}</h3>
              <div class="muted" style="margin-top:2px">保存后可在工作流与全部模板库中一键复制</div>
            </div>
            <button class="modal-close" type="button" data-action="close-overlay" aria-label="关闭">${ico('x', 15)}</button>
          </div>
          <div class="drawer-body">
            <div class="stack-sm">
              <label class="muted" style="font-weight:600" for="nb-edit-title">模板名称</label>
              <input class="input" id="nb-edit-title" placeholder="如：课堂讲义思维导图提炼" value="${esc(nbEditTitle)}" />
            </div>
            <div class="stack-sm" style="flex:1;display:flex;flex-direction:column">
              <label class="muted" style="font-weight:600" for="nb-edit-text">提问正文</label>
              <textarea class="textarea" id="nb-edit-text" style="flex:1;min-height:180px" placeholder="输入发送给 NotebookLM 的提问指令…">${esc(nbEditText)}</textarea>
            </div>
          </div>
          <div class="drawer-foot">
            <button class="btn" type="button" data-action="close-overlay">取消</button>
            <button class="btn btn-primary" type="button" data-action="save-nb-prompt" ${busy ? 'disabled' : ''}>保存提问</button>
          </div>
        </div>
      </div>
    `;
  } else if (ov.type === 'drawer-wf-add') {
    const modeLabels: Record<typeof wfAddMode, string> = {
      bind_ai: '关联已有 AI Studio 模板',
      bind_nb: '关联已有 NotebookLM 提问',
      custom_prompt: '新建自定义快捷提示词',
      custom_link: '新建自定义快捷网址',
    };
    const selAi = state.prompts.find((p) => p.id === wfAddBindPromptId) || state.prompts[0];
    const selNb = state.nbPrompts.find((n) => n.id === wfAddBindPromptId) || state.nbPrompts[0];
    html = `
      <div class="overlay-backdrop drawer-mode" role="presentation">
        <div class="drawer-panel" role="dialog" aria-modal="true" aria-labelledby="ov-title">
          <div class="sheet-handle" aria-hidden="true"></div>
          <div class="drawer-head">
            <div>
              <h3 id="ov-title">添加配套提示词或快捷入口</h3>
              <div class="muted" style="margin-top:2px">添加到当前工作流（${esc(wfAddId.toUpperCase())}）</div>
            </div>
            <button class="modal-close" type="button" data-action="close-overlay" aria-label="关闭">${ico('x', 15)}</button>
          </div>
          <div class="drawer-body">
            <div class="stack-sm">
              <span class="muted" style="font-weight:600">添加方式</span>
              ${renderDropdownTrigger('wf-add-mode', modeLabels[wfAddMode], 'width:100%')}
            </div>
            ${
              wfAddMode === 'bind_ai'
                ? `<div class="stack-sm">
                     <span class="muted" style="font-weight:600">选择 AI Studio 角色模板</span>
                     ${
                       state.prompts.length > 0
                         ? renderDropdownTrigger('wf-bind-ai', selAi?.title || '请选择模板', 'width:100%')
                         : `<div class="muted">当前模板库为空</div>`
                     }
                   </div>`
                : wfAddMode === 'bind_nb'
                  ? `<div class="stack-sm">
                       <span class="muted" style="font-weight:600">选择 NotebookLM 提问模板</span>
                       ${
                         state.nbPrompts.length > 0
                           ? renderDropdownTrigger('wf-bind-nb', selNb?.title || '请选择提问', 'width:100%')
                           : `<div class="muted">当前提问库为空</div>`
                       }
                     </div>`
                  : wfAddMode === 'custom_prompt'
                    ? `<div class="stack-sm">
                         <label class="muted" style="font-weight:600" for="wf-add-title">条目名称</label>
                         <input class="input" id="wf-add-title" placeholder="如：数学推导快速复核指令" value="${esc(wfAddTitle)}" />
                       </div>
                       <div class="stack-sm">
                         <label class="muted" style="font-weight:600" for="wf-add-desc">简介说明（可选）</label>
                         <input class="input" id="wf-add-desc" placeholder="简短说明适用场景" value="${esc(wfAddDesc)}" />
                       </div>
                       <div class="stack-sm" style="flex:1;display:flex;flex-direction:column">
                         <label class="muted" style="font-weight:600" for="wf-add-text">提示词正文</label>
                         <textarea class="textarea" id="wf-add-text" style="flex:1;min-height:140px" placeholder="点击复制按钮时将复制此内容…">${esc(wfAddText)}</textarea>
                       </div>`
                    : `<div class="stack-sm">
                         <label class="muted" style="font-weight:600" for="wf-add-title">入口名称</label>
                         <input class="input" id="wf-add-title" placeholder="如：Overleaf 在线排版" value="${esc(wfAddTitle)}" />
                       </div>
                       <div class="stack-sm">
                         <label class="muted" style="font-weight:600" for="wf-add-url">网址链接</label>
                         <input class="input" id="wf-add-url" placeholder="https://" value="${esc(wfAddUrl)}" />
                       </div>
                       <div class="stack-sm">
                         <label class="muted" style="font-weight:600" for="wf-add-desc">简介说明（可选）</label>
                         <input class="input" id="wf-add-desc" placeholder="简短说明用途" value="${esc(wfAddDesc)}" />
                       </div>`
            }
          </div>
          <div class="drawer-foot">
            <button class="btn" type="button" data-action="close-overlay">取消</button>
            <button class="btn btn-primary" type="button" data-action="save-wf-add" ${busy ? 'disabled' : ''}>确认添加</button>
          </div>
        </div>
      </div>
    `;
  } else if (ov.type === 'modal-delete-prompt') {
    html = `
      <div class="overlay-backdrop" role="presentation">
        <div class="modal-dialog" role="dialog" aria-modal="true" aria-labelledby="ov-title">
          <div class="modal-head">
            <div>
              <h3 id="ov-title">删除${ov.kind === 'ai' ? ' AI Studio 角色模板' : ' NotebookLM 提问模板'}</h3>
              <div class="muted" style="margin-top:2px">删除后将同时从各工作流配套列表中移除</div>
            </div>
            <button class="modal-close" type="button" data-action="close-overlay" aria-label="关闭">${ico('x', 15)}</button>
          </div>
          <div class="modal-body">
            <div class="secondary">确定要移除「<strong>${esc(ov.title)}</strong>」吗？</div>
          </div>
          <div class="modal-foot">
            <button class="btn" type="button" data-action="close-overlay">取消</button>
            <button class="btn btn-danger" type="button" data-action="confirm-delete-prompt" data-kind="${esc(ov.kind)}" data-id="${esc(ov.id)}" ${busy ? 'disabled' : ''}>确认删除</button>
          </div>
        </div>
      </div>
    `;
  } else if (ov.type === 'drawer-new-unit') {
    const kindLabels: Record<string, string> = {
      course: '新课程 (10 课程 Courses)',
      project: '新竞赛 (30 竞赛 Competitions)',
      research: '新科研课题 (40 科研 Research)',
      campus: '新校园事务 (50 校园与个人 Campus)',
    };
    html = `
      <div class="overlay-backdrop drawer-mode" role="presentation">
        <div class="drawer-panel" role="dialog" aria-modal="true" aria-labelledby="ov-title">
          <div class="sheet-handle" aria-hidden="true"></div>
          <div class="drawer-head">
            <div>
              <h3 id="ov-title">新建三层学习单元目录</h3>
              <div class="muted" style="margin-top:2px">自动创建 01 资料 / 02 工作区 / 03 成品</div>
            </div>
            <button class="modal-close" type="button" data-action="close-overlay" aria-label="关闭">${ico('x', 15)}</button>
          </div>
          <div class="drawer-body">
            <div class="stack-sm">
              <span class="muted" style="font-weight:600">归属一级目录</span>
              ${renderDropdownTrigger('new-kind', kindLabels[newKind] || kindLabels.course, 'width:100%')}
            </div>
            <div class="stack-sm">
              <label class="muted" style="font-weight:600" for="new-name">单元名称</label>
              <input class="input" id="new-name" placeholder="输入名称，如 电磁学 / MCM 2027" value="${esc(newName)}" />
            </div>
            <div class="surface-soft muted" style="font-size:12px;line-height:1.6">
              遵循共享目录规范：仅建立常驻三层目录，_build 与 _private 按需创建不留空壳。
            </div>
          </div>
          <div class="drawer-foot">
            <button class="btn" type="button" data-action="close-overlay">取消</button>
            <button class="btn btn-primary" type="button" data-action="create-unit" ${busy ? 'disabled' : ''}>一键建三层目录</button>
          </div>
        </div>
      </div>
    `;
  } else if (ov.type === 'drawer-prompt') {
    const p = state.prompts.find((x) => x.id === ov.promptId);
    html = `
      <div class="overlay-backdrop drawer-mode" role="presentation">
        <div class="drawer-panel" role="dialog" aria-modal="true" aria-labelledby="ov-title">
          <div class="sheet-handle" aria-hidden="true"></div>
          <div class="drawer-head">
            <div style="min-width:0">
              <h3 id="ov-title">${esc(p?.title || 'AI 提示词全文')}</h3>
              ${p?.scope ? `<div class="muted" style="margin-top:2px">${esc(p.scope)}</div>` : ''}
            </div>
            <button class="modal-close" type="button" data-action="close-overlay" aria-label="关闭">${ico('x', 15)}</button>
          </div>
          <div class="drawer-body">
            ${p?.setting ? `<div class="badge blue" style="align-self:flex-start">推荐设置：${esc(p.setting)}</div>` : ''}
            ${
              p
                ? `<pre class="pre" style="max-height:none;flex:1">${esc(p.prompt)}</pre>`
                : `<div class="muted">未找到该提示词模板</div>`
            }
          </div>
          <div class="drawer-foot">
            <button class="btn" type="button" data-action="goto-prompt" data-prompt="${esc(ov.promptId)}">在模板库打开</button>
            ${
              p
                ? `<button class="btn btn-primary" type="button" data-action="copy-ai-prompt" data-prompt="${esc(p.id)}">${ico('copy', 13)}<span>一键复制模板</span></button>`
                : ''
            }
          </div>
        </div>
      </div>
    `;
  } else if (ov.type === 'drawer-handoff') {
    html = `
      <div class="overlay-backdrop drawer-mode" role="presentation">
        <div class="drawer-panel" role="dialog" aria-modal="true" aria-labelledby="ov-title">
          <div class="sheet-handle" aria-hidden="true"></div>
          <div class="drawer-head">
            <div style="min-width:0">
              <h3 id="ov-title">${esc(ov.unitName)} · 历史进度</h3>
              <div class="muted mono" style="margin-top:2px">${esc(ov.unitId)}/HANDOFF.md</div>
            </div>
            <button class="modal-close" type="button" data-action="close-overlay" aria-label="关闭">${ico('x', 15)}</button>
          </div>
          <div class="drawer-body">
            <pre class="pre" style="max-height:none;flex:1">${esc(ov.content)}</pre>
          </div>
          <div class="drawer-foot">
            <button class="btn" type="button" data-action="close-overlay">关闭</button>
            <button class="btn btn-primary" type="button" data-action="copy-handoff">${ico('copy', 13)}<span>复制全文</span></button>
          </div>
        </div>
      </div>
    `;
  }

  const prevBackdrop = overlayRoot.querySelector<HTMLElement>('.overlay-backdrop');
  const isSameOverlay = !!prevBackdrop && prevBackdrop.dataset.ovType === ov.type && !autoFocus;
  const savedScrolls: number[] = [];
  if (isSameOverlay) {
    for (const sc of overlayRoot.querySelectorAll<HTMLElement>('.modal-body, .drawer-body, .check-list')) {
      savedScrolls.push(sc.scrollTop);
    }
  }

  overlayRoot.innerHTML = html;

  const nextBackdrop = overlayRoot.querySelector<HTMLElement>('.overlay-backdrop');
  if (nextBackdrop) {
    nextBackdrop.dataset.ovType = ov.type;
    if (isSameOverlay) {
      nextBackdrop.classList.add('no-anim');
      const nextScrollables = overlayRoot.querySelectorAll<HTMLElement>('.modal-body, .drawer-body, .check-list');
      nextScrollables.forEach((sc, i) => {
        if (savedScrolls[i] != null) sc.scrollTop = savedScrolls[i];
      });
    }
  }

  if (autoFocus) {
    const firstInput = overlayRoot.querySelector<HTMLElement>('input:not([type="checkbox"]), .btn-primary');
    if (firstInput) {
      requestAnimationFrame(() => firstInput.focus());
    }
  }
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
        renderToastRoot();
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

function triggerFaviconsIfNeeded() {
  if (faviconsFetchTriggered) return;
  const cats = state.campus?.links?.categories || [];
  const hasMissing = cats.some((c) => c.items.some((it) => !it.favicon));
  if (!hasMissing) return;
  faviconsFetchTriggered = true;
  app
    .callServerTool({ name: 'app_fetch_favicons', arguments: {} }, { timeout: 25000 })
    .then((res: any) => {
      const sc = res?.structuredContent;
      if (sc?.links && state.campus) {
        state.campus.links = sc.links;
        if (!activeOverlay) render();
      }
    })
    .catch(() => {
      // ignore background favicon fetch failure
    });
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
    nbPrompts: data.nbPrompts ?? state.nbPrompts ?? NB_PROMPTS.map((x) => ({ ...x })),
    wfConfigs: data.wfConfigs ?? state.wfConfigs ?? {},
    caches: data.caches ?? state.caches,
    inbox: data.inbox ?? state.inbox,
    campus: data.campus ?? state.campus,
    uiPrefs: data.uiPrefs ?? state.uiPrefs,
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
  if ((!selectedPromptId || !state.prompts.some((p) => p.id === selectedPromptId)) && state.prompts.length > 0) {
    selectedPromptId = state.prompts[0].id;
  }
  loading = false;
  render();
  triggerFaviconsIfNeeded();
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
                (a.linkedUnits && a.linkedUnits.length > 0) || a.linkedUnit
                  ? `<button class="text-link" data-action="jump-unit" data-unit="${esc((a.linkedUnits && a.linkedUnits[0]) || a.linkedUnit || '')}" data-tip="打开本地课程目录">目录</button>`
                  : `<button class="text-link" data-action="open-canvas-sync" data-course-id="${a.courseId}" data-course-name="${esc(a.courseName || '')}" data-download="false" data-stay="today" ${busy ? 'disabled' : ''} data-tip="确认目标目录并导入作业">建课</button>`
              }
              ${
                a.htmlUrl
                  ? `<button class="icon-btn" data-action="open-link" data-url="${esc(a.htmlUrl)}" data-tip="在浏览器打开" aria-label="在浏览器打开">${ico('arrowUpRight', 13)}</button>`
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

      <!-- 顶部可自定义毛玻璃快捷条（方案 A：无边框大字号数值，已去除底部重复统计条） -->
      ${(() => {
        const defaultCards: TodayCardConfig[] = [
          { id: 'seats', kind: 'builtin' },
          { id: 'card', kind: 'builtin' },
          { id: 'edu', kind: 'builtin' },
          { id: 'canvas', kind: 'builtin' },
        ];
        const activeCards = state.uiPrefs?.todayCards?.length ? state.uiPrefs.todayCards : defaultCards;
        const builtinPool: { id: string; title: string; val: string; sub: string; attrs: string }[] = [
          {
            id: 'seats',
            title: '图书馆空位',
            val: cp.seats ? `${cp.seats.free}/${cp.seats.seats}` : '待查询',
            sub: cp.seats ? `${esc(cp.seats.campus)}校区 · 实时余量` : '点击进入空位查询',
            attrs: `data-action="goto-campus-live-section" data-section="life" data-focus="seats"`,
          },
          {
            id: 'card',
            title: '一卡通余额',
            val: cp.card?.total != null ? `¥${cp.card.total}` : '待查询',
            sub: '校园消费与流水',
            attrs: `data-action="goto-campus-live-section" data-section="life" data-focus="card"`,
          },
          {
            id: 'edu',
            title: '1系统教务',
            val: cp.todayLessons.length > 0 ? `今日 ${cp.todayLessons.length} 节` : '今日无课',
            sub: weekTag ? `${esc(weekTag)} · 课表与公告` : '课表、成绩与选课',
            attrs: `data-action="goto-campus-live-section" data-section="timetable"`,
          },
          {
            id: 'canvas',
            title: 'Canvas 同步',
            val: cp.courses.length > 0 ? `${cp.courses.length} 课 · ${cp.upcoming.length} 作业` : '同步课件',
            sub: '增量更新本地课程目录',
            attrs: `data-action="goto-campus-live-section" data-section="canvas"`,
          },
          {
            id: 'loans',
            title: '在借图书',
            val: `${cp.loans.length} 册`,
            sub: '馆藏检索与借阅管理',
            attrs: `data-action="goto-campus-live-section" data-section="library"`,
          },
          {
            id: 'courses',
            title: '本地归档课程',
            val: `${courseUnits.length} 门`,
            sub: `共 ${totalCourseFiles} 份课程文件`,
            attrs: `data-action="tab" data-tab="files"`,
          },
          {
            id: 'inbox',
            title: '00 收件箱',
            val: `${inboxCnt} 项`,
            sub: inboxCnt > 0 ? '待确认归类整理' : '收件箱已清空',
            attrs: `data-action="tab" data-tab="maintenance"`,
          },
        ];
        const builtinMap = new Map(builtinPool.map((x) => [x.id, x]));
        const cols = Math.min(4, Math.max(1, activeCards.length));

        const dragAttrs = (id: string) =>
          showTodayCardEditor ? `draggable="true" data-drag-kind="today-card" data-card-id="${esc(id)}"` : '';

        const cardItemsHtml = activeCards
          .map((cfg) => {
            if (cfg.kind === 'url' && cfg.url) {
              return `
                <button class="gb-item" ${dragAttrs(cfg.id)} data-action="open-link" data-url="${esc(cfg.url)}" data-tip="${esc(cfg.url)}">
                  <div class="gb-top">
                    <span class="gb-title">${esc(cfg.title || '快捷入口')}</span>
                    <span class="gb-arrow">${ico('arrowUpRight', 13)}</span>
                  </div>
                  <div class="gb-val" style="font-size:16.5px">${esc(cfg.title || '快捷入口')}</div>
                  <div class="gb-sub">${esc(cfg.sub || cfg.url)}</div>
                </button>
              `;
            }
            const m = builtinMap.get(cfg.id);
            if (!m) return '';
            return `
              <button class="gb-item" ${dragAttrs(cfg.id)} ${m.attrs}>
                <div class="gb-top">
                  <span class="gb-title">${m.title}</span>
                  <span class="gb-arrow">${ico('arrowUpRight', 13)}</span>
                </div>
                <div class="gb-val num">${m.val}</div>
                <div class="gb-sub">${m.sub}</div>
              </button>
            `;
          })
          .join('');

        const editorHtml = showTodayCardEditor
          ? `<div class="surface-soft stack-sm" style="padding:14px 16px">
               <div class="between">
                 <span class="muted" style="font-weight:600">当前展示顺序（可直接拖拽卡片或点箭头调整）：</span>
                 <span class="muted num">${activeCards.length} 张</span>
               </div>
               <div class="row" style="gap:6px;flex-wrap:wrap">
                 ${activeCards
                   .map((c, idx) => {
                     const label = c.kind === 'url' ? c.title || '网址' : builtinMap.get(c.id)?.title || c.id;
                     return `
                       <span class="order-chip" draggable="true" data-drag-kind="today-card" data-card-id="${esc(c.id)}">
                         <span>${esc(label)}</span>
                         <button type="button" class="order-chip-btn" data-action="move-today-card" data-card-id="${esc(c.id)}" data-dir="left" ${idx === 0 || busy ? 'disabled' : ''} data-tip="左移" aria-label="左移">${ico('arrowLeft', 11)}</button>
                         <button type="button" class="order-chip-btn" data-action="move-today-card" data-card-id="${esc(c.id)}" data-dir="right" ${idx === activeCards.length - 1 || busy ? 'disabled' : ''} data-tip="右移" aria-label="右移">${ico('arrowRight', 11)}</button>
                         ${
                           c.kind === 'url'
                             ? `<button type="button" class="order-chip-btn" data-action="remove-today-url-card" data-card-id="${esc(c.id)}" ${activeCards.length <= 1 || busy ? 'disabled' : ''} data-tip="移除此卡片" aria-label="移除">${ico('x', 11)}</button>`
                             : ''
                         }
                       </span>
                     `;
                   })
                   .join('')}
               </div>
               <div class="muted" style="font-weight:600;padding-top:4px;border-top:1px solid var(--border-hairline)">勾选内置指标卡片（可增删）：</div>
               <div class="row" style="gap:8px;flex-wrap:wrap">
                 ${builtinPool
                   .map((b) => {
                     const on = activeCards.some((c) => c.kind === 'builtin' && c.id === b.id);
                     return `<button type="button" class="route-pill ${on ? 'active' : ''}" data-action="toggle-today-card" data-card-id="${esc(b.id)}">${on ? '✓ ' : '+ '}${b.title}</button>`;
                   })
                   .join('')}
               </div>
               <div class="row" style="gap:8px;padding-top:6px;border-top:1px solid var(--border-hairline)">
                 <input class="input" id="custom-card-title" style="width:140px;height:30px" placeholder="自定义名称" value="${esc(customCardTitle)}" />
                 <input class="input" id="custom-card-url" style="flex:1;min-width:160px;height:30px" placeholder="https:// 网址链接" value="${esc(customCardUrl)}" />
                 <button type="button" class="btn btn-sm btn-primary" data-action="add-today-url-card" ${busy ? 'disabled' : ''}>添加网址卡</button>
               </div>
             </div>`
          : '';

        return `
          <section class="stack-sm">
            <div class="between" style="padding:0 2px">
              <span class="muted">核心指标与快捷卡片</span>
              <button class="text-link" data-action="toggle-today-card-editor">${showTodayCardEditor ? '完成自定义' : '自定义卡片'}</button>
            </div>
            ${editorHtml}
            <div class="glass-bar" style="--gb-cols:${cols}" data-spotlight="1" aria-label="高频功能快捷入口">
              ${cardItemsHtml}
            </div>
          </section>
        `;
      })()}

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
                          <button class="ed-row-main" data-action="jump-unit" data-unit="${esc(u.id)}" data-tip="进入「${esc(u.name)}」目录">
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
                            <button class="icon-btn" data-action="open-finder" data-path="${esc(u.id)}" data-tip="在 Finder 中打开" aria-label="在 Finder 中打开">${ico('folder', 14)}</button>
                          </div>
                        </div>
                      `,
                    )
                    .join('')
            }
          </div>
        </div>
      </section>

      ${
        pinned.length > 0
          ? `<div class="pin-strip">
               <span class="muted">置顶直达</span>
               ${pinned
                 .map(
                   (item) => `
                     <button class="pin-chip" data-action="open-link" data-url="${esc(item.openUrl || item.url)}" data-tip="${esc(item.description || item.url)}">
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

function renderLinkCard(item: LinkItem): string {
  const targetUrl = item.openUrl || item.url;
  return `
    <div class="link-card">
      <div class="between" style="align-items:flex-start;gap:8px;flex-wrap:nowrap">
        <button class="link-main" data-action="open-link" data-url="${esc(targetUrl)}" data-tip="${esc(item.url)}">
          <div class="link-title">
            <span>${esc(item.name)}</span>
            ${item.intranet ? `<span class="badge" data-tip="此站点通常需连接校园网或同济校外 VPN">内网/VPN</span>` : ''}
            ${item.thirdParty ? `<span class="badge amber">第三方</span>` : ''}
          </div>
          <div class="link-desc">${esc(item.description || item.url)}</div>
        </button>
        <div class="link-actions">
          <button class="icon-btn ${item.pinned ? 'pinned' : ''}" data-action="pin-bookmark" data-url="${esc(item.url)}" data-tip="${item.pinned ? '取消置顶' : '置顶到常用快捷栏'}" aria-label="${item.pinned ? '取消置顶' : '置顶'}">
            ${item.pinned ? ico('starFilled', 14) : ico('star', 14)}
          </button>
          <button class="icon-btn" data-action="edit-bookmark" data-id="${esc(item.id)}" data-url="${esc(item.url)}" data-name="${esc(item.name)}" data-desc="${esc(item.description)}" data-group="${esc(item.groupTitle || '')}" data-pinned="${item.pinned ? 'true' : 'false'}" data-tip="编辑此网址" aria-label="编辑此网址">
            ${ico('edit', 14)}
          </button>
          <button class="icon-btn" data-action="ask-remove-bookmark" data-url="${esc(item.url)}" data-id="${esc(item.id)}" data-name="${esc(item.name)}" data-tip="删除此网址" aria-label="删除此网址">
            ${ico('x', 14)}
          </button>
        </div>
      </div>
    </div>
  `;
}

interface LiveToolMeta {
  section: LiveSection;
  focus?: 'seats' | 'card';
  label: string;
  webUrl: string;
}

function getLiveToolMeta(url: string): LiveToolMeta | null {
  const u = (url || '').toLowerCase();
  if (/canvas\.tongji\.edu\.cn/.test(u)) return { section: 'canvas', label: '同步课件', webUrl: 'https://canvas.tongji.edu.cn' };
  if (/^https?:\/\/1\.tongji\.edu\.cn/.test(u)) return { section: 'timetable', label: '课表/公告', webUrl: 'https://1.tongji.edu.cn' };
  if (/lib\.tongji\.edu\.cn/.test(u)) return { section: 'library', label: '馆藏检索', webUrl: 'https://www.lib.tongji.edu.cn' };
  if (/space\.tongji\.edu\.cn/.test(u)) return { section: 'life', focus: 'seats', label: '查空位', webUrl: 'https://space.tongji.edu.cn/h5/#/home' };
  if (/yikatong\.tongji\.edu\.cn/.test(u)) return { section: 'life', focus: 'card', label: '查余额', webUrl: 'https://yikatong.tongji.edu.cn/' };
  return null;
}

function renderSiteGlyph(item: LinkItem): string {
  if (item.favicon) {
    return `<img class="chrome-fav-img" src="${esc(item.favicon)}" alt="" />`;
  }
  const u = (item.url || '').toLowerCase();
  if (/canvas\.tongji\.edu\.cn/.test(u)) {
    return `<svg viewBox="0 0 24 24" width="22" height="22" fill="#e13f2b" aria-hidden="true"><circle cx="12" cy="4.2" r="2.1"/><circle cx="12" cy="19.8" r="2.1"/><circle cx="4.2" cy="12" r="2.1"/><circle cx="19.8" cy="12" r="2.1"/><circle cx="6.5" cy="6.5" r="1.8"/><circle cx="17.5" cy="6.5" r="1.8"/><circle cx="6.5" cy="17.5" r="1.8"/><circle cx="17.5" cy="17.5" r="1.8"/></svg>`;
  }
  if (/tongji\.edu\.cn/.test(u) && /1\.tongji|iam\.tongji|myportal\.tongji/.test(u)) {
    return tongjiEmblemSvg(24);
  }
  if (/lib\.tongji|cnki|wanfang|scholar|webofscience/.test(u)) {
    return `<span style="color:var(--accent)">${ico('book', 20)}</span>`;
  }
  if (/yikatong|paycwc/.test(u)) {
    return `<span style="color:var(--amber)">${ico('creditCard', 20)}</span>`;
  }
  const ch = (item.name || '?').trim().slice(0, 2);
  const color = item.thirdParty ? 'var(--amber)' : 'var(--accent)';
  return `<span style="font-size:${ch.length > 1 ? '12.5px' : '15px'};font-weight:600;color:${color}">${esc(ch)}</span>`;
}

function renderChromeShortcutTile(
  item: LinkItem,
  orderCtx?: { scope: 'pinned' | 'group'; groupTitle?: string; idx: number; total: number },
): string {
  const targetUrl = item.openUrl || item.url;
  const live = getLiveToolMeta(item.url);
  const mainAction = live
    ? `data-action="goto-live-sec" data-section="${live.section}"${live.focus ? ` data-focus="${live.focus}"` : ''}`
    : `data-action="open-link" data-url="${esc(targetUrl)}"`;
  const tip = (item.description || '').trim() || item.name;
  const dragAttrs = orderCtx
    ? `draggable="true" data-drag-kind="campus-tile" data-drag-scope="${orderCtx.scope}" data-drag-group="${esc(orderCtx.groupTitle || '')}" data-drag-url="${esc(item.url)}"`
    : '';
  const moveButtons =
    orderCtx && orderCtx.total > 1
      ? `<button class="icon-btn chrome-manage-only" data-action="move-campus-tile" data-scope="${orderCtx.scope}" data-group="${esc(orderCtx.groupTitle || '')}" data-url="${esc(item.url)}" data-dir="left" ${orderCtx.idx === 0 ? 'disabled' : ''} data-tip="左移" aria-label="左移">${ico('arrowLeft', 11)}</button>
         <button class="icon-btn chrome-manage-only" data-action="move-campus-tile" data-scope="${orderCtx.scope}" data-group="${esc(orderCtx.groupTitle || '')}" data-url="${esc(item.url)}" data-dir="right" ${orderCtx.idx === orderCtx.total - 1 ? 'disabled' : ''} data-tip="右移" aria-label="右移">${ico('arrowRight', 11)}</button>`
      : '';

  return `
    <div class="chrome-tile" ${dragAttrs}>
      <div class="chrome-acts">
        ${moveButtons}
        ${
          live
            ? `<button class="icon-btn" data-action="open-link" data-url="${esc(targetUrl)}" data-tip="打开原网页" aria-label="打开原网页">${ico('arrowUpRight', 12)}</button>`
            : ''
        }
        <button class="icon-btn ${item.pinned ? 'pinned' : ''}" data-action="pin-bookmark" data-url="${esc(item.url)}" data-tip="${item.pinned ? '取消置顶' : '置顶到常用'}" aria-label="${item.pinned ? '取消置顶' : '置顶'}">
          ${item.pinned ? ico('starFilled', 12) : ico('star', 12)}
        </button>
        <button class="icon-btn chrome-manage-only" data-action="edit-bookmark" data-id="${esc(item.id)}" data-url="${esc(item.url)}" data-name="${esc(item.name)}" data-desc="${esc(item.description)}" data-group="${esc(item.groupTitle || '')}" data-pinned="${item.pinned ? 'true' : 'false'}" data-tip="编辑此网址" aria-label="编辑此网址">
          ${ico('edit', 12)}
        </button>
        <button class="icon-btn chrome-manage-only" data-action="ask-remove-bookmark" data-url="${esc(item.url)}" data-id="${esc(item.id)}" data-name="${esc(item.name)}" data-tip="删除此网址" aria-label="删除此网址">
          ${ico('x', 12)}
        </button>
      </div>
      <button class="chrome-tile-main" ${mainAction} data-tip="${esc(tip)}" data-tip-placement="bottom">
        <div class="chrome-icon-wrap">
          <div class="chrome-circle">${renderSiteGlyph(item)}</div>
          ${live ? `<span class="chrome-live-dot" aria-hidden="true"></span>` : ''}
        </div>
        <span class="chrome-name">${esc(item.name)}</span>
        ${live ? `<span class="chrome-live-tag">${live.label}</span>` : ''}
      </button>
    </div>
  `;
}

function renderCampusLinksSubView(cp: CampusState): string {
  const lv = cp.links;
  const q = linkSearch.trim().toLowerCase();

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
            : `<div class="chrome-grid" style="padding-top:6px">
                 ${matched.map((it) => renderChromeShortcutTile(it)).join('')}
               </div>`
        }
      </section>
    `;
  }

  const pinnedItems = lv.pinned || [];
  const pinnedUrls = new Set(pinnedItems.map((it) => it.url));

  return `
    <div class="stack-lg ${manageLinksMode ? 'dir-managing' : ''}">
      <section class="stack-sm">
        <div class="ed-head">
          <div class="row" style="gap:10px">
            <h2 class="ed-h2">置顶常用</h2>
            <span class="muted num">${pinnedItems.length} 项 · 下方分类不重复显示</span>
          </div>
          <span class="muted">带蓝点图标可直接进入实时查询</span>
        </div>
        ${
          pinnedItems.length > 0
            ? `<div class="chrome-grid">
                 ${pinnedItems.map((it, i) => renderChromeShortcutTile(it, { scope: 'pinned', idx: i, total: pinnedItems.length })).join('')}
               </div>`
            : `<div class="surface-soft muted" style="padding:14px 16px">暂未置顶网址，悬停下方任意图标点击星标即可置顶到此处</div>`
        }
      </section>

      <section class="stack-lg" aria-label="全部分类网站索引">
        ${lv.categories
          .map((cat, idx) => {
            const unpinned = cat.items.filter((it) => !pinnedUrls.has(it.url));
            if (unpinned.length === 0 && !cat.id.startsWith('cat_')) return '';
            return `
              <div class="reveal-pending" id="dir-cat-${esc(cat.id)}" data-dir-cat="${esc(cat.id)}" data-reveal-key="dir-${esc(cat.id)}" style="--reveal-delay:${Math.min(idx * 35, 175)}ms">
                <div class="dir-head">
                  <span>${esc(cat.title)} <span class="muted num" style="font-weight:400">· ${unpinned.length}</span></span>
                  ${cat.thirdParty ? `<span style="color:var(--amber);font-size:12.5px;font-weight:500">第三方站点 · 勿输统一密码</span>` : ''}
                </div>
                ${
                  unpinned.length > 0
                    ? `<div class="chrome-grid">${unpinned.map((it, i) => renderChromeShortcutTile(it, { scope: 'group', groupTitle: cat.title, idx: i, total: unpinned.length })).join('')}</div>`
                    : `<div class="muted" style="padding:10px 0">暂无未置顶网址，可在添加或编辑网址时归入此分类</div>`
                }
              </div>
            `;
          })
          .join('')}
      </section>

      <div class="muted" style="text-align:center;padding-top:4px">
        共收录 <span class="num">${lv.totalCount}</span> 个分类网址 · 可直接拖拽图标调整顺序，点击右上角「${manageLinksMode ? '完成管理' : '管理'}」可编辑、排序与删除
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
                   .map((c) => {
                     const linkedList = c.linkedUnits?.length ? c.linkedUnits : c.linkedUnit ? [c.linkedUnit] : [];
                     return `
                       <div class="ed-row">
                         <div class="ed-left">
                           <span class="ed-dot ${linkedList.length > 0 ? 'green' : 'muted'}"></span>
                           <div style="min-width:0;flex:1">
                             <div class="row" style="gap:6px;flex-wrap:wrap">
                               <span class="ed-title">${esc(c.name)}</span>
                               ${
                                 linkedList.length > 0
                                   ? linkedList
                                       .map(
                                         (rel) =>
                                           `<button class="badge green" style="border:none;cursor:pointer" data-action="jump-unit" data-unit="${esc(rel)}" data-tip="点击打开「${esc(rel)}」">${esc(rel.replace(/^10 课程 Courses\//, ''))}</button>`,
                                       )
                                       .join('')
                                   : `<span class="badge">未关联本地目录</span>`
                               }
                             </div>
                             <div class="ed-sub">${esc(c.teachers?.join('、') || '教师未列')}${c.term ? ` · ${esc(c.term)}` : ''}</div>
                           </div>
                         </div>
                         <div class="row" style="flex-shrink:0">
                           <button class="btn btn-sm" data-action="open-canvas-links" data-course-id="${c.id}" data-course-name="${esc(c.name)}" ${busy ? 'disabled' : ''}>
                             关联目录
                           </button>
                           <button class="btn btn-sm" data-action="open-canvas-sync" data-course-id="${c.id}" data-course-name="${esc(c.name)}" data-download="false" data-stay="campus" ${busy ? 'disabled' : ''}>
                             同步作业说明
                           </button>
                           <button class="btn btn-sm btn-primary" data-action="open-canvas-sync" data-course-id="${c.id}" data-course-name="${esc(c.name)}" data-download="true" data-stay="files" ${busy ? 'disabled' : ''}>
                             ${ico('download', 13)}
                             <span>同步作业与新课件</span>
                           </button>
                         </div>
                       </div>
                     `;
                   })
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
            <span class="muted num">${filteredLessons.length} 节</span>
          </div>
          <div class="row" style="gap:4px;margin:4px 0 6px">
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
          ${renderDropdownTrigger('lib-field', ({ keyword: '关键词', title: '题名', author: '作者', isbn: 'ISBN' } as Record<string, string>)[libField] || '关键词')}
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
            ${renderDropdownTrigger('seat-campus', `${seatCampus}校区`)}
            <input class="input" id="seat-floor" style="width:108px" placeholder="楼层（可选）" value="${esc(seatFloor)}" />
            ${renderDropdownTrigger('seat-cat', ({ normal: '普通座位', research: '研学室', all: '全部类型' } as Record<string, string>)[seatCategory] || '普通座位')}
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
  const isLive = campusSubView === 'live';

  const liveWebUrls: Record<LiveSection, { title: string; url: string }> = {
    canvas: { title: 'Canvas 课程同步', url: 'https://canvas.tongji.edu.cn' },
    timetable: { title: '1系统 · 课表与公告', url: 'https://1.tongji.edu.cn' },
    library: { title: '图书馆 · 馆藏与借阅', url: 'https://www.lib.tongji.edu.cn' },
    life:
      activeLifeFocus === 'card'
        ? { title: '一卡通与空间座位', url: 'https://yikatong.tongji.edu.cn/' }
        : { title: '空间座位与一卡通', url: 'https://space.tongji.edu.cn/h5/#/home' },
  };
  const curLive = liveWebUrls[activeLiveSection] || liveWebUrls.canvas;

  return `
    <div class="stack-lg">
      <div class="portal-top">
        ${
          isLive
            ? `<div class="row" style="gap:10px">
                 <button class="text-link" data-action="campus-subview" data-sub="links">← 返回校园 (<span class="num">${lv.totalCount}</span>)</button>
                 <span class="muted">·</span>
                 <span style="font-size:14px;font-weight:600;color:var(--text-primary)">${curLive.title}</span>
               </div>
               <button class="text-link" data-action="open-link" data-url="${curLive.url}">
                 <span>打开原网页</span>
                 ${ico('arrowUpRight', 13)}
               </button>`
            : `<div class="row" style="gap:8px;flex:1;min-width:180px">
                 <input class="search-pill" id="campus-search" placeholder="快速过滤 ${lv.totalCount} 个校园网址…" value="${esc(linkSearch)}" />
                 ${linkSearch ? `<button class="text-link" data-action="clear-link-search">清空</button>` : ''}
               </div>
               <div class="row" style="gap:12px">
                 <button class="text-link" data-action="open-cat-manager">管理分类</button>
                 <button class="text-link" data-action="toggle-manage-links">${manageLinksMode ? '完成' : '管理'}</button>
                 <button class="pill-btn primary" data-action="toggle-bm-form">
                   ${ico('plus', 13)}
                   <span>添加网址</span>
                 </button>
               </div>`
        }
      </div>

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

  const unitQ = filesUnitSearch.trim().toLowerCase();
  const filteredUnits = unitQ
    ? state.units.filter((u) => u.name.toLowerCase().includes(unitQ) || u.group.toLowerCase().includes(unitQ) || u.id.toLowerCase().includes(unitQ))
    : state.units;

  let sidebarHtml = `
    <div class="between" style="margin-bottom:8px">
      <span style="font-size:13px;font-weight:600;color:var(--text-muted)">目录导航</span>
      <button class="text-link" data-action="toggle-new">
        ${ico('plus', 13)}
        <span>新建</span>
      </button>
    </div>
    <div class="files-search-wrap">
      <input class="files-search-input" id="files-unit-search" placeholder="搜索课程 / 竞赛 / 科研…" value="${esc(filesUnitSearch)}" />
      ${filesUnitSearch ? `<button class="files-search-clear" type="button" data-action="clear-files-search" aria-label="清空搜索">${ico('x', 12)}</button>` : ''}
    </div>
  `;

  sidebarHtml += `<div class="unit-list" data-scroll-key="files-unit-list">`;
  let renderedGroupCount = 0;
  for (const g of groups) {
    const items = filteredUnits.filter((u) => u.group === g);
    if (!items.length) continue;
    renderedGroupCount += 1;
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
  if (renderedGroupCount === 0) {
    sidebarHtml += `<div class="muted" style="padding:14px 6px;text-align:center">未找到匹配「${esc(filesUnitSearch)}」的目录</div>`;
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
    const matchedCanvas = (state.campus?.courses || []).find(
      (c) => c.linkedUnit === d.id || (c.linkedUnits || []).includes(d.id),
    );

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
          ? `<div class="surface-soft between" style="padding:12px 16px">
               <div class="row" style="gap:10px;min-width:0">
                 <span class="badge green">已读取</span>
                 <span style="font-size:13.5px;font-weight:500">HANDOFF.md 历史进度记录</span>
               </div>
               <button class="btn btn-sm" type="button" data-action="open-handoff-drawer">
                 ${ico('eye', 13)}
                 <span>抽屉查看全文</span>
               </button>
             </div>`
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
  const nbList = state.nbPrompts || [];
  return `
    <div class="layout">
      <div class="side-rail">
        <div class="between" style="margin:4px 0 4px">
          <div class="group-title" style="margin:0">AI Studio 角色模板</div>
          <button class="text-link" data-action="open-ai-prompt-editor" style="font-size:12px">
            ${ico('plus', 12)}
            <span>新建</span>
          </button>
        </div>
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
                   <div style="min-width:0;flex:1">
                     <h2 class="ed-h2">${esc(active.title)}</h2>
                     ${active.scope ? `<div class="muted">${esc(active.scope)}</div>` : ''}
                     ${active.setting ? `<div class="muted">推荐设置：${esc(active.setting)}</div>` : ''}
                   </div>
                   <div class="row" style="gap:8px;flex-shrink:0">
                     <button class="btn btn-sm" data-action="open-ai-prompt-editor" data-prompt="${esc(active.id)}">
                       ${ico('edit', 13)}
                       <span>编辑</span>
                     </button>
                     <button class="btn btn-sm" style="color:var(--red)" data-action="ask-delete-prompt" data-kind="ai" data-id="${esc(active.id)}" data-title="${esc(active.title)}">
                       ${ico('trash', 13)}
                       <span>删除</span>
                     </button>
                     <button class="btn btn-sm btn-primary" data-action="copy-ai-prompt" data-prompt="${esc(active.id)}">
                       ${ico('copy', 13)}
                       <span>一键复制模板</span>
                     </button>
                   </div>
                 </div>
                 <pre class="pre" data-scroll-key="prompt-${esc(active.id)}">${esc(active.prompt)}</pre>
               </section>`
            : `<div class="muted">暂无 AI Studio 角色模板，点击左侧「+ 新建」可添加自定义模板</div>`
        }
        <section class="ed-section">
          <div class="ed-head">
            <h2 class="ed-h2">NotebookLM 常用提问模板</h2>
            <button class="text-link" data-action="open-nb-prompt-editor">
              ${ico('plus', 13)}
              <span>新建提问</span>
            </button>
          </div>
          ${
            nbList.length === 0
              ? `<div class="muted" style="padding:10px 0">暂无提问模板，点击右上角「+ 新建提问」添加</div>`
              : nbList
                  .map(
                    (np) => `
                    <div class="ed-row">
                      <div style="min-width:0;flex:1">
                        <div class="ed-title" style="font-size:13.5px">${esc(np.title)}</div>
                        <div class="ed-sub">${esc(np.text)}</div>
                      </div>
                      <div class="row" style="gap:6px;flex-shrink:0">
                        <button class="icon-btn" data-action="open-nb-prompt-editor" data-id="${esc(np.id)}" data-tip="编辑提问" aria-label="编辑提问">${ico('edit', 13)}</button>
                        <button class="icon-btn" data-action="ask-delete-prompt" data-kind="nb" data-id="${esc(np.id)}" data-title="${esc(np.title)}" data-tip="删除提问" aria-label="删除提问">${ico('trash', 13)}</button>
                        <button class="btn btn-sm" data-action="copy-nb-prompt" data-id="${esc(np.id)}">${ico('copy', 13)}<span>复制</span></button>
                      </div>
                    </div>
                  `,
                  )
                  .join('')
          }
        </section>
      </div>
    </div>
  `;
}

function renderFocusedWorkflow(wf: WorkflowDef): string {
  const cfg = state.wfConfigs?.[wf.id];
  const matchedPrompts = cfg
    ? cfg.aiIds.map((id) => state.prompts.find((p) => p.id === id)).filter((x): x is PromptItem => !!x)
    : state.prompts.filter((p) => wf.promptKeys.some((k) => p.id.startsWith(k) || p.title.includes(k)));
  const nbList = state.nbPrompts || [];
  const matchedNb = cfg
    ? cfg.nbIds.map((id) => nbList.find((n) => n.id === id)).filter((x): x is NbPromptItem => !!x)
    : nbList.filter((np) => wf.nbIds.includes(np.id));
  const quickItems = cfg?.quickItems || [];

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
                <div class="reveal-pending" data-reveal-key="wf-${wf.id}-step-${idx}" style="--reveal-delay:${idx * 55}ms">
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
          <div class="row" style="gap:10px">
            <h2 class="ed-h2">配套提示词与快捷入口</h2>
            <span class="muted">点击直接复制或打开对应平台</span>
          </div>
          <button class="text-link" data-action="open-wf-add" data-wf="${esc(wf.id)}">
            ${ico('plus', 13)}
            <span>添加入口</span>
          </button>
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
                  <div class="row" style="flex-shrink:0;gap:12px">
                    <button class="text-link" style="color:var(--text-secondary)" data-action="open-prompt-drawer" data-prompt="${esc(p.id)}">查看全文</button>
                    <button class="text-link" data-action="copy-ai-prompt" data-prompt="${esc(p.id)}">${ico('copy', 13)}<span>复制模板</span></button>
                    <button class="icon-btn" data-action="wf-remove-item" data-wf="${esc(wf.id)}" data-item-type="ai" data-id="${esc(p.id)}" data-tip="从当前工作流移除" aria-label="移除">${ico('x', 13)}</button>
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
                  <div class="row" style="flex-shrink:0;gap:10px">
                    <button class="text-link" data-action="copy-nb-prompt" data-id="${esc(np.id)}">${ico('copy', 13)}<span>复制提问</span></button>
                    <button class="icon-btn" data-action="wf-remove-item" data-wf="${esc(wf.id)}" data-item-type="nb" data-id="${esc(np.id)}" data-tip="从当前工作流移除" aria-label="移除">${ico('x', 13)}</button>
                  </div>
                </div>
              `,
            )
            .join('')}
          ${quickItems
            .map((qi) =>
              qi.kind === 'link'
                ? `<div class="ed-row">
                     <div style="min-width:0;flex:1">
                       <div class="ed-title">${esc(qi.title)}</div>
                       <div class="ed-sub">${esc(qi.desc || qi.url || '')}</div>
                     </div>
                     <div class="row" style="flex-shrink:0;gap:10px">
                       <button class="text-link" data-action="open-link" data-url="${esc(qi.url || '')}"><span>打开</span>${ico('arrowUpRight', 13)}</button>
                       <button class="icon-btn" data-action="wf-remove-item" data-wf="${esc(wf.id)}" data-item-type="quick" data-id="${esc(qi.id)}" data-tip="移除" aria-label="移除">${ico('x', 13)}</button>
                     </div>
                   </div>`
                : `<div class="ed-row">
                     <div style="min-width:0;flex:1">
                       <div class="ed-title">${esc(qi.title)}</div>
                       <div class="ed-sub">${esc(qi.desc || qi.text || '')}</div>
                     </div>
                     <div class="row" style="flex-shrink:0;gap:10px">
                       <button class="text-link" data-action="copy-wf-quick" data-wf="${esc(wf.id)}" data-id="${esc(qi.id)}">${ico('copy', 13)}<span>复制</span></button>
                       <button class="icon-btn" data-action="wf-remove-item" data-wf="${esc(wf.id)}" data-item-type="quick" data-id="${esc(qi.id)}" data-tip="移除" aria-label="移除">${ico('x', 13)}</button>
                     </div>
                   </div>`,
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
          ${
            matchedPrompts.length === 0 && matchedNb.length === 0 && quickItems.length === 0 && wf.id !== 'wf-04'
              ? `<div class="muted" style="padding:12px 0">当前工作流暂无配套条目，点击右上角「+ 添加入口」可关联模板或新建快捷提示词</div>`
              : ''
          }
        </div>
      </section>
    </div>
  `;
}

function renderWorkflowsTab(): string {
  const totalTemplates = state.prompts.length + (state.nbPrompts?.length || 0);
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
            <button class="text-danger" data-action="ask-logout" ${busy ? 'disabled' : ''}>清除</button>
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
                           <button class="text-link" data-action="ask-clean" data-path="${esc(item.rel)}" data-count="${item.count}" data-mb="${item.mb}" ${busy ? 'disabled' : ''}>清空</button>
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
  const inMainRoot = !!(activeEl && root.contains(activeEl));
  const selStart = inMainRoot && activeEl && 'selectionStart' in activeEl ? activeEl.selectionStart : null;
  const selEnd = inMainRoot && activeEl && 'selectionEnd' in activeEl ? activeEl.selectionEnd : null;

  const winX = window.scrollX;
  const winY = window.scrollY;
  saveScrollPositions();

  if (loading) {
    root.innerHTML = `<div class="shell"><div class="view-stage muted" style="padding-top:48px;text-align:center">正在加载学习工作台</div></div>`;
    renderToastRoot();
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
          <div class="nav-dd-wrap" id="nav-quick-wrap">
            <button class="nav-action" type="button" data-action="toggle-quick-dd" data-dd-trigger="quick-nav" aria-haspopup="listbox" aria-expanded="${activeDropdown?.id === 'quick-nav' ? 'true' : 'false'}">
              ${ico('compass', 13)}
              <span>直达</span>
              ${ico('chevronDown', 12)}
            </button>
          </div>
          <button class="nav-action" data-action="campus-login" data-service="core" ${busy || loginRunning ? 'disabled' : ''}>
            <span class="dot ${authed ? 'green' : 'amber'}"></span>
            <span>${loginRunning ? '等待扫码' : '统一认证'}</span>
          </button>
          <button class="nav-action" data-action="${refreshAction}" ${busy || loginRunning ? 'disabled' : ''} data-tip="刷新工作台数据">
            <span>刷新</span>
          </button>
        </div>
      </header>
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
  syncScrollReveal();
  renderToastRoot();
  if (activeOverlay && !overlayRoot.contains(document.activeElement)) {
    renderOverlay(false);
  }

  if (inMainRoot && activeId) {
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

function handleInputEvent(ev: Event) {
  const el = ev.target as HTMLElement;
  if (el.id === 'new-name') newName = (el as HTMLInputElement).value;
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
  else if (el.id === 'lib-query') libQuery = (el as HTMLInputElement).value;
  else if (el.id === 'seat-floor') seatFloor = (el as HTMLInputElement).value;
  else if (el.id === 'new-cat-title') newCatTitle = (el as HTMLInputElement).value;
  else if (el.id === 'cat-edit-input') catEditTitle = (el as HTMLInputElement).value;
  else if (el.id === 'sync-new-folder') syncNewFolderName = (el as HTMLInputElement).value;
  else if (el.id === 'ai-edit-title') aiEditTitle = (el as HTMLInputElement).value;
  else if (el.id === 'ai-edit-scope') aiEditScope = (el as HTMLInputElement).value;
  else if (el.id === 'ai-edit-setting') aiEditSetting = (el as HTMLInputElement).value;
  else if (el.id === 'ai-edit-prompt') aiEditPrompt = (el as HTMLTextAreaElement).value;
  else if (el.id === 'nb-edit-title') nbEditTitle = (el as HTMLInputElement).value;
  else if (el.id === 'nb-edit-text') nbEditText = (el as HTMLTextAreaElement).value;
  else if (el.id === 'wf-add-title') wfAddTitle = (el as HTMLInputElement).value;
  else if (el.id === 'wf-add-desc') wfAddDesc = (el as HTMLInputElement).value;
  else if (el.id === 'wf-add-text') wfAddText = (el as HTMLTextAreaElement).value;
  else if (el.id === 'wf-add-url') wfAddUrl = (el as HTMLInputElement).value;
  else if (el.id === 'custom-card-title') customCardTitle = (el as HTMLInputElement).value;
  else if (el.id === 'custom-card-url') customCardUrl = (el as HTMLInputElement).value;
  else if (el.id === 'files-unit-search') {
    filesUnitSearch = (el as HTMLInputElement).value;
    render();
  }
}

root.addEventListener('input', handleInputEvent);
overlayRoot.addEventListener('input', handleInputEvent);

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

overlayRoot.addEventListener('keydown', (ev) => {
  const el = ev.target as HTMLElement;
  if (ev.key === 'Enter' && el.id === 'new-name' && !busy) {
    ev.preventDefault();
    const submitBtn = overlayRoot.querySelector<HTMLElement>('[data-action="create-unit"]');
    if (submitBtn) void handleAction(submitBtn);
  }
});

function handleChangeEvent(ev: Event) {
  const el = ev.target as HTMLInputElement;
  if (el.id === 'bm-pin') {
    bmPin = el.checked;
    return;
  }
  if (el.id === 'sync-download-files') {
    syncModalDownload = el.checked;
    renderOverlay(false);
    return;
  }
  const syncUnit = el.dataset?.syncUnit;
  if (syncUnit) {
    if (el.checked) syncSelectedUnits.add(syncUnit);
    else syncSelectedUnits.delete(syncUnit);
    if (syncPreview) applySmartSyncRoutes();
    renderOverlay(false);
    return;
  }
  const src = el.dataset?.inboxSrc;
  if (src) {
    if (el.checked) selectedInboxSrcs.add(src);
    else selectedInboxSrcs.delete(src);
    render();
  }
}

root.addEventListener('change', handleChangeEvent);
overlayRoot.addEventListener('change', handleChangeEvent);

function getActiveSyncTargets(): string[] {
  const rels = Array.from(syncSelectedUnits);
  if (syncNewFolderName.trim()) {
    const nf = `10 课程 Courses/${syncNewFolderName.trim()}`;
    if (!rels.includes(nf)) rels.push(nf);
  }
  return rels;
}

function smartMatchFoldersForItem(name: string, targetRels: string[]): string[] {
  if (targetRels.length <= 1) return [...targetRels];
  const lower = (name || '').toLowerCase();
  const matched: string[] = [];
  for (const rel of targetRels) {
    const short = rel.replace(/^10 课程 Courses\//, '').toLowerCase();
    if (
      (short && lower.includes(short)) ||
      (short === '力学' && /力学|刚体|质点|运动学|牛顿|动量|角动量|振动|波动/.test(lower)) ||
      (short === '热学' && /热学|热力学|气体|分子|熵|卡诺|理想气体|温度/.test(lower))
    ) {
      matched.push(rel);
    }
  }
  return matched.length > 0 ? matched : [...targetRels];
}

function applySmartSyncRoutes() {
  if (!syncPreview) return;
  const targets = getActiveSyncTargets();
  const nextFiles: Record<string, string[]> = {};
  for (const f of syncPreview.newFiles) {
    nextFiles[f.id] = smartMatchFoldersForItem(`${f.name} ${f.moduleName || ''}`, targets).filter(
      (r) => !f.existingIn.includes(r),
    );
  }
  const nextAsgs: Record<string, string[]> = {};
  for (const a of syncPreview.newAssignments) {
    nextAsgs[a.id] = smartMatchFoldersForItem(a.title, targets).filter((r) => !a.existingIn.includes(r));
  }
  syncFileRoutes = nextFiles;
  syncAsgRoutes = nextAsgs;
}

async function loadCanvasSyncPreview(courseId: string, targetRels: string[]) {
  syncPreviewLoading = true;
  syncPreview = null;
  syncFileRoutes = {};
  syncAsgRoutes = {};
  renderOverlay(false);
  try {
    const res = await app.callServerTool(
      { name: 'app_canvas_preview_sync', arguments: { courseId, targetUnitRels: targetRels } },
      { timeout: 45000 },
    );
    const sc = (res as any)?.structuredContent;
    if (sc?.preview && activeOverlay?.type === 'modal-canvas-sync' && syncModalCourseId === courseId) {
      syncPreview = sc.preview as CanvasSyncPreview;
      applySmartSyncRoutes();
    }
  } catch {
    // fallback silently to standard sync without preview
  } finally {
    syncPreviewLoading = false;
    if (activeOverlay?.type === 'modal-canvas-sync' && syncModalCourseId === courseId) {
      renderOverlay(false);
    }
  }
}

async function handleAction(btn: HTMLElement) {
  const action = btn.dataset.action;
  if (!action) return;

  if (action === 'close-overlay') {
    closeOverlay();
  } else if (action === 'dismiss-toast') {
    dismissToast();
  } else if (action === 'toggle-quick-dd') {
    if (activeDropdown?.id === 'quick-nav') {
      closeDropdown();
    } else {
      openQuickNavDropdown(btn, false);
    }
  } else if (action === 'scroll-dir-cat') {
    const catId = btn.dataset.catId || '';
    const target = catId ? document.getElementById(`dir-cat-${catId}`) : null;
    if (target) {
      activeAnchorCat = catId;
      for (const pill of root.querySelectorAll<HTMLElement>('.anchor-pill[data-cat-id]')) {
        pill.classList.toggle('active', pill.dataset.catId === catId);
      }
      const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - 96);
      window.scrollTo({ top, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    }
  } else if (action === 'tab') {
    const nextTab = (btn.dataset.tab as Tab) || 'today';
    const nextIdx = TAB_ORDER[nextTab] ?? 0;
    if (nextTab !== state.tab) {
      pendingViewAnim = nextIdx > lastTabIndex ? 'view-enter-right' : 'view-enter-left';
      lastTabIndex = nextIdx;
    }
    state.tab = nextTab;
    closeOverlay(true);
    closeDropdown(true);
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
    const lv = state.campus?.links || EMPTY_CAMPUS.links;
    bmEditId = '';
    bmOldUrl = '';
    bmName = '';
    bmUrl = '';
    bmDesc = '';
    bmGroup = lv.allCategories?.[0]?.title || lv.categories?.[0]?.title || '校园服务';
    bmPin = true;
    openOverlay({ type: 'drawer-bookmark' });
  } else if (action === 'edit-bookmark') {
    const lv = state.campus?.links || EMPTY_CAMPUS.links;
    bmEditId = btn.dataset.id || '';
    bmOldUrl = btn.dataset.url || '';
    bmName = btn.dataset.name || '';
    bmUrl = btn.dataset.url || '';
    bmDesc = btn.dataset.desc || '';
    bmGroup = btn.dataset.group || lv.allCategories?.[0]?.title || lv.categories?.[0]?.title || '校园服务';
    bmPin = btn.dataset.pinned === 'true';
    openOverlay({ type: 'drawer-bookmark' });
  } else if (action === 'add-bookmark') {
    if (!bmName.trim() || !bmUrl.trim()) {
      showToast('请填写网址名称和 http(s):// 链接', true);
      return;
    }
    if (!/^https?:\/\/.+/i.test(bmUrl.trim())) {
      showToast('链接需以 http:// 或 https:// 开头', true);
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
      closeOverlay();
      render();
      showToast(res.message || '已添加书签');
    }
  } else if (action === 'save-bookmark-edit') {
    if (!bmName.trim() || !bmUrl.trim()) {
      showToast('请填写网址名称和 http(s):// 链接', true);
      return;
    }
    if (!/^https?:\/\/.+/i.test(bmUrl.trim())) {
      showToast('链接需以 http:// 或 https:// 开头', true);
      return;
    }
    const res = await callTool('app_bookmark_update', {
      id: bmEditId,
      url: bmOldUrl,
      newUrl: bmUrl.trim(),
      name: bmName.trim(),
      description: bmDesc.trim(),
      group: bmGroup,
      pin: bmPin,
    });
    if (res?.links) {
      state.campus.links = res.links;
      bmEditId = '';
      bmOldUrl = '';
      closeOverlay();
      render();
      showToast(res.message || '已更新网址');
    }
  } else if (action === 'open-cat-manager') {
    newCatTitle = '';
    catEditId = '';
    catEditTitle = '';
    openOverlay({ type: 'drawer-manage-categories' });
  } else if (action === 'add-cat') {
    if (!newCatTitle.trim()) {
      showToast('请先输入分类名称', true);
      return;
    }
    const res = await callTool('app_bookmark_category_manage', { action: 'add', title: newCatTitle.trim() });
    if (res?.links) {
      state.campus.links = res.links;
      newCatTitle = '';
      render();
      renderOverlay(false);
      showToast(res.message || '已添加分类');
    }
  } else if (action === 'start-cat-rename') {
    catEditId = btn.dataset.catId || '';
    catEditTitle = btn.dataset.title || '';
    renderOverlay(true);
  } else if (action === 'cancel-cat-rename') {
    catEditId = '';
    catEditTitle = '';
    renderOverlay(false);
  } else if (action === 'save-cat-rename') {
    const cid = btn.dataset.catId || catEditId;
    if (!catEditTitle.trim()) {
      showToast('分类名称不能为空', true);
      return;
    }
    const res = await callTool('app_bookmark_category_manage', {
      action: 'rename',
      categoryId: cid,
      newTitle: catEditTitle.trim(),
    });
    if (res?.links) {
      state.campus.links = res.links;
      catEditId = '';
      catEditTitle = '';
      render();
      renderOverlay(false);
      showToast(res.message || '已重命名分类');
    }
  } else if (action === 'move-cat') {
    const cid = btn.dataset.catId || '';
    const direction = btn.dataset.dir || 'up';
    const res = await callTool('app_bookmark_category_manage', { action: 'move', categoryId: cid, direction });
    if (res?.links) {
      state.campus.links = res.links;
      render();
      renderOverlay(false);
    }
  } else if (action === 'delete-cat') {
    const cid = btn.dataset.catId || '';
    const title = btn.dataset.title || '';
    const res = await callTool('app_bookmark_category_manage', { action: 'delete', categoryId: cid, title });
    if (res?.links) {
      state.campus.links = res.links;
      render();
      renderOverlay(false);
      showToast(res.message || '已删除分类');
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
    const name = btn.dataset.name || url;
    openOverlay({ type: 'modal-delete-link', url, id, name });
  } else if (action === 'confirm-remove-bookmark') {
    const url = btn.dataset.url || '';
    const id = btn.dataset.id || '';
    closeOverlay();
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
    renderToastRoot();
    const res = await callTool('app_campus_login_cancel', {});
    if (res?.message) showToast(res.message);
  } else if (action === 'ask-logout') {
    openOverlay({ type: 'modal-logout' });
  } else if (action === 'confirm-logout') {
    closeOverlay();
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
  } else if (action === 'toggle-today-card-editor') {
    showTodayCardEditor = !showTodayCardEditor;
    render();
  } else if (action === 'toggle-today-card') {
    const cid = btn.dataset.cardId || '';
    if (!cid) return;
    const cur: TodayCardConfig[] = state.uiPrefs?.todayCards?.length
      ? [...state.uiPrefs.todayCards]
      : [
          { id: 'seats', kind: 'builtin' },
          { id: 'card', kind: 'builtin' },
          { id: 'edu', kind: 'builtin' },
          { id: 'canvas', kind: 'builtin' },
        ];
    const exists = cur.some((c) => c.kind === 'builtin' && c.id === cid);
    let next: TodayCardConfig[];
    if (exists) {
      if (cur.length <= 1) {
        showToast('至少保留 1 张快捷卡片', true);
        return;
      }
      next = cur.filter((c) => !(c.kind === 'builtin' && c.id === cid));
    } else {
      next = [...cur, { id: cid, kind: 'builtin' }];
    }
    const res = await callTool('app_save_today_cards', { cards: next });
    if (res?.uiPrefs) {
      state.uiPrefs = res.uiPrefs;
      render();
    }
  } else if (action === 'add-today-url-card') {
    if (!customCardTitle.trim() || !/^https?:\/\/.+/i.test(customCardUrl.trim())) {
      showToast('请输入名称与 http(s):// 网址', true);
      return;
    }
    const cur: TodayCardConfig[] = state.uiPrefs?.todayCards?.length
      ? [...state.uiPrefs.todayCards]
      : [
          { id: 'seats', kind: 'builtin' },
          { id: 'card', kind: 'builtin' },
          { id: 'edu', kind: 'builtin' },
          { id: 'canvas', kind: 'builtin' },
        ];
    const next: TodayCardConfig[] = [
      ...cur,
      { id: `url_${Date.now()}`, kind: 'url', title: customCardTitle.trim(), url: customCardUrl.trim(), sub: customCardSub.trim() },
    ];
    const res = await callTool('app_save_today_cards', { cards: next });
    if (res?.uiPrefs) {
      state.uiPrefs = res.uiPrefs;
      customCardTitle = '';
      customCardUrl = '';
      customCardSub = '';
      render();
      showToast('已添加自定义快捷卡片');
    }
  } else if (action === 'remove-today-url-card') {
    const cid = btn.dataset.cardId || '';
    const cur = state.uiPrefs?.todayCards || [];
    if (cur.length <= 1) {
      showToast('至少保留 1 张快捷卡片', true);
      return;
    }
    const next = cur.filter((c) => c.id !== cid);
    const res = await callTool('app_save_today_cards', { cards: next });
    if (res?.uiPrefs) {
      state.uiPrefs = res.uiPrefs;
      render();
    }
  } else if (action === 'move-today-card') {
    const cid = btn.dataset.cardId || '';
    const dir = btn.dataset.dir === 'left' ? -1 : 1;
    const cur: TodayCardConfig[] = state.uiPrefs?.todayCards?.length
      ? [...state.uiPrefs.todayCards]
      : [
          { id: 'seats', kind: 'builtin' },
          { id: 'card', kind: 'builtin' },
          { id: 'edu', kind: 'builtin' },
          { id: 'canvas', kind: 'builtin' },
        ];
    const idx = cur.findIndex((c) => c.id === cid);
    const nextIdx = idx + dir;
    if (idx < 0 || nextIdx < 0 || nextIdx >= cur.length) return;
    const [moved] = cur.splice(idx, 1);
    cur.splice(nextIdx, 0, moved);
    state.uiPrefs = { todayCards: cur };
    render();
    const res = await callTool('app_save_today_cards', { cards: cur });
    if (res?.uiPrefs) {
      state.uiPrefs = res.uiPrefs;
      render();
    }
  } else if (action === 'move-campus-tile') {
    const scope = (btn.dataset.scope || '') as 'pinned' | 'group';
    const groupTitle = btn.dataset.group || '';
    const url = btn.dataset.url || '';
    const dir = btn.dataset.dir === 'left' ? -1 : 1;
    await moveCampusTileByDelta(scope, groupTitle, url, dir);
  } else if (action === 'clear-files-search') {
    filesUnitSearch = '';
    render();
  } else if (action === 'open-canvas-sync' || action === 'open-canvas-links') {
    const courseId = btn.dataset.courseId || '';
    const courseName = btn.dataset.courseName || '';
    const course = (state.campus?.courses || []).find((c) => String(c.id) === String(courseId));
    const linked = course?.linkedUnits?.length ? course.linkedUnits : course?.linkedUnit ? [course.linkedUnit] : [];
    syncModalCourseId = courseId;
    syncModalCourseName = courseName || course?.name || '';
    syncModalMode = action === 'open-canvas-links' ? 'links' : 'sync';
    syncModalDownload = btn.dataset.download === 'true';
    syncModalStayTab = btn.dataset.stay || state.tab;
    syncSelectedUnits = new Set(linked);
    syncNewFolderName = '';
    syncPreview = null;
    syncPreviewLoading = false;
    syncFileRoutes = {};
    syncAsgRoutes = {};
    openOverlay({ type: 'modal-canvas-sync' });
    if (syncModalMode === 'sync') {
      void loadCanvasSyncPreview(courseId, linked);
    }
  } else if (action === 'toggle-file-route') {
    const fid = btn.dataset.fid || '';
    const target = btn.dataset.target || '';
    if (!fid || !target) return;
    const cur = new Set(syncFileRoutes[fid] || []);
    if (cur.has(target)) cur.delete(target);
    else cur.add(target);
    syncFileRoutes[fid] = Array.from(cur);
    renderOverlay(false);
  } else if (action === 'toggle-asg-route') {
    const aid = btn.dataset.aid || '';
    const target = btn.dataset.target || '';
    if (!aid || !target) return;
    const cur = new Set(syncAsgRoutes[aid] || []);
    if (cur.has(target)) cur.delete(target);
    else cur.add(target);
    syncAsgRoutes[aid] = Array.from(cur);
    renderOverlay(false);
  } else if (action === 'sync-batch-route') {
    const target = btn.dataset.target || '';
    if (!target || !syncPreview) return;
    for (const f of syncPreview.newFiles) syncFileRoutes[f.id] = [target];
    for (const a of syncPreview.newAssignments) syncAsgRoutes[a.id] = [target];
    renderOverlay(false);
  } else if (action === 'sync-smart-route') {
    applySmartSyncRoutes();
    renderOverlay(false);
  } else if (action === 'confirm-canvas-links') {
    const rels = Array.from(syncSelectedUnits);
    const newFolder = syncNewFolderName.trim();
    closeOverlay();
    const res = await callTool(
      'app_canvas_set_course_links',
      { courseId: syncModalCourseId, targetUnitRels: rels, newFolderName: newFolder },
      '正在保存课程目录关联',
    );
    if (res) {
      applyDashboard(res);
      showToast(res.message || '已更新目录关联');
    }
  } else if (action === 'confirm-canvas-sync') {
    const rels = Array.from(syncSelectedUnits);
    const newFolder = syncNewFolderName.trim();
    if (rels.length === 0 && !newFolder) {
      showToast('请至少勾选 1 个目标目录或输入新建目录名称', true);
      return;
    }
    const courseId = syncModalCourseId;
    const courseName = syncModalCourseName;
    const downloadFiles = syncModalDownload;
    const stayOnTab = syncModalStayTab;
    const fileRoutes = syncPreview ? { ...syncFileRoutes } : undefined;
    const assignmentRoutes = syncPreview ? { ...syncAsgRoutes } : undefined;
    closeOverlay();
    const res = await callTool(
      'app_canvas_sync_course',
      {
        courseId,
        courseName,
        targetUnitRels: rels,
        newFolderName: newFolder,
        downloadFiles,
        fileRoutes,
        assignmentRoutes,
        stayOnTab,
      },
      downloadFiles ? `正在按分配将「${courseName}」的新作业与课件同步至目标目录` : `正在按分配将「${courseName}」的作业说明同步至目标目录`,
    );
    if (res) {
      applyDashboard(res);
      showToast(res.message || '已同步至本地课程目录');
    }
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
  } else if (action === 'open-handoff-drawer') {
    if (state.detail?.handoff) {
      openOverlay({
        type: 'drawer-handoff',
        unitName: state.detail.name,
        unitId: state.detail.id,
        content: state.detail.handoff,
      });
    }
  } else if (action === 'copy-handoff') {
    if (state.detail?.handoff) {
      await copyText(state.detail.handoff, '已复制历史进度');
    }
  } else if (action === 'ask-pack-nb') {
    const unitPath = btn.dataset.unit || '';
    if (unitPath) openOverlay({ type: 'modal-pack-nb', unitId: unitPath });
  } else if (action === 'confirm-pack-nb') {
    const unitPath = btn.dataset.unit || '';
    closeOverlay();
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
    openOverlay({ type: 'drawer-new-unit' });
  } else if (action === 'create-unit') {
    if (!newName.trim()) {
      showToast('请先输入名称', true);
      return;
    }
    const res = await callTool('app_create_unit', { kind: newKind, name: newName.trim() });
    if (res) {
      newName = '';
      closeOverlay();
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
  } else if (action === 'open-prompt-drawer') {
    const promptId = btn.dataset.prompt || '';
    if (promptId) openOverlay({ type: 'drawer-prompt', promptId });
  } else if (action === 'goto-prompt') {
    selectedPromptId = btn.dataset.prompt || '';
    closeOverlay(true);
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
    const nbList = state.nbPrompts?.length ? state.nbPrompts : NB_PROMPTS;
    const np = nbList.find((x) => x.id === btn.dataset.id);
    if (np) await copyText(np.text, `已复制「${np.title}」`);
  } else if (action === 'open-ai-prompt-editor') {
    const pid = btn.dataset.prompt || '';
    const existing = pid ? state.prompts.find((x) => x.id === pid) : undefined;
    aiEditId = existing?.id || '';
    aiEditTitle = existing?.title || '';
    aiEditScope = existing?.scope || '';
    aiEditSetting = existing?.setting || '';
    aiEditPrompt = existing?.prompt || '';
    openOverlay({ type: 'drawer-ai-prompt' });
  } else if (action === 'save-ai-prompt') {
    if (!aiEditTitle.trim() || !aiEditPrompt.trim()) {
      showToast('请填写模板名称与正文内容', true);
      return;
    }
    const res = await callTool('app_prompt_save', {
      kind: 'ai',
      id: aiEditId,
      title: aiEditTitle.trim(),
      scope: aiEditScope.trim(),
      setting: aiEditSetting.trim(),
      prompt: aiEditPrompt.trim(),
    });
    if (res) {
      if (res.savedId) selectedPromptId = res.savedId;
      applyDashboard(res);
      closeOverlay();
      showToast(res.message || '已保存 AI Studio 模板');
    }
  } else if (action === 'open-nb-prompt-editor') {
    const pid = btn.dataset.id || '';
    const nbList = state.nbPrompts || [];
    const existing = pid ? nbList.find((x) => x.id === pid) : undefined;
    nbEditId = existing?.id || '';
    nbEditTitle = existing?.title || '';
    nbEditText = existing?.text || '';
    openOverlay({ type: 'drawer-nb-prompt' });
  } else if (action === 'save-nb-prompt') {
    if (!nbEditTitle.trim() || !nbEditText.trim()) {
      showToast('请填写提问名称与正文', true);
      return;
    }
    const res = await callTool('app_prompt_save', {
      kind: 'nb',
      id: nbEditId,
      title: nbEditTitle.trim(),
      text: nbEditText.trim(),
    });
    if (res) {
      applyDashboard(res);
      closeOverlay();
      showToast(res.message || '已保存 NotebookLM 提问模板');
    }
  } else if (action === 'ask-delete-prompt') {
    const kind = (btn.dataset.kind as 'ai' | 'nb') || 'ai';
    const id = btn.dataset.id || '';
    const title = btn.dataset.title || id;
    if (id) openOverlay({ type: 'modal-delete-prompt', kind, id, title });
  } else if (action === 'confirm-delete-prompt') {
    const kind = btn.dataset.kind || 'ai';
    const id = btn.dataset.id || '';
    closeOverlay();
    const res = await callTool('app_prompt_delete', { kind, id });
    if (res) {
      applyDashboard(res);
      showToast(res.message || '已删除模板');
    }
  } else if (action === 'open-wf-add') {
    wfAddId = btn.dataset.wf || activeWorkflow;
    wfAddMode = state.prompts.length > 0 ? 'bind_ai' : 'custom_prompt';
    wfAddBindPromptId = state.prompts[0]?.id || state.nbPrompts[0]?.id || '';
    wfAddTitle = '';
    wfAddDesc = '';
    wfAddText = '';
    wfAddUrl = '';
    openOverlay({ type: 'drawer-wf-add' });
  } else if (action === 'save-wf-add') {
    const payload: Record<string, unknown> = { wfId: wfAddId, mode: wfAddMode };
    if (wfAddMode === 'bind_ai' || wfAddMode === 'bind_nb') {
      const fallbackId = wfAddMode === 'bind_ai' ? state.prompts[0]?.id : state.nbPrompts[0]?.id;
      const pid = wfAddBindPromptId || fallbackId || '';
      if (!pid) {
        showToast('当前模板库无可关联条目', true);
        return;
      }
      payload.promptId = pid;
    } else if (wfAddMode === 'custom_prompt') {
      if (!wfAddTitle.trim() || !wfAddText.trim()) {
        showToast('请填写名称与提示词正文', true);
        return;
      }
      payload.title = wfAddTitle.trim();
      payload.desc = wfAddDesc.trim();
      payload.text = wfAddText.trim();
    } else if (wfAddMode === 'custom_link') {
      if (!wfAddTitle.trim() || !/^https?:\/\/.+/i.test(wfAddUrl.trim())) {
        showToast('请填写名称与 http(s):// 开头的网址', true);
        return;
      }
      payload.title = wfAddTitle.trim();
      payload.desc = wfAddDesc.trim();
      payload.url = wfAddUrl.trim();
    }
    const res = await callTool('app_wf_item_save', payload);
    if (res) {
      applyDashboard(res);
      closeOverlay();
      showToast(res.message || '已添加至工作流');
    }
  } else if (action === 'wf-remove-item') {
    const wfId = btn.dataset.wf || '';
    const itemType = btn.dataset.itemType || '';
    const id = btn.dataset.id || '';
    const res = await callTool('app_wf_item_remove', { wfId, itemType, id });
    if (res) {
      applyDashboard(res);
      showToast(res.message || '已移除');
    }
  } else if (action === 'copy-wf-quick') {
    const wfId = btn.dataset.wf || '';
    const id = btn.dataset.id || '';
    const qi = (state.wfConfigs?.[wfId]?.quickItems || []).find((x) => x.id === id);
    if (qi?.text) await copyText(qi.text, `已复制「${qi.title}」`);
  } else if (action === 'ask-clean') {
    const cacheRel = btn.dataset.path || '';
    const count = Number(btn.dataset.count || 0);
    const mb = Number(btn.dataset.mb || 0);
    if (cacheRel) openOverlay({ type: 'modal-clean', cacheRel, count, mb });
  } else if (action === 'confirm-clean') {
    const cacheRel = btn.dataset.path || '';
    closeOverlay();
    const res = await callTool('app_clean_cache', { cacheRel });
    if (res) {
      if (res.caches) state.caches = res.caches;
      render();
      showToast(res.message || '清理完成');
    }
  }
}

root.addEventListener('click', (ev) => {
  const ddTrig = (ev.target as HTMLElement).closest<HTMLElement>('[data-dd-trigger]');
  if (ddTrig && ddTrig.dataset.ddTrigger && ddTrig.dataset.ddTrigger !== 'quick-nav') {
    ev.stopPropagation();
    const ddId = ddTrig.dataset.ddTrigger;
    if (activeDropdown?.id === ddId) {
      closeDropdown();
    } else {
      openFieldDropdown(ddId, ddTrig);
    }
    return;
  }
  const btn = (ev.target as HTMLElement).closest<HTMLElement>('[data-action]');
  if (btn) void handleAction(btn);
});

overlayRoot.addEventListener('click', (ev) => {
  const ddTrig = (ev.target as HTMLElement).closest<HTMLElement>('[data-dd-trigger]');
  if (ddTrig && ddTrig.dataset.ddTrigger) {
    ev.stopPropagation();
    const ddId = ddTrig.dataset.ddTrigger;
    if (activeDropdown?.id === ddId) {
      closeDropdown();
    } else {
      openFieldDropdown(ddId, ddTrig);
    }
    return;
  }
  const btn = (ev.target as HTMLElement).closest<HTMLElement>('[data-action]');
  if (btn) {
    void handleAction(btn);
    return;
  }
  const backdrop = overlayRoot.querySelector<HTMLElement>('.overlay-backdrop');
  if (backdrop && ev.target === backdrop) {
    closeOverlay();
  }
});

toastRoot.addEventListener('click', (ev) => {
  const btn = (ev.target as HTMLElement).closest<HTMLElement>('[data-action]');
  if (btn) void handleAction(btn);
});

toastRoot.addEventListener('mouseenter', () => {
  if (toastTimer) {
    clearTimeout(toastTimer);
    toastTimer = null;
  }
});

toastRoot.addEventListener('mouseleave', () => {
  if (toast && !toast.exiting && !toastTimer) {
    scheduleToastAutoDismiss(1500);
  }
});

dropdownRoot.addEventListener('click', (ev) => {
  const itemEl = (ev.target as HTMLElement).closest<HTMLElement>('[data-dd-idx]');
  if (!itemEl || !activeDropdown) return;
  const idx = Number(itemEl.dataset.ddIdx);
  const item = activeDropdown.items[idx];
  const cb = activeDropdown.onSelect;
  closeDropdown();
  if (item) cb(item);
});

// Topbar Quick Nav hover bridge (120ms open, 300ms close delay)
document.addEventListener('pointerover', (ev) => {
  if (isCoarsePointer()) return;
  const target = ev.target as HTMLElement | null;
  if (!target) return;
  const inWrap = !!target.closest('#nav-quick-wrap');
  const inQuickMenu = !!target.closest('.dd-menu[data-dd-id="quick-nav"]');
  if (inWrap || inQuickMenu) {
    if (dropdownHoverCloseTimer) {
      clearTimeout(dropdownHoverCloseTimer);
      dropdownHoverCloseTimer = null;
    }
    if (inWrap && activeDropdown?.id !== 'quick-nav' && !dropdownHoverOpenTimer) {
      const trig = document.querySelector<HTMLElement>('#nav-quick-wrap [data-dd-trigger="quick-nav"]');
      if (trig) {
        dropdownHoverOpenTimer = setTimeout(() => {
          dropdownHoverOpenTimer = null;
          if (trig.isConnected && activeDropdown?.id !== 'quick-nav') {
            openQuickNavDropdown(trig, true);
          }
        }, 120);
      }
    }
  }
});

document.addEventListener('pointerout', (ev) => {
  if (isCoarsePointer()) return;
  const target = ev.target as HTMLElement | null;
  const related = ev.relatedTarget as HTMLElement | null;
  if (!target) return;
  const wasInZone = !!target.closest('#nav-quick-wrap') || !!target.closest('.dd-menu[data-dd-id="quick-nav"]');
  if (!wasInZone) return;
  const stillInZone = !!(related && (related.closest('#nav-quick-wrap') || related.closest('.dd-menu[data-dd-id="quick-nav"]')));
  if (stillInZone) return;

  if (dropdownHoverOpenTimer) {
    clearTimeout(dropdownHoverOpenTimer);
    dropdownHoverOpenTimer = null;
  }
  if (activeDropdown?.id === 'quick-nav' && activeDropdown.hoverMode) {
    if (dropdownHoverCloseTimer) clearTimeout(dropdownHoverCloseTimer);
    dropdownHoverCloseTimer = setTimeout(() => {
      dropdownHoverCloseTimer = null;
      if (activeDropdown?.id === 'quick-nav') {
        closeDropdown();
      }
    }, 300);
  }
});

document.addEventListener('pointerdown', (ev) => {
  if (!activeDropdown) return;
  const t = ev.target as HTMLElement | null;
  if (t && (dropdownRoot.contains(t) || t.closest('[data-dd-trigger]'))) return;
  closeDropdown();
});

document.addEventListener('keydown', (ev) => {
  if (activeDropdown) {
    const selectable = activeDropdown.items
      .map((it, idx) => (!it.divider && !it.sectionLabel ? idx : -1))
      .filter((i) => i >= 0);
    if (ev.key === 'Escape') {
      ev.preventDefault();
      closeDropdown();
      return;
    }
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
      ev.preventDefault();
      if (!selectable.length) return;
      const curPos = selectable.indexOf(activeDropdown.focusedIdx);
      const delta = ev.key === 'ArrowDown' ? 1 : -1;
      const nextPos = curPos < 0 ? 0 : (curPos + delta + selectable.length) % selectable.length;
      activeDropdown.focusedIdx = selectable[nextPos];
      for (const el of dropdownRoot.querySelectorAll<HTMLElement>('[data-dd-idx]')) {
        el.classList.toggle('focused', Number(el.dataset.ddIdx) === activeDropdown.focusedIdx);
      }
      dropdownRoot.querySelector<HTMLElement>('.dd-item.focused')?.scrollIntoView({ block: 'nearest' });
      return;
    }
    if (ev.key === 'Enter' && activeDropdown.focusedIdx >= 0) {
      ev.preventDefault();
      const item = activeDropdown.items[activeDropdown.focusedIdx];
      const cb = activeDropdown.onSelect;
      closeDropdown();
      if (item) cb(item);
      return;
    }
  }
  if (ev.key === 'Escape' && activeOverlay) {
    ev.preventDefault();
    closeOverlay();
  }
});

// Cursor Spotlight (Scoped to Quick Bar & Featured Cards)
let spotRaf = 0;
let spotPendingGrid: HTMLElement | null = null;
let spotX = 0;
let spotY = 0;

root.addEventListener('pointermove', (ev) => {
  if (isCoarsePointer() || prefersReducedMotion()) return;
  const grid = (ev.target as HTMLElement | null)?.closest<HTMLElement>('[data-spotlight="1"]');
  if (!grid) return;
  spotPendingGrid = grid;
  spotX = ev.clientX;
  spotY = ev.clientY;
  if (spotRaf) return;
  spotRaf = requestAnimationFrame(() => {
    spotRaf = 0;
    const g = spotPendingGrid;
    if (!g || !g.isConnected) return;
    g.classList.add('spot-active');
    for (const item of g.querySelectorAll<HTMLElement>('.f-tile, .gb-item')) {
      const r = item.getBoundingClientRect();
      const lx = spotX - r.left;
      const ly = spotY - r.top;
      item.style.setProperty('--mx', `${lx.toFixed(1)}px`);
      item.style.setProperty('--my', `${ly.toFixed(1)}px`);
      if (item.classList.contains('f-tile')) {
        const cx = Math.max(r.left, Math.min(spotX, r.right));
        const cy = Math.max(r.top, Math.min(spotY, r.bottom));
        const dist = Math.hypot(spotX - cx, spotY - cy);
        item.classList.toggle('spot-item-near', dist < 140);
      }
    }
  });
}, { passive: true });

root.addEventListener('pointerout', (ev) => {
  const grid = (ev.target as HTMLElement | null)?.closest<HTMLElement>('[data-spotlight="1"]');
  if (!grid) return;
  const related = ev.relatedTarget as HTMLElement | null;
  if (related && grid.contains(related)) return;
  grid.classList.remove('spot-active');
  for (const item of grid.querySelectorAll<HTMLElement>('.f-tile.spot-item-near')) {
    item.classList.remove('spot-item-near');
  }
});

// Card & Shortcut Drag-and-Drop Reordering
async function reorderTodayCards(fromId: string, toId: string) {
  if (!fromId || !toId || fromId === toId) return;
  const cur: TodayCardConfig[] = state.uiPrefs?.todayCards?.length
    ? [...state.uiPrefs.todayCards]
    : [
        { id: 'seats', kind: 'builtin' },
        { id: 'card', kind: 'builtin' },
        { id: 'edu', kind: 'builtin' },
        { id: 'canvas', kind: 'builtin' },
      ];
  const fromIdx = cur.findIndex((c) => c.id === fromId);
  const toIdx = cur.findIndex((c) => c.id === toId);
  if (fromIdx < 0 || toIdx < 0 || fromIdx === toIdx) return;
  const [moved] = cur.splice(fromIdx, 1);
  cur.splice(toIdx, 0, moved);
  state.uiPrefs = { todayCards: cur };
  render();
  const res = await callTool('app_save_today_cards', { cards: cur });
  if (res?.uiPrefs) {
    state.uiPrefs = res.uiPrefs;
    render();
  }
}

async function applyCampusTileOrder(scope: 'pinned' | 'group', groupTitle: string, orderedUrls: string[]) {
  if (!orderedUrls.length) return;
  const lv = state.campus?.links;
  if (lv) {
    if (scope === 'pinned') {
      const byUrl = new Map(lv.pinned.map((it) => [it.url, it]));
      lv.pinned = orderedUrls.map((u) => byUrl.get(u)).filter((x): x is LinkItem => !!x);
    } else if (scope === 'group') {
      const cat = lv.categories.find((c) => c.title === groupTitle);
      if (cat) {
        const rank = new Map(orderedUrls.map((u, i) => [u, i]));
        cat.items = [...cat.items].sort((a, b) => {
          const ra = rank.has(a.url) ? rank.get(a.url)! : 99999;
          const rb = rank.has(b.url) ? rank.get(b.url)! : 99999;
          return ra - rb;
        });
      }
    }
    render();
  }
  const res = await callTool('app_bookmark_reorder', { scope, orderedUrls, groupTitle });
  if (res?.links) {
    state.campus.links = res.links;
    render();
  }
}

async function moveCampusTileByDelta(scope: 'pinned' | 'group', groupTitle: string, url: string, dir: number) {
  const lv = state.campus?.links;
  if (!lv || !url) return;
  let urls: string[] = [];
  if (scope === 'pinned') {
    urls = lv.pinned.map((it) => it.url);
  } else if (scope === 'group') {
    const pinnedSet = new Set(lv.pinned.map((it) => it.url));
    const cat = lv.categories.find((c) => c.title === groupTitle);
    if (!cat) return;
    urls = cat.items.filter((it) => !pinnedSet.has(it.url)).map((it) => it.url);
  }
  const idx = urls.indexOf(url);
  const nextIdx = idx + dir;
  if (idx < 0 || nextIdx < 0 || nextIdx >= urls.length) return;
  const [moved] = urls.splice(idx, 1);
  urls.splice(nextIdx, 0, moved);
  await applyCampusTileOrder(scope, groupTitle, urls);
}

async function reorderCampusTiles(scope: 'pinned' | 'group', groupTitle: string, fromUrl: string, toUrl: string) {
  const lv = state.campus?.links;
  if (!lv || !fromUrl || !toUrl || fromUrl === toUrl) return;
  let urls: string[] = [];
  if (scope === 'pinned') {
    urls = lv.pinned.map((it) => it.url);
  } else if (scope === 'group') {
    const pinnedSet = new Set(lv.pinned.map((it) => it.url));
    const cat = lv.categories.find((c) => c.title === groupTitle);
    if (!cat) return;
    urls = cat.items.filter((it) => !pinnedSet.has(it.url)).map((it) => it.url);
  }
  const fromIdx = urls.indexOf(fromUrl);
  const toIdx = urls.indexOf(toUrl);
  if (fromIdx < 0 || toIdx < 0 || fromIdx === toIdx) return;
  const [moved] = urls.splice(fromIdx, 1);
  urls.splice(toIdx, 0, moved);
  await applyCampusTileOrder(scope, groupTitle, urls);
}

let activeCardDrag:
  | { kind: 'today-card'; id: string; el: HTMLElement }
  | { kind: 'campus-tile'; scope: 'pinned' | 'group'; group: string; url: string; el: HTMLElement }
  | null = null;
let lastDropEl: HTMLElement | null = null;

function clearDragVisuals() {
  if (activeCardDrag?.el) activeCardDrag.el.classList.remove('is-dragging');
  if (lastDropEl) lastDropEl.classList.remove('is-drop-target');
  activeCardDrag = null;
  lastDropEl = null;
}

root.addEventListener('dragstart', (ev) => {
  const target = (ev.target as HTMLElement | null)?.closest<HTMLElement>('[data-drag-kind]');
  if (!target) return;
  hideTooltip();
  const kind = target.dataset.dragKind;
  if (kind === 'today-card') {
    const id = target.dataset.cardId || '';
    if (!id) return;
    activeCardDrag = { kind: 'today-card', id, el: target };
  } else if (kind === 'campus-tile') {
    const scope = (target.dataset.dragScope || '') as 'pinned' | 'group';
    const url = target.dataset.dragUrl || '';
    const group = target.dataset.dragGroup || '';
    if (!scope || !url) return;
    activeCardDrag = { kind: 'campus-tile', scope, group, url, el: target };
  } else {
    return;
  }
  target.classList.add('is-dragging');
  if (ev.dataTransfer) {
    ev.dataTransfer.effectAllowed = 'move';
    try {
      ev.dataTransfer.setData('text/plain', kind);
    } catch {
      // ignore
    }
  }
});

root.addEventListener('dragover', (ev) => {
  if (!activeCardDrag) return;
  const target = (ev.target as HTMLElement | null)?.closest<HTMLElement>('[data-drag-kind]');
  if (!target || target === activeCardDrag.el) {
    if (lastDropEl) {
      lastDropEl.classList.remove('is-drop-target');
      lastDropEl = null;
    }
    return;
  }
  const kind = target.dataset.dragKind;
  if (kind !== activeCardDrag.kind) return;
  if (
    activeCardDrag.kind === 'campus-tile' &&
    (target.dataset.dragScope !== activeCardDrag.scope || (target.dataset.dragGroup || '') !== activeCardDrag.group)
  ) {
    return;
  }
  ev.preventDefault();
  if (ev.dataTransfer) ev.dataTransfer.dropEffect = 'move';
  if (lastDropEl && lastDropEl !== target) lastDropEl.classList.remove('is-drop-target');
  target.classList.add('is-drop-target');
  lastDropEl = target;
});

root.addEventListener('drop', (ev) => {
  if (!activeCardDrag) return;
  const target = (ev.target as HTMLElement | null)?.closest<HTMLElement>('[data-drag-kind]');
  const drag = activeCardDrag;
  clearDragVisuals();
  if (!target || target === drag.el) return;
  if (target.dataset.dragKind !== drag.kind) return;
  ev.preventDefault();
  if (drag.kind === 'today-card') {
    const toId = target.dataset.cardId || '';
    void reorderTodayCards(drag.id, toId);
  } else if (drag.kind === 'campus-tile') {
    const toScope = target.dataset.dragScope || '';
    const toGroup = target.dataset.dragGroup || '';
    const toUrl = target.dataset.dragUrl || '';
    if (toScope === drag.scope && toGroup === drag.group && toUrl) {
      void reorderCampusTiles(drag.scope, drag.group, drag.url, toUrl);
    }
  }
});

root.addEventListener('dragend', () => {
  clearDragVisuals();
});

// Bottom Sheet 1:1 Pointer Drag-to-Dismiss (<= 600px)
let sheetDrag: {
  panel: HTMLElement;
  pointerId: number;
  startY: number;
  dy: number;
  lastY: number;
  lastT: number;
  vy: number;
} | null = null;

overlayRoot.addEventListener('pointerdown', (ev) => {
  if (window.innerWidth > 600) return;
  const target = ev.target as HTMLElement | null;
  if (!target || target.closest('button, a, input')) return;
  const dragZone = target.closest('.sheet-handle, .drawer-head');
  if (!dragZone) return;
  const panel = overlayRoot.querySelector<HTMLElement>('.drawer-panel');
  if (!panel) return;
  try {
    panel.setPointerCapture(ev.pointerId);
  } catch {
    // ignore if synthetic
  }
  panel.classList.add('dragging');
  sheetDrag = {
    panel,
    pointerId: ev.pointerId,
    startY: ev.clientY,
    dy: 0,
    lastY: ev.clientY,
    lastT: performance.now(),
    vy: 0,
  };
});

overlayRoot.addEventListener('pointermove', (ev) => {
  if (!sheetDrag || ev.pointerId !== sheetDrag.pointerId) return;
  const rawDy = ev.clientY - sheetDrag.startY;
  const dy = rawDy >= 0 ? rawDy : (rawDy * 80) / (80 + Math.abs(rawDy) * 2.5);
  const now = performance.now();
  const dt = Math.max(1, now - sheetDrag.lastT);
  sheetDrag.vy = (ev.clientY - sheetDrag.lastY) / dt;
  sheetDrag.lastY = ev.clientY;
  sheetDrag.lastT = now;
  sheetDrag.dy = dy;
  sheetDrag.panel.style.transform = `translateY(${dy.toFixed(1)}px)`;
});

function finishSheetDrag(ev: PointerEvent) {
  if (!sheetDrag || ev.pointerId !== sheetDrag.pointerId) return;
  const { panel, dy, vy } = sheetDrag;
  sheetDrag = null;
  panel.classList.remove('dragging');
  if (dy > 90 || vy > 0.6) {
    panel.style.transform = '';
    closeOverlay();
  } else {
    panel.style.transition = 'transform 220ms var(--ease)';
    panel.style.transform = 'translateY(0)';
    setTimeout(() => {
      if (panel.isConnected) {
        panel.style.transition = '';
        panel.style.transform = '';
      }
    }, 230);
  }
}
overlayRoot.addEventListener('pointerup', finishSheetDrag);
overlayRoot.addEventListener('pointercancel', finishSheetDrag);

// Back to Top Click + Micro-Magnetic Offset (<= 4px)
if (backToTopBtn) {
  backToTopBtn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  });
  backToTopBtn.addEventListener('pointermove', (ev) => {
    if (isCoarsePointer() || prefersReducedMotion()) return;
    const r = backToTopBtn.getBoundingClientRect();
    const dx = Math.max(-4, Math.min(4, (ev.clientX - (r.left + r.width / 2)) * 0.25));
    const dy = Math.max(-4, Math.min(4, (ev.clientY - (r.top + r.height / 2)) * 0.25));
    backToTopBtn.style.setProperty('--mag-x', `${dx.toFixed(1)}px`);
    backToTopBtn.style.setProperty('--mag-y', `${dy.toFixed(1)}px`);
  });
  backToTopBtn.addEventListener('pointerleave', () => {
    backToTopBtn.style.setProperty('--mag-x', '0px');
    backToTopBtn.style.setProperty('--mag-y', '0px');
  });
}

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
