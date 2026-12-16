// 一卡通：只能靠浏览器。站点是 Vue 单页应用，余额是点「余额查询」后异步渲染出来的，
// 没有可直接调的接口 —— 所以这里老老实实点按钮、等文本出现、再解析。
import { CampusError } from "./errors.mjs";
import { absorb, openPage, withBrowser } from "./browser.mjs";

const HOME = "https://yikatong.tongji.edu.cn/";
const SERVICE = "https://yikatong.tongji.edu.cn/ppage/service";
const LABEL = "一卡通";

const AMOUNT = /账户总额[:：]\s*￥?\s*(-?[\d,]+(?:\.\d+)?)/;
const ACCOUNT = /(\S*卡账户)\s*余额\s*\1?\s*(-?[\d,]+(?:\.\d+)?)/g;

// 页面里出现了登录表单的标志性文字，就认为没登录。
async function looksLoggedOut(page) {
	const text = await page.evaluate(() => document.body?.innerText ?? "").catch(() => "");
	return /统一认证登陆|统一认证登录|获取验证码/.test(text);
}

// 页面上的按钮有时是 onclick 属性、有时是纯文本，写法还不统一。
// Playwright 不允许把 `text=` 引擎和 CSS 选择器写在同一个逗号列表里
// （会报 "Unexpected token ="），所以逐个试，谁先出现用谁。
async function firstMatch(page, selectors) {
	for (const selector of selectors) {
		const locator = page.locator(selector).first();
		if (await locator.count().catch(() => 0)) return locator;
	}
	return null;
}

// 等某个正则出现在页面文本里。固定 sleep 5 秒在网慢时不够、网快时白等。
async function waitForText(page, regex, timeoutMs = 30000) {
	const deadline = Date.now() + timeoutMs;
	while (Date.now() < deadline) {
		const text = await page.evaluate(() => document.body?.innerText ?? "").catch(() => "");
		if (regex.test(text)) return text;
		await page.waitForTimeout(500);
	}
	return page.evaluate(() => document.body?.innerText ?? "").catch(() => "");
}

async function trySsoAutoClick(page) {
	const btn = await firstMatch(page, [
		':text("统一认证登录")',
		':text("统一认证登陆")',
		'button:has-text("统一认证")',
		'a:has-text("统一认证")'
	]);
	if (btn) {
		await btn.click({ timeout: 4000 }).catch(() => {});
		await page.waitForTimeout(3500).catch(() => {});
	}
}

async function ensureCardSession(context, targetUrl = HOME) {
	const page = await openPage(context, targetUrl);
	await page.waitForTimeout(1500);
	if (await looksLoggedOut(page)) {
		await trySsoAutoClick(page);
		const deadline = Date.now() + 9000;
		let iamSince = 0;
		while (Date.now() < deadline) {
			try {
				const url = page.url();
				if (/^https:\/\/yikatong\.tongji\.edu\.cn\//.test(url) && !(await looksLoggedOut(page))) {
					return page;
				}
				if (/iam\.tongji\.edu\.cn/i.test(url)) {
					if (!iamSince) iamSince = Date.now();
					if (Date.now() - iamSince > 3000) break;
				}
			} catch {
				// 跳转中忽略
			}
			await page.waitForTimeout(450).catch(() => {});
		}
	}

	if (/login|authn|iam\.tongji/i.test(page.url()) || (await looksLoggedOut(page))) {
		throw new CampusError(
			"LOGIN_REQUIRED",
			"一卡通需要先登录统一认证",
			"点击「一卡通扫码」完成统一认证后即可查询"
		);
	}
	return page;
}

async function readBalanceOnPage(page) {
	if (!page.url().includes("/ppage/service")) {
		await page.goto(SERVICE, { waitUntil: "domcontentloaded" }).catch(() => {});
		await page.waitForTimeout(2000);
	}
	const button = await firstMatch(page, ['[onclick*="余额查询"]', ':text("余额查询")', 'button:has-text("余额查询")']);
	if (button) {
		await button.click({ timeout: 10000 }).catch(() => {});
	}

	// Vue 初始化时可能先渲染「账户总额: ￥0」占位，等异步接口写回真实账户或非零金额后再读取
	const deadline = Date.now() + 25000;
	let zeroSeenAt = 0;
	let text = "";
	while (Date.now() < deadline) {
		text = await page.evaluate(() => document.body?.innerText ?? "").catch(() => "");
		const m = AMOUNT.exec(text);
		const hasAccount = /(\S*卡账户)\s*余额/.test(text);
		const val = m ? Number(m[1].replace(/,/g, "")) : NaN;
		if (hasAccount || (Number.isFinite(val) && val !== 0)) {
			break;
		}
		if (m && val === 0) {
			if (!zeroSeenAt) zeroSeenAt = Date.now();
			if (Date.now() - zeroSeenAt > 4000) break;
		}
		await page.waitForTimeout(450);
	}

	const total = AMOUNT.exec(text);
	const accounts = [];
	for (const match of text.matchAll(ACCOUNT)) {
		accounts.push({ name: match[1].trim(), balance: Number(match[2].replace(/,/g, "")) });
	}
	if (!total && !accounts.length) {
		throw new CampusError(
			"PAGE_CHANGED",
			"页面上找不到余额信息",
			"页面可能改版了；打开 " + SERVICE + " 手动看一眼结构"
		);
	}
	const parsedTotal = total ? Number(total[1].replace(/,/g, "")) : null;
	const fallbackTotal = accounts.length ? accounts.reduce((s, a) => s + (a.balance || 0), 0) : null;
	return {
		total: parsedTotal !== null ? parsedTotal : fallbackTotal,
		accounts,
		checkedAt: new Date().toISOString()
	};
}

async function readTransactionsOnPage(page, month = null) {
	if (!page.url().includes("/ppage/service")) {
		await page.goto(SERVICE, { waitUntil: "domcontentloaded" }).catch(() => {});
		await page.waitForTimeout(2000);
	}
	const tab = await firstMatch(page, [
		':text("消费查询")',
		':text("消费流水")',
		'[onclick*="消费查询"]',
		'[onclick*="消费流水"]',
		'[onclick*="交易明细"]'
	]);
	if (tab) {
		await tab.click({ timeout: 10000 }).catch(() => {});
		await waitForText(page, /入账时间|交易时间|交易金额/, 10000);
	}
	const rangeBtn = await firstMatch(page, [':text("最近一个月")', ':text("最近一周")']);
	if (rangeBtn) {
		await rangeBtn.click({ timeout: 5000 }).catch(() => {});
		await page.waitForTimeout(500);
		const queryBtn = await firstMatch(page, ['button:has-text("查询")', 'a:has-text("查询")', 'input[value="查询"]', ':text-is("查询")']);
		if (queryBtn) {
			await queryBtn.click({ timeout: 5000 }).catch(() => {});
		}
		await page.waitForTimeout(1800);
	}
	const parsed = await page.evaluate(() => {
		const tables = [...document.querySelectorAll("table")];
		let header = [];
		let rows = [];
		for (const table of tables) {
			const trs = [...table.querySelectorAll("tr")].map((tr) =>
				[...tr.querySelectorAll("td,th")].map((td) => (td.innerText || "").trim())
			);
			const flat = trs.map((r) => r.join(" ")).join("\n");
			if (/交易时间/.test(flat) && /交易金额/.test(flat)) {
				const hIdx = trs.findIndex((r) => r.some((c) => /交易时间|入账时间/.test(c)));
				if (hIdx >= 0 && trs[hIdx].length > header.length) {
					header = trs[hIdx];
				}
				const data = trs.filter((r, idx) => idx > hIdx && r.some(Boolean) && !r.some((c) => /入账时间|交易时间/.test(c)));
				if (data.length > rows.length) {
					rows = data;
				}
			}
		}
		return { header, rows };
	});
	const header = parsed.header ?? [];
	const body = (parsed.rows ?? []).filter((row) => row.length >= 3 && /\d{2,4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}:\d{2}/.test(row.join(" ")));
	return {
		month: month ?? null,
		header,
		rows: body,
		count: body.length,
		note: body.length ? "" : "最近一个月暂无消费流水记录"
	};
}

export async function balance() {
	return withBrowser(async (context) => {
		const page = await ensureCardSession(context, HOME);
		const res = await readBalanceOnPage(page);
		await absorb(context).catch(() => {});
		return res;
	});
}

// 消费流水：站点上是一个可按月份筛的表。这里只做「把当前可见的行抓下来」，
// 不做翻页穷举 —— 面板只要最近一页的概览。
export async function transactions({ month = null } = {}) {
	return withBrowser(async (context) => {
		const page = await ensureCardSession(context, SERVICE);
		const res = await readTransactionsOnPage(page, month);
		await absorb(context).catch(() => {});
		return res;
	});
}

export async function summary({ includeTransactions = true, month = null } = {}) {
	return withBrowser(async (context) => {
		const page = await ensureCardSession(context, HOME);
		const bal = await readBalanceOnPage(page);
		let tx = null;
		if (includeTransactions) {
			tx = await readTransactionsOnPage(page, month).catch(() => null);
		}
		await absorb(context).catch(() => {});
		return { ...bal, transactions: tx };
	});
}
