// 登录态管理：session.json（权限 0600）与 browser-profile 持久化目录协同。
import { chmodSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { BROWSER_PROFILE, SESSION_FILE, STATE_DIR, ensureStateDir } from "./env.mjs";
import { CampusError } from "./errors.mjs";

const EMPTY = () => ({ version: 2, updatedAt: null, cookies: [], origins: [], serviceData: {} });

const JUNK_NAMES = new Set(["SameSite", "HttpOnly", "Secure", "Path", "Domain", "Expires", "Max-Age", "Priority"]);

function cleanCookies(cookies) {
	if (!Array.isArray(cookies)) return [];
	const seen = new Set();
	const out = [];
	for (const c of cookies) {
		if (!c || typeof c.name !== "string" || typeof c.value !== "string") continue;
		if (!c.name || JUNK_NAMES.has(c.name)) continue;
		const domain = typeof c.domain === "string" ? c.domain : "";
		const path = typeof c.path === "string" && c.path.startsWith("/") ? c.path : "/";
		const key = `${domain}\u0000${path}\u0000${c.name}`;
		if (seen.has(key)) continue;
		seen.add(key);
		const row = { name: c.name, value: c.value, domain, path };
		if (typeof c.expires === "number" && c.expires > 0) row.expires = c.expires;
		if (typeof c.httpOnly === "boolean") row.httpOnly = c.httpOnly;
		if (typeof c.secure === "boolean") row.secure = c.secure;
		if (typeof c.sameSite === "string" && ["Strict", "Lax", "None"].includes(c.sameSite)) {
			row.sameSite = c.sameSite;
		}
		out.push(row);
	}
	return out;
}

export function readSession() {
	let raw;
	try {
		raw = readFileSync(SESSION_FILE, "utf8");
	} catch {
		return EMPTY();
	}
	let doc;
	try {
		doc = JSON.parse(raw);
	} catch {
		return EMPTY();
	}
	if (!doc || typeof doc !== "object") return EMPTY();
	return {
		version: 2,
		updatedAt: doc.updatedAt ?? null,
		cookies: cleanCookies(doc.cookies),
		origins: Array.isArray(doc.origins) ? doc.origins : [],
		serviceData: doc.serviceData && typeof doc.serviceData === "object" ? doc.serviceData : {}
	};
}

export function writeSession(doc) {
	ensureStateDir();
	const next = {
		version: 2,
		updatedAt: new Date().toISOString(),
		cookies: cleanCookies(doc.cookies),
		origins: Array.isArray(doc.origins) ? doc.origins : [],
		serviceData: doc.serviceData && typeof doc.serviceData === "object" ? doc.serviceData : {}
	};
	const tmp = `${SESSION_FILE}.${process.pid}.tmp`;
	writeFileSync(tmp, `${JSON.stringify(next, null, 2)}\n`, { mode: 0o600 });
	renameSync(tmp, SESSION_FILE);
	try {
		chmodSync(SESSION_FILE, 0o600);
	} catch {}
	return next;
}

export function clearSession() {
	for (const path of [SESSION_FILE, `${SESSION_FILE}.${process.pid}.tmp`]) {
		try {
			rmSync(path, { force: true });
		} catch {}
	}
	try {
		rmSync(BROWSER_PROFILE, { recursive: true, force: true });
	} catch {}
}

export function tongjiCookies(doc = readSession(), host = "") {
	const rows = (doc.cookies || []).filter((c) => {
		const domain = String(c.domain || "").replace(/^\./, "");
		if (!/(^|\.)tongji\.edu\.cn$/.test(domain)) return false;
		if (!host) return true;
		const bare = host.replace(/^\./, "");
		return bare === domain || bare.endsWith(`.${domain}`);
	});
	return rows.sort((a, b) => String(b.domain).length - String(a.domain).length);
}

export function cookieHeader(doc = readSession(), host = "") {
	const rows = tongjiCookies(doc, host);
	if (!rows.length) return "";
	return rows.map((c) => `${c.name}=${c.value}`).join("; ");
}

export function serviceData(doc = readSession(), key) {
	const value = doc.serviceData?.[key];
	return value && typeof value === "object" ? value : {};
}

export function hasCookiesFor(doc, domain) {
	const bare = domain.replace(/^\./, "");
	return (doc.cookies || []).some((c) => {
		const d = String(c.domain || "").replace(/^\./, "");
		return d === bare || d.endsWith(`.${bare}`);
	});
}

export function assertStateSafe() {
	try {
		const stat = readFileSync(`${STATE_DIR}/.probe`, "utf8");
		void stat;
	} catch {}
	return true;
}

export { CampusError };
