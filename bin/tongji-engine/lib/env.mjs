// Antigravity study-hub 内置同济校园只读取数引擎环境配置。
// 状态与独立浏览器 Profile 统一隔离存放在 ~/.gemini/antigravity/plugin_data/study-hub/tongji（权限 0700），
// 绝不混入 ~/Documents 工作区、Git 仓库或云端打包目录。
import { existsSync, mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const SKILL_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const absolute = (value) => (typeof value === "string" && value && isAbsolute(value) ? value : "");

export const STATE_DIR =
	absolute(process.env.TONGJI_ONLINE_HOME) ||
	join(homedir(), ".gemini", "antigravity", "plugin_data", "study-hub", "tongji");

export const SESSION_FILE = join(STATE_DIR, "session.json");
export const LOCK_FILE = join(STATE_DIR, "operation.lock");
export const BROWSER_PROFILE = join(STATE_DIR, "browser-profile");

export const CHROME =
	absolute(process.env.TONGJI_ONLINE_CHROME) ||
	(process.platform === "darwin"
		? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
		: process.platform === "win32"
			? "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"
			: "/usr/bin/google-chrome");

// MCP 子进程环境下默认关闭 Chromium 沙箱，避免 macOS 子进程沙箱嵌套崩溃。
export const CHROMIUM_SANDBOX = process.env.TONGJI_ONLINE_CHROME_SANDBOX === "1";

export const LOGIN_TIMEOUT = Number(process.env.TONGJI_ONLINE_LOGIN_TIMEOUT || 240);

export function playwrightEntry() {
	const configured = absolute(process.env.TONGJI_ONLINE_PLAYWRIGHT);
	if (configured && existsSync(configured)) return configured;
	return join(SKILL_ROOT, "node_modules", "playwright-core", "index.mjs");
}

export function ensureStateDir() {
	mkdirSync(STATE_DIR, { recursive: true, mode: 0o700 });
	mkdirSync(BROWSER_PROFILE, { recursive: true, mode: 0o700 });
	return STATE_DIR;
}
