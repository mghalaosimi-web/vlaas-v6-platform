(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.V10_02_DESKTOP = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var OS_THEMES = {
    ubuntu: {
      id: 'ubuntu', name: 'Ubuntu 24.04 LTS', badge: 'UB', accent: '#E95420',
      topBg: 'rgba(28, 12, 24, 0.94)', dockBg: 'rgba(32, 16, 28, 0.88)',
      wall: 'radial-gradient(circle at 20% 25%, #77216F 0%, #2C001E 55%, #16000F 100%)',
      winBg: '#1F1B20', titleBg: '#2E252D', border: 'rgba(233, 84, 32, 0.45)',
      user: 'student', host: 'ubuntu-lab'
    },
    kali: {
      id: 'kali', name: 'Kali Linux 2024', badge: 'KL', accent: '#367BF0',
      topBg: 'rgba(10, 14, 24, 0.95)', dockBg: 'rgba(12, 19, 32, 0.88)',
      wall: 'radial-gradient(circle at 75% 20%, #1B3B6F 0%, #0D1526 55%, #060911 100%)',
      winBg: '#111622', titleBg: '#1A2233', border: 'rgba(54, 123, 240, 0.45)',
      user: 'student', host: 'kali-lab'
    },
    debian: {
      id: 'debian', name: 'Debian 12 Bookworm', badge: 'DB', accent: '#D70A53',
      topBg: 'rgba(26, 10, 18, 0.95)', dockBg: 'rgba(30, 14, 22, 0.88)',
      wall: 'radial-gradient(circle at 30% 70%, #6E0A2F 0%, #2A0816 55%, #14030A 100%)',
      winBg: '#1D171A', titleBg: '#2D2027', border: 'rgba(215, 10, 83, 0.45)',
      user: 'student', host: 'debian-lab'
    },
    rocky: {
      id: 'rocky', name: 'Rocky Linux 9', badge: 'RL', accent: '#10B981',
      topBg: 'rgba(8, 24, 20, 0.95)', dockBg: 'rgba(10, 28, 24, 0.88)',
      wall: 'radial-gradient(circle at 65% 30%, #0E5A46 0%, #09241D 55%, #04120E 100%)',
      winBg: '#111D1A', titleBg: '#192E28', border: 'rgba(16, 185, 129, 0.45)',
      user: 'student', host: 'rocky-lab'
    }
  };

  var APPS = [
    { id: 'terminal', title: 'الطرفية (Terminal)', shortTitle: 'الطرفية', w: 680, h: 410,
      icon: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>' },
    { id: 'files', title: 'مدير الملفات (Files)', shortTitle: 'الملفات', w: 680, h: 430,
      icon: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>' },
    { id: 'editor', title: 'محرر النصوص (Editor)', shortTitle: 'المحرر', w: 640, h: 420,
      icon: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/></svg>' },
    { id: 'monitor', title: 'مراقب النظام والسجلات', shortTitle: 'النظام', w: 660, h: 440,
      icon: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>' }
  ];

  var CSS_ID = 'v10-02-desktop-styles';
  var BASE_CSS = [
    '.v10-desk-root{position:fixed;inset:0;z-index:9000;display:flex;flex-direction:column;font-family:system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;color:#f1f5f9;overflow:hidden;user-select:none;direction:rtl;background:var(--desk-wall)}',
    '.v10-desk-root *{box-sizing:border-box}',
    '.v10-desk-hidden{display:none!important}',
    '.v10-topbar{height:36px;flex-shrink:0;display:flex;align-items:center;justify-content:space-between;padding:0 10px;background:var(--desk-top);border-bottom:1px solid rgba(255,255,255,.12);font-size:12px;z-index:9500;gap:8px}',
    '.v10-top-group{display:flex;align-items:center;gap:6px;min-width:0}',
    '.v10-os-badge{display:inline-flex;align-items:center;justify-content:center;padding:2px 7px;border-radius:5px;background:var(--desk-accent);color:#fff;font-weight:700;font-size:11px;letter-spacing:.5px;direction:ltr}',
    '.v10-btn{appearance:none;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.08);color:#f1f5f9;border-radius:6px;padding:4px 9px;font-size:12px;cursor:pointer;display:inline-flex;align-items:center;gap:5px;font-family:inherit;white-space:nowrap;transition:background .15s}',
    '.v10-btn:hover{background:rgba(255,255,255,.18)}',
    '.v10-btn-accent{background:var(--desk-accent);border-color:transparent;color:#fff;font-weight:600}',
    '.v10-btn-accent:hover{filter:brightness(1.1);background:var(--desk-accent)}',
    '.v10-btn-danger{background:rgba(220,38,38,.25);border-color:rgba(248,113,113,.45)}',
    '.v10-btn-danger:hover{background:rgba(220,38,38,.55)}',
    '.v10-pill{padding:2px 8px;border-radius:999px;background:rgba(255,255,255,.09);font-size:11px;direction:ltr;white-space:nowrap}',
    '.v10-body{position:relative;flex:1;display:flex;min-height:0;overflow:hidden}',
    '.v10-dock{width:64px;flex-shrink:0;display:flex;flex-direction:column;align-items:center;padding:10px 4px;gap:8px;background:var(--desk-dock);border-left:1px solid rgba(255,255,255,.1);z-index:9400;overflow-y:auto}',
    '.v10-dock-btn{position:relative;width:48px;height:48px;border-radius:11px;border:1px solid transparent;background:rgba(255,255,255,.07);color:#e2e8f0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;cursor:pointer;font-size:9px;padding:2px;transition:transform .12s,background .12s}',
    '.v10-dock-btn:hover{background:rgba(255,255,255,.18);transform:scale(1.06)}',
    '.v10-dock-btn.active{border-color:var(--desk-accent);background:rgba(255,255,255,.14)}',
    '.v10-dock-dot{position:absolute;right:2px;top:50%;width:4px;height:14px;border-radius:3px;background:var(--desk-accent);transform:translateY(-50%)}',
    '.v10-dock-sep{width:34px;height:1px;background:rgba(255,255,255,.14);margin:2px 0}',
    '.v10-dock-chip{width:50px;min-height:28px;border-radius:7px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.08);color:#cbd5e1;font-size:10px;padding:3px 4px;cursor:pointer;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:center}',
    '.v10-stage{position:relative;flex:1;overflow:hidden}',
    '.v10-activities{position:absolute;top:8px;right:10px;width:270px;background:rgba(15,23,42,.96);border:1px solid var(--desk-border);border-radius:12px;padding:12px;z-index:9600;box-shadow:0 18px 40px rgba(0,0,0,.55)}',
    '.v10-act-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}',
    '.v10-act-item{border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.05);color:#f1f5f9;border-radius:9px;padding:10px 6px;display:flex;flex-direction:column;align-items:center;gap:6px;cursor:pointer;font-size:11px;font-family:inherit}',
    '.v10-act-item:hover{background:rgba(255,255,255,.14);border-color:var(--desk-accent)}',
    '.v10-win{position:absolute;display:flex;flex-direction:column;background:var(--desk-win);border:1px solid var(--desk-border);border-radius:10px;box-shadow:0 16px 42px rgba(0,0,0,.55);overflow:hidden;min-width:300px;min-height:200px}',
    '.v10-win.maximized{left:0!important;top:0!important;width:100%!important;height:100%!important;border-radius:0}',
    '.v10-win.minimized{display:none}',
    '.v10-win-head{height:34px;flex-shrink:0;display:flex;align-items:center;justify-content:space-between;padding:0 8px 0 6px;background:var(--desk-title);border-bottom:1px solid rgba(255,255,255,.09);cursor:grab;touch-action:none}',
    '.v10-win-head:active{cursor:grabbing}',
    '.v10-win-title{font-size:12px;font-weight:600;display:flex;align-items:center;gap:6px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.v10-win-ctrls{display:flex;gap:5px;direction:ltr}',
    '.v10-wc{width:24px;height:22px;border:0;border-radius:5px;background:rgba(255,255,255,.08);color:#e2e8f0;cursor:pointer;font-size:12px;display:inline-flex;align-items:center;justify-content:center}',
    '.v10-wc:hover{background:rgba(255,255,255,.2)}',
    '.v10-wc.close:hover{background:#dc2626;color:#fff}',
    '.v10-win-body{flex:1;min-height:0;display:flex;flex-direction:column;overflow:hidden;user-select:text}',
    '.v10-resize{position:absolute;right:0;bottom:0;width:16px;height:16px;cursor:nwse-resize;touch-action:none;background:linear-gradient(135deg,transparent 50%,rgba(255,255,255,.35) 50%,transparent 65%,rgba(255,255,255,.35) 65%)}',
    '.v10-term{flex:1;display:flex;flex-direction:column;background:#0a0d12;color:#d1fae5;font-family:"Cascadia Mono","Fira Code",Consolas,monospace;font-size:12.5px;direction:ltr;text-align:left;padding:8px;overflow:hidden}',
    '.v10-term-out{flex:1;overflow-y:auto;white-space:pre-wrap;word-break:break-word;line-height:1.42}',
    '.v10-term-row{display:flex;align-items:center;gap:6px;margin-top:6px;border-top:1px solid rgba(255,255,255,.08);padding-top:6px}',
    '.v10-term-prompt{color:#34d399;white-space:nowrap;font-weight:600}',
    '.v10-term-in{flex:1;background:transparent;border:0;outline:none;color:#f8fafc;font:inherit}',
    '.v10-fm-bar{display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:7px;background:rgba(255,255,255,.04);border-bottom:1px solid rgba(255,255,255,.09)}',
    '.v10-fm-crumbs{flex:1;min-width:140px;display:flex;flex-wrap:wrap;align-items:center;gap:3px;direction:ltr;text-align:left;font-family:monospace;font-size:12px}',
    '.v10-crumb{background:rgba(255,255,255,.08);border:0;color:#e2e8f0;padding:2px 6px;border-radius:4px;cursor:pointer;font-family:monospace;font-size:12px}',
    '.v10-crumb:hover{background:var(--desk-accent);color:#fff}',
    '.v10-fm-grid{flex:1;overflow-y:auto;padding:10px;display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:8px;align-content:start;direction:ltr}',
    '.v10-fm-item{border:1px solid rgba(255,255,255,.08);background:rgba(255,255,255,.04);border-radius:8px;padding:8px;display:flex;flex-direction:column;align-items:center;gap:4px;cursor:pointer;text-align:center;font-size:11.5px;word-break:break-all}',
    '.v10-fm-item:hover,.v10-fm-item.sel{border-color:var(--desk-accent);background:rgba(255,255,255,.12)}',
    '.v10-ed-bar{display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:7px;background:rgba(255,255,255,.04);border-bottom:1px solid rgba(255,255,255,.09)}',
    '.v10-ed-path{flex:1;min-width:140px;background:rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.15);border-radius:5px;color:#f8fafc;padding:4px 8px;font-family:monospace;font-size:12px;direction:ltr;text-align:left}',
    '.v10-ed-area{flex:1;width:100%;resize:none;border:0;outline:none;background:#0d1117;color:#e6edf3;padding:10px;font-family:"Cascadia Mono","Fira Code",Consolas,monospace;font-size:12.5px;line-height:1.5;direction:ltr;text-align:left}',
    '.v10-toast{position:absolute;bottom:14px;left:14px;background:#0f172a;border:1px solid var(--desk-accent);color:#f8fafc;padding:7px 12px;border-radius:8px;font-size:12px;z-index:9900;box-shadow:0 8px 24px rgba(0,0,0,.45)}',
    '.v10-mon{flex:1;overflow-y:auto;padding:10px;display:flex;flex-direction:column;gap:10px}',
    '.v10-stat{background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.09);border-radius:8px;padding:8px 10px}',
    '.v10-stat-head{display:flex;justify-content:space-between;font-size:12px;margin-bottom:5px}',
    '.v10-bar{height:9px;border-radius:999px;background:rgba(255,255,255,.1);overflow:hidden}',
    '.v10-bar-fill{height:100%;border-radius:999px;background:var(--desk-accent);transition:width .4s ease}',
    '.v10-log-tabs{display:flex;gap:5px;flex-wrap:wrap;direction:ltr}',
    '.v10-log-pre{flex:1;min-height:160px;max-height:240px;overflow:auto;margin:0;padding:8px;background:#0a0d12;color:#cbd5e1;border-radius:7px;border:1px solid rgba(255,255,255,.09);font-family:monospace;font-size:11.5px;line-height:1.45;white-space:pre-wrap;direction:ltr;text-align:left}',
    '@media (max-width:720px){.v10-body{flex-direction:column-reverse}.v10-dock{width:100%;height:58px;flex-direction:row;justify-content:center;border-left:0;border-top:1px solid rgba(255,255,255,.1);padding:4px 8px}.v10-dock-sep{width:1px;height:28px}.v10-dock-dot{right:50%;top:2px;width:14px;height:3px;transform:translateX(50%)}.v10-topbar .v10-hide-sm{display:none}}'
  ].join('\n');

  function normPath(p) {
    var parts = String(p || '/').replace(/\\/g, '/').split('/');
    var out = [];
    for (var i = 0; i < parts.length; i++) {
      if (!parts[i] || parts[i] === '.') continue;
      if (parts[i] === '..') out.pop();
      else out.push(parts[i]);
    }
    return '/' + out.join('/');
  }

  function joinPath(base, name) {
    if (!name) return normPath(base);
    if (name.charAt(0) === '/') return normPath(name);
    return normPath(String(base || '/') + '/' + name);
  }

  function resolveTheme(osProfile) {
    var key = typeof osProfile === 'string'
      ? osProfile.toLowerCase()
      : String((osProfile && (osProfile.id || osProfile.key || osProfile.name)) || 'ubuntu').toLowerCase();
    if (key.indexOf('kali') >= 0) return Object.assign({}, OS_THEMES.kali, typeof osProfile === 'object' ? osProfile : {});
    if (key.indexOf('deb') >= 0) return Object.assign({}, OS_THEMES.debian, typeof osProfile === 'object' ? osProfile : {});
    if (key.indexOf('rock') >= 0 || key.indexOf('rhel') >= 0) return Object.assign({}, OS_THEMES.rocky, typeof osProfile === 'object' ? osProfile : {});
    return Object.assign({}, OS_THEMES.ubuntu, typeof osProfile === 'object' ? osProfile : {});
  }

  function createFallbackVfs(theme) {
    var files = {
      '/etc/os-release': 'NAME="' + theme.name + '"\nID=' + theme.id + '\nPRETTY_NAME="' + theme.name + '"\nHOME_URL="https://localhost/lab"\n',
      '/var/log/syslog': 'Dec 29 20:10:01 ' + theme.host + ' systemd[1]: Started Al-Manar Virtual Lab Desktop.\nDec 29 20:12:44 ' + theme.host + ' kernel: [0.000] VFS offline mounted rw.\n',
      '/var/log/auth.log': 'Dec 29 20:10:05 ' + theme.host + ' sshd[412]: Accepted local console session for ' + theme.user + '.\n',
      '/home/student/README.txt': 'Welcome to ' + theme.name + '!\nUse Terminal, File Manager, or Editor to explore.\n',
      '/home/student/lab_notes.txt': 'Lab Checklist:\n1. Inspect /etc/os-release\n2. Check /var/log/syslog\n3. Practice CLI commands\n'
    };
    var dirs = ['/', '/home', '/home/student', '/etc', '/var', '/var/log'];
    return {
      _dirs: dirs,
      _files: files,
      exists: function (p) { p = normPath(p); return dirs.indexOf(p) >= 0 || Object.prototype.hasOwnProperty.call(files, p); },
      isDir: function (p) { return dirs.indexOf(normPath(p)) >= 0; },
      listDir: function (p) {
        p = normPath(p);
        var prefix = p === '/' ? '/' : p + '/';
        var seen = {};
        var entries = [];
        dirs.forEach(function (d) {
          if (d !== p && d.indexOf(prefix) === 0) {
            var rest = d.slice(prefix.length).split('/')[0];
            if (rest && !seen[rest]) { seen[rest] = true; entries.push({ name: rest, type: 'dir', path: joinPath(p, rest) }); }
          }
        });
        Object.keys(files).forEach(function (f) {
          if (f.indexOf(prefix) === 0) {
            var rest = f.slice(prefix.length);
            if (rest && rest.indexOf('/') < 0 && !seen[rest]) {
              seen[rest] = true;
              entries.push({ name: rest, type: 'file', path: f, size: String(files[f]).length });
            }
          }
        });
        return entries.sort(function (a, b) {
          if (a.type !== b.type) return a.type === 'dir' ? -1 : 1;
          return a.name.localeCompare(b.name);
        });
      },
      readFile: function (p) { p = normPath(p); return Object.prototype.hasOwnProperty.call(files, p) ? files[p] : null; },
      writeFile: function (p, content) {
        p = normPath(p);
        var parent = p.slice(0, p.lastIndexOf('/')) || '/';
        if (dirs.indexOf(parent) < 0) dirs.push(parent);
        files[p] = String(content);
        return true;
      },
      mkdir: function (p) {
        p = normPath(p);
        if (dirs.indexOf(p) < 0) dirs.push(p);
        return true;
      }
    };
  }

  function makeVfsAdapter(getVfs, getTheme) {
    function getMap(v) { return v && (v.files || v._files || (typeof v === 'object' && !v.readFile && !v.listDir ? v : null)); }
    function getDirs(v) { return v && (v.dirs || v._dirs || null); }

    return {
      list: function (dirPath) {
        var v = getVfs() || createFallbackVfs(getTheme());
        var p = normPath(dirPath);
        if (typeof v.listDir === 'function') {
          var res = v.listDir(p);
          if (Array.isArray(res)) {
            return res.map(function (it) {
              if (typeof it === 'string') {
                var full = joinPath(p, it);
                var isD = typeof v.isDir === 'function' ? v.isDir(full) : false;
                return { name: it, type: isD ? 'dir' : 'file', path: full };
              }
              return { name: it.name, type: it.type === 'dir' || it.isDir ? 'dir' : 'file', path: it.path || joinPath(p, it.name), size: it.size || 0 };
            });
          }
        }
        var map = getMap(v);
        var dirs = getDirs(v) || [];
        var seen = {};
        var out = [];
        var prefix = p === '/' ? '/' : p + '/';
        if (map && typeof map === 'object') {
          Object.keys(map).forEach(function (k) {
            var nk = normPath(k);
            if (nk !== p && nk.indexOf(prefix) === 0) {
              var rest = nk.slice(prefix.length);
              var seg = rest.split('/')[0];
              if (seg && !seen[seg]) {
                seen[seg] = true;
                var isSubDir = rest.indexOf('/') >= 0 || (map[k] && typeof map[k] === 'object' && map[k].type === 'dir');
                out.push({ name: seg, type: isSubDir ? 'dir' : 'file', path: joinPath(p, seg) });
              }
            }
          });
        }
        dirs.forEach(function (d) {
          var nd = normPath(d);
          if (nd !== p && nd.indexOf(prefix) === 0) {
            var seg = nd.slice(prefix.length).split('/')[0];
            if (seg && !seen[seg]) { seen[seg] = true; out.push({ name: seg, type: 'dir', path: joinPath(p, seg) }); }
          }
        });
        return out.sort(function (a, b) {
          if (a.type !== b.type) return a.type === 'dir' ? -1 : 1;
          return a.name.localeCompare(b.name);
        });
      },
      read: function (filePath) {
        var v = getVfs() || createFallbackVfs(getTheme());
        var p = normPath(filePath);
        if (typeof v.readFile === 'function') {
          var c = v.readFile(p);
          if (c !== null && c !== undefined) return String(c);
        }
        if (typeof v.get === 'function') {
          var g = v.get(p);
          if (g !== null && g !== undefined) return String(g);
        }
        var map = getMap(v);
        if (map && Object.prototype.hasOwnProperty.call(map, p)) {
          return typeof map[p] === 'string' ? map[p] : (map[p].content || '');
        }
        return null;
      },
      write: function (filePath, content) {
        var v = getVfs();
        var p = normPath(filePath);
        if (v && typeof v.writeFile === 'function') { v.writeFile(p, content); return true; }
        if (v && typeof v.set === 'function') { v.set(p, content); return true; }
        var map = getMap(v);
        if (map) { map[p] = String(content); return true; }
        return false;
      },
      mkdir: function (dirPath) {
        var v = getVfs();
        var p = normPath(dirPath);
        if (v && typeof v.mkdir === 'function') { v.mkdir(p); return true; }
        var dirs = getDirs(v);
        if (dirs && dirs.indexOf(p) < 0) { dirs.push(p); return true; }
        return false;
      }
    };
  }

  function injectStyles() {
    if (typeof document === 'undefined' || document.getElementById(CSS_ID)) return;
    var style = document.createElement('style');
    style.id = CSS_ID;
    style.textContent = BASE_CSS;
    document.head.appendChild(style);
  }

  function createDesktopManager(options) {
    options = options || {};
    var hasDom = typeof document !== 'undefined' && !!document.body;
    var theme = resolveTheme(options.osProfile || 'ubuntu');
    var vfs = options.vfs || createFallbackVfs(theme);
    var runShellCommand = options.runShellCommand || null;
    var stationId = options.stationId || 'PC-01';
    var openState = false;
    var zCounter = 10;
    var winIdCounter = 0;
    var windows = {};
    var rootEl = null;
    var stageEl = null;
    var dockChipsEl = null;
    var actsEl = null;
    var clockEl = null;
    var badgeEl = null;
    var osNameEl = null;
    var stationEl = null;
    var toastEl = null;
    var toastTimer = null;
    var clockTimer = null;
    var monTimers = {};
    var adapter = makeVfsAdapter(function () { return vfs; }, function () { return theme; });

    function el(tag, cls, text) {
      var node = document.createElement(tag);
      if (cls) node.className = cls;
      if (text !== undefined) node.textContent = text;
      return node;
    }

    function showToast(msg) {
      if (!toastEl) return;
      toastEl.textContent = msg;
      toastEl.classList.remove('v10-desk-hidden');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () { toastEl.classList.add('v10-desk-hidden'); }, 2200);
    }

    function applyTheme() {
      if (!rootEl) return;
      rootEl.style.setProperty('--desk-wall', theme.wall);
      rootEl.style.setProperty('--desk-top', theme.topBg);
      rootEl.style.setProperty('--desk-dock', theme.dockBg);
      rootEl.style.setProperty('--desk-accent', theme.accent);
      rootEl.style.setProperty('--desk-win', theme.winBg);
      rootEl.style.setProperty('--desk-title', theme.titleBg);
      rootEl.style.setProperty('--desk-border', theme.border);
      if (badgeEl) badgeEl.textContent = theme.badge;
      if (osNameEl) osNameEl.textContent = theme.name;
      if (stationEl) stationEl.textContent = stationId;
    }

    function updateClock() {
      if (!clockEl) return;
      var d = new Date();
      var hh = String(d.getHours()).padStart(2, '0');
      var mm = String(d.getMinutes()).padStart(2, '0');
      var ss = String(d.getSeconds()).padStart(2, '0');
      clockEl.textContent = hh + ':' + mm + ':' + ss;
    }

    function triggerReboot() {
      if (typeof options.onReboot === 'function') options.onReboot(theme);
      else if (typeof options.onSwitchOS === 'function') options.onSwitchOS(theme);
      else showToast('إعادة التشغيل إلى قائمة GRUB...');
    }

    function bringToFront(win) {
      if (!win || !win.el) return;
      zCounter += 1;
      win.zIndex = zCounter;
      win.el.style.zIndex = String(zCounter);
      Object.keys(windows).forEach(function (id) {
        windows[id].el.style.outline = (id === win.id) ? '1px solid ' + theme.accent : 'none';
      });
    }

    function refreshDock() {
      if (!dockChipsEl || !rootEl) return;
      dockChipsEl.innerHTML = '';
      var activeApps = {};
      Object.keys(windows).forEach(function (id) {
        var w = windows[id];
        activeApps[w.appId] = true;
        if (w.minimized) {
          var chip = el('button', 'v10-dock-chip', w.shortTitle || w.title);
          chip.title = 'استعادة ' + w.title;
          chip.addEventListener('click', function () {
            w.minimized = false;
            w.el.classList.remove('minimized');
            bringToFront(w);
            refreshDock();
          });
          dockChipsEl.appendChild(chip);
        }
      });
      rootEl.querySelectorAll('.v10-dock-btn[data-app]').forEach(function (btn) {
        var id = btn.getAttribute('data-app');
        var dot = btn.querySelector('.v10-dock-dot');
        btn.classList.toggle('active', !!activeApps[id]);
        if (activeApps[id] && !dot) btn.appendChild(el('span', 'v10-dock-dot'));
        else if (!activeApps[id] && dot) dot.remove();
      });
    }

    function attachDrag(win, handle) {
      var dragging = false, sx = 0, sy = 0, ox = 0, oy = 0;
      handle.addEventListener('pointerdown', function (e) {
        if (e.target.closest('.v10-win-ctrls') || win.maximized) return;
        dragging = true;
        bringToFront(win);
        sx = e.clientX; sy = e.clientY;
        ox = win.el.offsetLeft; oy = win.el.offsetTop;
        try { handle.setPointerCapture(e.pointerId); } catch (_) {}
      });
      handle.addEventListener('pointermove', function (e) {
        if (!dragging) return;
        var nx = Math.max(-win.el.offsetWidth + 80, Math.min(stageEl.clientWidth - 60, ox + (e.clientX - sx)));
        var ny = Math.max(0, Math.min(stageEl.clientHeight - 36, oy + (e.clientY - sy)));
        win.el.style.left = nx + 'px';
        win.el.style.top = ny + 'px';
      });
      function endDrag() { dragging = false; }
      handle.addEventListener('pointerup', endDrag);
      handle.addEventListener('pointercancel', endDrag);
    }

    function attachResize(win, handle) {
      var resizing = false, sx = 0, sy = 0, ow = 0, oh = 0;
      handle.addEventListener('pointerdown', function (e) {
        if (win.maximized) return;
        e.stopPropagation();
        resizing = true;
        bringToFront(win);
        sx = e.clientX; sy = e.clientY;
        ow = win.el.offsetWidth; oh = win.el.offsetHeight;
        try { handle.setPointerCapture(e.pointerId); } catch (_) {}
      });
      handle.addEventListener('pointermove', function (e) {
        if (!resizing) return;
        win.el.style.width = Math.max(300, ow + (e.clientX - sx)) + 'px';
        win.el.style.height = Math.max(200, oh + (e.clientY - sy)) + 'px';
      });
      function endResize() { resizing = false; }
      handle.addEventListener('pointerup', endResize);
      handle.addEventListener('pointercancel', endResize);
    }

    function closeWindow(id) {
      var w = windows[id];
      if (!w) return;
      if (monTimers[id]) { clearInterval(monTimers[id]); delete monTimers[id]; }
      if (w.el && w.el.parentNode) w.el.parentNode.removeChild(w.el);
      delete windows[id];
      refreshDock();
    }

    function buildTerminal(body, payload) {
      var wrap = el('div', 'v10-term');
      var out = el('div', 'v10-term-out');
      var row = el('div', 'v10-term-row');
      var cwd = (payload && payload.cwd) ? normPath(payload.cwd) : '/home/student';
      var promptEl = el('span', 'v10-term-prompt');
      var input = el('input', 'v10-term-in');
      input.type = 'text';
      input.spellcheck = false;
      input.autocomplete = 'off';
      var history = [];
      var histIdx = -1;

      function updatePrompt() {
        var shortCwd = cwd.replace('/home/' + theme.user, '~');
        promptEl.textContent = theme.user + '@' + theme.host + ':' + shortCwd + '$';
      }
      function print(text) {
        out.textContent += text + '\n';
        out.scrollTop = out.scrollHeight;
      }
      function runFallback(cmd) {
        var parts = cmd.trim().split(/\s+/);
        var bin = parts[0];
        var arg = parts.slice(1).join(' ');
        if (bin === 'pwd') return cwd;
        if (bin === 'whoami') return theme.user;
        if (bin === 'uname') return 'Linux ' + theme.host + ' 6.8.0-lab x86_64 GNU/Linux (' + theme.name + ')';
        if (bin === 'ls') {
          var target = arg ? joinPath(cwd, arg) : cwd;
          return adapter.list(target).map(function (it) { return it.type === 'dir' ? it.name + '/' : it.name; }).join('  ');
        }
        if (bin === 'cd') {
          cwd = (!arg || arg === '~') ? '/home/student' : joinPath(cwd, arg);
          return '';
        }
        if (bin === 'cat') {
          if (!arg) return 'cat: missing file operand';
          var content = adapter.read(joinPath(cwd, arg));
          return content === null ? 'cat: ' + arg + ': No such file' : content;
        }
        if (bin === 'mkdir') {
          if (!arg) return 'mkdir: missing operand';
          adapter.mkdir(joinPath(cwd, arg));
          return '';
        }
        if (bin === 'touch') {
          if (!arg) return 'touch: missing file operand';
          var tp = joinPath(cwd, arg);
          if (adapter.read(tp) === null) adapter.write(tp, '');
          return '';
        }
        if (bin === 'help') return 'Built-in: help, ls, cd, pwd, cat, mkdir, touch, uname, whoami, clear, reboot';
        return bin + ': command not found (try "help")';
      }

      function exec(raw) {
        var cmd = String(raw || '').trim();
        print(promptEl.textContent + ' ' + cmd);
        if (!cmd) return;
        history.push(cmd);
        histIdx = history.length;
        if (cmd === 'clear') { out.textContent = ''; return; }
        if (cmd === 'reboot' || cmd === 'sudo reboot' || cmd === 'systemctl reboot') {
          print('Broadcast message: Rebooting system to GRUB menu...');
          setTimeout(triggerReboot, 260);
          return;
        }
        if (typeof runShellCommand === 'function') {
          var res;
          try { res = runShellCommand(cmd, { vfs: vfs, cwd: cwd, osProfile: theme }); }
          catch (_) { res = runFallback(cmd); }
          if (res && typeof res === 'object') {
            if (res.cwd) cwd = normPath(res.cwd);
            if (res.clear) out.textContent = '';
            if (res.output) print(String(res.output));
            if (res.reboot || res.action === 'reboot') setTimeout(triggerReboot, 260);
          } else if (res !== undefined && res !== null && res !== '') {
            print(String(res));
          }
        } else {
          var outTxt = runFallback(cmd);
          if (outTxt) print(outTxt);
        }
        updatePrompt();
      }

      input.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          var val = input.value;
          input.value = '';
          exec(val);
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          if (history.length && histIdx > 0) { histIdx--; input.value = history[histIdx]; }
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          if (histIdx < history.length - 1) { histIdx++; input.value = history[histIdx]; }
          else { histIdx = history.length; input.value = ''; }
        } else if (e.key === 'Tab') {
          e.preventDefault();
          var tokens = input.value.split(/\s+/);
          var last = tokens[tokens.length - 1] || '';
          var pool = ['help', 'ls', 'cd', 'pwd', 'cat', 'mkdir', 'touch', 'uname', 'whoami', 'clear', 'reboot']
            .concat(adapter.list(cwd).map(function (it) { return it.name; }));
          var matches = pool.filter(function (n) { return n.indexOf(last) === 0; });
          if (matches.length === 1) { tokens[tokens.length - 1] = matches[0]; input.value = tokens.join(' '); }
          else if (matches.length > 1) print(matches.join('  '));
        }
      });

      updatePrompt();
      print(theme.name + ' — Al-Manar Virtual Terminal (' + stationId + ')');
      print('Type "help" for commands, or "reboot" to switch OS via GRUB.\n');
      row.appendChild(promptEl);
      row.appendChild(input);
      wrap.appendChild(out);
      wrap.appendChild(row);
      wrap.addEventListener('click', function () { input.focus(); });
      body.appendChild(wrap);
      setTimeout(function () { input.focus(); }, 30);
    }

    function buildFileManager(body, payload) {
      var curPath = (payload && payload.path) ? normPath(payload.path) : '/home/student';
      var selected = null;
      var bar = el('div', 'v10-fm-bar');
      var backBtn = el('button', 'v10-btn', 'رجوع');
      var homeBtn = el('button', 'v10-btn', 'المنزل');
      var etcBtn = el('button', 'v10-btn', '/etc');
      var logBtn = el('button', 'v10-btn', '/var/log');
      var newDirBtn = el('button', 'v10-btn', '+ مجلد');
      var newFileBtn = el('button', 'v10-btn', '+ ملف');
      var crumbs = el('div', 'v10-fm-crumbs');
      var grid = el('div', 'v10-fm-grid');

      function render() {
        crumbs.innerHTML = '';
        var rootC = el('button', 'v10-crumb', '/');
        rootC.addEventListener('click', function () { curPath = '/'; render(); });
        crumbs.appendChild(rootC);
        var parts = curPath.split('/').filter(Boolean);
        var acc = '';
        parts.forEach(function (part) {
          acc += '/' + part;
          var target = acc;
          crumbs.appendChild(el('span', '', '/'));
          var c = el('button', 'v10-crumb', part);
          c.addEventListener('click', function () { curPath = target; render(); });
          crumbs.appendChild(c);
        });
        grid.innerHTML = '';
        var entries = adapter.list(curPath);
        if (!entries.length) {
          grid.appendChild(el('div', '', '(Empty directory)'));
          return;
        }
        entries.forEach(function (entry) {
          var item = el('div', 'v10-fm-item' + (selected === entry.path ? ' sel' : ''));
          item.appendChild(el('div', '', entry.type === 'dir' ? '📁' : '📄'));
          item.appendChild(el('div', '', entry.name));
          item.addEventListener('click', function () {
            selected = entry.path;
            grid.querySelectorAll('.v10-fm-item').forEach(function (n) { n.classList.remove('sel'); });
            item.classList.add('sel');
          });
          item.addEventListener('dblclick', function () {
            if (entry.type === 'dir') { curPath = entry.path; selected = null; render(); }
            else openApp('editor', { path: entry.path });
          });
          grid.appendChild(item);
        });
      }

      backBtn.addEventListener('click', function () {
        var idx = curPath.lastIndexOf('/');
        curPath = idx > 0 ? curPath.slice(0, idx) : '/';
        render();
      });
      homeBtn.addEventListener('click', function () { curPath = '/home/student'; render(); });
      etcBtn.addEventListener('click', function () { curPath = '/etc'; render(); });
      logBtn.addEventListener('click', function () { curPath = '/var/log'; render(); });
      newDirBtn.addEventListener('click', function () {
        var name = typeof window !== 'undefined' && window.prompt ? window.prompt('اسم المجلد الجديد:', 'new_folder') : null;
        if (!name) return;
        adapter.mkdir(joinPath(curPath, name.trim()));
        showToast('تم إنشاء المجلد: ' + name.trim());
        render();
      });
      newFileBtn.addEventListener('click', function () {
        var name = typeof window !== 'undefined' && window.prompt ? window.prompt('اسم الملف الجديد:', 'notes.txt') : null;
        if (!name) return;
        var fp = joinPath(curPath, name.trim());
        adapter.write(fp, '');
        showToast('تم إنشاء الملف: ' + name.trim());
        render();
      });

      bar.appendChild(backBtn);
      bar.appendChild(homeBtn);
      bar.appendChild(etcBtn);
      bar.appendChild(logBtn);
      bar.appendChild(newDirBtn);
      bar.appendChild(newFileBtn);
      bar.appendChild(crumbs);
      body.appendChild(bar);
      body.appendChild(grid);
      render();
    }

    function buildEditor(body, payload) {
      var initialPath = (payload && payload.path) ? normPath(payload.path) : '/home/student/lab_notes.txt';
      var bar = el('div', 'v10-ed-bar');
      var pathIn = el('input', 'v10-ed-path');
      pathIn.value = initialPath;
      var loadBtn = el('button', 'v10-btn', 'فتح');
      var saveBtn = el('button', 'v10-btn v10-btn-accent', 'حفظ (Ctrl+S)');
      var area = el('textarea', 'v10-ed-area');
      area.spellcheck = false;

      function loadFile() {
        var c = adapter.read(pathIn.value);
        area.value = c !== null ? c : '';
        if (c === null) showToast('ملف جديد: ' + pathIn.value);
      }
      function saveFile() {
        var ok = adapter.write(pathIn.value, area.value);
        showToast(ok ? 'تم الحفظ في ' + pathIn.value : 'تعذر الحفظ');
      }
      loadBtn.addEventListener('click', loadFile);
      saveBtn.addEventListener('click', saveFile);
      area.addEventListener('keydown', function (e) {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); saveFile(); }
      });
      bar.appendChild(pathIn);
      bar.appendChild(loadBtn);
      bar.appendChild(saveBtn);
      body.appendChild(bar);
      body.appendChild(area);
      loadFile();
    }

    function buildMonitor(body, winId) {
      var wrap = el('div', 'v10-mon');
      var cpuStat = el('div', 'v10-stat');
      var cpuVal = el('span', '', '24%');
      var cpuHead = el('div', 'v10-stat-head');
      cpuHead.appendChild(el('span', '', 'استخدام المعالج (CPU)'));
      cpuHead.appendChild(cpuVal);
      var cpuBar = el('div', 'v10-bar');
      var cpuFill = el('div', 'v10-bar-fill');
      cpuFill.style.width = '24%';
      cpuBar.appendChild(cpuFill);
      cpuStat.appendChild(cpuHead);
      cpuStat.appendChild(cpuBar);

      var ramStat = el('div', 'v10-stat');
      var ramVal = el('span', '', '41% (1.6 / 4.0 GB)');
      var ramHead = el('div', 'v10-stat-head');
      ramHead.appendChild(el('span', '', 'الذاكرة العشوائية (RAM)'));
      ramHead.appendChild(ramVal);
      var ramBar = el('div', 'v10-bar');
      var ramFill = el('div', 'v10-bar-fill');
      ramFill.style.width = '41%';
      ramBar.appendChild(ramFill);
      ramStat.appendChild(ramHead);
      ramStat.appendChild(ramBar);

      var logFiles = ['/var/log/syslog', '/var/log/auth.log', '/etc/os-release'];
      var activeLog = logFiles[0];
      var tabs = el('div', 'v10-log-tabs');
      var pre = el('pre', 'v10-log-pre');

      function showLog(fp) {
        activeLog = fp;
        tabs.querySelectorAll('button').forEach(function (b) {
          b.classList.toggle('v10-btn-accent', b.getAttribute('data-log') === fp);
        });
        var content = adapter.read(fp);
        pre.textContent = content !== null ? content : '[Log file not found: ' + fp + ']';
      }

      logFiles.forEach(function (fp) {
        var b = el('button', 'v10-btn', fp);
        b.setAttribute('data-log', fp);
        b.addEventListener('click', function () { showLog(fp); });
        tabs.appendChild(b);
      });

      var refreshBtn = el('button', 'v10-btn', 'تحديث');
      refreshBtn.addEventListener('click', function () { showLog(activeLog); });
      tabs.appendChild(refreshBtn);

      wrap.appendChild(cpuStat);
      wrap.appendChild(ramStat);
      wrap.appendChild(tabs);
      wrap.appendChild(pre);
      body.appendChild(wrap);
      showLog(activeLog);

      monTimers[winId] = setInterval(function () {
        var cpu = Math.max(6, Math.min(92, Math.round(20 + Math.random() * 48)));
        var ram = Math.max(28, Math.min(84, Math.round(38 + Math.random() * 22)));
        cpuVal.textContent = cpu + '%';
        cpuFill.style.width = cpu + '%';
        ramVal.textContent = ram + '% (' + ((ram * 4) / 100).toFixed(1) + ' / 4.0 GB)';
        ramFill.style.width = ram + '%';
      }, 1800);
    }

    function openApp(appId, payload) {
      if (!hasDom) return null;
      if (!rootEl) buildUI();
      if (actsEl) actsEl.classList.add('v10-desk-hidden');
      var spec = APPS.find(function (a) { return a.id === appId; }) || APPS[0];
      winIdCounter += 1;
      var id = 'win-' + spec.id + '-' + winIdCounter;
      var offset = (Object.keys(windows).length % 6) * 26;
      var winEl = el('div', 'v10-win');
      winEl.style.left = Math.min(Math.max(12, 32 + offset), Math.max(12, (stageEl.clientWidth || 800) - spec.w - 16)) + 'px';
      winEl.style.top = Math.min(Math.max(8, 22 + offset), Math.max(8, (stageEl.clientHeight || 560) - spec.h - 16)) + 'px';
      winEl.style.width = Math.min(spec.w, Math.max(300, (stageEl.clientWidth || 800) - 24)) + 'px';
      winEl.style.height = Math.min(spec.h, Math.max(220, (stageEl.clientHeight || 560) - 24)) + 'px';

      var head = el('div', 'v10-win-head');
      var titleEl = el('div', 'v10-win-title', spec.title);
      var ctrls = el('div', 'v10-win-ctrls');
      var minBtn = el('button', 'v10-wc', '—');
      minBtn.title = 'تصغير';
      var maxBtn = el('button', 'v10-wc', '□');
      maxBtn.title = 'تكبير / استعادة';
      var clsBtn = el('button', 'v10-wc close', '×');
      clsBtn.title = 'إغلاق';
      ctrls.appendChild(minBtn);
      ctrls.appendChild(maxBtn);
      ctrls.appendChild(clsBtn);
      head.appendChild(titleEl);
      head.appendChild(ctrls);

      var body = el('div', 'v10-win-body');
      var resizer = el('div', 'v10-resize');
      winEl.appendChild(head);
      winEl.appendChild(body);
      winEl.appendChild(resizer);

      var winObj = { id: id, appId: spec.id, title: spec.title, shortTitle: spec.shortTitle, el: winEl, minimized: false, maximized: false, zIndex: zCounter };
      windows[id] = winObj;

      winEl.addEventListener('pointerdown', function () { bringToFront(winObj); });
      minBtn.addEventListener('click', function () { winObj.minimized = true; winEl.classList.add('minimized'); refreshDock(); });
      maxBtn.addEventListener('click', function () { winObj.maximized = !winObj.maximized; winEl.classList.toggle('maximized', winObj.maximized); });
      clsBtn.addEventListener('click', function () { closeWindow(id); });
      attachDrag(winObj, head);
      attachResize(winObj, resizer);

      stageEl.appendChild(winEl);
      bringToFront(winObj);
      if (spec.id === 'terminal') buildTerminal(body, payload);
      else if (spec.id === 'files') buildFileManager(body, payload);
      else if (spec.id === 'editor') buildEditor(body, payload);
      else if (spec.id === 'monitor') buildMonitor(body, id);
      refreshDock();
      return id;
    }

    function buildUI() {
      if (!hasDom || rootEl) return;
      injectStyles();
      rootEl = el('div', 'v10-desk-root v10-desk-hidden');

      var top = el('div', 'v10-topbar');
      var gRight = el('div', 'v10-top-group');
      badgeEl = el('span', 'v10-os-badge', theme.badge);
      osNameEl = el('span', 'v10-hide-sm', theme.name);
      var actBtn = el('button', 'v10-btn', 'الأنشطة');
      actBtn.addEventListener('click', function () { actsEl.classList.toggle('v10-desk-hidden'); });
      gRight.appendChild(badgeEl);
      gRight.appendChild(osNameEl);
      gRight.appendChild(actBtn);

      var gMid = el('div', 'v10-top-group');
      clockEl = el('span', 'v10-pill', '00:00:00');
      stationEl = el('span', 'v10-pill', stationId);
      gMid.appendChild(clockEl);
      gMid.appendChild(stationEl);

      var gLeft = el('div', 'v10-top-group');
      var grubBtn = el('button', 'v10-btn v10-btn-accent', 'تبديل النظام / GRUB');
      grubBtn.addEventListener('click', triggerReboot);
      var closeBtn = el('button', 'v10-btn v10-btn-danger', 'العودة للمعمل 3D');
      closeBtn.addEventListener('click', close);
      gLeft.appendChild(grubBtn);
      gLeft.appendChild(closeBtn);

      top.appendChild(gRight);
      top.appendChild(gMid);
      top.appendChild(gLeft);

      var body = el('div', 'v10-body');
      var dock = el('div', 'v10-dock');
      APPS.forEach(function (app) {
        var b = el('button', 'v10-dock-btn');
        b.setAttribute('data-app', app.id);
        b.title = app.title;
        b.innerHTML = app.icon + '<span>' + app.shortTitle + '</span>';
        b.addEventListener('click', function () { openApp(app.id); });
        dock.appendChild(b);
      });
      dock.appendChild(el('div', 'v10-dock-sep'));
      dockChipsEl = el('div', '');
      dockChipsEl.style.display = 'flex';
      dockChipsEl.style.flexDirection = 'column';
      dockChipsEl.style.gap = '5px';
      dockChipsEl.style.alignItems = 'center';
      dock.appendChild(dockChipsEl);

      stageEl = el('div', 'v10-stage');
      actsEl = el('div', 'v10-activities v10-desk-hidden');
      actsEl.appendChild(el('div', '', 'تطبيقات سطح المكتب'));
      var grid = el('div', 'v10-act-grid');
      APPS.forEach(function (app) {
        var item = el('button', 'v10-act-item');
        item.innerHTML = app.icon + '<span>' + app.shortTitle + '</span>';
        item.addEventListener('click', function () { openApp(app.id); });
        grid.appendChild(item);
      });
      actsEl.appendChild(grid);
      stageEl.appendChild(actsEl);

      toastEl = el('div', 'v10-toast v10-desk-hidden');
      body.appendChild(dock);
      body.appendChild(stageEl);
      rootEl.appendChild(top);
      rootEl.appendChild(body);
      rootEl.appendChild(toastEl);
      document.body.appendChild(rootEl);

      applyTheme();
      updateClock();
      clockTimer = setInterval(updateClock, 1000);
    }

    function open(opts) {
      opts = opts || {};
      if (opts.osProfile) theme = resolveTheme(opts.osProfile);
      if (opts.vfs) vfs = opts.vfs;
      if (opts.runShellCommand) runShellCommand = opts.runShellCommand;
      if (opts.stationId) stationId = opts.stationId;
      if (opts.onReboot) options.onReboot = opts.onReboot;
      if (opts.onSwitchOS) options.onSwitchOS = opts.onSwitchOS;
      if (opts.onClose) options.onClose = opts.onClose;
      openState = true;
      if (!hasDom) return;
      buildUI();
      applyTheme();
      rootEl.classList.remove('v10-desk-hidden');
      if (!Object.keys(windows).length) openApp(opts.defaultApp || 'terminal');
    }

    function close() {
      openState = false;
      if (rootEl) rootEl.classList.add('v10-desk-hidden');
      if (actsEl) actsEl.classList.add('v10-desk-hidden');
      if (typeof options.onClose === 'function') options.onClose();
    }

    function isOpen() { return openState; }

    function switchOS(osProfile, nextVfs) {
      theme = resolveTheme(osProfile);
      if (nextVfs) vfs = nextVfs;
      applyTheme();
      if (openState && hasDom) showToast('تم التبديل إلى ' + theme.name);
    }

    function getOpenWindows() {
      return Object.keys(windows).map(function (id) {
        var w = windows[id];
        return { id: w.id, appId: w.appId, title: w.title, minimized: w.minimized, maximized: w.maximized, zIndex: w.zIndex };
      });
    }

    function destroy() {
      openState = false;
      clearInterval(clockTimer);
      clearTimeout(toastTimer);
      Object.keys(monTimers).forEach(function (id) { clearInterval(monTimers[id]); });
      monTimers = {};
      windows = {};
      if (rootEl && rootEl.parentNode) rootEl.parentNode.removeChild(rootEl);
      rootEl = null; stageEl = null; dockChipsEl = null; actsEl = null;
    }

    return {
      open: open,
      close: close,
      isOpen: isOpen,
      switchOS: switchOS,
      openApp: openApp,
      getOpenWindows: getOpenWindows,
      destroy: destroy
    };
  }

  return {
    createDesktopManager: createDesktopManager,
    OS_THEMES: OS_THEMES,
    APPS: APPS
  };
}));
