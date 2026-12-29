/**
 * AlManar V10 MultiOS Virtual Filesystem & Lightweight Shell Helper
 * UMD module exporting window.V10_02_VFS and CommonJS module.exports.
 * Persists POSIX-like filesystem trees in memory with IndexedDB primary storage
 * and graceful fallback to localStorage or pure in-memory storage.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.V10_02_VFS = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var DB_NAME = 'AlManar_V10_MultiOS_FS';
  var STORE_NAME = 'fs_nodes';
  var DB_VERSION = 1;
  var LS_PREFIX = 'AlManar_V10_VFS::';

  function nowISO() {
    return new Date().toISOString();
  }

  function normalizePath(p) {
    var parts = String(p || '/').split('/');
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

  function dirname(p) {
    var norm = normalizePath(p);
    if (norm === '/') return '/';
    var idx = norm.lastIndexOf('/');
    return idx <= 0 ? '/' : norm.slice(0, idx);
  }

  function basename(p) {
    var norm = normalizePath(p);
    if (norm === '/') return '/';
    var idx = norm.lastIndexOf('/');
    return norm.slice(idx + 1);
  }

  function cloneNodes(nodes) {
    var out = {};
    var keys = Object.keys(nodes);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      var n = nodes[k];
      out[k] = {
        type: n.type,
        content: n.type === 'file' ? String(n.content || '') : undefined,
        mode: n.mode,
        uid: n.uid,
        gid: n.gid,
        size: n.size,
        mtime: n.mtime,
        ctime: n.ctime
      };
    }
    return out;
  }

  function hasIndexedDB() {
    try {
      return typeof indexedDB !== 'undefined' && indexedDB !== null;
    } catch (_) {
      return false;
    }
  }

  function hasLocalStorage() {
    try {
      return typeof localStorage !== 'undefined' && localStorage !== null;
    } catch (_) {
      return false;
    }
  }

  function openIDB() {
    return new Promise(function (resolve, reject) {
      if (!hasIndexedDB()) return reject(new Error('IndexedDB unavailable'));
      var req;
      try {
        req = indexedDB.open(DB_NAME, DB_VERSION);
      } catch (err) {
        return reject(err);
      }
      req.onupgradeneeded = function (evt) {
        var db = evt.target.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = function (evt) { resolve(evt.target.result); };
      req.onerror = function (evt) { reject(evt.target.error || new Error('IDB open failed')); };
    });
  }

  function idbGet(key) {
    return openIDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction([STORE_NAME], 'readonly');
        var req = tx.objectStore(STORE_NAME).get(key);
        req.onsuccess = function () { db.close(); resolve(req.result || null); };
        req.onerror = function () { db.close(); reject(req.error); };
      });
    });
  }

  function idbPut(key, val) {
    return openIDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction([STORE_NAME], 'readwrite');
        var req = tx.objectStore(STORE_NAME).put(val, key);
        req.onsuccess = function () { db.close(); resolve(true); };
        req.onerror = function () { db.close(); reject(req.error); };
      });
    });
  }

  function buildSeedTree(osProfile, wsId, osId) {
    var profile = osProfile || {};
    var host = profile.hostname || ('almanar-' + (wsId || 'ws01'));
    var osRelease = profile.osRelease || [
      'NAME="' + (profile.name || 'AlManar Linux') + '"',
      'VERSION="' + (profile.version || '24.04 LTS') + '"',
      'ID=' + (osId || 'ubuntu'),
      'PRETTY_NAME="' + (profile.name || 'AlManar Linux') + ' ' + (profile.version || '24.04 LTS') + '"',
      'HOME_URL="https://almanar.edu.ye/"'
    ].join('\n') + '\n';
    var ts = nowISO();
    var nodes = {};

    function addDir(path, mode, uid, gid) {
      nodes[path] = { type: 'dir', mode: mode || 'drwxr-xr-x', uid: uid || 'root', gid: gid || 'root', size: 4096, mtime: ts, ctime: ts };
    }
    function addFile(path, content, mode, uid, gid) {
      var text = String(content || '');
      nodes[path] = { type: 'file', content: text, mode: mode || '-rw-r--r--', uid: uid || 'root', gid: gid || 'root', size: text.length, mtime: ts, ctime: ts };
    }

    var dirs = [
      '/', '/home', '/home/student', '/home/student/Desktop', '/home/student/Documents',
      '/home/student/Downloads', '/home/student/labs', '/etc', '/var', '/var/log',
      '/usr', '/usr/bin', '/tmp', '/root'
    ];
    for (var i = 0; i < dirs.length; i++) {
      var d = dirs[i];
      var isStudent = d.indexOf('/home/student') === 0;
      addDir(d, d === '/tmp' ? 'drwxrwxrwt' : (d === '/root' ? 'drwx------' : 'drwxr-xr-x'), isStudent ? 'student' : 'root', isStudent ? 'student' : 'root');
    }

    addFile('/home/student/labs/welcome.txt',
      'Welcome to AlManar MultiOS Virtual Lab (' + (profile.name || osId || 'Linux') + ')\n' +
      'Workstation: ' + wsId + '\n' +
      'Type `help` for available commands or run `cat ~/labs/lab01.sh`.\n',
      '-rw-r--r--', 'student', 'student');
    addFile('/home/student/labs/lab01.sh',
      '#!/bin/bash\n# Lab 01: Basic Linux Navigation\necho "User: $(whoami)"\necho "Host: $(hostname)"\nls -la ~/labs\n',
      '-rwxr-xr-x', 'student', 'student');

    addFile('/etc/os-release', osRelease, '-rw-r--r--', 'root', 'root');
    addFile('/etc/hostname', host + '\n', '-rw-r--r--', 'root', 'root');
    addFile('/etc/hosts', '127.0.0.1\tlocalhost\n127.0.1.1\t' + host + '\n::1\t\tlocalhost ip6-localhost\n', '-rw-r--r--', 'root', 'root');
    addFile('/etc/passwd',
      'root:x:0:0:root:/root:/bin/bash\n' +
      'daemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin\n' +
      'student:x:1000:1000:AlManar Student,,,:/home/student:/bin/bash\n',
      '-rw-r--r--', 'root', 'root');
    addFile('/etc/fstab',
      '# /etc/fstab: static file system information.\n' +
      'UUID=almanar-root-01 /     ext4 defaults,errors=remount-ro 0 1\n' +
      'UUID=almanar-home-01 /home ext4 defaults 0 2\n' +
      'tmpfs                /tmp  tmpfs defaults,nosuid,nodev 0 0\n',
      '-rw-r--r--', 'root', 'root');
    addFile('/etc/resolv.conf', '# Offline lab resolver\nnameserver 127.0.0.53\noptions edns0 trust-ad\n', '-rw-r--r--', 'root', 'root');

    addFile('/var/log/syslog',
      ts + ' ' + host + ' systemd[1]: Started AlManar MultiOS Virtual Filesystem.\n' +
      ts + ' ' + host + ' kernel: [    0.000000] Linux version 6.8.0-almanar (gcc 13.2.0)\n' +
      ts + ' ' + host + ' systemd[1]: Reached target Multi-User System.\n',
      '-rw-r-----', 'root', 'adm');
    addFile('/var/log/auth.log',
      ts + ' ' + host + ' sshd[412]: Server listening on 0.0.0.0 port 22.\n' +
      ts + ' ' + host + ' login[520]: pam_unix(login:session): session opened for user student(uid=1000)\n',
      '-rw-r-----', 'root', 'adm');
    addFile('/var/log/dmesg',
      '[    0.000000] Booting AlManar virtual kernel on x86_64\n' +
      '[    0.412890] Memory: 8192MB available\n' +
      '[    1.104210] VFS: Mounted root (ext4 virtual filesystem) read-write.\n',
      '-rw-r--r--', 'root', 'root');

    return nodes;
  }

  function createVirtualFS(opts) {
    var options = opts || {};
    var workstationId = String(options.workstationId || 'ws01');
    var osId = String(options.osId || 'ubuntu');
    var osProfile = options.osProfile || {};
    var autosave = options.autosave !== false;
    var storageKey = workstationId + '::' + osId;
    var backend = 'memory';
    var nodes = buildSeedTree(osProfile, workstationId, osId);

    function scheduleSave() {
      if (autosave) {
        persist().catch(function () {});
      }
    }

    function init() {
      if (hasIndexedDB()) {
        return idbGet(storageKey).then(function (saved) {
          backend = 'indexeddb';
          if (saved && saved.nodes && typeof saved.nodes === 'object' && saved.nodes['/']) {
            nodes = cloneNodes(saved.nodes);
          } else {
            return persist();
          }
        }).catch(function () {
          return hydrateLocalStorage();
        });
      }
      return hydrateLocalStorage();
    }

    function hydrateLocalStorage() {
      if (hasLocalStorage()) {
        try {
          backend = 'localstorage';
          var raw = localStorage.getItem(LS_PREFIX + storageKey);
          if (raw) {
            var parsed = JSON.parse(raw);
            if (parsed && parsed.nodes && parsed.nodes['/']) {
              nodes = cloneNodes(parsed.nodes);
              return Promise.resolve();
            }
          }
          localStorage.setItem(LS_PREFIX + storageKey, JSON.stringify({ key: storageKey, nodes: nodes, updatedAt: nowISO() }));
          return Promise.resolve();
        } catch (_) {
          backend = 'memory';
        }
      }
      backend = 'memory';
      return Promise.resolve();
    }

    function persist() {
      var payload = { key: storageKey, workstationId: workstationId, osId: osId, updatedAt: nowISO(), nodes: cloneNodes(nodes) };
      if (hasIndexedDB()) {
        return idbPut(storageKey, payload).then(function () {
          backend = 'indexeddb';
          return true;
        }).catch(function () {
          return persistLocalStorage(payload);
        });
      }
      return persistLocalStorage(payload);
    }

    function persistLocalStorage(payload) {
      if (hasLocalStorage()) {
        try {
          localStorage.setItem(LS_PREFIX + storageKey, JSON.stringify(payload));
          backend = 'localstorage';
          return Promise.resolve(true);
        } catch (_) {
          backend = 'memory';
        }
      }
      backend = 'memory';
      return Promise.resolve(false);
    }

    function resolvePath(inputPath, cwd) {
      var p = String(inputPath || '.');
      if (p === '~') return '/home/student';
      if (p.indexOf('~/') === 0) return normalizePath('/home/student/' + p.slice(2));
      if (p.charAt(0) === '/') return normalizePath(p);
      return normalizePath((cwd || '/home/student') + '/' + p);
    }

    function exists(path, cwd) {
      return Object.prototype.hasOwnProperty.call(nodes, resolvePath(path, cwd));
    }

    function stat(path, cwd) {
      var abs = resolvePath(path, cwd);
      var n = nodes[abs];
      if (!n) return null;
      return {
        path: abs,
        name: basename(abs),
        type: n.type,
        mode: n.mode,
        uid: n.uid,
        gid: n.gid,
        size: n.type === 'file' ? (n.content ? n.content.length : 0) : (n.size || 4096),
        mtime: n.mtime,
        ctime: n.ctime,
        isFile: function () { return n.type === 'file'; },
        isDirectory: function () { return n.type === 'dir'; }
      };
    }

    function readdir(path, cwd) {
      var abs = resolvePath(path || '.', cwd);
      var dir = nodes[abs];
      if (!dir) throw new Error('ls: cannot access \'' + path + '\': No such file or directory');
      if (dir.type !== 'dir') throw new Error('ENOTDIR: ' + abs);
      var prefix = abs === '/' ? '/' : abs + '/';
      var result = [];
      var keys = Object.keys(nodes);
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        if (k === abs || k.indexOf(prefix) !== 0) continue;
        var rest = k.slice(prefix.length);
        if (rest.indexOf('/') === -1) result.push(rest);
      }
      result.sort();
      return result;
    }

    function readFile(path, cwd) {
      var abs = resolvePath(path, cwd);
      var n = nodes[abs];
      if (!n) throw new Error('ENOENT: No such file or directory: ' + abs);
      if (n.type !== 'file') throw new Error('EISDIR: Is a directory: ' + abs);
      return n.content;
    }

    function writeFile(path, content, cwd) {
      var abs = resolvePath(path, cwd);
      var parent = dirname(abs);
      if (!nodes[parent] || nodes[parent].type !== 'dir') {
        throw new Error('ENOENT: Parent directory does not exist: ' + parent);
      }
      if (nodes[abs] && nodes[abs].type === 'dir') {
        throw new Error('EISDIR: Is a directory: ' + abs);
      }
      var text = String(content == null ? '' : content);
      var ts = nowISO();
      var prev = nodes[abs];
      var isStudent = abs.indexOf('/home/student') === 0;
      nodes[abs] = {
        type: 'file',
        content: text,
        mode: prev ? prev.mode : '-rw-r--r--',
        uid: prev ? prev.uid : (isStudent ? 'student' : 'root'),
        gid: prev ? prev.gid : (isStudent ? 'student' : 'root'),
        size: text.length,
        mtime: ts,
        ctime: prev ? prev.ctime : ts
      };
      scheduleSave();
      return abs;
    }

    function appendFile(path, content, cwd) {
      var abs = resolvePath(path, cwd);
      var existing = (nodes[abs] && nodes[abs].type === 'file') ? nodes[abs].content : '';
      return writeFile(abs, existing + String(content == null ? '' : content), '/');
    }

    function mkdir(path, cwd, opts) {
      var abs = resolvePath(path, cwd);
      var recursive = Boolean(opts && opts.recursive);
      if (nodes[abs]) {
        if (nodes[abs].type === 'dir' && recursive) return abs;
        throw new Error('EEXIST: File exists: ' + abs);
      }
      var parts = abs.split('/').filter(Boolean);
      var cur = '';
      var ts = nowISO();
      for (var i = 0; i < parts.length; i++) {
        cur += '/' + parts[i];
        if (!nodes[cur]) {
          if (!recursive && i < parts.length - 1) {
            throw new Error('ENOENT: Parent directory does not exist: ' + cur);
          }
          var isStudent = cur.indexOf('/home/student') === 0;
          nodes[cur] = {
            type: 'dir',
            mode: 'drwxr-xr-x',
            uid: isStudent ? 'student' : 'root',
            gid: isStudent ? 'student' : 'root',
            size: 4096,
            mtime: ts,
            ctime: ts
          };
        } else if (nodes[cur].type !== 'dir') {
          throw new Error('ENOTDIR: Not a directory: ' + cur);
        }
      }
      scheduleSave();
      return abs;
    }

    function rm(path, cwd, opts) {
      var abs = resolvePath(path, cwd);
      var recursive = Boolean(opts && opts.recursive);
      if (abs === '/') throw new Error('EPERM: Cannot remove root directory');
      var n = nodes[abs];
      if (!n) throw new Error('ENOENT: No such file or directory: ' + abs);
      if (n.type === 'dir') {
        var children = readdir(abs, '/');
        if (children.length > 0 && !recursive) {
          throw new Error('ENOTEMPTY: Directory not empty: ' + abs);
        }
        var prefix = abs + '/';
        var keys = Object.keys(nodes);
        for (var i = 0; i < keys.length; i++) {
          if (keys[i] === abs || keys[i].indexOf(prefix) === 0) delete nodes[keys[i]];
        }
      } else {
        delete nodes[abs];
      }
      scheduleSave();
      return true;
    }

    function cp(src, dst, cwd) {
      var srcAbs = resolvePath(src, cwd);
      var dstAbs = resolvePath(dst, cwd);
      var srcNode = nodes[srcAbs];
      if (!srcNode) throw new Error('ENOENT: No such file or directory: ' + srcAbs);
      if (nodes[dstAbs] && nodes[dstAbs].type === 'dir') {
        dstAbs = normalizePath(dstAbs + '/' + basename(srcAbs));
      }
      var dstParent = dirname(dstAbs);
      if (!nodes[dstParent] || nodes[dstParent].type !== 'dir') {
        throw new Error('ENOENT: Destination parent does not exist: ' + dstParent);
      }
      var ts = nowISO();
      if (srcNode.type === 'file') {
        nodes[dstAbs] = { type: 'file', content: srcNode.content, mode: srcNode.mode, uid: srcNode.uid, gid: srcNode.gid, size: srcNode.size, mtime: ts, ctime: ts };
      } else {
        var prefix = srcAbs === '/' ? '/' : srcAbs + '/';
        var keys = Object.keys(nodes);
        nodes[dstAbs] = { type: 'dir', mode: srcNode.mode, uid: srcNode.uid, gid: srcNode.gid, size: 4096, mtime: ts, ctime: ts };
        for (var i = 0; i < keys.length; i++) {
          var k = keys[i];
          if (k.indexOf(prefix) === 0) {
            var target = normalizePath(dstAbs + '/' + k.slice(prefix.length));
            var item = nodes[k];
            nodes[target] = { type: item.type, content: item.content, mode: item.mode, uid: item.uid, gid: item.gid, size: item.size, mtime: ts, ctime: ts };
          }
        }
      }
      scheduleSave();
      return dstAbs;
    }

    function mv(src, dst, cwd) {
      var srcAbs = resolvePath(src, cwd);
      if (srcAbs === '/') throw new Error('EPERM: Cannot move root directory');
      var dstAbs = cp(src, dst, cwd);
      rm(srcAbs, '/', { recursive: true });
      return dstAbs;
    }

    function reset() {
      nodes = buildSeedTree(osProfile, workstationId, osId);
      scheduleSave();
      return true;
    }

    function exportJSON() {
      return JSON.stringify({ key: storageKey, workstationId: workstationId, osId: osId, exportedAt: nowISO(), nodes: cloneNodes(nodes) }, null, 2);
    }

    function importJSON(json) {
      var data = typeof json === 'string' ? JSON.parse(json) : json;
      if (!data || !data.nodes || !data.nodes['/']) {
        throw new Error('Invalid VFS JSON snapshot');
      }
      nodes = cloneNodes(data.nodes);
      scheduleSave();
      return true;
    }

    function getStorageBackend() {
      return backend;
    }

    return {
      init: init,
      persist: persist,
      resolvePath: resolvePath,
      exists: exists,
      stat: stat,
      readdir: readdir,
      readFile: readFile,
      writeFile: writeFile,
      appendFile: appendFile,
      mkdir: mkdir,
      rm: rm,
      mv: mv,
      cp: cp,
      reset: reset,
      exportJSON: exportJSON,
      importJSON: importJSON,
      getStorageBackend: getStorageBackend
    };
  }

  function tokenize(cmdLine) {
    var tokens = [];
    var re = /"([^"]*)"|'([^']*)'|(\S+)/g;
    var m;
    while ((m = re.exec(cmdLine)) !== null) {
      tokens.push(m[1] !== undefined ? m[1] : (m[2] !== undefined ? m[2] : m[3]));
    }
    return tokens;
  }

  function runShellCommand(vfs, state, cmdLine, osProfile) {
    var st = state || {};
    st.cwd = st.cwd || '/home/student';
    st.user = st.user || 'student';
    st.history = Array.isArray(st.history) ? st.history : [];
    var profile = osProfile || {};
    var host = profile.hostname || 'almanar-ws01';
    var raw = String(cmdLine || '').trim();
    if (!raw) return { output: '', cwd: st.cwd, clear: false, reboot: false };
    st.history.push(raw);

    var tokens = tokenize(raw);
    var cmd = tokens[0];
    var args = tokens.slice(1);
    var out = '';

    try {
      if (cmd === 'pwd') {
        out = st.cwd;
      } else if (cmd === 'cd') {
        var target = vfs.resolvePath(args[0] || '/home/student', st.cwd);
        var s = vfs.stat(target, '/');
        if (!s) out = 'bash: cd: ' + (args[0] || '~') + ': No such file or directory';
        else if (!s.isDirectory()) out = 'bash: cd: ' + args[0] + ': Not a directory';
        else st.cwd = target;
      } else if (cmd === 'ls') {
        var showAll = false, longFmt = false, targets = [];
        for (var i = 0; i < args.length; i++) {
          if (args[i].charAt(0) === '-' && args[i].length > 1) {
            if (args[i].indexOf('a') !== -1) showAll = true;
            if (args[i].indexOf('l') !== -1) longFmt = true;
          } else {
            targets.push(args[i]);
          }
        }
        var lsPath = targets[0] || st.cwd;
        var lsStat = vfs.stat(lsPath, st.cwd);
        if (!lsStat) throw new Error('ls: cannot access \'' + lsPath + '\': No such file or directory');
        var list = lsStat.isDirectory() ? vfs.readdir(lsPath, st.cwd) : [lsStat.name];
        if (showAll && lsStat.isDirectory()) list = ['.', '..'].concat(list);
        if (longFmt) {
          var lines = ['total ' + (list.length * 4)];
          for (var j = 0; j < list.length; j++) {
            var nm = list[j];
            var itemStat = lsStat.isDirectory()
              ? vfs.stat(vfs.resolvePath(nm, vfs.resolvePath(lsPath, st.cwd)), '/')
              : lsStat;
            var md = itemStat ? itemStat.mode : 'drwxr-xr-x';
            var u = itemStat ? itemStat.uid : 'student';
            var g = itemStat ? itemStat.gid : 'student';
            var sz = itemStat ? itemStat.size : 4096;
            lines.push(md + ' 1 ' + u + ' ' + g + ' ' + String(sz).padStart(5, ' ') + ' ' + nm);
          }
          out = lines.join('\n');
        } else {
          out = list.join('  ');
        }
      } else if (cmd === 'cat') {
        out = args.map(function (f) { return vfs.readFile(f, st.cwd); }).join('');
      } else if (cmd === 'echo') {
        var redirIdx = args.indexOf('>>');
        var isAppend = redirIdx !== -1;
        if (!isAppend) redirIdx = args.indexOf('>');
        if (redirIdx !== -1 && args[redirIdx + 1]) {
          var text = args.slice(0, redirIdx).join(' ') + '\n';
          if (isAppend) vfs.appendFile(args[redirIdx + 1], text, st.cwd);
          else vfs.writeFile(args[redirIdx + 1], text, st.cwd);
        } else {
          out = args.join(' ');
        }
      } else if (cmd === 'mkdir') {
        var rec = args.indexOf('-p') !== -1;
        args.filter(function (a) { return a !== '-p'; }).forEach(function (d) {
          vfs.mkdir(d, st.cwd, { recursive: rec });
        });
      } else if (cmd === 'touch') {
        args.forEach(function (f) {
          if (!vfs.exists(f, st.cwd)) vfs.writeFile(f, '', st.cwd);
          else if (vfs.stat(f, st.cwd).isFile()) vfs.writeFile(f, vfs.readFile(f, st.cwd), st.cwd);
        });
      } else if (cmd === 'rm') {
        var rmRec = args.some(function (a) { return a === '-r' || a === '-rf' || a === '-fr' || a === '-R'; });
        args.filter(function (a) { return a.charAt(0) !== '-'; }).forEach(function (t) {
          vfs.rm(t, st.cwd, { recursive: rmRec });
        });
      } else if (cmd === 'mv') {
        if (args.length < 2) out = 'mv: missing file operand';
        else vfs.mv(args[0], args[1], st.cwd);
      } else if (cmd === 'cp') {
        var cpArgs = args.filter(function (a) { return a !== '-r' && a !== '-rf' && a !== '-R'; });
        if (cpArgs.length < 2) out = 'cp: missing file operand';
        else vfs.cp(cpArgs[0], cpArgs[1], st.cwd);
      } else if (cmd === 'head' || cmd === 'tail') {
        var n = 10, fileArg = args[0];
        if (args[0] === '-n' && args[1]) { n = parseInt(args[1], 10) || 10; fileArg = args[2]; }
        var flines = vfs.readFile(fileArg, st.cwd).replace(/\n$/, '').split('\n');
        out = (cmd === 'head' ? flines.slice(0, n) : flines.slice(-n)).join('\n');
      } else if (cmd === 'wc') {
        var wf = args.filter(function (a) { return a.charAt(0) !== '-'; })[0];
        var content = vfs.readFile(wf, st.cwd);
        var lc = content ? content.split('\n').length - (content.endsWith('\n') ? 1 : 0) : 0;
        var wc = content.trim() ? content.trim().split(/\s+/).length : 0;
        out = lc + ' ' + wc + ' ' + content.length + ' ' + wf;
      } else if (cmd === 'grep') {
        var pat = args[0], gf = args[1];
        if (!pat || !gf) out = 'Usage: grep PATTERN FILE';
        else {
          out = vfs.readFile(gf, st.cwd).split('\n').filter(function (l) { return l.indexOf(pat) !== -1; }).join('\n');
        }
      } else if (cmd === 'whoami') {
        out = st.user;
      } else if (cmd === 'hostname') {
        out = host;
      } else if (cmd === 'uname') {
        if (args.indexOf('-r') !== -1) out = '6.8.0-almanar-generic';
        else if (args.indexOf('-a') !== -1) out = 'Linux ' + host + ' 6.8.0-almanar-generic #1 SMP PREEMPT_DYNAMIC x86_64 GNU/Linux';
        else out = 'Linux';
      } else if (cmd === 'id') {
        out = 'uid=1000(' + st.user + ') gid=1000(' + st.user + ') groups=1000(' + st.user + '),27(sudo)';
      } else if (cmd === 'date') {
        out = new Date().toString();
      } else if (cmd === 'uptime') {
        out = ' up 0:42,  1 user,  load average: 0.08, 0.12, 0.10';
      } else if (cmd === 'df') {
        out = 'Filesystem      Size  Used Avail Use% Mounted on\n/dev/vda1        40G  6.2G   32G  17% /\ntmpfs           4.0G   12M  4.0G   1% /tmp';
      } else if (cmd === 'free') {
        out = '              total        used        free      shared  buff/cache   available\nMem:           8192        1420        5680          64        1092        6540\nSwap:          2048           0        2048';
      } else if (cmd === 'neofetch') {
        out = st.user + '@' + host + '\n' +
          'OS: ' + (profile.name || 'AlManar Linux') + ' ' + (profile.version || '24.04 LTS') + '\n' +
          'Kernel: 6.8.0-almanar-generic\nShell: bash 5.2\nStorage: ' + vfs.getStorageBackend();
      } else if (cmd === 'ps') {
        out = '  PID TTY          TIME CMD\n    1 ?        00:00:01 systemd\n  520 pts/0    00:00:00 bash\n  612 pts/0    00:00:00 ps';
      } else if (cmd === 'history') {
        out = st.history.map(function (h, idx) { return ' ' + (idx + 1) + '  ' + h; }).join('\n');
      } else if (cmd === 'clear') {
        return { output: '', cwd: st.cwd, clear: true, reboot: false };
      } else if (cmd === 'apt' || cmd === 'dnf') {
        out = '[offline-lab] ' + cmd + ' ' + args.join(' ') + ': Network disabled in offline sandbox mode. Local cache is up to date.';
      } else if (cmd === 'reboot') {
        return { output: 'Broadcast message: The system is going down for reboot NOW!', cwd: '/home/student', clear: false, reboot: true };
      } else if (cmd === 'help') {
        out = 'Available commands: pwd, ls, cd, cat, echo, mkdir, touch, rm, mv, cp, head, tail, wc, grep, whoami, hostname, uname, id, date, uptime, df, free, neofetch, ps, history, clear, apt, dnf, help, reboot';
      } else {
        out = cmd + ': command not found';
      }
    } catch (err) {
      out = err && err.message ? err.message : String(err);
    }

    return { output: out, cwd: st.cwd, clear: false, reboot: false };
  }

  return {
    DB_NAME: DB_NAME,
    STORE_NAME: STORE_NAME,
    createVirtualFS: createVirtualFS,
    runShellCommand: runShellCommand
  };
}));
