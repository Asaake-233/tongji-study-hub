import * as esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';

const outDir = path.resolve('..', 'ui');
fs.mkdirSync(outDir, { recursive: true });

// Load official Tongji University vector emblem from assets/logo.svg
const logoPath = path.resolve('..', 'assets', 'logo.svg');
const rawLogo = fs.readFileSync(logoPath, 'utf8');
const vbMatch = rawLogo.match(/viewBox="([^"]+)"/i);
const crestViewBox = vbMatch ? vbMatch[1] : '-1.4232 -1.4232 50.2864 50.5514';
const pathMatches = rawLogo.match(/<path[\s\S]*?\/>/gi) || [];
const crestPaths = pathMatches
  .map((p) => p.replace(/fill:#005bac/gi, 'fill:currentColor'))
  .join('');

const res = await esbuild.build({
  entryPoints: ['app.ts'],
  bundle: true,
  minify: true,
  format: 'iife',
  write: false,
});

const js = res.outputFiles[0].text;

const html = `<!doctype html>
<html lang="zh-Hans">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>学习工作台</title>
  <style>
    :root {
      --bg-canvas: var(--color-background-secondary, #f8f9fb);
      --bg-chrome: rgba(248, 249, 251, 0.78);
      --bg-glass: rgba(29, 29, 31, 0.035);
      --bg-glass-hover: rgba(29, 29, 31, 0.065);
      --bg-surface: var(--color-background-primary, #ffffff);
      --bg-toast: rgba(255, 255, 255, 0.88);
      --text-primary: var(--color-text-primary, #1d1d1f);
      --text-secondary: var(--color-text-secondary, #515154);
      --text-muted: var(--color-text-tertiary, #6e6e73);
      --border-hairline: rgba(29, 29, 31, 0.07);
      --border-section: rgba(29, 29, 31, 0.12);
      --border-strong: rgba(29, 29, 31, 0.18);
      --accent: #005bac;
      --accent-hover: #00498a;
      --accent-bar: #005bac;
      --accent-soft: rgba(0, 91, 172, 0.09);
      --ambient-glow: radial-gradient(760px 320px at 50% 0%, rgba(0, 91, 172, 0.07), transparent 70%);
      --green: #16794a;
      --green-soft: rgba(22, 121, 74, 0.10);
      --amber: #a85d08;
      --amber-soft: rgba(168, 93, 8, 0.11);
      --red: #c92a2a;
      --red-soft: rgba(201, 42, 42, 0.10);
      --shadow-toast: 0 8px 32px rgba(0, 0, 0, 0.10), 0 1px 3px rgba(0, 0, 0, 0.06);
      --bg-modal: rgba(255, 255, 255, 0.96);
      --bg-tooltip: rgba(29, 29, 31, 0.92);
      --text-tooltip: #f5f5f7;
      --scrim: rgba(15, 18, 25, 0.32);
      --shadow-modal: 0 22px 60px rgba(0, 0, 0, 0.16), 0 4px 16px rgba(0, 0, 0, 0.08);
      --shadow-drawer: -12px 0 42px rgba(0, 0, 0, 0.12);
      --shadow-dropdown: 0 12px 34px rgba(0, 0, 0, 0.12), 0 2px 8px rgba(0, 0, 0, 0.06);
      --spotlight-color: rgba(0, 91, 172, 0.065);
      --spotlight-border: rgba(0, 91, 172, 0.24);
      --card-hover-shadow: 0 8px 24px rgba(0, 0, 0, 0.06);
      --ease: cubic-bezier(0.22, 1, 0.36, 1);
    }
    [data-theme="dark"], .dark {
      --bg-canvas: var(--color-background-secondary, #0a0b0d);
      --bg-chrome: rgba(12, 13, 16, 0.76);
      --bg-glass: rgba(255, 255, 255, 0.04);
      --bg-glass-hover: rgba(255, 255, 255, 0.075);
      --bg-surface: var(--color-background-primary, #141519);
      --bg-toast: rgba(28, 30, 36, 0.88);
      --text-primary: var(--color-text-primary, #f5f5f7);
      --text-secondary: var(--color-text-secondary, #aeaeb2);
      --text-muted: var(--color-text-tertiary, #8e8e93);
      --border-hairline: rgba(255, 255, 255, 0.06);
      --border-section: rgba(255, 255, 255, 0.10);
      --border-strong: rgba(255, 255, 255, 0.16);
      --accent: #4da3ff;
      --accent-hover: #70b7ff;
      --accent-bar: #388bff;
      --accent-soft: rgba(56, 139, 255, 0.14);
      --ambient-glow: radial-gradient(760px 320px at 50% 0%, rgba(0, 91, 172, 0.18), transparent 70%);
      --green: #30d158;
      --green-soft: rgba(48, 209, 88, 0.14);
      --amber: #e5a93b;
      --amber-soft: rgba(229, 169, 59, 0.14);
      --red: #ff453a;
      --red-soft: rgba(255, 69, 58, 0.14);
      --shadow-toast: 0 12px 36px rgba(0, 0, 0, 0.48), inset 0 1px 0 rgba(255, 255, 255, 0.08);
      --bg-modal: rgba(24, 26, 32, 0.96);
      --bg-tooltip: rgba(36, 38, 46, 0.96);
      --text-tooltip: #f5f5f7;
      --scrim: rgba(0, 0, 0, 0.56);
      --shadow-modal: 0 24px 64px rgba(0, 0, 0, 0.62), inset 0 1px 0 rgba(255, 255, 255, 0.08);
      --shadow-drawer: -14px 0 48px rgba(0, 0, 0, 0.55), inset 1px 0 0 rgba(255, 255, 255, 0.07);
      --shadow-dropdown: 0 14px 38px rgba(0, 0, 0, 0.52), inset 0 1px 0 rgba(255, 255, 255, 0.08);
      --spotlight-color: rgba(77, 163, 255, 0.13);
      --spotlight-border: rgba(77, 163, 255, 0.34);
      --card-hover-shadow: 0 10px 28px rgba(0, 0, 0, 0.38);
    }

    * { box-sizing: border-box; -webkit-font-smoothing: antialiased; -webkit-tap-highlight-color: transparent; }
    button, a, input, select, [data-action] { touch-action: manipulation; }

    ::-webkit-scrollbar { width: 8px; height: 8px; }
    ::-webkit-scrollbar-track, ::-webkit-scrollbar-corner { background: transparent; }
    ::-webkit-scrollbar-thumb {
      background-color: transparent;
      border-radius: 999px;
      border: 2px solid transparent;
      background-clip: content-box;
    }
    *:hover::-webkit-scrollbar-thumb,
    body:hover::-webkit-scrollbar-thumb {
      background-color: rgba(120, 120, 128, 0.28);
    }
    [data-theme="dark"] *:hover::-webkit-scrollbar-thumb,
    [data-theme="dark"] body:hover::-webkit-scrollbar-thumb,
    .dark *:hover::-webkit-scrollbar-thumb,
    .dark body:hover::-webkit-scrollbar-thumb {
      background-color: rgba(255, 255, 255, 0.22);
    }
    ::-webkit-scrollbar-thumb:hover {
      background-color: rgba(120, 120, 128, 0.48) !important;
    }
    [data-theme="dark"] ::-webkit-scrollbar-thumb:hover,
    .dark ::-webkit-scrollbar-thumb:hover {
      background-color: rgba(255, 255, 255, 0.38) !important;
    }

    body {
      margin: 0; padding: 0;
      background: var(--bg-canvas);
      color: var(--text-primary);
      font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "PingFang SC", "Hiragino Sans GB", "Noto Sans SC", system-ui, sans-serif;
      font-optical-sizing: auto;
      font-size: 14px; line-height: 1.55; letter-spacing: 0;
      line-break: strict;
    }

    h1, h2, h3 {
      margin: 0;
      font-weight: 600;
      text-wrap: balance;
    }
    h1 { font-size: 22px; line-height: 1.25; letter-spacing: -0.02em; }
    h2 { font-size: 17.5px; line-height: 1.3; letter-spacing: -0.015em; }
    h3 { font-size: 15.5px; line-height: 1.35; letter-spacing: -0.01em; }

    .secondary { font-size: 13.5px; color: var(--text-secondary); line-height: 1.55; }
    .muted { font-size: 13px; color: var(--text-muted); line-height: 1.5; letter-spacing: 0.005em; }
    .num, .mono {
      font-family: "SF Mono", ui-monospace, Menlo, monospace;
      font-variant-numeric: tabular-nums;
    }

    .ico {
      width: 16px; height: 16px;
      display: inline-block; flex-shrink: 0;
      vertical-align: middle;
    }
    .dot {
      width: 6px; height: 6px; border-radius: 50%;
      display: inline-block; flex-shrink: 0;
      background: var(--text-muted);
    }
    .dot.green { background: var(--green); }
    .dot.amber { background: var(--amber); }
    .dot.red { background: var(--red); }
    .dot.blue { background: var(--accent); }

    .shell {
      min-height: 100vh;
      display: flex; flex-direction: column; gap: 24px; padding-bottom: 36px;
      background-color: var(--bg-canvas);
      background-image: var(--ambient-glow);
    }

    /* Apple.com Ultra-Thin Centered Top Navigation Bar */
    .topbar {
      position: sticky; top: 0; z-index: 30;
      height: 52px; padding: 0 28px;
      background: var(--bg-chrome);
      backdrop-filter: blur(20px) saturate(180%);
      -webkit-backdrop-filter: blur(20px) saturate(180%);
      border-bottom: 1px solid var(--border-hairline);
      display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 12px;
      transition: height 200ms var(--ease), box-shadow 200ms var(--ease), border-color 200ms var(--ease), background-color 200ms var(--ease);
    }
    .topbar.scrolled {
      height: 44px;
      border-bottom-color: var(--border-section);
      box-shadow: 0 4px 18px rgba(0, 0, 0, 0.06);
    }
    [data-theme="dark"] .topbar.scrolled,
    .dark .topbar.scrolled {
      box-shadow: 0 4px 22px rgba(0, 0, 0, 0.36);
    }

    .nav-left {
      display: flex; align-items: center; gap: 8px;
      font-size: 12.5px; color: var(--text-muted); white-space: nowrap;
      min-width: 0;
    }
    .nav-left svg { color: var(--accent); flex-shrink: 0; }

    .nav-center {
      position: relative;
      display: flex; align-items: center; gap: 28px; height: 52px;
      transition: height 200ms var(--ease);
    }
    .topbar.scrolled .nav-center { height: 44px; }
    .nav-link {
      position: relative; z-index: 1;
      background: transparent; border: none;
      height: 52px; padding: 0 2px;
      font: inherit; font-size: 13px; font-weight: 500;
      color: var(--text-secondary);
      cursor: pointer;
      display: inline-flex; align-items: center; white-space: nowrap;
      transition: color 150ms var(--ease), height 200ms var(--ease), transform 100ms ease-out;
    }
    .topbar.scrolled .nav-link { height: 44px; }
    .nav-link:hover { color: var(--text-primary); }
    .nav-link:active { transform: scale(0.97); transition: transform 100ms ease-out; }
    .nav-link.active {
      color: var(--text-primary);
      font-weight: 600;
    }
    .nav-indicator {
      position: absolute; left: 0; bottom: 0; height: 2px;
      border-radius: 2px 2px 0 0;
      background: var(--accent-bar);
      pointer-events: none;
      opacity: 0;
      will-change: transform, width;
    }
    [data-seg-ready="0"] .nav-link.active::after {
      content: ""; position: absolute; left: 0; right: 0; bottom: 0; height: 2px;
      background: var(--accent-bar); border-radius: 2px 2px 0 0;
    }

    .nav-right {
      display: flex; justify-content: flex-end; align-items: center; gap: 14px;
      white-space: nowrap;
    }
    .nav-dd-wrap {
      position: relative;
      display: inline-flex; align-items: center;
    }
    .nav-action {
      background: transparent; border: none; padding: 4px 2px;
      font: inherit; font-size: 12.5px; font-weight: 500;
      color: var(--accent); cursor: pointer;
      display: inline-flex; align-items: center; gap: 5px; white-space: nowrap;
      transition: opacity 140ms var(--ease), transform 100ms ease-out;
    }
    .nav-action:hover:not(:disabled) { opacity: 0.78; }
    .nav-action:active:not(:disabled) { transform: scale(0.96); }
    .nav-action:disabled { opacity: 0.45; cursor: not-allowed; }
    @media (max-width: 680px) {
      .topbar { padding: 0 16px; }
      .nav-center { gap: 18px; }
    }
    @media (max-width: 560px) {
      .topbar { grid-template-columns: 1fr auto; }
      .nav-left { display: none; }
      .nav-center { justify-self: start; gap: 14px; }
      .nav-right { gap: 10px; }
    }

    /* Centered Editorial Container */
    .view-stage,
    .shell-footer {
      width: 100%; max-width: 980px; margin: 0 auto; padding: 0 28px;
      min-width: 0;
    }
    @media (max-width: 640px) {
      .view-stage,
      .shell-footer { padding: 0 16px; }
    }

    /* Directional View Entrance & Origin-Anchored Panels */
    @keyframes slide-in-right {
      from { opacity: 0; transform: translateX(14px); }
      to { opacity: 1; transform: translateX(0); }
    }
    @keyframes slide-in-left {
      from { opacity: 0; transform: translateX(-14px); }
      to { opacity: 1; transform: translateX(0); }
    }
    @keyframes fade-in-subtle {
      from { opacity: 0; }
      to { opacity: 1; }
    }
    @keyframes panel-reveal-in {
      from { opacity: 0; transform: translateY(-4px) scale(0.985); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }
    @keyframes materialize-in {
      from { opacity: 0; transform: scale(0.96) translateY(-4px); }
      to { opacity: 1; transform: scale(1) translateY(0); }
    }
    .view-enter-right { animation: slide-in-right 220ms var(--ease) both; }
    .view-enter-left { animation: slide-in-left 220ms var(--ease) both; }
    .view-enter-fade { animation: fade-in-subtle 180ms var(--ease) both; }
    .panel-reveal {
      transform-origin: top center;
      animation: panel-reveal-in 180ms var(--ease) both;
    }

    /* Centered Hero Crest Stage */
    .hero-stage {
      display: flex; flex-direction: column; align-items: center; text-align: center;
      padding: 6px 0 4px;
    }
    .crest-halo {
      width: 68px; height: 68px; border-radius: 50%;
      background: radial-gradient(circle, rgba(0, 91, 172, 0.24) 0%, rgba(0, 91, 172, 0.03) 70%);
      display: grid; place-items: center;
      color: var(--accent);
      margin-bottom: 12px;
    }
    .hero-title {
      font-size: 28px; font-weight: 700; letter-spacing: -0.025em; line-height: 1.2;
      color: var(--text-primary);
    }
    .hero-meta {
      font-size: 13px; color: var(--text-muted); margin-top: 6px;
      display: flex; align-items: center; justify-content: center; gap: 8px; flex-wrap: wrap;
    }

    /* Customizable Flat Glass Quick Bar (0px outer border) */
    .glass-bar {
      display: grid; grid-template-columns: repeat(var(--gb-cols, 4), minmax(0, 1fr));
      background: var(--bg-glass);
      border-radius: 14px;
      overflow: hidden;
    }
    .gb-item {
      padding: 15px 18px;
      display: flex; flex-direction: column; justify-content: space-between; gap: 5px;
      text-align: left;
      background: transparent; border: none; color: inherit; font: inherit;
      cursor: pointer; position: relative; overflow: hidden;
      transition: background-color 150ms var(--ease), transform 150ms var(--ease);
    }
    .gb-item + .gb-item::before {
      content: ""; position: absolute; left: 0; top: 14px; bottom: 14px; width: 1px;
      background: var(--border-hairline);
    }
    .gb-item:hover { background: var(--bg-glass-hover); transform: translateY(-1px); }
    .gb-item:active { transform: scale(0.985); transition: transform 100ms ease-out; }
    .gb-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; width: 100%; }
    .gb-title { font-size: 13px; font-weight: 500; color: var(--text-muted); }
    .gb-val { font-size: 19px; font-weight: 600; color: var(--text-primary); letter-spacing: -0.015em; line-height: 1.25; }
    .gb-sub { font-size: 12.5px; color: var(--text-muted); line-height: 1.4; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .gb-arrow {
      color: var(--text-muted); opacity: 0.6; flex-shrink: 0;
      transition: transform 150ms var(--ease), opacity 150ms var(--ease);
    }
    .gb-item:hover .gb-arrow { transform: translate(1.5px, -1.5px); opacity: 1; }
    @media (max-width: 720px) {
      .glass-bar { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .gb-item:nth-child(odd)::before { display: none; }
      .gb-item:nth-child(n+3) { border-top: 1px solid var(--border-hairline); }
    }

    /* Borderless Editorial Grid & Rows */
    .editorial-grid {
      display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 44px;
      align-items: start;
    }
    @media (max-width: 740px) {
      .editorial-grid { grid-template-columns: 1fr; gap: 28px; }
    }
    .ed-section { display: flex; flex-direction: column; min-width: 0; }
    .ed-head {
      display: flex; align-items: baseline; justify-content: space-between; gap: 12px;
      padding-bottom: 10px; border-bottom: 1px solid var(--border-section);
      margin-bottom: 6px; flex-wrap: wrap;
    }
    .editorial-grid .ed-head { align-items: center; min-height: 36px; flex-wrap: nowrap; }
    .ed-h2 { font-size: 17.5px; font-weight: 600; letter-spacing: -0.015em; color: var(--text-primary); }
    .text-link {
      background: transparent; border: none; padding: 2px 0;
      font: inherit; font-size: 13px; font-weight: 500;
      color: var(--accent); cursor: pointer;
      display: inline-flex; align-items: center; gap: 4px;
      transition: opacity 140ms var(--ease);
    }
    .text-link:hover:not(:disabled) { opacity: 0.78; }
    .text-link:disabled { opacity: 0.45; cursor: not-allowed; }

    .ed-row {
      display: flex; align-items: center; justify-content: space-between; gap: 12px;
      padding: 11px 8px; margin: 0 -8px;
      border-bottom: 1px solid var(--border-hairline);
      border-radius: 8px;
      transition: background-color 140ms var(--ease);
    }
    .ed-row:last-child { border-bottom-color: transparent; }
    .ed-row.clickable { cursor: pointer; }
    .ed-row:hover { background: var(--bg-glass); }
    .ed-row-main {
      background: transparent; border: none; padding: 0; margin: 0;
      text-align: left; color: inherit; font: inherit;
      display: flex; align-items: flex-start; gap: 12px; min-width: 0; flex: 1;
      cursor: pointer;
    }
    .ed-left { display: flex; align-items: flex-start; gap: 12px; min-width: 0; flex: 1; }
    .ed-dot {
      width: 8px; height: 8px; border-radius: 50%; margin-top: 6px; flex-shrink: 0;
      background: var(--accent);
    }
    .ed-dot.live { background: var(--accent-bar); box-shadow: 0 0 8px rgba(56, 139, 255, 0.55); }
    .ed-dot.green { background: var(--green); }
    .ed-dot.amber { background: var(--amber); }
    .ed-dot.red { background: var(--red); }
    .ed-dot.muted { background: var(--text-muted); opacity: 0.55; }
    .ed-title {
      font-size: 15px; font-weight: 500; color: var(--text-primary);
      overflow: hidden; text-overflow: ellipsis;
    }
    .ed-sub { font-size: 13px; color: var(--text-muted); margin-top: 2px; line-height: 1.45; }
    .ed-tag {
      font-size: 13px; font-weight: 500; color: var(--accent);
      white-space: nowrap; flex-shrink: 0;
    }
    .ed-tag.muted { color: var(--text-secondary); }
    .ed-tag.green { color: var(--green); }
    .ed-tag.amber { color: var(--amber); }
    .ed-tag.red { color: var(--red); }

    /* Open Bottom Status Band */
    .status-band {
      display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap;
      gap: 16px 24px;
      padding-top: 16px; border-top: 1px solid var(--border-section);
    }
    .stat-pair {
      background: transparent; border: none; padding: 4px 8px; margin: -4px -8px;
      border-radius: 8px; cursor: pointer; font: inherit;
      display: inline-flex; align-items: baseline; gap: 10px;
      transition: background-color 140ms var(--ease);
    }
    .stat-pair:hover:not(:disabled) { background: var(--bg-glass); }
    .stat-pair:disabled { cursor: wait; opacity: 0.65; }
    .stat-k { font-size: 12.5px; color: var(--text-muted); }
    .stat-v { font-size: 18px; font-weight: 600; color: var(--text-primary); letter-spacing: -0.01em; }
    .stat-v.muted { color: var(--text-muted); font-size: 15px; font-weight: 500; }

    /* Sub-navigation Underline Strip (Campus / Workflows) */
    .sub-nav {
      position: relative;
      display: inline-flex; align-items: center; gap: 22px;
      border-bottom: 1px solid var(--border-hairline);
    }
    .sub-nav .nav-link { height: 36px; font-size: 13.5px; }

    /* Tonal Category Pills (Borderless) */
    .cat-switcher { display: flex; gap: 6px; flex-wrap: wrap; padding: 2px 0; }
    .cat-pill {
      height: 30px; padding: 0 12px; border-radius: 980px;
      border: none; background: transparent; color: var(--text-secondary);
      font: inherit; font-size: 13px; font-weight: 500; cursor: pointer;
      display: inline-flex; align-items: center; gap: 6px;
      transition: background-color 150ms var(--ease), color 150ms var(--ease), transform 100ms ease-out;
    }
    .cat-pill:hover { color: var(--text-primary); background: var(--bg-glass); }
    .cat-pill:active { transform: scale(0.97); }
    .cat-pill.active {
      background: var(--accent-soft); color: var(--accent); font-weight: 600;
    }

    /* Borderless 2-Column Editorial Links Grid */
    .links-grid {
      display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 2px 32px;
    }
    @media (max-width: 660px) {
      .links-grid { grid-template-columns: 1fr; }
    }
    .link-card {
      display: flex; flex-direction: column; justify-content: space-between; gap: 8px;
      padding: 12px 8px; margin: 0 -8px;
      background: transparent; border: none; border-bottom: 1px solid var(--border-hairline);
      border-radius: 8px;
      transition: background-color 150ms var(--ease);
    }
    .link-card:hover { background: var(--bg-glass); }
    .link-main {
      cursor: pointer; background: none; border: none; padding: 0; text-align: left;
      color: inherit; font: inherit; width: 100%;
    }
    .link-title { font-weight: 500; font-size: 14px; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; color: var(--text-primary); }
    .link-desc { font-size: 12px; color: var(--text-muted); margin-top: 3px; line-height: 1.45; }
    .link-actions { display: flex; gap: 2px; align-items: center; flex-shrink: 0; }
    .icon-btn {
      width: 28px; height: 28px;
      border: none; background: transparent; color: var(--text-muted);
      cursor: pointer; padding: 0; border-radius: 6px;
      display: inline-flex; align-items: center; justify-content: center;
      transition: background-color 140ms var(--ease), color 140ms var(--ease), transform 100ms ease-out;
    }
    .icon-btn:hover { background: var(--bg-glass-hover); color: var(--text-primary); }
    .icon-btn:active { transform: scale(0.92); }
    .icon-btn.pinned { color: var(--amber); }

    .pin-strip { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .pin-chip {
      height: 28px; padding: 0 11px; border-radius: 980px;
      display: inline-flex; align-items: center; gap: 5px;
      border: none;
      background: var(--bg-glass); color: var(--text-secondary);
      font: inherit; font-size: 12px; font-weight: 500; cursor: pointer;
      transition: background-color 150ms var(--ease), color 150ms var(--ease), transform 100ms ease-out;
    }
    .pin-chip:hover {
      background: var(--accent-soft); color: var(--accent);
    }
    .pin-chip:active { transform: scale(0.97); }

    .warn-banner {
      display: flex; align-items: center; gap: 8px;
      padding: 10px 14px; border-radius: 10px; font-size: 12px; font-weight: 500;
      background: var(--amber-soft); color: var(--amber);
    }

    /* Soft Tonal Container (0px harsh border) */
    .surface-soft {
      background: var(--bg-glass);
      border-radius: 12px;
      padding: 16px;
    }

    .layout { display: grid; grid-template-columns: 204px minmax(0, 1fr); gap: 30px; align-items: start; }
    .side-rail {
      border-right: 1px solid var(--border-hairline);
      padding-right: 18px;
      min-width: 0;
    }
    @media (max-width: 820px) {
      .layout { grid-template-columns: 1fr; gap: 16px; }
      .side-rail { border-right: none; border-bottom: 1px solid var(--border-hairline); padding-right: 0; padding-bottom: 12px; }
      .unit-list { max-height: 168px; }
    }

    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 36px; align-items: start; }
    @media (max-width: 720px) { .grid-2 { grid-template-columns: 1fr; gap: 24px; } }

    .stack { display: flex; flex-direction: column; gap: 12px; min-width: 0; }
    .stack-lg { display: flex; flex-direction: column; gap: 22px; min-width: 0; }
    .stack-sm { display: flex; flex-direction: column; gap: 8px; }
    .row { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
    .between { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }

    .group-title {
      font-size: 11.5px; font-weight: 600; color: var(--text-muted);
      margin: 14px 10px 6px; letter-spacing: 0.01em;
    }
    .unit-list { display: flex; flex-direction: column; gap: 2px; max-height: 66vh; overflow-y: auto; }
    .unit-item {
      width: 100%; min-height: 34px; text-align: left; padding: 7px 10px; border-radius: 8px;
      border: none; background: transparent; color: var(--text-secondary);
      cursor: pointer; font: inherit; font-size: 13px;
      display: flex; justify-content: space-between; align-items: center; gap: 8px;
      transition: background-color 140ms var(--ease), color 140ms var(--ease), transform 100ms ease-out;
    }
    .unit-item:hover { background: var(--bg-glass); color: var(--text-primary); }
    .unit-item:active { transform: scale(0.99); }
    .unit-item.active {
      background: var(--accent-soft);
      color: var(--accent); font-weight: 600;
    }
    .unit-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .unit-count { font-size: 11.5px; color: var(--text-muted); opacity: 0.8; flex-shrink: 0; }

    .badge {
      display: inline-flex; align-items: center; gap: 5px;
      font-size: 11.5px; font-weight: 500; padding: 2px 8px; border-radius: 980px; flex-shrink: 0;
      background: var(--bg-glass); color: var(--text-secondary);
    }
    .badge.blue { background: var(--accent-soft); color: var(--accent); }
    .badge.green { background: var(--green-soft); color: var(--green); }
    .badge.amber { background: var(--amber-soft); color: var(--amber); }
    .badge.red { background: var(--red-soft); color: var(--red); }

    /* Borderless Tonal Buttons */
    .btn {
      height: 32px; padding: 0 13px; border-radius: 8px;
      border: none;
      background: var(--bg-glass); color: var(--text-primary);
      font: inherit; font-size: 13px; font-weight: 500; cursor: pointer;
      display: inline-flex; align-items: center; justify-content: center; gap: 6px;
      white-space: nowrap;
      transition: background-color 150ms var(--ease), color 150ms var(--ease), transform 150ms var(--ease), box-shadow 150ms var(--ease);
    }
    .btn:hover:not(:disabled) {
      background: var(--bg-glass-hover);
      transform: translateY(-1px);
      box-shadow: 0 3px 10px rgba(0, 0, 0, 0.06);
    }
    [data-theme="dark"] .btn:hover:not(:disabled),
    .dark .btn:hover:not(:disabled) {
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.28);
    }
    .btn:active:not(:disabled) { transform: scale(0.97); box-shadow: none; }
    .btn:disabled { opacity: 0.45; cursor: not-allowed; }
    .btn-primary { background: var(--accent); color: #ffffff; }
    .btn-primary:hover:not(:disabled) { background: var(--accent-hover); }
    .btn-success { background: var(--green); color: #ffffff; }
    .btn-success:hover:not(:disabled) { opacity: 0.92; }
    .btn-danger { background: var(--red); color: #ffffff; }
    .btn-danger:hover:not(:disabled) { opacity: 0.92; }
    .btn-sm { height: 28px; padding: 0 10px; border-radius: 7px; font-size: 12px; }

    .input, .select {
      height: 34px; padding: 0 12px; border-radius: 8px;
      border: 1px solid var(--border-hairline);
      background: var(--bg-glass); color: var(--text-primary);
      font: inherit; font-size: 13px;
      transition: border-color 150ms var(--ease), background-color 150ms var(--ease);
    }
    .input:focus, .select:focus {
      outline: 2px solid var(--accent);
      outline-offset: 1px;
      border-color: var(--accent);
    }
    .input.invalid { border-color: var(--red); }
    .textarea {
      width: 100%; min-height: 128px; padding: 9px 12px; border-radius: 10px;
      border: 1px solid var(--border-hairline);
      background: var(--bg-glass); color: var(--text-primary);
      font: inherit; font-size: 13px; line-height: 1.55; resize: vertical;
      transition: border-color 150ms var(--ease), background-color 150ms var(--ease);
    }
    .textarea:focus {
      outline: 2px solid var(--accent);
      outline-offset: 1px;
      border-color: var(--accent);
    }
    .check-list {
      max-height: 230px; overflow-y: auto; display: flex; flex-direction: column; gap: 4px;
      padding: 6px; border-radius: 10px; background: var(--bg-glass);
      border: 1px solid var(--border-hairline);
    }
    .check-row {
      display: flex; align-items: center; justify-content: space-between; gap: 10px;
      padding: 7px 10px; border-radius: 8px; cursor: pointer; font-size: 13px;
      transition: background-color 120ms var(--ease);
    }
    .check-row:hover { background: var(--bg-glass-hover); }
    .check-row-left { display: flex; align-items: center; gap: 9px; min-width: 0; flex: 1; }
    .cat-row {
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      padding: 8px 10px; border-radius: 9px; background: var(--bg-glass);
      border: 1px solid var(--border-hairline);
    }
    .field-hint { font-size: 12px; color: var(--red); margin-top: 4px; }
    :focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }

    .layers-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
    @media (max-width: 600px) { .layers-grid { grid-template-columns: 1fr; } }
    .layer-box {
      background: var(--bg-glass); border: none;
      border-radius: 12px; padding: 14px 16px;
      display: flex; flex-direction: column; gap: 8px;
    }
    .file-list { max-height: 176px; overflow-y: auto; display: flex; flex-direction: column; gap: 2px; }
    .file-row {
      display: flex; justify-content: space-between; align-items: center; gap: 8px; font-size: 12.5px;
      padding: 6px 8px; border-radius: 7px;
      transition: background-color 140ms var(--ease);
    }
    .file-row:hover { background: var(--bg-glass); }
    .file-name {
      display: inline-flex; align-items: center; gap: 8px; min-width: 0;
      overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    }

    .pre {
      margin: 0; white-space: pre-wrap; word-break: break-word;
      font-family: "SF Mono", ui-monospace, Menlo, monospace; font-size: 12px; line-height: 1.65;
      background: var(--bg-glass); border: none;
      border-radius: 10px; padding: 14px 16px; max-height: 260px; overflow-y: auto;
    }
    .wf-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 36px; }
    @media (max-width: 720px) { .wf-grid { grid-template-columns: 1fr; gap: 24px; } }
    .step-item {
      display: flex; gap: 12px; align-items: flex-start;
      padding: 10px 4px;
      border-bottom: 1px solid var(--border-hairline);
    }
    .step-item:last-child { border-bottom-color: transparent; }
    .step-num {
      width: 22px; height: 22px; border-radius: 50%; flex-shrink: 0;
      display: inline-flex; align-items: center; justify-content: center;
      font-size: 11.5px; font-weight: 600;
      font-variant-numeric: tabular-nums;
      background: var(--accent-soft); color: var(--accent);
      margin-top: 1px;
    }

    /* Campus Scheme 3: Featured Portal + 3-Col Directory Index */
    .portal-top {
      display: flex; align-items: center; justify-content: space-between;
      gap: 14px; flex-wrap: wrap;
    }
    .svc-links {
      display: flex; align-items: center; gap: 16px; flex-wrap: wrap; font-size: 12.5px;
    }
    .svc-label { font-weight: 600; color: var(--text-primary); }
    .svc-link {
      background: transparent; border: none; padding: 2px 0;
      font: inherit; font-size: 12.5px; font-weight: 500;
      color: var(--accent); cursor: pointer;
      transition: opacity 140ms var(--ease);
    }
    .svc-link:hover { opacity: 0.78; }
    .svc-link.active {
      color: var(--text-primary); font-weight: 600;
      text-decoration: underline; text-underline-offset: 5px;
      text-decoration-thickness: 2px; text-decoration-color: var(--accent-bar);
    }
    .search-pill {
      height: 32px; width: 200px; padding: 0 13px; border-radius: 980px;
      border: 1px solid var(--border-hairline);
      background: var(--bg-glass); color: var(--text-primary);
      font: inherit; font-size: 12.5px;
      transition: border-color 150ms var(--ease), width 180ms var(--ease);
    }
    .search-pill:focus {
      outline: 2px solid var(--accent); outline-offset: 1px; border-color: var(--accent);
    }
    .pill-btn {
      height: 30px; padding: 0 13px; border-radius: 980px; border: none;
      background: var(--bg-glass); color: var(--text-primary);
      font: inherit; font-size: 12.5px; font-weight: 500; cursor: pointer;
      display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; flex-shrink: 0;
      transition: background-color 140ms var(--ease), transform 150ms var(--ease), box-shadow 150ms var(--ease);
    }
    .pill-btn:hover:not(:disabled) {
      background: var(--bg-glass-hover);
      transform: translateY(-1px);
      box-shadow: 0 3px 10px rgba(0, 0, 0, 0.06);
    }
    [data-theme="dark"] .pill-btn:hover:not(:disabled),
    .dark .pill-btn:hover:not(:disabled) {
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.28);
    }
    .pill-btn:active:not(:disabled) { transform: scale(0.97); box-shadow: none; }
    .pill-btn:disabled { opacity: 0.45; cursor: not-allowed; }
    .pill-btn.primary { background: var(--accent); color: #ffffff; font-weight: 600; }
    .pill-btn.primary:hover:not(:disabled) { background: var(--accent-hover); }
    .pill-btn.success { background: var(--green); color: #ffffff; font-weight: 600; }
    .pill-btn.success:hover:not(:disabled) { opacity: 0.92; }

    .featured-grid {
      display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px;
    }
    @media (max-width: 760px) { .featured-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    @media (max-width: 460px) { .featured-grid { grid-template-columns: 1fr; } }
    .f-tile {
      position: relative; overflow: hidden;
      background: var(--bg-glass);
      border: 1px solid var(--border-hairline);
      border-radius: 14px; padding: 15px 17px;
      display: flex; flex-direction: column; justify-content: space-between; gap: 12px;
      transition: background-color 150ms var(--ease), transform 150ms var(--ease), box-shadow 150ms var(--ease), border-color 150ms var(--ease);
    }
    .f-tile:hover {
      background: var(--bg-glass-hover);
      transform: translateY(-2px);
      box-shadow: var(--card-hover-shadow);
      border-color: var(--border-section);
    }
    .f-tile-main {
      background: none; border: none; padding: 0; margin: 0; width: 100%;
      text-align: left; color: inherit; font: inherit; cursor: pointer;
      display: flex; flex-direction: column; gap: 12px;
    }
    .f-title { font-size: 15px; font-weight: 600; color: var(--text-primary); }

    /* Cursor Spotlight (Scoped to Quick Bar & Featured Cards) */
    .featured-grid .f-tile::after,
    .glass-bar .gb-item::after {
      content: "";
      position: absolute;
      inset: 0;
      background: radial-gradient(240px circle at var(--mx, 50%) var(--my, 50%), var(--spotlight-color), transparent 70%);
      opacity: 0;
      pointer-events: none;
      transition: opacity 220ms var(--ease);
    }
    .featured-grid.spot-active .f-tile::after,
    .glass-bar.spot-active .gb-item::after {
      opacity: 1;
    }
    .featured-grid .f-tile.spot-item-near {
      border-color: var(--spotlight-border);
    }

    /* Scroll Reveal (First Entry Only) */
    .reveal-pending {
      opacity: 0;
      transform: translateY(14px);
    }
    .reveal-pending.revealed {
      opacity: 1;
      transform: translateY(0);
      transition: opacity 320ms var(--ease) var(--reveal-delay, 0ms), transform 320ms var(--ease) var(--reveal-delay, 0ms);
    }

    /* Campus Directory Anchor Bar & Scroll Spy */
    .anchor-nav {
      position: sticky; top: 44px; z-index: 20;
      display: flex; align-items: center; gap: 6px;
      padding: 8px 4px; margin: 0 -4px;
      overflow-x: auto; scrollbar-width: none;
      background: var(--bg-chrome);
      backdrop-filter: blur(16px) saturate(160%);
      -webkit-backdrop-filter: blur(16px) saturate(160%);
      border-radius: 12px;
    }
    .anchor-nav::-webkit-scrollbar { display: none; }
    .anchor-pill {
      height: 28px; padding: 0 11px; border-radius: 980px; border: none;
      background: var(--bg-glass); color: var(--text-secondary);
      font: inherit; font-size: 12px; font-weight: 500;
      cursor: pointer; white-space: nowrap; flex-shrink: 0;
      display: inline-flex; align-items: center; gap: 5px;
      transition: background-color 150ms var(--ease), color 150ms var(--ease), transform 100ms ease-out;
    }
    .anchor-pill:hover { background: var(--bg-glass-hover); color: var(--text-primary); }
    .anchor-pill:active { transform: scale(0.97); }
    .anchor-pill.active { background: var(--accent-soft); color: var(--accent); font-weight: 600; }

    .dir-cols {
      display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 26px 34px; align-items: start;
    }
    @media (max-width: 780px) { .dir-cols { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    @media (max-width: 520px) { .dir-cols { grid-template-columns: 1fr; } }
    .dir-head {
      display: flex; align-items: baseline; justify-content: space-between; gap: 8px;
      font-size: 15.5px; font-weight: 600; color: var(--text-primary);
      padding-bottom: 9px; border-bottom: 1px solid var(--border-section); margin-bottom: 10px;
    }

    /* Option A: Borderless Chrome-style Circular Shortcut Grid */
    .chrome-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(104px, 1fr));
      gap: 6px 8px;
    }
    @media (max-width: 520px) {
      .chrome-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    }
    .chrome-tile {
      position: relative;
      display: flex; flex-direction: column; align-items: center; text-align: center;
      gap: 8px; padding: 16px 8px 12px;
      border-radius: 14px; background: transparent; border: none;
      transition: background-color 150ms var(--ease), transform 150ms var(--ease), padding 150ms var(--ease);
    }
    .dir-managing .chrome-tile { padding-top: 30px; }
    .chrome-manage-only { display: none; }
    .dir-managing .chrome-manage-only { display: inline-flex; }
    .chrome-tile:hover {
      background: var(--bg-glass);
      transform: translateY(-2px);
    }
    .chrome-tile-main {
      background: none; border: none; padding: 0; margin: 0; color: inherit; font: inherit;
      cursor: pointer; width: 100%;
      display: flex; flex-direction: column; align-items: center; gap: 8px;
    }
    .chrome-icon-wrap { position: relative; display: inline-flex; z-index: 1; }
    .chrome-circle {
      width: 46px; height: 46px; border-radius: 999px;
      background: var(--bg-surface);
      box-shadow: 0 1px 4px rgba(0,0,0,0.07), inset 0 0 0 1px var(--border-hairline);
      display: flex; align-items: center; justify-content: center;
      overflow: hidden;
      transition: box-shadow 160ms var(--ease), transform 160ms var(--ease);
    }
    [data-theme="dark"] .chrome-circle, .dark .chrome-circle {
      background: rgba(255, 255, 255, 0.08);
      box-shadow: 0 1px 4px rgba(0,0,0,0.35), inset 0 0 0 1px rgba(255, 255, 255, 0.10);
    }
    .chrome-tile:hover .chrome-circle {
      box-shadow: 0 5px 14px rgba(0,0,0,0.09), inset 0 0 0 1px var(--spotlight-border);
    }
    .chrome-fav-img { width: 24px; height: 24px; object-fit: contain; display: block; border-radius: 5px; }
    .chrome-live-dot {
      position: absolute; right: -1px; bottom: -1px;
      width: 11px; height: 11px; border-radius: 50%;
      background: var(--accent);
      box-shadow: 0 0 0 2px var(--bg-canvas);
    }
    .chrome-name {
      font-size: 13.5px; font-weight: 500; color: var(--text-primary);
      line-height: 1.3; max-width: 100%;
      overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    }
    .chrome-live-tag {
      font-size: 11.5px; font-weight: 500; color: var(--accent);
      line-height: 1; margin-top: -3px;
    }
    .chrome-acts {
      position: absolute; top: 4px; left: 4px; right: 4px; z-index: 4;
      display: flex; align-items: center; justify-content: flex-end; gap: 1px;
      opacity: 0; pointer-events: none;
      transition: opacity 130ms var(--ease);
    }
    .dir-managing .chrome-acts { justify-content: center; gap: 0; }
    .chrome-acts .icon-btn { width: 22px; height: 22px; }
    .chrome-tile:hover .chrome-acts,
    .chrome-tile:has(:focus-visible) .chrome-acts,
    .dir-managing .chrome-acts { opacity: 1; pointer-events: auto; }
    @media (hover: none) { .chrome-acts { opacity: 1; pointer-events: auto; } }

    .chrome-tile.is-dragging, .gb-item.is-dragging, .order-chip.is-dragging {
      opacity: 0.38; transform: scale(0.95);
    }
    .chrome-tile.is-drop-target, .gb-item.is-drop-target, .order-chip.is-drop-target {
      background: var(--accent-soft);
      box-shadow: inset 0 0 0 1.5px var(--accent);
    }
    .gb-item[draggable="true"] { cursor: grab; }
    .gb-item[draggable="true"]:active { cursor: grabbing; }

    .order-chip {
      height: 28px; padding: 0 6px 0 10px; border-radius: 980px;
      background: var(--bg-surface);
      box-shadow: inset 0 0 0 1px var(--border-hairline);
      color: var(--text-primary);
      font-size: 12.5px; font-weight: 500;
      display: inline-flex; align-items: center; gap: 4px;
      cursor: grab; user-select: none;
      transition: background-color 140ms var(--ease), box-shadow 140ms var(--ease), opacity 140ms var(--ease), transform 140ms var(--ease);
    }
    .order-chip:hover { background: var(--bg-glass-hover); }
    .order-chip:active { cursor: grabbing; }
    .order-chip-btn {
      width: 20px; height: 20px; border-radius: 999px; border: none;
      background: transparent; color: var(--text-muted);
      display: inline-flex; align-items: center; justify-content: center;
      cursor: pointer; padding: 0;
      transition: background-color 120ms var(--ease), color 120ms var(--ease);
    }
    .order-chip-btn:hover:not(:disabled) { background: var(--bg-glass-hover); color: var(--text-primary); }
    .order-chip-btn:disabled { opacity: 0.28; cursor: default; }

    .route-pill {
      height: 26px; padding: 0 10px; border-radius: 980px; border: none;
      background: var(--bg-glass); color: var(--text-muted);
      font: inherit; font-size: 12.5px; font-weight: 500; cursor: pointer;
      display: inline-flex; align-items: center; gap: 4px;
      transition: background-color 140ms var(--ease), color 140ms var(--ease);
    }
    .route-pill:hover { background: var(--bg-glass-hover); color: var(--text-primary); }
    .route-pill.active { background: var(--accent-soft); color: var(--accent); font-weight: 600; }

    .files-search-wrap { position: relative; margin-bottom: 10px; }
    .files-search-input {
      width: 100%; height: 32px; padding: 0 28px 0 12px; border-radius: 980px;
      border: none; background: var(--bg-glass); color: var(--text-primary);
      font: inherit; font-size: 13px;
      transition: background-color 140ms var(--ease);
    }
    .files-search-input:focus { outline: 2px solid var(--accent); outline-offset: 1px; background: var(--bg-glass-hover); }
    .files-search-clear {
      position: absolute; right: 6px; top: 50%; transform: translateY(-50%);
      width: 20px; height: 20px; border-radius: 50%; border: none; background: transparent;
      color: var(--text-muted); cursor: pointer; display: inline-flex; align-items: center; justify-content: center;
    }
    .files-search-clear:hover { color: var(--text-primary); }
    .dir-link-wrap { border-bottom: 1px solid var(--border-hairline); }
    .dir-link-wrap:last-child { border-bottom-color: transparent; }
    .dir-link {
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      padding: 7px 6px; margin: 0 -6px; border-radius: 7px;
      transition: background-color 140ms var(--ease);
    }
    .dir-link:hover { background: var(--bg-glass); }
    .dir-link-btn {
      flex: 1; min-width: 0; text-align: left; font-size: 13.5px; color: var(--text-primary);
      background: none; border: none; padding: 0; cursor: pointer; font: inherit;
      display: flex; align-items: center; gap: 6px;
    }
    .dir-link-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .dir-hover-acts {
      display: inline-flex; align-items: center; gap: 2px;
      opacity: 0; transition: opacity 120ms var(--ease); flex-shrink: 0;
    }
    .dir-link:hover .dir-hover-acts,
    .f-tile:hover .dir-hover-acts,
    .dir-managing .dir-hover-acts,
    .dir-link:focus-within .dir-hover-acts,
    .f-tile:focus-within .dir-hover-acts { opacity: 1; }
    .dir-arrow {
      color: var(--text-muted); opacity: 0.65; flex-shrink: 0; display: inline-flex; align-items: center;
      transition: transform 150ms var(--ease), opacity 150ms var(--ease);
    }
    .dir-link:hover .dir-arrow,
    .f-tile:hover .dir-arrow {
      transform: translate(1.5px, -1.5px);
      opacity: 1;
    }

    /* Files Scheme 1: Finder Table */
    .layer-tabs {
      width: 100%; min-width: 0; display: flex; align-items: center; justify-content: space-between; gap: 12px;
      border-bottom: 1px solid var(--border-hairline); flex-wrap: wrap;
    }
    .layer-tabs .sub-nav {
      border-bottom: none; gap: 18px;
      max-width: 100%; overflow-x: auto; scrollbar-width: none;
    }
    .layer-tabs .sub-nav::-webkit-scrollbar { display: none; }
    .files-pane {
      display: flex; flex-direction: column; gap: 18px; min-width: 0;
      height: clamp(420px, calc(100vh - 205px), 760px);
    }
    .files-pane > :not(.finder-table) { flex-shrink: 0; }
    @media (max-width: 820px) {
      .files-pane { height: auto; }
      .finder-table { max-height: 360px; }
    }
    .finder-table {
      display: flex; flex-direction: column; min-width: 0;
      flex: 1; min-height: 0; overflow-y: auto; overflow-x: hidden;
      padding: 0 6px;
    }
    .finder-row {
      display: grid; grid-template-columns: minmax(0, 1fr) 164px 76px; align-items: center; gap: 12px;
      padding: 10px 6px; margin: 0 -6px;
      border-bottom: 1px solid var(--border-hairline); border-radius: 7px;
      font-size: 13.5px; transition: background-color 140ms var(--ease);
    }
    .finder-row.header {
      position: sticky; top: 0; z-index: 2; background: var(--bg-canvas);
      font-size: 11.5px; color: var(--text-muted); padding: 4px 6px 8px;
      border-bottom-color: var(--border-section); border-radius: 0;
    }
    .finder-row:not(.header):hover { background: var(--bg-glass); }
    .finder-row:last-child { border-bottom-color: transparent; }
    @media (max-width: 680px) {
      .finder-row { grid-template-columns: minmax(0, 1fr) 72px; }
      .finder-layer-col { display: none; }
    }
    .finder-footer {
      display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: nowrap;
      padding-top: 12px; border-top: 1px solid var(--border-section); font-size: 12px;
      margin-top: auto; flex-shrink: 0;
    }
    .finder-footer-info {
      display: flex; align-items: center; gap: 8px; min-width: 0; flex: 1;
      overflow: hidden; white-space: nowrap; text-overflow: ellipsis;
    }
    .finder-footer-info > span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .finder-footer .text-link { flex-shrink: 0; white-space: nowrap; }

    /* Workflows Scheme 1: Focus Stepper */
    .wf-bar {
      display: flex; align-items: center; justify-content: space-between; gap: 14px;
      flex-wrap: wrap; border-bottom: 1px solid var(--border-hairline);
    }
    .wf-bar .sub-nav { border-bottom: none; gap: 20px; flex-wrap: wrap; }
    .step-rail {
      display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 24px;
      padding: 18px 0 22px; border-bottom: 1px solid var(--border-section);
    }
    @media (max-width: 720px) { .step-rail { grid-template-columns: 1fr; gap: 16px; } }
    .sr-num { font-size: 20px; font-weight: 700; color: var(--accent); margin-bottom: 6px; line-height: 1.1; }
    .sr-title { font-size: 14.5px; font-weight: 600; color: var(--text-primary); margin-bottom: 5px; }
    .sr-desc { font-size: 12.5px; color: var(--text-muted); line-height: 1.55; }

    /* Maintenance Scheme 2: Centered macOS Settings */
    .settings-col {
      max-width: 720px; width: 100%; margin: 4px auto 0;
      display: flex; flex-direction: column; gap: 28px;
    }
    .settings-head {
      text-align: center; display: flex; flex-direction: column; align-items: center; gap: 4px;
    }
    .text-danger {
      background: transparent; border: none; padding: 2px 0;
      font: inherit; font-size: 12.5px; font-weight: 500;
      color: var(--red); cursor: pointer;
      transition: opacity 140ms var(--ease);
    }
    .text-danger:hover { opacity: 0.78; }

    /* Floating Top-Right Translucent Toast Overlay */
    .toast-stack {
      position: fixed;
      top: 58px;
      right: 20px;
      left: auto;
      transform: none;
      z-index: 70;
      width: min(360px, calc(100vw - 32px));
      display: flex;
      flex-direction: column;
      gap: 8px;
      pointer-events: none;
    }
    @keyframes toast-enter {
      from { opacity: 0; transform: translateX(14px) scale(0.97); }
      to { opacity: 1; transform: translateX(0) scale(1); }
    }
    @keyframes toast-exit {
      from { opacity: 1; transform: translateX(0) scale(1); }
      to { opacity: 0; transform: translateX(16px) scale(0.96); }
    }
    @keyframes spin {
      to { transform: rotate(360deg); }
    }
    .toast {
      pointer-events: auto;
      padding: 11px 14px;
      border-radius: 12px;
      font-weight: 500;
      font-size: 13px;
      background: var(--bg-toast);
      color: var(--text-primary);
      backdrop-filter: blur(18px) saturate(180%);
      -webkit-backdrop-filter: blur(18px) saturate(180%);
      border: 1px solid var(--border-section);
      box-shadow: var(--shadow-toast);
      display: flex; align-items: center; justify-content: space-between; gap: 10px;
      animation: toast-enter 200ms var(--ease) both;
    }
    .toast.exiting {
      animation: toast-exit 180ms var(--ease) forwards;
    }
    .toast-main {
      display: flex; align-items: center; gap: 9px; min-width: 0; flex: 1;
    }
    .toast-text {
      line-height: 1.45; word-break: break-word;
    }
    .toast-icon { flex-shrink: 0; display: inline-flex; align-items: center; color: var(--accent); }
    .toast.ok .toast-icon { color: var(--green); }
    .toast.err {
      color: var(--red);
      border-color: rgba(255, 69, 58, 0.35);
    }
    .toast.err .toast-icon { color: var(--red); }
    .spin-ring {
      width: 14px; height: 14px; border-radius: 50%;
      border: 2px solid var(--border-section);
      border-top-color: var(--accent);
      animation: spin 0.75s linear infinite;
      flex-shrink: 0;
    }
    .toast-close {
      width: 24px; height: 24px; border-radius: 6px; border: none;
      background: transparent; color: var(--text-muted); cursor: pointer;
      display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0;
      transition: background-color 140ms var(--ease), color 140ms var(--ease);
    }
    .toast-close:hover { background: var(--bg-glass-hover); color: var(--text-primary); }

    /* Custom Tooltip */
    .ui-tooltip {
      position: fixed;
      z-index: 80;
      max-width: 260px;
      padding: 6px 10px;
      border-radius: 8px;
      background: var(--bg-tooltip);
      color: var(--text-tooltip);
      border: 1px solid var(--border-section);
      font-size: 12.5px;
      font-weight: 500;
      line-height: 1.45;
      pointer-events: none;
      opacity: 0;
      transform: translate3d(0, 4px, 0) scale(0.96);
      transition: opacity 120ms var(--ease), transform 120ms var(--ease);
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.18);
      word-break: break-word;
    }
    .ui-tooltip.visible {
      opacity: 1;
      transform: translate3d(0, 0, 0) scale(1);
    }

    /* Custom Dropdown Trigger & Floating Menu */
    .dd-trigger {
      height: 34px; padding: 0 11px 0 12px; border-radius: 8px;
      border: 1px solid var(--border-hairline);
      background: var(--bg-glass); color: var(--text-primary);
      font: inherit; font-size: 13px; font-weight: 500;
      cursor: pointer;
      display: inline-flex; align-items: center; justify-content: space-between; gap: 8px;
      white-space: nowrap;
      transition: border-color 150ms var(--ease), background-color 150ms var(--ease);
    }
    .dd-trigger:hover:not(:disabled) {
      background: var(--bg-glass-hover);
      border-color: var(--border-section);
    }
    .dd-trigger[aria-expanded="true"] {
      border-color: var(--accent);
    }
    .dd-trigger-chevron {
      color: var(--text-muted); flex-shrink: 0;
      transition: transform 180ms var(--ease);
    }
    .dd-trigger[aria-expanded="true"] .dd-trigger-chevron {
      transform: rotate(180deg);
      color: var(--accent);
    }
    @keyframes dd-in {
      from { opacity: 0; transform: translateY(-8px) scale(0.98); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }
    @keyframes dd-out {
      from { opacity: 1; transform: translateY(0) scale(1); }
      to { opacity: 0; transform: translateY(-6px) scale(0.98); }
    }
    .dd-menu {
      position: fixed;
      z-index: 65;
      min-width: 170px;
      max-width: min(320px, calc(100vw - 24px));
      max-height: 300px;
      overflow-y: auto;
      padding: 6px;
      border-radius: 12px;
      background: var(--bg-modal);
      backdrop-filter: blur(22px) saturate(180%);
      -webkit-backdrop-filter: blur(22px) saturate(180%);
      border: 1px solid var(--border-section);
      box-shadow: var(--shadow-dropdown);
      transform-origin: top center;
      animation: dd-in 200ms var(--ease) both;
    }
    .dd-menu.closing {
      animation: dd-out 150ms var(--ease) forwards;
      pointer-events: none;
    }
    .dd-section-label {
      padding: 5px 10px 3px;
      font-size: 11px;
      font-weight: 600;
      color: var(--text-muted);
    }
    .dd-divider {
      height: 1px;
      margin: 4px 6px;
      background: var(--border-hairline);
    }
    .dd-item {
      width: 100%;
      border: none;
      background: transparent;
      color: var(--text-primary);
      font: inherit;
      font-size: 13px;
      padding: 8px 10px;
      border-radius: 8px;
      cursor: pointer;
      text-align: left;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      transition: background-color 120ms var(--ease), color 120ms var(--ease);
    }
    .dd-item:hover,
    .dd-item.focused {
      background: var(--bg-glass-hover);
    }
    .dd-item.selected {
      background: var(--accent-soft);
      color: var(--accent);
      font-weight: 600;
    }
    .dd-item-sub {
      font-size: 11.5px;
      color: var(--text-muted);
    }

    /* Unified Modal + Drawer + Responsive Bottom Sheet */
    @keyframes scrim-in { from { opacity: 0; } to { opacity: 1; } }
    @keyframes scrim-out { from { opacity: 1; } to { opacity: 0; } }
    @keyframes modal-in {
      from { opacity: 0; transform: scale(0.95) translateY(8px); }
      to { opacity: 1; transform: scale(1) translateY(0); }
    }
    @keyframes modal-out {
      from { opacity: 1; transform: scale(1) translateY(0); }
      to { opacity: 0; transform: scale(0.96) translateY(6px); }
    }
    @keyframes drawer-in {
      from { transform: translateX(100%); }
      to { transform: translateX(0); }
    }
    @keyframes drawer-out {
      from { transform: translateX(0); }
      to { transform: translateX(100%); }
    }
    @keyframes sheet-in {
      from { transform: translateY(100%); }
      to { transform: translateY(0); }
    }
    @keyframes sheet-out {
      from { transform: translateY(0); }
      to { transform: translateY(100%); }
    }
    .overlay-backdrop {
      position: fixed;
      inset: 0;
      z-index: 60;
      background: var(--scrim);
      backdrop-filter: blur(4px);
      -webkit-backdrop-filter: blur(4px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      animation: scrim-in 180ms var(--ease) both;
    }
    .overlay-backdrop.closing {
      animation: scrim-out 180ms var(--ease) forwards;
      pointer-events: none;
    }
    .overlay-backdrop.no-anim,
    .overlay-backdrop.no-anim .modal-dialog,
    .overlay-backdrop.no-anim .drawer-panel {
      animation: none !important;
    }
    .overlay-backdrop.drawer-mode {
      justify-content: flex-end;
      align-items: stretch;
      padding: 0;
    }
    .modal-dialog {
      width: 100%;
      max-width: 440px;
      max-height: 85vh;
      background: var(--bg-modal);
      border: 1px solid var(--border-section);
      border-radius: 16px;
      box-shadow: var(--shadow-modal);
      display: flex;
      flex-direction: column;
      overflow: hidden;
      animation: modal-in 200ms var(--ease) both;
    }
    .modal-dialog.modal-lg { max-width: 580px; }
    .overlay-backdrop.closing .modal-dialog {
      animation: modal-out 180ms var(--ease) forwards;
    }
    .drawer-panel {
      width: min(460px, 100vw);
      height: 100%;
      background: var(--bg-modal);
      border-left: 1px solid var(--border-section);
      box-shadow: var(--shadow-drawer);
      display: flex;
      flex-direction: column;
      overflow: hidden;
      animation: drawer-in 240ms var(--ease) both;
    }
    .overlay-backdrop.closing .drawer-panel {
      animation: drawer-out 180ms var(--ease) forwards;
    }
    .sheet-handle {
      display: none;
      padding: 10px 0 4px;
      justify-content: center;
      cursor: grab;
      touch-action: none;
      flex-shrink: 0;
    }
    .sheet-handle::before {
      content: "";
      width: 36px;
      height: 4px;
      border-radius: 999px;
      background: var(--border-strong);
    }
    .modal-head, .drawer-head {
      padding: 16px 20px 14px;
      border-bottom: 1px solid var(--border-hairline);
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
      flex-shrink: 0;
    }
    .modal-body, .drawer-body {
      padding: 18px 20px;
      overflow-y: auto;
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 14px;
      min-height: 0;
    }
    .modal-foot, .drawer-foot {
      padding: 12px 20px 16px;
      border-top: 1px solid var(--border-hairline);
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 8px;
      flex-shrink: 0;
    }
    .modal-close {
      width: 28px; height: 28px;
      border: none; border-radius: 7px;
      background: transparent; color: var(--text-muted);
      cursor: pointer;
      display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0;
      transition: background-color 140ms var(--ease), color 140ms var(--ease);
    }
    .modal-close:hover { background: var(--bg-glass-hover); color: var(--text-primary); }

    @media (max-width: 600px) {
      .overlay-backdrop.drawer-mode {
        align-items: flex-end;
        justify-content: center;
      }
      .drawer-panel {
        width: 100%;
        height: auto;
        max-height: 84vh;
        border-left: none;
        border-top: 1px solid var(--border-section);
        border-radius: 18px 18px 0 0;
        box-shadow: 0 -14px 44px rgba(0, 0, 0, 0.28);
        animation: sheet-in 260ms var(--ease) both;
      }
      .overlay-backdrop.closing .drawer-panel {
        animation: sheet-out 180ms var(--ease) forwards;
      }
      .drawer-panel.dragging {
        transition: none !important;
        animation: none !important;
      }
      .sheet-handle {
        display: flex;
      }
      .drawer-head {
        padding-top: 6px;
        touch-action: none;
      }
    }

    /* Back to Top Floating Button with Micro-Magnetic Offset */
    .back-to-top {
      position: fixed;
      right: 20px;
      bottom: 20px;
      z-index: 35;
      width: 40px;
      height: 40px;
      border-radius: 50%;
      border: 1px solid var(--border-section);
      background: var(--bg-toast);
      color: var(--text-primary);
      backdrop-filter: blur(18px) saturate(180%);
      -webkit-backdrop-filter: blur(18px) saturate(180%);
      box-shadow: var(--shadow-toast);
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      opacity: 0;
      pointer-events: none;
      transform: translate3d(0, 10px, 0) scale(0.92);
      transition: opacity 200ms var(--ease), transform 200ms var(--ease), background-color 150ms var(--ease), border-color 150ms var(--ease);
    }
    .back-to-top.visible {
      opacity: 1;
      pointer-events: auto;
      transform: translate3d(var(--mag-x, 0px), var(--mag-y, 0px), 0) scale(1);
    }
    .back-to-top.visible:hover {
      border-color: var(--accent);
      color: var(--accent);
      transform: translate3d(var(--mag-x, 0px), calc(var(--mag-y, 0px) - 2px), 0) scale(1.03);
    }
    .back-to-top.visible:active {
      transform: translate3d(var(--mag-x, 0px), var(--mag-y, 0px), 0) scale(0.95);
    }

    .shell-footer {
      display: flex; justify-content: space-between; align-items: center;
      padding-top: 8px;
      color: var(--text-muted); font-size: 12px; letter-spacing: 0.01em;
    }

    /* Accessibility Triplet */
    @media (prefers-reduced-motion: reduce) {
      .view-enter-right,
      .view-enter-left,
      .view-enter-fade,
      .panel-reveal,
      .toast,
      .toast.exiting,
      .overlay-backdrop,
      .overlay-backdrop.closing,
      .modal-dialog,
      .drawer-panel,
      .dd-menu,
      .dd-menu.closing {
        animation: fade-in-subtle 160ms ease both !important;
        transform: none !important;
      }
      .reveal-pending,
      .reveal-pending.revealed {
        opacity: 1 !important;
        transform: none !important;
        transition: none !important;
      }
      .featured-grid .f-tile::after,
      .glass-bar .gb-item::after {
        display: none !important;
      }
      .f-tile:hover,
      .gb-item:hover,
      .back-to-top.visible:hover,
      .btn:hover:not(:disabled),
      .pill-btn:hover:not(:disabled),
      .btn:active:not(:disabled),
      .pill-btn:active:not(:disabled),
      .cat-pill:active,
      .pin-chip:active,
      .nav-link:active,
      .nav-action:active:not(:disabled),
      .gb-item:active,
      .unit-item:active,
      .icon-btn:active {
        transform: none !important;
      }
      .ui-tooltip { transition: opacity 100ms ease !important; transform: none !important; }
      .spin-ring { animation-duration: 1.5s; }
    }
    @media (prefers-reduced-transparency: reduce) {
      .topbar,
      .anchor-nav {
        background: var(--bg-surface);
        backdrop-filter: none;
        -webkit-backdrop-filter: none;
      }
      .toast,
      .modal-dialog,
      .drawer-panel,
      .dd-menu,
      .back-to-top {
        background: var(--bg-surface);
        backdrop-filter: none;
        -webkit-backdrop-filter: none;
      }
    }
    @media (prefers-contrast: more) {
      :root {
        --border-hairline: rgba(29, 29, 31, 0.22);
        --border-section: rgba(29, 29, 31, 0.34);
        --border-strong: rgba(29, 29, 31, 0.46);
      }
      [data-theme="dark"], .dark {
        --border-hairline: rgba(245, 245, 247, 0.24);
        --border-section: rgba(245, 245, 247, 0.36);
        --border-strong: rgba(245, 245, 247, 0.48);
      }
    }
  </style>
</head>
<body>
  <svg aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden"><defs><symbol id="tj-crest" viewBox="${crestViewBox}">${crestPaths}</symbol></defs></svg>
  <div id="app"></div>
  <div id="overlay-root"></div>
  <div id="dropdown-root"></div>
  <div id="toast-root" class="toast-stack" aria-live="polite"></div>
  <div id="tooltip-root" class="ui-tooltip" role="tooltip" aria-hidden="true"></div>
  <button id="back-to-top" class="back-to-top" type="button" aria-label="回到顶部" data-tip="回到顶部"><svg class="ico" style="width:16px;height:16px" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 15l-6-6-6 6"/></svg></button>
  <script>${js}</script>
</body>
</html>`;

fs.writeFileSync(path.join(outDir, 'app.html'), html, 'utf8');
console.log('Built', path.join(outDir, 'app.html'), `(${html.length} bytes, ${pathMatches.length} crest paths)`);
