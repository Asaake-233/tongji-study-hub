// Canvas 只读 API 封装：课程、作业（含详情描述）、课件列表与新课件增量下载（绝不覆盖本地已有文件）。
import { existsSync, mkdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { extname, join } from "node:path";
import { cookieHeader } from "./session.mjs";
import { CampusError } from "./errors.mjs";
import { parseJson, request } from "./http.mjs";

const ORIGIN = "https://canvas.tongji.edu.cn";
const LABEL = "Canvas";

const ALLOW = [
	{ path: /^\/api\/v1\/users\/self\/profile$/, params: [] },
	{
		path: /^\/api\/v1\/courses$/,
		params: ["per_page", "page", "enrollment_state", "enrollment_type", "include[]", "override_assignment_dates"]
	},
	{
		path: /^\/api\/v1\/courses\/[1-9]\d*\/assignments$/,
		params: ["per_page", "page", "bucket", "order_by", "include[]", "override_assignment_dates"]
	},
	{
		path: /^\/api\/v1\/courses\/[1-9]\d*\/files$/,
		params: ["per_page", "page", "sort", "order", "content_types[]"]
	},
	{
		path: /^\/api\/v1\/courses\/[1-9]\d*\/files\/[1-9]\d*$/,
		params: ["include[]"]
	},
	{
		path: /^\/api\/v1\/files\/[1-9]\d*$/,
		params: ["include[]"]
	},
	{
		path: /^\/api\/v1\/courses\/[1-9]\d*\/modules$/,
		params: ["per_page", "page", "include[]"]
	},
	{
		path: /^\/api\/v1\/courses\/[1-9]\d*\/modules\/[1-9]\d*\/items$/,
		params: ["per_page", "page", "include[]"]
	}
];

const SAFE_DOWNLOAD_EXTS = new Set([
	".pdf",
	".pptx",
	".ppt",
	".docx",
	".doc",
	".xlsx",
	".xls",
	".csv",
	".txt",
	".md",
	".py",
	".ipynb",
	".tex",
	".zip",
	".png",
	".jpg",
	".jpeg"
]);

export function canvasCookie(doc) {
	return cookieHeader(doc, "canvas.tongji.edu.cn");
}

function parseCanvasJson(text) {
	const cleaned = String(text || "").replace(/^while\(1\);\s*/, "");
	return parseJson(cleaned, LABEL);
}

export async function verify(doc) {
	const cookie = canvasCookie(doc);
	if (!cookie) return { authenticated: false, reason: "没有 Canvas cookie" };
	const result = await request(`${ORIGIN}/api/v1/users/self/profile`, {
		label: LABEL,
		allowlist: ALLOW,
		headers: { cookie, accept: "application/json" }
	});
	const profile = parseCanvasJson(result.text);
	return {
		authenticated: true,
		user: {
			id: profile?.id ?? null,
			name: profile?.name ?? profile?.short_name ?? "",
			login: profile?.login_id ?? ""
		}
	};
}

async function listAll(path, doc) {
	const cookie = canvasCookie(doc);
	if (!cookie) throw new CampusError("LOGIN_REQUIRED", "Canvas 没有登录态", "请先点击「扫码登录」完成统一认证");
	const rows = [];
	let url = `${ORIGIN}${path}`;
	for (let page = 0; url && page < 10; page += 1) {
		const result = await request(url, {
			label: LABEL,
			allowlist: ALLOW,
			headers: { cookie, accept: "application/json" }
		});
		const chunk = parseCanvasJson(result.text);
		if (Array.isArray(chunk)) rows.push(...chunk);
		const link = result.headers?.get("link") ?? "";
		const next = link.match(/<([^>]+)>\s*;\s*rel="next"/);
		url = next ? next[1] : null;
	}
	return rows;
}

export async function courses(doc) {
	const rows = await listAll("/api/v1/courses?enrollment_state=active&enrollment_type=student&per_page=100&include[]=term&include[]=teachers", doc);
	return rows
		.filter((row) => row && !row.access_restricted_by_date)
		.map((row) => ({
			id: row.id,
			name: row.name ?? row.course_code ?? "",
			code: row.course_code ?? "",
			term: row.term?.name ?? "",
			teachers: (row.teachers ?? []).map((t) => t.display_name).filter(Boolean)
		}));
}

function stripHtml(html) {
	if (!html || typeof html !== "string") return "";
	return html
		.replace(/<style[\s\S]*?<\/style>/gi, "")
		.replace(/<script[\s\S]*?<\/script>/gi, "")
		.replace(/<br\s*\/?>/gi, "\n")
		.replace(/<\/(p|div|li|h[1-6]|tr)>/gi, "\n")
		.replace(/<li[^>]*>/gi, "- ")
		.replace(/<[^>]+>/g, "")
		.replace(/&nbsp;/gi, " ")
		.replace(/&lt;/gi, "<")
		.replace(/&gt;/gi, ">")
		.replace(/&amp;/gi, "&")
		.replace(/&quot;/gi, '"')
		.replace(/\n{3,}/g, "\n\n")
		.trim()
		.slice(0, 4000);
}

export async function assignments(doc, courseId) {
	const id = Number(courseId);
	if (!Number.isInteger(id) || id <= 0) {
		throw new CampusError("INVALID_ARGUMENT", `课程 ID 不合法：${courseId}`);
	}
	const rows = await listAll(`/api/v1/courses/${id}/assignments?per_page=100&order_by=due_at`, doc);
	return rows.map((row) => ({
		id: row.id,
		courseId: id,
		title: row.name ?? "",
		dueAt: row.due_at ?? null,
		points: row.points_possible ?? null,
		submitted: Boolean(row.has_submitted_submissions),
		htmlUrl: row.html_url ?? "",
		description: stripHtml(row.description ?? "")
	}));
}

export async function upcoming(doc, days = 14) {
	const span = Number(days);
	const limit = Number.isFinite(span) && span > 0 && span <= 120 ? span : 14;
	const now = Date.now();
	const until = now + limit * 24 * 60 * 60 * 1000;
	const list = await courses(doc);
	const out = [];
	for (const course of list) {
		let rows;
		try {
			rows = await assignments(doc, course.id);
		} catch (error) {
			if (error?.code === "LOGIN_REQUIRED") throw error;
			continue;
		}
		for (const row of rows) {
			if (!row.dueAt) {
				if (!row.submitted) {
					out.push({ ...row, courseName: course.name });
				}
				continue;
			}
			const at = Date.parse(row.dueAt);
			if (!Number.isFinite(at) || at < now - 12 * 3600 * 1000 || at > until) continue;
			out.push({ ...row, courseName: course.name });
		}
	}
	return out.sort((a, b) => {
		if (!a.dueAt && !b.dueAt) return 0;
		if (!a.dueAt) return 1;
		if (!b.dueAt) return -1;
		return Date.parse(a.dueAt) - Date.parse(b.dueAt);
	});
}

function shapeFile(row, moduleName = "") {
	if (!row || !row.id) return null;
	const name = String(row.display_name || row.filename || `file_${row.id}`).trim();
	return {
		id: Number(row.id),
		name,
		size: Number(row.size || 0),
		contentType: String(row["content-type"] || row.content_type || ""),
		updatedAt: row.updated_at || row.modified_at || "",
		downloadUrl: row.url || "",
		moduleName
	};
}

export async function files(doc, courseId) {
	const id = Number(courseId);
	if (!Number.isInteger(id) || id <= 0) {
		throw new CampusError("INVALID_ARGUMENT", `课程 ID 不合法：${courseId}`);
	}
	const cookie = canvasCookie(doc);
	if (!cookie) throw new CampusError("LOGIN_REQUIRED", "Canvas 没有登录态", "请先点击「扫码登录」");

	const byId = new Map();

	// 1. 先尝试直接拉课程 Files 列表（部分老师会隐藏 Files 标签返回 403，属于正常现象）
	try {
		const directRows = await listAll(`/api/v1/courses/${id}/files?per_page=100`, doc);
		for (const row of directRows) {
			const f = shapeFile(row);
			if (f && f.downloadUrl) byId.set(f.id, f);
		}
	} catch (err) {
		if (err?.code === "LOGIN_REQUIRED") {
			// 注意：Canvas 对老师关闭了 Files 权限的课也会回 401/403 "unauthorized"，先用 profile 区分是不是真掉线
			const probe = await verify(doc).catch(() => ({ authenticated: false }));
			if (!probe.authenticated) throw err;
		}
	}

	// 2. 再扫描 Modules 里的 File 条目（补齐隐藏 Files 标签但挂在单元模块里的课件）
	try {
		const modules = await listAll(`/api/v1/courses/${id}/modules?include[]=items&per_page=100`, doc);
		for (const mod of modules) {
			const modName = String(mod?.name || "").trim();
			let items = Array.isArray(mod?.items) ? mod.items : [];
			if (!items.length && mod?.id) {
				items = await listAll(`/api/v1/courses/${id}/modules/${mod.id}/items?per_page=100`, doc).catch(() => []);
			}
			for (const item of items) {
				if (item?.type !== "File") continue;
				const contentId = Number(item.content_id || 0);
				if (contentId && byId.has(contentId)) {
					const existing = byId.get(contentId);
					if (modName && !existing.moduleName) existing.moduleName = modName;
					continue;
				}
				if (!contentId) continue;
				try {
					const res = await request(`${ORIGIN}/api/v1/courses/${id}/files/${contentId}`, {
						label: LABEL,
						allowlist: ALLOW,
						headers: { cookie, accept: "application/json" }
					});
					const f = shapeFile(parseJson(res.text, LABEL), modName);
					if (f && f.downloadUrl) byId.set(f.id, f);
				} catch {
					// 单文件无权限时跳过
				}
			}
		}
	} catch {
		// Modules 也关闭时忽略
	}

	return [...byId.values()];
}

function sanitizeFileName(name) {
	return String(name || "unnamed")
		.replace(/[\\/:*?"<>|\x00-\x1f]/g, "_")
		.replace(/\s+/g, " ")
		.trim()
		.slice(0, 180);
}

async function downloadSingleCanvasFile(downloadUrl, cookie, destPath, maxBytes) {
	const parsed = new URL(downloadUrl);
	if (parsed.origin !== ORIGIN) {
		throw new CampusError("INVALID_ARGUMENT", `拒绝非同济 Canvas 下载源：${parsed.origin}`);
	}
	// 第一跳带 Canvas cookie，拿签名重定向地址或直出文件流
	let currentUrl = downloadUrl;
	let sendCookie = true;
	let resp = null;
	for (let hop = 0; hop < 5; hop += 1) {
		resp = await fetch(currentUrl, {
			method: "GET",
			headers: sendCookie ? { cookie } : {},
			redirect: "manual"
		});
		if (resp.status >= 300 && resp.status < 400) {
			const loc = resp.headers.get("location");
			if (!loc) throw new CampusError("NETWORK_ERROR", "Canvas 下载重定向缺少 Location");
			const nextUrl = new URL(loc, currentUrl);
			sendCookie = nextUrl.origin === ORIGIN;
			currentUrl = nextUrl.toString();
			continue;
		}
		break;
	}
	if (!resp || !resp.ok) {
		throw new CampusError("SERVICE_UNAVAILABLE", `下载失败 HTTP ${resp?.status ?? 0}`);
	}
	const declared = Number(resp.headers.get("content-length") || 0);
	if (declared > maxBytes) {
		return { skippedReason: `超过大小上限 (${Math.round(declared / 1024 / 1024)}MB)` };
	}
	const buf = Buffer.from(await resp.arrayBuffer());
	if (buf.byteLength > maxBytes) {
		return { skippedReason: `超过大小上限 (${Math.round(buf.byteLength / 1024 / 1024)}MB)` };
	}
	const tmp = `${destPath}.${process.pid}.tmp`;
	writeFileSync(tmp, buf);
	if (existsSync(destPath)) {
		rmSync(tmp, { force: true });
		return { skippedReason: "本地同名文件已存在（不覆盖）" };
	}
	renameSync(tmp, destPath);
	return { downloadedBytes: buf.byteLength };
}

export async function syncCourseFiles(doc, courseId, { destDir, maxMb = 40, fileIds = null } = {}) {
	if (!destDir || typeof destDir !== "string") {
		throw new CampusError("INVALID_ARGUMENT", "缺少目标目录 destDir");
	}
	const cookie = canvasCookie(doc);
	if (!cookie) throw new CampusError("LOGIN_REQUIRED", "Canvas 没有登录态", "请先点击「扫码登录」");

	const allFiles = await files(doc, courseId);
	const idFilter =
		fileIds && (Array.isArray(fileIds) ? fileIds.length > 0 : fileIds.size > 0)
			? new Set([...fileIds].map((x) => String(x).trim()).filter(Boolean))
			: null;
	const list = idFilter ? allFiles.filter((f) => idFilter.has(String(f.id))) : allFiles;
	mkdirSync(destDir, { recursive: true });
	const maxBytes = Math.max(1, Math.min(Number(maxMb) || 40, 100)) * 1024 * 1024;

	const downloaded = [];
	const skippedExisting = [];
	const skippedOther = [];

	for (const f of list) {
		const cleanName = sanitizeFileName(f.name);
		const ext = extname(cleanName).toLowerCase();
		if (!SAFE_DOWNLOAD_EXTS.has(ext)) {
			skippedOther.push({ name: cleanName, reason: `跳过非常规文档格式 (${ext || "无扩展名"})` });
			continue;
		}
		if (f.size > maxBytes) {
			skippedOther.push({ name: cleanName, reason: `大于 ${maxMb}MB (${Math.round(f.size / 1024 / 1024)}MB)` });
			continue;
		}
		const targetPath = join(destDir, cleanName);
		if (existsSync(targetPath)) {
			skippedExisting.push(cleanName);
			continue;
		}
		try {
			const res = await downloadSingleCanvasFile(f.downloadUrl, cookie, targetPath, maxBytes);
			if (res.downloadedBytes !== undefined) {
				downloaded.push({
					name: cleanName,
					mb: Math.round((res.downloadedBytes / (1024 * 1024)) * 100) / 100
				});
			} else if (res.skippedReason) {
				skippedOther.push({ name: cleanName, reason: res.skippedReason });
			}
		} catch (err) {
			skippedOther.push({ name: cleanName, reason: err?.message ?? String(err) });
		}
	}

	return {
		totalFound: list.length,
		downloadedCount: downloaded.length,
		skippedExistingCount: skippedExisting.length,
		skippedOtherCount: skippedOther.length,
		downloaded,
		skippedExisting: skippedExisting.slice(0, 30),
		skippedOther: skippedOther.slice(0, 20)
	};
}

export { ORIGIN as CANVAS_ORIGIN, ALLOW as CANVAS_ALLOW };
