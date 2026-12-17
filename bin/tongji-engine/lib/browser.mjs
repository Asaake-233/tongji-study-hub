// 独立持久化本地 Chrome Profile 封装（launchPersistentContext + session.json 同步）。
import { execFileSync, spawn } from "node:child_process";
import { readlinkSync, rmSync } from "node:fs";
import { join } from "node:path";
import { BROWSER_PROFILE, CHROME, CHROMIUM_SANDBOX, STATE_DIR, ensureStateDir, playwrightEntry } from "./env.mjs";
import { CampusError } from "./errors.mjs";
import { readSession, writeSession } from "./session.mjs";

let cached = null;

async function loadPlaywright() {
	if (cached) return cached;
	try {
		cached = await import(playwrightEntry());
	} catch (error) {
		throw new CampusError(
			"DEPENDENCY_MISSING",
			"找不到 playwright-core",
			`请检查 study-hub/bin/tongji-engine/node_modules/playwright-core。原始错误：${error?.message ?? error}`
		);
	}
	return cached;
}

export function storageStateFrom(doc = readSession()) {
	return { cookies: doc.cookies ?? [], origins: doc.origins ?? [] };
}

function releaseOrphanedProfileLock() {
	const lockPath = join(BROWSER_PROFILE, "SingletonLock");
	try {
		const target = readlinkSync(lockPath);
		const m = String(target).match(/-(\d+)$/);
		if (m) {
			const pid = Number(m[1]);
			if (pid > 0 && pid !== process.pid) {
				try {
					const cmdline = execFileSync("ps", ["-p", String(pid), "-o", "command="], { encoding: "utf8" }).trim();
					if (cmdline.includes(BROWSER_PROFILE)) {
						try {
							process.kill(pid, "SIGTERM");
						} catch {}
					}
				} catch {
					// pid 已退出
				}
			}
		}
	} catch {
		// 无 SingletonLock
	}
	for (const name of ["SingletonLock", "SingletonCookie", "SingletonSocket"]) {
		try {
			rmSync(join(BROWSER_PROFILE, name), { force: true });
		} catch {}
	}
}

export function activateIsolatedChrome() {
	if (process.platform !== "darwin") return;
	try {
		const out = execFileSync("pgrep", ["-f", BROWSER_PROFILE], { encoding: "utf8" }).trim();
		const pids = out
			.split(/\s+/)
			.map((s) => Number(s))
			.filter((n) => Number.isFinite(n) && n > 0);
		for (const pid of pids) {
			const cmd = execFileSync("ps", ["-p", String(pid), "-o", "comm="], { encoding: "utf8" }).trim();
			if (cmd.includes("Google Chrome") && !cmd.includes("Helper")) {
				spawn(
					"osascript",
					["-e", `tell application "System Events" to set frontmost of (first process whose unix id is ${pid}) to true`],
					{ stdio: "ignore", detached: true }
				).unref();
				return;
			}
		}
	} catch {
		// 忽略置顶失败，由 page.bringToFront 兜底
	}
}

export async function withBrowser(fn, { headless = true, state = null } = {}) {
	ensureStateDir();
	releaseOrphanedProfileLock();
	const { chromium } = await loadPlaywright();
	const doc = state ?? readSession();
	let context;
	const args = ["--no-first-run", "--no-default-browser-check", "--disable-features=Translate"];
	if (!CHROMIUM_SANDBOX) {
		args.push("--no-sandbox");
	}
	try {
		context = await chromium.launchPersistentContext(BROWSER_PROFILE, {
			executablePath: CHROME,
			headless,
			chromiumSandbox: CHROMIUM_SANDBOX,
			args,
			viewport: headless ? { width: 1240, height: 840 } : { width: 980, height: 760 },
			locale: "zh-CN",
			timezoneId: "Asia/Shanghai",
			userAgent:
				"Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
			timeout: 35000
		});
	} catch (error) {
		throw new CampusError(
			"BROWSER_UNAVAILABLE",
			`启动独立 Chrome 窗口失败：${error?.message ?? error}`,
			`请确认 ${CHROME} 已安装`
		);
	}

	if (!headless) {
		activateIsolatedChrome();
	}

	try {
		if (Array.isArray(doc.cookies) && doc.cookies.length > 0) {
			await context.addCookies(doc.cookies).catch(() => {});
		}
		context.setDefaultTimeout(35000);
		context.setDefaultNavigationTimeout(45000);
		return await fn(context);
	} finally {
		await context.close().catch(() => {});
		// 等待 Chrome 子进程释放 Profile 文件锁
		await new Promise((r) => setTimeout(r, 350));
	}
}

export async function absorb(context, patch = {}) {
	const fresh = await context.storageState();
	const doc = readSession();
	const next = {
		cookies: mergeCookies(doc.cookies, fresh.cookies),
		origins: mergeOrigins(doc.origins, fresh.origins),
		serviceData: { ...doc.serviceData, ...patch }
	};
	return writeSession(next);
}

function mergeCookies(oldRows, newRows) {
	const map = new Map();
	for (const row of [...(oldRows ?? []), ...(newRows ?? [])]) {
		if (!row || typeof row.name !== "string") continue;
		const domain = String(row.domain || "");
		if (domain && !/tongji\.edu\.cn$/i.test(domain.replace(/^\./, ""))) continue;
		map.set(`${domain}\u0000${row.path ?? "/"}\u0000${row.name}`, row);
	}
	return [...map.values()];
}

function mergeOrigins(oldRows, newRows) {
	const map = new Map();
	for (const row of [...(oldRows ?? []), ...(newRows ?? [])]) {
		if (!row?.origin) continue;
		if (!/tongji\.edu\.cn/i.test(row.origin)) continue;
		map.set(row.origin, row);
	}
	return [...map.values()];
}

export async function openPage(context, url) {
	const page = await context.newPage();
	await page.goto(url, { waitUntil: "domcontentloaded" }).catch(() => {});
	return page;
}

export async function pageFetch(page, { url, method = "GET", headers = {}, body = null }) {
	return page.evaluate(
		async ({ url, method, headers, body }) => {
			const init = { method, headers: { ...headers }, credentials: "include" };
			if (body !== null && body !== undefined) {
				init.body = typeof body === "string" ? body : JSON.stringify(body);
			}
			const response = await fetch(url, init);
			const text = await response.text();
			return { status: response.status, text };
		},
		{ url, method, headers, body }
	);
}

export { STATE_DIR };
