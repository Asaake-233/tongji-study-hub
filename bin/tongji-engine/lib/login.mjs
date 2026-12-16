// 登录引擎：
// 1. 无统一认证 Cookie 时直接跳过无头探测，1 秒内弹出可见扫码窗口；
// 2. 无头探测一旦跳到 iam.tongji.edu.cn 且 2 秒未自动跳回，立即中断无头探测并切有头窗口（绝不空等 75 秒）；
// 3. 1系统与图书馆等待 SPA 把 sessionid / jwt 真正写入 sessionStorage 后再收起页面。
import { spawn } from "node:child_process";
import { CampusError } from "./errors.mjs";
import { LOGIN_TIMEOUT } from "./env.mjs";
import { absorb, withBrowser } from "./browser.mjs";
import { hasCookiesFor, readSession } from "./session.mjs";
import * as canvas from "./canvas.mjs";
import * as library from "./library.mjs";
import * as education from "./education.mjs";

const SERVICES = {
	canvas: {
		label: "Canvas",
		url: "https://canvas.tongji.edu.cn/login",
		origin: "https://canvas.tongji.edu.cn",
		landed: (url) => /^https:\/\/canvas\.tongji\.edu\.cn\//.test(url) && !/login|logout|saml|authn/i.test(new URL(url).pathname),
		capture: () => ({})
	},
	education: {
		label: "1系统",
		url: "https://1.tongji.edu.cn/api/ssoservice/system/loginIn",
		origin: "https://1.tongji.edu.cn",
		landed: async (url, page) => {
			try {
				const parsed = new URL(url);
				if (parsed.origin !== "https://1.tongji.edu.cn" || /loginIn|ssoservice|iam/i.test(parsed.pathname)) {
					return false;
				}
				const sid = await page
					.evaluate(() => sessionStorage.getItem("sessionid") || localStorage.getItem("sessionid") || "")
					.catch(() => "");
				return Boolean(sid);
			} catch {
				return false;
			}
		},
		capture: async (page) => {
			const sessionId = await page
				.evaluate(() => sessionStorage.getItem("sessionid") || localStorage.getItem("sessionid") || "")
				.catch(() => "");
			return sessionId ? { education: { sessionId } } : {};
		}
	},
	library: {
		label: "图书馆",
		url: "https://webpac1.tongji.edu.cn/OAuth2/tongji/init?isLogout=0&refer=https://webpac.tongji.edu.cn/find/sso/login/tongji/0",
		origin: "https://webpac.tongji.edu.cn",
		landed: async (url, page) => {
			if (!/^https:\/\/webpac1?\.tongji\.edu\.cn\//.test(url) || /OAuth2|sso\/login|iam/i.test(url)) {
				return false;
			}
			const hasJwt = await page
				.evaluate(() => Boolean(sessionStorage.getItem("jwt") || document.cookie.includes("jwt")))
				.catch(() => false);
			return hasJwt || /^https:\/\/webpac\.tongji\.edu\.cn\/#?\//.test(url);
		},
		capture: async (page, context) => {
			// 多等最多 2 秒让 SPA 写完 sessionStorage.jwt
			for (let i = 0; i < 4; i += 1) {
				const grabbed = await page
					.evaluate(() => ({
						jwt: sessionStorage.getItem("jwt") || "",
						jwtHeader: sessionStorage.getItem("jwtHeader") || ""
					}))
					.catch(() => ({ jwt: "", jwtHeader: "" }));
				if (grabbed.jwt) return { library: grabbed };
				await page.waitForTimeout(500).catch(() => {});
			}
			const cookies = await context.cookies("https://webpac.tongji.edu.cn").catch(() => []);
			const jwt = cookies.find((c) => c.name === "jwt")?.value ?? "";
			const jwtHeader = cookies.find((c) => c.name === "jwtHeader")?.value ?? "";
			return jwt ? { library: { jwt, jwtHeader } } : {};
		}
	},
	card: {
		label: "一卡通",
		url: "https://yikatong.tongji.edu.cn/",
		origin: "https://yikatong.tongji.edu.cn",
		prepare: async (page) => {
			// 一卡通首页未登录时停在本地表单页，需自动点一次「统一认证登录」才会跳 iam
			for (const sel of [':text("统一认证登录")', ':text("统一认证登陆")', 'button:has-text("统一认证")', 'a:has-text("统一认证")']) {
				const btn = page.locator(sel).first();
				if (await btn.count().catch(() => 0)) {
					await btn.click({ timeout: 3000 }).catch(() => {});
					break;
				}
			}
		},
		landed: async (url, page) => {
			if (!/^https:\/\/yikatong\.tongji\.edu\.cn\//.test(url)) return false;
			if (/iam|authn/i.test(url)) return false;
			const text = await page.evaluate(() => document.body?.innerText ?? "").catch(() => "");
			return Boolean(text) && !/统一认证登陆|统一认证登录|获取验证码/.test(text);
		},
		capture: () => ({})
	},
	space: {
		label: "座位预约",
		url: "https://space.tongji.edu.cn/h5/#/home",
		origin: "https://space.tongji.edu.cn",
		landed: async (url, page) => {
			if (!/^https:\/\/space\.tongji\.edu\.cn\//.test(url)) return false;
			const token = await page
				.evaluate(() => sessionStorage.getItem("token") || localStorage.getItem("token") || "")
				.catch(() => "");
			return Boolean(token);
		},
		capture: () => ({})
	}
};

export const SERVICE_NAMES = Object.keys(SERVICES);
export const CORE_SERVICES = ["canvas", "education", "library"];

function onIam(url) {
	try {
		return new URL(url).hostname === "iam.tongji.edu.cn";
	} catch {
		return false;
	}
}

async function walk(context, name, { headless, timeoutMs, log }) {
	const spec = SERVICES[name];
	// 保持 context 里至少有一个守护空白页，防止关掉单站点页时把整个持久化窗口误关掉
	if (context.pages().length === 0) {
		await context.newPage().catch(() => {});
	}
	const page = await context.newPage();
	try {
		if (!headless) {
			await page.bringToFront().catch(() => {});
		}
		await page.goto(spec.url, { waitUntil: "domcontentloaded", timeout: 35000 }).catch(() => {});
		if (spec.prepare) {
			await page.waitForTimeout(1000).catch(() => {});
			await spec.prepare(page).catch(() => {});
		}
		const deadline = Date.now() + timeoutMs;
		let lastUrl = "";
		let iamSeenSince = 0;
		let activatedIam = false;

		while (Date.now() < deadline) {
			if (page.isClosed()) return { landed: false, patch: {}, url: lastUrl, closed: true };
			try {
				lastUrl = page.url();
			} catch {
				return { landed: false, patch: {}, url: lastUrl, closed: true };
			}

			if (await spec.landed(lastUrl, page)) {
				await page.waitForTimeout(800).catch(() => {});
				const patch = await Promise.resolve()
					.then(() => spec.capture(page, context))
					.catch(() => ({}));
				return { landed: true, patch, url: lastUrl };
			}

			if (onIam(lastUrl)) {
				if (!iamSeenSince) iamSeenSince = Date.now();
				// 无头模式下：卡在 iam 超过 2.5 秒说明 SSO 已过期，需要人工扫码，立即退出无头探测！
				if (headless && Date.now() - iamSeenSince > 2500) {
					return { landed: false, patch: {}, url: lastUrl, needsInteractiveIam: true };
				}
				if (!headless && !activatedIam) {
					activatedIam = true;
					await page.bringToFront().catch(() => {});
					if (process.platform === "darwin") {
						try {
							spawn("osascript", ["-e", 'tell application "Google Chrome" to activate'], {
								stdio: "ignore",
								detached: true
							}).unref();
						} catch {}
					}
					// 尝试切到微信扫码标签页并滚入可视区
					await page.locator('#tab12, :text("微信扫码"), :text("微信登录")').first().click({ timeout: 1500 }).catch(() => {});
					await page
						.locator("#tab12Con #wx_QRImage, #wx_QRImage, #tab1Con input[type=password]")
						.first()
						.scrollIntoViewIfNeeded()
						.catch(() => {});
					log?.(`${spec.label}：请在弹出的 Chrome 窗口中微信扫码或输入密码登录`);
				}
			} else if (spec.prepare && Date.now() + 2000 < deadline) {
				await spec.prepare(page).catch(() => {});
			}

			try {
				await page.waitForTimeout(700);
			} catch {
				return { landed: false, patch: {}, url: lastUrl, closed: true };
			}
		}
		return { landed: false, patch: {}, url: lastUrl };
	} finally {
		if (!page.isClosed()) await page.close().catch(() => {});
	}
}

export async function login({ service = "core", timeout = LOGIN_TIMEOUT } = {}, { log } = {}) {
	const names =
		service === "all"
			? SERVICE_NAMES
			: service === "core"
				? CORE_SERVICES
				: [service];

	for (const name of names) {
		if (!SERVICES[name]) {
			throw new CampusError("INVALID_ARGUMENT", `不认识的站点：${name}`, `可选：core、all、${SERVICE_NAMES.join("、")}`);
		}
	}
	const seconds = Number(timeout);
	const timeoutMs = (Number.isFinite(seconds) && seconds > 0 ? seconds : LOGIN_TIMEOUT) * 1000;

	// 第零轮：在线探活（如果现有 session.json 都还能用，0.5 秒直接返回，不开任何浏览器）
	const initialDoc = readSession();
	const usable = new Set();
	for (const name of names) {
		if (name !== "canvas" && name !== "library" && name !== "education") continue;
		try {
			const probe = await verify(initialDoc, name);
			if (probe?.authenticated) usable.add(name);
		} catch {
			// 需要重登
		}
	}
	const todo = names.filter((name) => !usable.has(name));
	if (!todo.length) {
		return { authenticated: true, services: names, alreadyValid: names, stateFile: "session.json" };
	}

	let patch = {};
	let pending = [...todo];

	// 第一轮：仅当本地已有统一认证相关 cookie 时，才尝试快速无头静默续期（单站最多 6 秒，遇 iam 登录框 2.5 秒即停）
	const mightHaveSso = hasCookiesFor(initialDoc, "iam.tongji.edu.cn") || (initialDoc.cookies ?? []).length > 0;
	if (mightHaveSso) {
		pending = [];
		await withBrowser(
			async (context) => {
				for (let i = 0; i < todo.length; i += 1) {
					const name = todo[i];
					const result = await walk(context, name, { headless: true, timeoutMs: 6500, log });
					patch = { ...patch, ...result.patch };
					if (result.landed) continue;
					pending.push(name);
					// 一旦确认 iam 本身需要交互扫码，后面几个站不用再在无头里试了，直接全部转有头窗口！
					if (result.needsInteractiveIam) {
						for (let j = i + 1; j < todo.length; j += 1) pending.push(todo[j]);
						break;
					}
				}
				await absorb(context, patch).catch(() => {});
			},
			{ headless: true }
		);
	}

	if (!pending.length) {
		return finish(patch, names);
	}

	// 第二轮：直接开可见 Chrome 窗口供用户微信扫码（扫第一个站后，其余站自动在同窗口秒过！）
	// 若为 core 登录，在核心三站完成后顺带快速桥接一卡通与座位预约（单站最多 12 秒，失败跳过不阻塞）。
	const walkQueue = service === "core" ? [...pending, "card", "space"] : pending;
	const headedBudget = Math.max(25000, timeoutMs - 10000);
	log?.(`正在打开独立 Chrome 窗口登录：${pending.map((n) => SERVICES[n].label).join("、")}`);
	patch = await withBrowser(
		async (context) => {
			const collected = { ...patch };
			for (let idx = 0; idx < walkQueue.length; idx += 1) {
				const name = walkQueue[idx];
				const isFirst = idx === 0;
				const isOptionalTail = service === "core" && (name === "card" || name === "space");
				const perSiteBudget = isFirst ? headedBudget : isOptionalTail ? 12000 : Math.min(30000, headedBudget);
				const result = await walk(context, name, { headless: false, timeoutMs: perSiteBudget, log });
				if (!result.landed) {
					// 如果第一个站就没扫完（如关了窗口或超时），直接报清晰提示
					if (isFirst) {
						throw new CampusError(
							"LOGIN_TIMEOUT",
							`${SERVICES[name].label} 扫码未完成或窗口被提前关闭`,
							"请在弹出的 Chrome 窗口中用微信扫码，等待页面自动跳回学校系统后再操作"
						);
					}
					log?.(`提示：${SERVICES[name].label} 未在时限内自动跳转，跳过该子站`);
					continue;
				}
				Object.assign(collected, result.patch);
			}
			await absorb(context, collected);
			return collected;
		},
		{ headless: false }
	);

	// 校验至少核心请求站点已拿到有效会话
	const finalDoc = readSession();
	const verifiedList = [];
	for (const name of names) {
		if (name !== "canvas" && name !== "library" && name !== "education") continue;
		try {
			const probe = await verify(finalDoc, name);
			if (probe?.authenticated) verifiedList.push(name);
		} catch {}
	}

	if (names.some((n) => n === "canvas" || n === "education" || n === "library") && verifiedList.length === 0) {
		throw new CampusError(
			"LOGIN_TIMEOUT",
			"统一认证未完成登录",
			"扫码后请稍等 1-2 秒让页面跳回校内网站，窗口会自动收起"
		);
	}

	return finish(patch, verifiedList.length ? verifiedList : names);
}

function finish(patch, names) {
	return {
		authenticated: true,
		services: names,
		serviceData: Object.fromEntries(Object.entries(patch).map(([key, value]) => [key, Object.keys(value)])),
		stateFile: "session.json"
	};
}

export async function verify(doc, service) {
	if (service === "canvas") return canvas.verify(doc);
	if (service === "library") return library.verify(doc);
	if (service === "education") return education.verify(doc);
	throw new CampusError("INVALID_ARGUMENT", `这个站点没有在线探测：${service}`, "可用：canvas、library、education");
}

export { SERVICES };
