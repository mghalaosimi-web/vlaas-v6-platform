/*
 * part_file_manager.js
 * Offline, self-contained Ubuntu Files (Nautilus) GUI File Manager component
 * bound to a shared Virtual File System (VFS).
 *
 * Exports:
 *   - CommonJS: module.exports = { createV10FileManager }
 *   - Browser global: window.V10_04_FILE_MANAGER = { createV10FileManager }
 */

(function (globalScope) {
  'use strict';

  var STYLE_ID = 'v10-04-file-manager-styles';

  var BOOKMARKS = [
    { id: 'home', label: 'الرئيسية', path: '/home/student', icon: 'home' },
    { id: 'desktop', label: 'سطح المكتب', path: '/home/student/Desktop', icon: 'desktop' },
    { id: 'documents', label: 'المستندات', path: '/home/student/Documents', icon: 'documents' },
    { id: 'projects', label: 'المشاريع', path: '/home/student/Projects', icon: 'projects' },
    { id: 'downloads', label: 'التنزيلات', path: '/home/student/Downloads', icon: 'downloads' },
    { id: 'lab', label: 'المعمل', path: '/home/student/Lab', icon: 'lab' },
    { id: 'etc', label: 'النظام', path: '/etc', icon: 'system' }
  ];

  var CSS_TEXT = [
    '.v10fm-root {',
    '  --v10fm-bg: #242424;',
    '  --v10fm-sidebar: #2d2d2d;',
    '  --v10fm-header: #303030;',
    '  --v10fm-toolbar: #2a2a2a;',
    '  --v10fm-surface: #363636;',
    '  --v10fm-surface-hover: #3d3d3d;',
    '  --v10fm-border: rgba(255, 255, 255, 0.09);',
    '  --v10fm-border-strong: rgba(255, 255, 255, 0.16);',
    '  --v10fm-text: #eeeeec;',
    '  --v10fm-text-muted: #9e9e9a;',
    '  --v10fm-accent: #e95420;',
    '  --v10fm-accent-soft: rgba(233, 84, 32, 0.22);',
    '  --v10fm-accent-border: rgba(233, 84, 32, 0.65);',
    '  --v10fm-danger: #e01b24;',
    '  display: flex;',
    '  flex-direction: column;',
    '  width: 100%;',
    '  height: 100%;',
    '  min-height: 360px;',
    '  background: var(--v10fm-bg);',
    '  color: var(--v10fm-text);',
    '  font-family: "Ubuntu", "Segoe UI", "Noto Sans Arabic", system-ui, -apple-system, sans-serif;',
    '  font-size: 13px;',
    '  line-height: 1.4;',
    '  box-sizing: border-box;',
    '  overflow: hidden;',
    '  position: relative;',
    '  user-select: none;',
    '}',
    '.v10fm-root *, .v10fm-root *::before, .v10fm-root *::after { box-sizing: border-box; }',

    /* Header Bar */
    '.v10fm-header {',
    '  display: flex;',
    '  align-items: center;',
    '  gap: 8px;',
    '  padding: 7px 10px;',
    '  background: var(--v10fm-header);',
    '  border-bottom: 1px solid var(--v10fm-border);',
    '  flex-shrink: 0;',
    '}',
    '.v10fm-nav-group {',
    '  display: flex;',
    '  align-items: center;',
    '  gap: 4px;',
    '  direction: ltr;',
    '}',
    '.v10fm-btn {',
    '  display: inline-flex;',
    '  align-items: center;',
    '  justify-content: center;',
    '  gap: 5px;',
    '  height: 30px;',
    '  min-width: 30px;',
    '  padding: 0 8px;',
    '  border-radius: 6px;',
    '  border: 1px solid transparent;',
    '  background: transparent;',
    '  color: var(--v10fm-text);',
    '  font-family: inherit;',
    '  font-size: 12px;',
    '  cursor: pointer;',
    '  transition: background 120ms ease, border-color 120ms ease, color 120ms ease;',
    '}',
    '.v10fm-btn:hover:not(:disabled) {',
    '  background: rgba(255, 255, 255, 0.09);',
    '}',
    '.v10fm-btn:active:not(:disabled) {',
    '  background: rgba(255, 255, 255, 0.14);',
    '}',
    '.v10fm-btn:disabled {',
    '  opacity: 0.35;',
    '  cursor: default;',
    '}',
    '.v10fm-btn:focus-visible {',
    '  outline: 2px solid var(--v10fm-accent);',
    '  outline-offset: 1px;',
    '}',
    '.v10fm-btn.is-active {',
    '  background: var(--v10fm-accent-soft);',
    '  border-color: var(--v10fm-accent-border);',
    '  color: #fff;',
    '}',
    '.v10fm-btn-primary {',
    '  background: var(--v10fm-accent);',
    '  color: #fff;',
    '  font-weight: 600;',
    '}',
    '.v10fm-btn-primary:hover:not(:disabled) {',
    '  background: #f06533;',
    '}',
    '.v10fm-btn-danger {',
    '  color: #ff7b72;',
    '}',
    '.v10fm-btn-danger:hover:not(:disabled) {',
    '  background: rgba(224, 27, 36, 0.2);',
    '  color: #ffa198;',
    '}',
    '.v10fm-btn svg { width: 15px; height: 15px; flex-shrink: 0; }',

    /* Breadcrumb / Path Bar */
    '.v10fm-pathbar {',
    '  flex: 1;',
    '  min-width: 140px;',
    '  height: 30px;',
    '  display: flex;',
    '  align-items: center;',
    '  background: #1f1f1f;',
    '  border: 1px solid var(--v10fm-border-strong);',
    '  border-radius: 6px;',
    '  padding: 0 6px;',
    '  direction: ltr;',
    '  overflow: hidden;',
    '}',
    '.v10fm-breadcrumbs {',
    '  display: flex;',
    '  align-items: center;',
    '  gap: 2px;',
    '  flex: 1;',
    '  min-width: 0;',
    '  overflow-x: auto;',
    '  scrollbar-width: none;',
    '}',
    '.v10fm-breadcrumbs::-webkit-scrollbar { display: none; }',
    '.v10fm-crumb {',
    '  background: transparent;',
    '  border: none;',
    '  color: var(--v10fm-text);',
    '  padding: 2px 6px;',
    '  border-radius: 4px;',
    '  font-family: "Ubuntu Mono", "Consolas", monospace;',
    '  font-size: 12px;',
    '  cursor: pointer;',
    '  white-space: nowrap;',
    '}',
    '.v10fm-crumb:hover { background: rgba(255, 255, 255, 0.1); }',
    '.v10fm-crumb.is-current { color: #fff; font-weight: 600; }',
    '.v10fm-crumb-sep { color: var(--v10fm-text-muted); font-size: 11px; padding: 0 1px; }',
    '.v10fm-path-input {',
    '  width: 100%;',
    '  height: 100%;',
    '  background: transparent;',
    '  border: none;',
    '  outline: none;',
    '  color: #fff;',
    '  font-family: "Ubuntu Mono", "Consolas", monospace;',
    '  font-size: 12px;',
    '  direction: ltr;',
    '}',

    /* Search */
    '.v10fm-search-wrap {',
    '  position: relative;',
    '  display: flex;',
    '  align-items: center;',
    '  width: 170px;',
    '  max-width: 30%;',
    '}',
    '.v10fm-search-icon {',
    '  position: absolute;',
    '  inset-inline-start: 8px;',
    '  color: var(--v10fm-text-muted);',
    '  pointer-events: none;',
    '  display: flex;',
    '}',
    '.v10fm-search-icon svg { width: 13px; height: 13px; }',
    '.v10fm-search {',
    '  width: 100%;',
    '  height: 30px;',
    '  padding-inline-start: 28px;',
    '  padding-inline-end: 8px;',
    '  background: #1f1f1f;',
    '  border: 1px solid var(--v10fm-border-strong);',
    '  border-radius: 6px;',
    '  color: var(--v10fm-text);',
    '  font-family: inherit;',
    '  font-size: 12px;',
    '  outline: none;',
    '}',
    '.v10fm-search:focus { border-color: var(--v10fm-accent); }',

    /* Toolbar */
    '.v10fm-toolbar {',
    '  display: flex;',
    '  align-items: center;',
    '  flex-wrap: wrap;',
    '  gap: 6px;',
    '  padding: 5px 10px;',
    '  background: var(--v10fm-toolbar);',
    '  border-bottom: 1px solid var(--v10fm-border);',
    '  flex-shrink: 0;',
    '}',
    '.v10fm-toolbar-sep {',
    '  width: 1px;',
    '  height: 18px;',
    '  background: var(--v10fm-border-strong);',
    '  margin: 0 2px;',
    '}',

    /* Body Layout */
    '.v10fm-body {',
    '  display: flex;',
    '  flex: 1;',
    '  min-height: 0;',
    '  overflow: hidden;',
    '}',

    /* Sidebar */
    '.v10fm-sidebar {',
    '  width: 196px;',
    '  flex-shrink: 0;',
    '  background: var(--v10fm-sidebar);',
    '  border-inline-end: 1px solid var(--v10fm-border);',
    '  padding: 8px 6px;',
    '  overflow-y: auto;',
    '  display: flex;',
    '  flex-direction: column;',
    '  gap: 2px;',
    '}',
    '.v10fm-sidebar-title {',
    '  font-size: 11px;',
    '  font-weight: 600;',
    '  color: var(--v10fm-text-muted);',
    '  padding: 4px 10px 6px;',
    '  letter-spacing: 0.02em;',
    '}',
    '.v10fm-bookmark {',
    '  display: flex;',
    '  align-items: center;',
    '  gap: 9px;',
    '  width: 100%;',
    '  padding: 7px 10px;',
    '  border: none;',
    '  border-radius: 6px;',
    '  background: transparent;',
    '  color: var(--v10fm-text);',
    '  font-family: inherit;',
    '  font-size: 13px;',
    '  text-align: start;',
    '  cursor: pointer;',
    '  transition: background 110ms ease, color 110ms ease;',
    '}',
    '.v10fm-bookmark:hover { background: rgba(255, 255, 255, 0.07); }',
    '.v10fm-bookmark.is-active {',
    '  background: var(--v10fm-accent-soft);',
    '  color: #fff;',
    '  font-weight: 600;',
    '  box-shadow: inset 3px 0 0 var(--v10fm-accent);',
    '}',
    '.v10fm-root[dir="rtl"] .v10fm-bookmark.is-active {',
    '  box-shadow: inset -3px 0 0 var(--v10fm-accent);',
    '}',
    '.v10fm-bookmark svg { width: 16px; height: 16px; flex-shrink: 0; opacity: 0.9; }',
    '.v10fm-bookmark.is-active svg { color: var(--v10fm-accent); opacity: 1; }',

    /* Main Content Pane */
    '.v10fm-main {',
    '  flex: 1;',
    '  min-width: 0;',
    '  overflow-y: auto;',
    '  padding: 12px;',
    '  background: var(--v10fm-bg);',
    '  position: relative;',
    '}',
    '.v10fm-empty {',
    '  display: flex;',
    '  flex-direction: column;',
    '  align-items: center;',
    '  justify-content: center;',
    '  height: 100%;',
    '  min-height: 180px;',
    '  color: var(--v10fm-text-muted);',
    '  gap: 8px;',
    '  font-size: 14px;',
    '}',

    /* Grid View */
    '.v10fm-grid {',
    '  display: grid;',
    '  grid-template-columns: repeat(auto-fill, minmax(104px, 1fr));',
    '  gap: 10px;',
    '  align-content: start;',
    '}',
    '.v10fm-grid-item {',
    '  display: flex;',
    '  flex-direction: column;',
    '  align-items: center;',
    '  gap: 6px;',
    '  padding: 10px 6px;',
    '  border-radius: 8px;',
    '  border: 1px solid transparent;',
    '  background: transparent;',
    '  color: var(--v10fm-text);',
    '  cursor: pointer;',
    '  text-align: center;',
    '  transition: background 110ms ease, border-color 110ms ease;',
    '}',
    '.v10fm-grid-item:hover { background: rgba(255, 255, 255, 0.06); }',
    '.v10fm-grid-item.is-selected {',
    '  background: var(--v10fm-accent-soft);',
    '  border-color: var(--v10fm-accent-border);',
    '}',
    '.v10fm-grid-icon { width: 42px; height: 42px; display: flex; align-items: center; justify-content: center; }',
    '.v10fm-grid-icon svg { width: 40px; height: 40px; }',
    '.v10fm-grid-name {',
    '  direction: ltr;',
    '  unicode-bidi: plaintext;',
    '  font-size: 12px;',
    '  max-width: 100%;',
    '  word-break: break-word;',
    '  display: -webkit-box;',
    '  -webkit-line-clamp: 2;',
    '  -webkit-box-orient: vertical;',
    '  overflow: hidden;',
    '}',

    /* List View */
    '.v10fm-list {',
    '  width: 100%;',
    '  border-collapse: collapse;',
    '  table-layout: fixed;',
    '}',
    '.v10fm-list th {',
    '  text-align: start;',
    '  font-size: 11px;',
    '  font-weight: 600;',
    '  color: var(--v10fm-text-muted);',
    '  padding: 6px 10px;',
    '  border-bottom: 1px solid var(--v10fm-border-strong);',
    '  position: sticky;',
    '  top: -12px;',
    '  background: var(--v10fm-bg);',
    '  z-index: 1;',
    '}',
    '.v10fm-list td {',
    '  padding: 7px 10px;',
    '  border-bottom: 1px solid rgba(255, 255, 255, 0.04);',
    '  white-space: nowrap;',
    '  overflow: hidden;',
    '  text-overflow: ellipsis;',
    '}',
    '.v10fm-list-row { cursor: pointer; }',
    '.v10fm-list-row:hover { background: rgba(255, 255, 255, 0.06); }',
    '.v10fm-list-row.is-selected { background: var(--v10fm-accent-soft); }',
    '.v10fm-list-name-cell {',
    '  display: flex;',
    '  align-items: center;',
    '  gap: 8px;',
    '  direction: ltr;',
    '}',
    '.v10fm-list-icon { width: 18px; height: 18px; display: inline-flex; flex-shrink: 0; }',
    '.v10fm-list-icon svg { width: 18px; height: 18px; }',
    '.v10fm-list-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; direction: ltr; unicode-bidi: plaintext; }',
    '.v10fm-col-muted { color: var(--v10fm-text-muted); font-size: 12px; }',

    /* Status Bar */
    '.v10fm-status {',
    '  display: flex;',
    '  align-items: center;',
    '  justify-content: space-between;',
    '  gap: 12px;',
    '  padding: 4px 12px;',
    '  background: #1d1d1d;',
    '  border-top: 1px solid var(--v10fm-border);',
    '  font-size: 11px;',
    '  color: var(--v10fm-text-muted);',
    '  flex-shrink: 0;',
    '}',
    '.v10fm-status-path { direction: ltr; font-family: "Ubuntu Mono", "Consolas", monospace; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }',

    /* Modal Dialog */
    '.v10fm-modal-backdrop {',
    '  position: absolute;',
    '  inset: 0;',
    '  background: rgba(0, 0, 0, 0.55);',
    '  display: flex;',
    '  align-items: center;',
    '  justify-content: center;',
    '  z-index: 20;',
    '  padding: 16px;',
    '}',
    '.v10fm-modal {',
    '  width: 100%;',
    '  max-width: 360px;',
    '  background: #2f2f2f;',
    '  border: 1px solid var(--v10fm-border-strong);',
    '  border-radius: 10px;',
    '  padding: 16px;',
    '  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.45);',
    '  display: flex;',
    '  flex-direction: column;',
    '  gap: 12px;',
    '}',
    '.v10fm-modal-title { font-size: 14px; font-weight: 700; color: #fff; margin: 0; }',
    '.v10fm-modal-desc { font-size: 12px; color: var(--v10fm-text-muted); margin: 0; }',
    '.v10fm-modal-input {',
    '  width: 100%;',
    '  height: 34px;',
    '  padding: 0 10px;',
    '  background: #1f1f1f;',
    '  border: 1px solid var(--v10fm-border-strong);',
    '  border-radius: 6px;',
    '  color: #fff;',
    '  font-family: "Ubuntu Mono", "Consolas", monospace;',
    '  font-size: 13px;',
    '  direction: ltr;',
    '  outline: none;',
    '}',
    '.v10fm-modal-input:focus { border-color: var(--v10fm-accent); }',
    '.v10fm-modal-error { font-size: 12px; color: #ff7b72; min-height: 16px; }',
    '.v10fm-modal-actions { display: flex; justify-content: flex-end; gap: 8px; }',

    /* Toast */
    '.v10fm-toast {',
    '  position: absolute;',
    '  bottom: 34px;',
    '  left: 50%;',
    '  transform: translateX(-50%);',
    '  background: #181818;',
    '  border: 1px solid var(--v10fm-accent-border);',
    '  color: #fff;',
    '  padding: 6px 14px;',
    '  border-radius: 999px;',
    '  font-size: 12px;',
    '  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.45);',
    '  z-index: 30;',
    '  pointer-events: none;',
    '}'
  ].join('\n');

  function ensureStyles() {
    if (typeof document === 'undefined') return;
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = CSS_TEXT;
    (document.head || document.documentElement).appendChild(style);
  }

  function normalizePath(p) {
    if (!p || typeof p !== 'string') return '/';
    var raw = p.trim().replace(/\\/g, '/');
    if (!raw.startsWith('/')) raw = '/' + raw;
    var parts = raw.split('/');
    var stack = [];
    for (var i = 0; i < parts.length; i++) {
      var seg = parts[i];
      if (!seg || seg === '.') continue;
      if (seg === '..') {
        if (stack.length > 0) stack.pop();
      } else {
        stack.push(seg);
      }
    }
    return '/' + stack.join('/');
  }

  function joinPath(base, name) {
    var cleanBase = normalizePath(base);
    if (!name) return cleanBase;
    if (name.startsWith('/')) return normalizePath(name);
    return normalizePath(cleanBase === '/' ? '/' + name : cleanBase + '/' + name);
  }

  function parentPath(p) {
    var norm = normalizePath(p);
    if (norm === '/') return '/';
    var idx = norm.lastIndexOf('/');
    return idx <= 0 ? '/' : norm.slice(0, idx);
  }

  function baseName(p) {
    var norm = normalizePath(p);
    if (norm === '/') return '/';
    var idx = norm.lastIndexOf('/');
    return norm.slice(idx + 1);
  }

  function isDirNode(node) {
    if (!node) return false;
    var t = String(node.type || node.kind || '').toLowerCase();
    return t === 'dir' || t === 'directory' || t === 'folder' || node.isDirectory === true;
  }

  function getFileExt(name) {
    if (!name) return '';
    var idx = name.lastIndexOf('.');
    if (idx <= 0 || idx === name.length - 1) return '';
    return name.slice(idx + 1).toLowerCase();
  }

  function formatBytes(bytes) {
    if (typeof bytes !== 'number' || !isFinite(bytes) || bytes < 0) return '—';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }

  function formatDate(val) {
    if (!val) return '—';
    var d = new Date(val);
    if (isNaN(d.getTime())) return String(val);
    var pad = function (n) { return String(n).padStart(2, '0'); };
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) +
      ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  function getNodeTypeLabel(node) {
    if (isDirNode(node)) return 'مجلد';
    var ext = getFileExt(node.name);
    if (!ext) return 'ملف';
    return ext.toUpperCase();
  }

  function svgIcon(name) {
    switch (name) {
      case 'back':
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>';
      case 'forward':
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>';
      case 'up':
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"/></svg>';
      case 'refresh':
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/></svg>';
      case 'search':
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>';
      case 'grid':
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>';
      case 'list':
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><circle cx="4" cy="6" r="1" fill="currentColor"/><circle cx="4" cy="12" r="1" fill="currentColor"/><circle cx="4" cy="18" r="1" fill="currentColor"/></svg>';
      case 'edit':
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"/></svg>';
      case 'new-folder':
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/><line x1="12" y1="10" x2="12" y2="16"/><line x1="9" y1="13" x2="15" y2="13"/></svg>';
      case 'new-file':
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="12" x2="12" y2="18"/><line x1="9" y1="15" x2="15" y2="15"/></svg>';
      case 'trash':
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>';
      case 'copy':
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
      case 'home':
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5"/></svg>';
      case 'desktop':
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>';
      case 'documents':
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="14" y2="17"/></svg>';
      case 'projects':
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>';
      case 'downloads':
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>';
      case 'lab':
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6"/><path d="M10 3v5l-4.5 9A2 2 0 0 0 7.3 20h9.4a2 2 0 0 0 1.8-3L14 8V3"/></svg>';
      case 'system':
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.01a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/></svg>';
      default:
        return '';
    }
  }

  function itemIcon(node) {
    if (isDirNode(node)) {
      return '<svg viewBox="0 0 48 48" fill="none">' +
        '<path d="M4 11a4 4 0 0 1 4-4h11l4 4h17a4 4 0 0 1 4 4v22a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V11Z" fill="#e95420"/>' +
        '<path d="M4 17h40v20a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V17Z" fill="#f16d3b"/>' +
        '</svg>';
    }
    var ext = getFileExt(node.name);
    var badgeColor = '#7d8590';
    var badgeText = (ext || 'FILE').slice(0, 4).toUpperCase();
    if (['js', 'mjs', 'cjs'].indexOf(ext) !== -1) badgeColor = '#e3b341';
    else if (['ts', 'tsx'].indexOf(ext) !== -1) badgeColor = '#3178c6';
    else if (['py'].indexOf(ext) !== -1) badgeColor = '#3b82f6';
    else if (['html', 'htm'].indexOf(ext) !== -1) badgeColor = '#e95420';
    else if (['css', 'scss'].indexOf(ext) !== -1) badgeColor = '#a371f7';
    else if (['json', 'yaml', 'yml', 'toml', 'conf', 'cfg', 'ini'].indexOf(ext) !== -1) badgeColor = '#3fb950';
    else if (['md', 'txt', 'log'].indexOf(ext) !== -1) badgeColor = '#8b949e';
    else if (['sh', 'bash'].indexOf(ext) !== -1) badgeColor = '#2ea043';
    else if (['png', 'jpg', 'jpeg', 'gif', 'svg', 'webp'].indexOf(ext) !== -1) badgeColor = '#db61a2';

    return '<svg viewBox="0 0 48 48" fill="none">' +
      '<path d="M10 6a3 3 0 0 1 3-3h17l10 10v29a3 3 0 0 1-3 3H13a3 3 0 0 1-3-3V6Z" fill="#3a3a3a" stroke="#5a5a5a" stroke-width="1.5"/>' +
      '<path d="M30 3v8a2 2 0 0 0 2 2h8" fill="#4f4f4f"/>' +
      '<rect x="7" y="25" width="34" height="12" rx="2.5" fill="' + badgeColor + '"/>' +
      '<text x="24" y="34" text-anchor="middle" font-family="Ubuntu Mono, Consolas, monospace" font-size="8.5" font-weight="700" fill="#111">' + badgeText + '</text>' +
      '</svg>';
  }

  function createV10FileManager(container, vfs, options) {
    var opts = options || {};
    var initialPath = normalizePath(opts.initialPath || '/home/student');
    var currentPath = initialPath;
    var history = [initialPath];
    var historyIndex = 0;
    var viewMode = opts.viewMode === 'list' ? 'list' : 'grid';
    var searchQuery = '';
    var selectedPath = null;
    var entries = [];
    var disposed = false;
    var editingPath = false;
    var toastTimer = null;
    var unsubscribeVfs = null;

    if (!container || typeof document === 'undefined') {
      return {
        navigate: function (nextPath) {
          currentPath = normalizePath(nextPath);
          return currentPath;
        },
        refresh: function () { return []; },
        getCurrentPath: function () { return currentPath; },
        dispose: function () { disposed = true; }
      };
    }

    ensureStyles();

    var root = document.createElement('div');
    root.className = 'v10fm-root';
    root.setAttribute('dir', 'rtl');
    root.setAttribute('tabindex', '0');

    // Header bar
    var header = document.createElement('div');
    header.className = 'v10fm-header';

    var navGroup = document.createElement('div');
    navGroup.className = 'v10fm-nav-group';

    var btnBack = makeBtn('back', '', 'رجوع');
    var btnForward = makeBtn('forward', '', 'تقدم');
    var btnUp = makeBtn('up', '', 'إلى الأعلى');
    var btnRefresh = makeBtn('refresh', '', 'تحديث');
    navGroup.appendChild(btnBack);
    navGroup.appendChild(btnForward);
    navGroup.appendChild(btnUp);
    navGroup.appendChild(btnRefresh);

    var pathBar = document.createElement('div');
    pathBar.className = 'v10fm-pathbar';
    var breadcrumbs = document.createElement('div');
    breadcrumbs.className = 'v10fm-breadcrumbs';
    var pathEditBtn = makeBtn('edit', '', 'تحرير المسار');
    pathEditBtn.style.height = '22px';
    pathEditBtn.style.minWidth = '22px';
    pathEditBtn.style.padding = '0 4px';
    var pathInput = document.createElement('input');
    pathInput.type = 'text';
    pathInput.className = 'v10fm-path-input';
    pathInput.style.display = 'none';
    pathInput.setAttribute('aria-label', 'المسار');
    pathBar.appendChild(breadcrumbs);
    pathBar.appendChild(pathInput);
    pathBar.appendChild(pathEditBtn);

    var searchWrap = document.createElement('div');
    searchWrap.className = 'v10fm-search-wrap';
    var searchIcon = document.createElement('span');
    searchIcon.className = 'v10fm-search-icon';
    searchIcon.innerHTML = svgIcon('search');
    var searchInput = document.createElement('input');
    searchInput.type = 'search';
    searchInput.className = 'v10fm-search';
    searchInput.placeholder = 'تصفية الملفات...';
    searchWrap.appendChild(searchIcon);
    searchWrap.appendChild(searchInput);

    var viewGroup = document.createElement('div');
    viewGroup.className = 'v10fm-nav-group';
    var btnGrid = makeBtn('grid', '', 'عرض شبكي');
    var btnList = makeBtn('list', '', 'عرض قائمة');
    viewGroup.appendChild(btnGrid);
    viewGroup.appendChild(btnList);

    header.appendChild(navGroup);
    header.appendChild(pathBar);
    header.appendChild(searchWrap);
    header.appendChild(viewGroup);

    // Toolbar
    var toolbar = document.createElement('div');
    toolbar.className = 'v10fm-toolbar';
    var btnNewFolder = makeBtn('new-folder', 'مجلد جديد', 'مجلد جديد');
    var btnNewFile = makeBtn('new-file', 'ملف جديد', 'ملف جديد');
    var sep1 = document.createElement('span');
    sep1.className = 'v10fm-toolbar-sep';
    var btnRename = makeBtn('edit', 'إعادة تسمية', 'إعادة تسمية العنصر المحدد');
    var btnDelete = makeBtn('trash', 'حذف', 'حذف العنصر المحدد');
    btnDelete.classList.add('v10fm-btn-danger');
    var sep2 = document.createElement('span');
    sep2.className = 'v10fm-toolbar-sep';
    var btnCopyPath = makeBtn('copy', 'نسخ المسار', 'نسخ المسار');

    toolbar.appendChild(btnNewFolder);
    toolbar.appendChild(btnNewFile);
    toolbar.appendChild(sep1);
    toolbar.appendChild(btnRename);
    toolbar.appendChild(btnDelete);
    toolbar.appendChild(sep2);
    toolbar.appendChild(btnCopyPath);

    // Body (Sidebar + Main)
    var body = document.createElement('div');
    body.className = 'v10fm-body';

    var sidebar = document.createElement('aside');
    sidebar.className = 'v10fm-sidebar';
    var sidebarTitle = document.createElement('div');
    sidebarTitle.className = 'v10fm-sidebar-title';
    sidebarTitle.textContent = 'الأماكن';
    sidebar.appendChild(sidebarTitle);

    var bookmarkBtns = [];
    BOOKMARKS.forEach(function (bm) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'v10fm-bookmark';
      b.dataset.path = bm.path;
      b.title = bm.path;
      b.innerHTML = svgIcon(bm.icon) + '<span>' + bm.label + '</span>';
      b.addEventListener('click', function () {
        navigate(bm.path);
      });
      sidebar.appendChild(b);
      bookmarkBtns.push(b);
    });

    var main = document.createElement('main');
    main.className = 'v10fm-main';

    body.appendChild(sidebar);
    body.appendChild(main);

    // Status bar
    var status = document.createElement('div');
    status.className = 'v10fm-status';
    var statusCount = document.createElement('span');
    var statusSelected = document.createElement('span');
    statusSelected.className = 'v10fm-status-path';
    status.appendChild(statusCount);
    status.appendChild(statusSelected);

    root.appendChild(header);
    root.appendChild(toolbar);
    root.appendChild(body);
    root.appendChild(status);

    container.innerHTML = '';
    container.appendChild(root);

    function makeBtn(iconName, label, title) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'v10fm-btn';
      btn.title = title || label || '';
      btn.setAttribute('aria-label', title || label || iconName);
      btn.innerHTML = svgIcon(iconName) + (label ? '<span>' + label + '</span>' : '');
      return btn;
    }

    function showToast(msg) {
      var existing = root.querySelector('.v10fm-toast');
      if (existing) existing.remove();
      if (toastTimer) clearTimeout(toastTimer);
      var toast = document.createElement('div');
      toast.className = 'v10fm-toast';
      toast.textContent = msg;
      root.appendChild(toast);
      toastTimer = setTimeout(function () {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, 2100);
    }

    function closeModal() {
      var existing = root.querySelector('.v10fm-modal-backdrop');
      if (existing) existing.remove();
    }

    function openInputModal(cfg) {
      closeModal();
      var backdrop = document.createElement('div');
      backdrop.className = 'v10fm-modal-backdrop';
      var modal = document.createElement('div');
      modal.className = 'v10fm-modal';
      modal.setAttribute('role', 'dialog');

      var title = document.createElement('h3');
      title.className = 'v10fm-modal-title';
      title.textContent = cfg.title;

      var input = document.createElement('input');
      input.type = 'text';
      input.className = 'v10fm-modal-input';
      input.value = cfg.defaultValue || '';
      input.placeholder = cfg.placeholder || '';

      var errorEl = document.createElement('div');
      errorEl.className = 'v10fm-modal-error';

      var actions = document.createElement('div');
      actions.className = 'v10fm-modal-actions';

      var cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.className = 'v10fm-btn';
      cancelBtn.textContent = 'إلغاء';

      var okBtn = document.createElement('button');
      okBtn.type = 'button';
      okBtn.className = 'v10fm-btn v10fm-btn-primary';
      okBtn.textContent = cfg.confirmLabel || 'تأكيد';

      function submit() {
        var val = input.value.trim();
        if (!val) {
          errorEl.textContent = 'الرجاء إدخال اسم صالح.';
          return;
        }
        if (val.indexOf('/') !== -1) {
          errorEl.textContent = 'لا يمكن أن يحتوي الاسم على الرمز "/".';
          return;
        }
        try {
          cfg.onConfirm(val);
          closeModal();
        } catch (err) {
          errorEl.textContent = err && err.message ? err.message : 'تعذّر تنفيذ العملية.';
        }
      }

      cancelBtn.addEventListener('click', closeModal);
      okBtn.addEventListener('click', submit);
      input.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          submit();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          closeModal();
        }
      });
      backdrop.addEventListener('click', function (e) {
        if (e.target === backdrop) closeModal();
      });

      actions.appendChild(cancelBtn);
      actions.appendChild(okBtn);
      modal.appendChild(title);
      if (cfg.description) {
        var desc = document.createElement('p');
        desc.className = 'v10fm-modal-desc';
        desc.textContent = cfg.description;
        modal.appendChild(desc);
      }
      modal.appendChild(input);
      modal.appendChild(errorEl);
      modal.appendChild(actions);
      backdrop.appendChild(modal);
      root.appendChild(backdrop);

      setTimeout(function () {
        input.focus();
        input.select();
      }, 0);
    }

    function openConfirmModal(cfg) {
      closeModal();
      var backdrop = document.createElement('div');
      backdrop.className = 'v10fm-modal-backdrop';
      var modal = document.createElement('div');
      modal.className = 'v10fm-modal';
      modal.setAttribute('role', 'dialog');

      var title = document.createElement('h3');
      title.className = 'v10fm-modal-title';
      title.textContent = cfg.title;

      var desc = document.createElement('p');
      desc.className = 'v10fm-modal-desc';
      desc.textContent = cfg.description;

      var errorEl = document.createElement('div');
      errorEl.className = 'v10fm-modal-error';

      var actions = document.createElement('div');
      actions.className = 'v10fm-modal-actions';

      var cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.className = 'v10fm-btn';
      cancelBtn.textContent = 'إلغاء';

      var okBtn = document.createElement('button');
      okBtn.type = 'button';
      okBtn.className = 'v10fm-btn v10fm-btn-primary';
      okBtn.style.background = '#c01c28';
      okBtn.textContent = cfg.confirmLabel || 'حذف';

      cancelBtn.addEventListener('click', closeModal);
      okBtn.addEventListener('click', function () {
        try {
          cfg.onConfirm();
          closeModal();
        } catch (err) {
          errorEl.textContent = err && err.message ? err.message : 'تعذّر تنفيذ الحذف.';
        }
      });
      backdrop.addEventListener('click', function (e) {
        if (e.target === backdrop) closeModal();
      });

      actions.appendChild(cancelBtn);
      actions.appendChild(okBtn);
      modal.appendChild(title);
      modal.appendChild(desc);
      modal.appendChild(errorEl);
      modal.appendChild(actions);
      backdrop.appendChild(modal);
      root.appendChild(backdrop);
      setTimeout(function () { okBtn.focus(); }, 0);
    }

    function readEntries(dirPath) {
      if (!vfs || typeof vfs.listDir !== 'function') return [];
      var raw = [];
      try {
        raw = vfs.listDir(dirPath) || [];
      } catch (err) {
        return [];
      }
      var list = raw.map(function (item) {
        if (typeof item === 'string') {
          var full = joinPath(dirPath, item);
          var st = null;
          if (typeof vfs.stat === 'function') {
            try { st = vfs.stat(full); } catch (_) { st = null; }
          }
          return Object.assign({
            name: baseName(item),
            path: full,
            type: st && isDirNode(st) ? 'dir' : 'file',
            size: st && typeof st.size === 'number' ? st.size : undefined,
            mtime: st ? (st.mtime || st.updatedAt || st.modifiedAt) : undefined
          }, st || {});
        }
        var name = item.name || baseName(item.path || '');
        var itemPath = item.path ? normalizePath(item.path) : joinPath(dirPath, name);
        return Object.assign({}, item, { name: name, path: itemPath });
      });

      list.sort(function (a, b) {
        var ad = isDirNode(a) ? 0 : 1;
        var bd = isDirNode(b) ? 0 : 1;
        if (ad !== bd) return ad - bd;
        return String(a.name).localeCompare(String(b.name), 'en', { sensitivity: 'base' });
      });
      return list;
    }

    function getSelectedEntry() {
      if (!selectedPath) return null;
      for (var i = 0; i < entries.length; i++) {
        if (entries[i].path === selectedPath) return entries[i];
      }
      return null;
    }

    function renderBreadcrumbs() {
      breadcrumbs.innerHTML = '';
      var rootBtn = document.createElement('button');
      rootBtn.type = 'button';
      rootBtn.className = 'v10fm-crumb' + (currentPath === '/' ? ' is-current' : '');
      rootBtn.textContent = '/';
      rootBtn.addEventListener('click', function () { navigate('/'); });
      breadcrumbs.appendChild(rootBtn);

      if (currentPath === '/') return;
      var parts = currentPath.split('/').filter(Boolean);
      var accum = '';
      parts.forEach(function (part, idx) {
        accum += '/' + part;
        var target = accum;
        if (idx > 0) {
          var sep = document.createElement('span');
          sep.className = 'v10fm-crumb-sep';
          sep.textContent = '/';
          breadcrumbs.appendChild(sep);
        }
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'v10fm-crumb' + (idx === parts.length - 1 ? ' is-current' : '');
        btn.textContent = part;
        btn.addEventListener('click', function () { navigate(target); });
        breadcrumbs.appendChild(btn);
      });
    }

    function setPathEditMode(enabled) {
      editingPath = enabled;
      if (enabled) {
        breadcrumbs.style.display = 'none';
        pathEditBtn.style.display = 'none';
        pathInput.style.display = 'block';
        pathInput.value = currentPath;
        pathInput.focus();
        pathInput.select();
      } else {
        breadcrumbs.style.display = 'flex';
        pathEditBtn.style.display = 'inline-flex';
        pathInput.style.display = 'none';
      }
    }

    function updateChrome() {
      btnBack.disabled = historyIndex <= 0;
      btnForward.disabled = historyIndex >= history.length - 1;
      btnUp.disabled = currentPath === '/';
      btnGrid.classList.toggle('is-active', viewMode === 'grid');
      btnList.classList.toggle('is-active', viewMode === 'list');

      var hasSel = !!getSelectedEntry();
      btnRename.disabled = !hasSel;
      btnDelete.disabled = !hasSel;

      bookmarkBtns.forEach(function (b) {
        b.classList.toggle('is-active', normalizePath(b.dataset.path) === currentPath);
      });

      renderBreadcrumbs();
    }

    function updateStatus(filteredCount) {
      var sel = getSelectedEntry();
      if (filteredCount !== entries.length) {
        statusCount.textContent = filteredCount + ' من ' + entries.length + ' عنصر';
      } else {
        statusCount.textContent = entries.length + ' عنصر';
      }
      if (sel) {
        var extra = isDirNode(sel) ? 'مجلد' : formatBytes(sel.size);
        statusSelected.textContent = sel.path + ' (' + extra + ')';
      } else {
        statusSelected.textContent = currentPath;
      }
    }

    function openEntry(entry) {
      if (!entry) return;
      if (isDirNode(entry)) {
        navigate(entry.path);
      } else if (typeof opts.onOpenFile === 'function') {
        opts.onOpenFile(entry.path, entry);
      }
    }

    function selectEntry(entryPath) {
      selectedPath = entryPath;
      var items = main.querySelectorAll('[data-path]');
      items.forEach(function (el) {
        el.classList.toggle('is-selected', el.dataset.path === selectedPath);
      });
      var hasSel = !!getSelectedEntry();
      btnRename.disabled = !hasSel;
      btnDelete.disabled = !hasSel;
      var q = searchQuery.trim().toLowerCase();
      var count = q ? entries.filter(function (e) { return e.name.toLowerCase().indexOf(q) !== -1; }).length : entries.length;
      updateStatus(count);
    }

    function renderEntries() {
      main.innerHTML = '';
      var q = searchQuery.trim().toLowerCase();
      var filtered = q ? entries.filter(function (e) {
        return String(e.name).toLowerCase().indexOf(q) !== -1;
      }) : entries;

      if (!filtered.length) {
        var empty = document.createElement('div');
        empty.className = 'v10fm-empty';
        empty.textContent = q ? 'لا توجد نتائج مطابقة للبحث.' : 'هذا المجلد فارغ.';
        main.appendChild(empty);
        updateStatus(0);
        return;
      }

      if (viewMode === 'grid') {
        var grid = document.createElement('div');
        grid.className = 'v10fm-grid';
        filtered.forEach(function (entry) {
          var card = document.createElement('div');
          card.className = 'v10fm-grid-item' + (entry.path === selectedPath ? ' is-selected' : '');
          card.dataset.path = entry.path;
          card.title = entry.path;
          card.innerHTML =
            '<div class="v10fm-grid-icon">' + itemIcon(entry) + '</div>' +
            '<div class="v10fm-grid-name"></div>';
          card.querySelector('.v10fm-grid-name').textContent = entry.name;
          card.addEventListener('click', function (e) {
            e.stopPropagation();
            selectEntry(entry.path);
          });
          card.addEventListener('dblclick', function (e) {
            e.stopPropagation();
            openEntry(entry);
          });
          grid.appendChild(card);
        });
        main.appendChild(grid);
      } else {
        var table = document.createElement('table');
        table.className = 'v10fm-list';
        table.innerHTML =
          '<thead><tr>' +
          '<th style="width:52%">الاسم</th>' +
          '<th style="width:14%">النوع</th>' +
          '<th style="width:14%">الحجم</th>' +
          '<th style="width:20%">آخر تعديل</th>' +
          '</tr></thead>';
        var tbody = document.createElement('tbody');
        filtered.forEach(function (entry) {
          var tr = document.createElement('tr');
          tr.className = 'v10fm-list-row' + (entry.path === selectedPath ? ' is-selected' : '');
          tr.dataset.path = entry.path;
          tr.title = entry.path;

          var tdName = document.createElement('td');
          var wrap = document.createElement('div');
          wrap.className = 'v10fm-list-name-cell';
          var iconSpan = document.createElement('span');
          iconSpan.className = 'v10fm-list-icon';
          iconSpan.innerHTML = itemIcon(entry);
          var nameSpan = document.createElement('span');
          nameSpan.className = 'v10fm-list-name';
          nameSpan.textContent = entry.name;
          wrap.appendChild(iconSpan);
          wrap.appendChild(nameSpan);
          tdName.appendChild(wrap);

          var tdType = document.createElement('td');
          tdType.className = 'v10fm-col-muted';
          tdType.textContent = getNodeTypeLabel(entry);

          var tdSize = document.createElement('td');
          tdSize.className = 'v10fm-col-muted';
          tdSize.textContent = isDirNode(entry) ? '—' : formatBytes(entry.size);

          var tdMod = document.createElement('td');
          tdMod.className = 'v10fm-col-muted';
          tdMod.style.direction = 'ltr';
          tdMod.textContent = formatDate(entry.mtime || entry.updatedAt || entry.modifiedAt);

          tr.appendChild(tdName);
          tr.appendChild(tdType);
          tr.appendChild(tdSize);
          tr.appendChild(tdMod);

          tr.addEventListener('click', function (e) {
            e.stopPropagation();
            selectEntry(entry.path);
          });
          tr.addEventListener('dblclick', function (e) {
            e.stopPropagation();
            openEntry(entry);
          });
          tbody.appendChild(tr);
        });
        table.appendChild(tbody);
        main.appendChild(table);
      }

      updateStatus(filtered.length);
    }

    function refresh() {
      if (disposed) return [];
      entries = readEntries(currentPath);
      if (selectedPath && !getSelectedEntry()) {
        selectedPath = null;
      }
      updateChrome();
      renderEntries();
      return entries;
    }

    function navigate(nextPath, optsNav) {
      var target = normalizePath(nextPath);
      if (vfs && typeof vfs.stat === 'function') {
        try {
          var st = vfs.stat(target);
          if (st && !isDirNode(st)) {
            target = parentPath(target);
          }
        } catch (_) {
          // Allow navigating even if stat throws; listDir handles missing gracefully
        }
      }
      var fromHistory = optsNav && optsNav.fromHistory;
      currentPath = target;
      selectedPath = null;
      if (!fromHistory) {
        if (history[historyIndex] !== target) {
          history = history.slice(0, historyIndex + 1);
          history.push(target);
          historyIndex = history.length - 1;
        }
      }
      if (editingPath) setPathEditMode(false);
      refresh();
      return currentPath;
    }

    function handleNewFolder() {
      openInputModal({
        title: 'إنشاء مجلد جديد',
        placeholder: 'اسم المجلد',
        defaultValue: 'new-folder',
        confirmLabel: 'إنشاء',
        onConfirm: function (name) {
          if (!vfs || typeof vfs.mkdir !== 'function') throw new Error('وظيفة إنشاء المجلد غير متوفرة.');
          var full = joinPath(currentPath, name);
          vfs.mkdir(full);
          selectedPath = full;
          refresh();
          showToast('تم إنشاء المجلد: ' + name);
        }
      });
    }

    function handleNewFile() {
      openInputModal({
        title: 'إنشاء ملف جديد',
        placeholder: 'example.txt',
        defaultValue: 'untitled.txt',
        confirmLabel: 'إنشاء',
        onConfirm: function (name) {
          if (!vfs || typeof vfs.writeFile !== 'function') throw new Error('وظيفة إنشاء الملف غير متوفرة.');
          var full = joinPath(currentPath, name);
          vfs.writeFile(full, '');
          selectedPath = full;
          refresh();
          showToast('تم إنشاء الملف: ' + name);
        }
      });
    }

    function handleRename() {
      var sel = getSelectedEntry();
      if (!sel) return;
      openInputModal({
        title: 'إعادة تسمية',
        defaultValue: sel.name,
        confirmLabel: 'حفظ',
        onConfirm: function (newName) {
          if (!vfs || typeof vfs.renameNode !== 'function') throw new Error('وظيفة إعادة التسمية غير متوفرة.');
          if (newName === sel.name) return;
          var newPath = joinPath(currentPath, newName);
          vfs.renameNode(sel.path, newPath);
          selectedPath = newPath;
          refresh();
          showToast('تمت إعادة التسمية إلى: ' + newName);
        }
      });
    }

    function handleDelete() {
      var sel = getSelectedEntry();
      if (!sel) return;
      openConfirmModal({
        title: 'تأكيد الحذف',
        description: 'هل تريد حذف "' + sel.name + '" نهائياً؟',
        confirmLabel: 'حذف',
        onConfirm: function () {
          if (!vfs || typeof vfs.deleteNode !== 'function') throw new Error('وظيفة الحذف غير متوفرة.');
          vfs.deleteNode(sel.path);
          selectedPath = null;
          refresh();
          showToast('تم حذف: ' + sel.name);
        }
      });
    }

    function handleCopyPath() {
      var sel = getSelectedEntry();
      var text = sel ? sel.path : currentPath;
      function done() {
        showToast('تم نسخ المسار: ' + text);
      }
      if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(text).then(done).catch(fallbackCopy);
      } else {
        fallbackCopy();
      }
      function fallbackCopy() {
        try {
          var ta = document.createElement('textarea');
          ta.value = text;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          document.body.removeChild(ta);
          done();
        } catch (_) {
          showToast('المسار: ' + text);
        }
      }
    }

    // Wire events
    btnBack.addEventListener('click', function () {
      if (historyIndex > 0) {
        historyIndex -= 1;
        navigate(history[historyIndex], { fromHistory: true });
      }
    });
    btnForward.addEventListener('click', function () {
      if (historyIndex < history.length - 1) {
        historyIndex += 1;
        navigate(history[historyIndex], { fromHistory: true });
      }
    });
    btnUp.addEventListener('click', function () {
      if (currentPath !== '/') navigate(parentPath(currentPath));
    });
    btnRefresh.addEventListener('click', refresh);

    pathEditBtn.addEventListener('click', function () { setPathEditMode(true); });
    breadcrumbs.addEventListener('dblclick', function () { setPathEditMode(true); });
    pathInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        navigate(pathInput.value);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        setPathEditMode(false);
      }
    });
    pathInput.addEventListener('blur', function () {
      if (editingPath) setPathEditMode(false);
    });

    searchInput.addEventListener('input', function () {
      searchQuery = searchInput.value;
      renderEntries();
    });

    btnGrid.addEventListener('click', function () {
      viewMode = 'grid';
      updateChrome();
      renderEntries();
    });
    btnList.addEventListener('click', function () {
      viewMode = 'list';
      updateChrome();
      renderEntries();
    });

    btnNewFolder.addEventListener('click', handleNewFolder);
    btnNewFile.addEventListener('click', handleNewFile);
    btnRename.addEventListener('click', handleRename);
    btnDelete.addEventListener('click', handleDelete);
    btnCopyPath.addEventListener('click', handleCopyPath);

    main.addEventListener('click', function () {
      selectEntry(null);
    });

    root.addEventListener('keydown', function (e) {
      var tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea') return;
      if (e.key === 'Enter') {
        var sel = getSelectedEntry();
        if (sel) {
          e.preventDefault();
          openEntry(sel);
        }
      } else if (e.key === 'F2') {
        e.preventDefault();
        handleRename();
      } else if (e.key === 'Delete') {
        e.preventDefault();
        handleDelete();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        if (currentPath !== '/') navigate(parentPath(currentPath));
      } else if (e.key === 'Escape') {
        closeModal();
        selectEntry(null);
      }
    });

    // Subscribe to shared VFS updates
    if (vfs && typeof vfs.subscribe === 'function') {
      try {
        var subResult = vfs.subscribe(function () {
          if (!disposed) refresh();
        });
        if (typeof subResult === 'function') unsubscribeVfs = subResult;
      } catch (_) {
        unsubscribeVfs = null;
      }
    }

    refresh();

    return {
      navigate: function (nextPath) { return navigate(nextPath); },
      refresh: refresh,
      getCurrentPath: function () { return currentPath; },
      dispose: function () {
        disposed = true;
        if (toastTimer) clearTimeout(toastTimer);
        if (typeof unsubscribeVfs === 'function') {
          try { unsubscribeVfs(); } catch (_) {}
        }
        closeModal();
        if (root.parentNode) root.parentNode.removeChild(root);
      }
    };
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { createV10FileManager: createV10FileManager };
  }
  if (typeof window !== 'undefined') {
    window.V10_04_FILE_MANAGER = { createV10FileManager: createV10FileManager };
  } else if (globalScope && typeof globalScope === 'object') {
    globalScope.V10_04_FILE_MANAGER = { createV10FileManager: createV10FileManager };
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
