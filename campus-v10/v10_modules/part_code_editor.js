/* ============================================================================
 * Ubuntu VS Code Mini — Offline Interactive Code Editor (v10.04)
 * Pure Vanilla JavaScript · Zero External CDNs · Headless Node.js Safe
 * ============================================================================ */
(function (root) {
  'use strict';

  var STYLE_ID = 'v10-04-code-editor-styles';
  var DEFAULT_ROOT = '/';
  var MAX_PY_STEPS = 50000;
  var MAX_PY_DEPTH = 64;

  // ---------------------------------------------------------------------------
  // Utilities
  // ---------------------------------------------------------------------------
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function normalizePath(p) {
    if (!p) return '/';
    var s = String(p).replace(/\\/g, '/').trim();
    if (!s.startsWith('/')) s = '/' + s;
    var parts = s.split('/');
    var out = [];
    for (var i = 0; i < parts.length; i++) {
      var seg = parts[i];
      if (!seg || seg === '.') continue;
      if (seg === '..') out.pop();
      else out.push(seg);
    }
    return '/' + out.join('/');
  }

  function joinPath(dir, name) {
    var d = normalizePath(dir);
    if (!name) return d;
    return normalizePath((d === '/' ? '' : d) + '/' + name);
  }

  function baseName(p) {
    var n = normalizePath(p);
    if (n === '/') return '/';
    var idx = n.lastIndexOf('/');
    return idx >= 0 ? n.slice(idx + 1) : n;
  }

  function parentDir(p) {
    var n = normalizePath(p);
    if (n === '/') return '/';
    var idx = n.lastIndexOf('/');
    return idx <= 0 ? '/' : n.slice(0, idx);
  }

  function detectLanguage(path) {
    var name = baseName(path).toLowerCase();
    var dot = name.lastIndexOf('.');
    var ext = dot >= 0 ? name.slice(dot + 1) : '';
    switch (ext) {
      case 'js':
      case 'mjs':
      case 'cjs':
      case 'jsx':
      case 'ts':
      case 'tsx':
        return 'javascript';
      case 'py':
      case 'pyw':
        return 'python';
      case 'html':
      case 'htm':
      case 'svg':
      case 'xml':
        return 'html';
      case 'css':
      case 'scss':
      case 'less':
        return 'css';
      case 'json':
      case 'jsonc':
        return 'json';
      case 'sh':
      case 'bash':
      case 'zsh':
      case 'ksh':
        return 'bash';
      case 'md':
      case 'markdown':
        return 'markdown';
      default:
        return 'plaintext';
    }
  }

  function langLabel(lang) {
    var map = {
      javascript: 'JavaScript',
      python: 'Python',
      html: 'HTML',
      css: 'CSS',
      json: 'JSON',
      bash: 'Bash',
      markdown: 'Markdown',
      plaintext: 'Plain Text'
    };
    return map[lang] || 'Plain Text';
  }

  function fileBadge(path) {
    var lang = detectLanguage(path);
    switch (lang) {
      case 'javascript': return { text: 'JS', color: '#f1e05a' };
      case 'python': return { text: 'PY', color: '#3572a5' };
      case 'html': return { text: 'HT', color: '#e34c26' };
      case 'css': return { text: 'CS', color: '#563d7c' };
      case 'json': return { text: '{}', color: '#cbcb41' };
      case 'bash': return { text: 'SH', color: '#89e051' };
      case 'markdown': return { text: 'MD', color: '#519aba' };
      default: return { text: 'TX', color: '#9da5b4' };
    }
  }

  function safeFormatValue(val) {
    if (val === null) return 'null';
    if (val === undefined) return 'undefined';
    if (typeof val === 'string') return val;
    if (typeof val === 'number' || typeof val === 'boolean' || typeof val === 'bigint') {
      return String(val);
    }
    if (typeof val === 'function') {
      return '[Function: ' + (val.name || 'anonymous') + ']';
    }
    try {
      return JSON.stringify(val, null, 2);
    } catch (e) {
      return String(val);
    }
  }

  // ---------------------------------------------------------------------------
  // Single-Pass Tokenizer Syntax Highlighter (Zero External Dependencies)
  // ---------------------------------------------------------------------------
  var JS_KEYWORDS = new Set([
    'async', 'await', 'break', 'case', 'catch', 'class', 'const', 'continue',
    'debugger', 'default', 'delete', 'do', 'else', 'export', 'extends', 'false',
    'finally', 'for', 'from', 'function', 'if', 'import', 'in', 'instanceof',
    'let', 'new', 'null', 'of', 'return', 'static', 'super', 'switch', 'this',
    'throw', 'true', 'try', 'typeof', 'undefined', 'var', 'void', 'while', 'with',
    'yield', 'console', 'Math', 'Object', 'Array', 'JSON', 'Promise', 'Date'
  ]);

  var PY_KEYWORDS = new Set([
    'and', 'as', 'assert', 'async', 'await', 'break', 'class', 'continue', 'def',
    'del', 'elif', 'else', 'except', 'False', 'finally', 'for', 'from', 'global',
    'if', 'import', 'in', 'is', 'lambda', 'None', 'nonlocal', 'not', 'or', 'pass',
    'raise', 'return', 'True', 'try', 'while', 'with', 'yield', 'print', 'range',
    'len', 'str', 'int', 'float', 'list', 'dict', 'bool', 'sum', 'min', 'max',
    'abs', 'round', 'sorted', 'enumerate', 'zip', 'type'
  ]);

  var BASH_KEYWORDS = new Set([
    'if', 'then', 'else', 'elif', 'fi', 'for', 'in', 'do', 'done', 'while',
    'until', 'case', 'esac', 'function', 'return', 'exit', 'export', 'local',
    'readonly', 'echo', 'printf', 'cd', 'ls', 'mkdir', 'rm', 'cp', 'mv', 'cat',
    'grep', 'sed', 'awk', 'chmod', 'chown', 'sudo', 'apt', 'git', 'node', 'python3',
    'true', 'false'
  ]);

  function span(cls, text) {
    return '<span class="' + cls + '">' + escapeHtml(text) + '</span>';
  }

  function highlightGenericCode(code, opts) {
    var i = 0;
    var n = code.length;
    var out = '';
    var keywords = opts.keywords;
    var lineComment = opts.lineComment || null;
    var blockComment = !!opts.blockComment;
    var hashComment = !!opts.hashComment;
    var backtick = !!opts.backtick;
    var tripleQuote = !!opts.tripleQuote;
    var fstringPrefix = !!opts.fstringPrefix;

    while (i < n) {
      var ch = code[i];
      var next = code[i + 1];

      // Block comment /* ... */
      if (blockComment && ch === '/' && next === '*') {
        var end = code.indexOf('*/', i + 2);
        var tok = end === -1 ? code.slice(i) : code.slice(i, end + 2);
        out += span('vce-tok-com', tok);
        i += tok.length;
        continue;
      }

      // Line comment // ...
      if (lineComment === '//' && ch === '/' && next === '/') {
        var nl = code.indexOf('\n', i);
        var ltok = nl === -1 ? code.slice(i) : code.slice(i, nl);
        out += span('vce-tok-com', ltok);
        i += ltok.length;
        continue;
      }

      // Hash comment # ...
      if (hashComment && ch === '#') {
        var hnl = code.indexOf('\n', i);
        var htok = hnl === -1 ? code.slice(i) : code.slice(i, hnl);
        out += span('vce-tok-com', htok);
        i += htok.length;
        continue;
      }

      // Python f-string prefix
      if (fstringPrefix && (ch === 'f' || ch === 'F') && (next === '"' || next === "'")) {
        var q = next;
        var j = i + 2;
        if (tripleQuote && code.slice(i + 1, i + 4) === q + q + q) {
          j = i + 4;
          var tEnd = code.indexOf(q + q + q, j);
          var ftok = tEnd === -1 ? code.slice(i) : code.slice(i, tEnd + 3);
          out += span('vce-tok-str', ftok);
          i += ftok.length;
          continue;
        }
        while (j < n && code[j] !== q && code[j] !== '\n') {
          if (code[j] === '\\') j++;
          j++;
        }
        if (j < n && code[j] === q) j++;
        out += span('vce-tok-str', code.slice(i, j));
        i = j;
        continue;
      }

      // Strings '...', "...", `...`
      if (ch === '"' || ch === "'" || (backtick && ch === '`')) {
        if (tripleQuote && (ch === '"' || ch === "'") && code.slice(i, i + 3) === ch + ch + ch) {
          var te = code.indexOf(ch + ch + ch, i + 3);
          var tstr = te === -1 ? code.slice(i) : code.slice(i, te + 3);
          out += span('vce-tok-str', tstr);
          i += tstr.length;
          continue;
        }
        var sj = i + 1;
        while (sj < n && code[sj] !== ch && (ch === '`' || code[sj] !== '\n')) {
          if (code[sj] === '\\') sj++;
          sj++;
        }
        if (sj < n && code[sj] === ch) sj++;
        out += span('vce-tok-str', code.slice(i, sj));
        i = sj;
        continue;
      }

      // Numbers
      if (/[0-9]/.test(ch)) {
        var nj = i + 1;
        while (nj < n && /[0-9._xXa-fA-F]/.test(code[nj])) nj++;
        out += span('vce-tok-num', code.slice(i, nj));
        i = nj;
        continue;
      }

      // Bash variable $VAR or ${VAR}
      if (opts.bashVars && ch === '$') {
        var vj = i + 1;
        if (code[vj] === '{') {
          while (vj < n && code[vj] !== '}') vj++;
          if (vj < n) vj++;
        } else {
          while (vj < n && /[A-Za-z0-9_?@#*$!]/.test(code[vj])) vj++;
        }
        out += span('vce-tok-var', code.slice(i, vj));
        i = vj;
        continue;
      }

      // Identifiers & keywords
      if (/[A-Za-z_$]/.test(ch)) {
        var idj = i + 1;
        while (idj < n && /[A-Za-z0-9_$-]/.test(code[idj])) {
          if (code[idj] === '-' && !opts.allowDashIdent) break;
          idj++;
        }
        var word = code.slice(i, idj);
        if (keywords && keywords.has(word)) {
          out += span('vce-tok-kw', word);
        } else if (code[idj] === '(' && opts.highlightCalls) {
          out += span('vce-tok-fn', word);
        } else {
          out += escapeHtml(word);
        }
        i = idj;
        continue;
      }

      out += escapeHtml(ch);
      i++;
    }
    return out;
  }

  function highlightHtml(code) {
    var i = 0;
    var n = code.length;
    var out = '';
    while (i < n) {
      if (code.slice(i, i + 4) === '<!--') {
        var ce = code.indexOf('-->', i + 4);
        var ctok = ce === -1 ? code.slice(i) : code.slice(i, ce + 3);
        out += span('vce-tok-com', ctok);
        i += ctok.length;
        continue;
      }
      if (code[i] === '<') {
        var te = code.indexOf('>', i + 1);
        var tag = te === -1 ? code.slice(i) : code.slice(i, te + 1);
        var m = tag.match(/^(<\/?)([A-Za-z0-9!-]+)([\s\S]*?)(\/?>)$/);
        if (m) {
          out += escapeHtml(m[1]) + span('vce-tok-tag', m[2]);
          var attrs = m[3].replace(
            /([A-Za-z_:][-A-Za-z0-9_.:]*)(\s*=\s*)("[^"]*"|'[^']*'|[^\s"'=<>`]+)/g,
            function (_, name, eq, val) {
              return span('vce-tok-attr', name) + escapeHtml(eq) + span('vce-tok-str', val);
            }
          );
          // Fallback if attrs wasn't matched cleanly — ensure raw text stays escaped
          if (attrs === m[3]) out += escapeHtml(m[3]);
          else out += attrs;
          out += escapeHtml(m[4]);
        } else {
          out += escapeHtml(tag);
        }
        i += tag.length;
        continue;
      }
      var nextLt = code.indexOf('<', i);
      var txt = nextLt === -1 ? code.slice(i) : code.slice(i, nextLt);
      out += escapeHtml(txt);
      i += txt.length;
    }
    return out;
  }

  function highlightCss(code) {
    var i = 0;
    var n = code.length;
    var out = '';
    var inBlock = false;
    while (i < n) {
      var ch = code[i];
      if (ch === '/' && code[i + 1] === '*') {
        var ce = code.indexOf('*/', i + 2);
        var ctok = ce === -1 ? code.slice(i) : code.slice(i, ce + 2);
        out += span('vce-tok-com', ctok);
        i += ctok.length;
        continue;
      }
      if (ch === '"' || ch === "'") {
        var sj = i + 1;
        while (sj < n && code[sj] !== ch && code[sj] !== '\n') {
          if (code[sj] === '\\') sj++;
          sj++;
        }
        if (sj < n && code[sj] === ch) sj++;
        out += span('vce-tok-str', code.slice(i, sj));
        i = sj;
        continue;
      }
      if (ch === '{') {
        inBlock = true;
        out += escapeHtml(ch);
        i++;
        continue;
      }
      if (ch === '}') {
        inBlock = false;
        out += escapeHtml(ch);
        i++;
        continue;
      }
      if (inBlock) {
        if (/[A-Za-z-]/.test(ch)) {
          var pj = i + 1;
          while (pj < n && /[A-Za-z0-9-]/.test(code[pj])) pj++;
          var word = code.slice(i, pj);
          var k = pj;
          while (k < n && (code[k] === ' ' || code[k] === '\t')) k++;
          if (code[k] === ':') out += span('vce-tok-attr', word);
          else out += span('vce-tok-str', word);
          i = pj;
          continue;
        }
        if (/[0-9#]/.test(ch)) {
          var vj = i + 1;
          while (vj < n && /[0-9A-Za-z.%-]/.test(code[vj])) vj++;
          out += span('vce-tok-num', code.slice(i, vj));
          i = vj;
          continue;
        }
      } else {
        if (/[.#@A-Za-z*]/.test(ch)) {
          var selj = i + 1;
          while (selj < n && code[selj] !== '{' && code[selj] !== ',' && code[selj] !== '\n') selj++;
          out += span('vce-tok-tag', code.slice(i, selj));
          i = selj;
          continue;
        }
      }
      out += escapeHtml(ch);
      i++;
    }
    return out;
  }

  function highlightJson(code) {
    var i = 0;
    var n = code.length;
    var out = '';
    while (i < n) {
      var ch = code[i];
      if (ch === '"') {
        var sj = i + 1;
        while (sj < n && code[sj] !== '"' && code[sj] !== '\n') {
          if (code[sj] === '\\') sj++;
          sj++;
        }
        if (sj < n && code[sj] === '"') sj++;
        var str = code.slice(i, sj);
        var k = sj;
        while (k < n && (code[k] === ' ' || code[k] === '\t')) k++;
        if (code[k] === ':') out += span('vce-tok-attr', str);
        else out += span('vce-tok-str', str);
        i = sj;
        continue;
      }
      if (/[0-9-]/.test(ch) && (ch !== '-' || /[0-9]/.test(code[i + 1] || ''))) {
        var nj = i + 1;
        while (nj < n && /[0-9.eE+-]/.test(code[nj])) nj++;
        out += span('vce-tok-num', code.slice(i, nj));
        i = nj;
        continue;
      }
      if (/[A-Za-z]/.test(ch)) {
        var wj = i + 1;
        while (wj < n && /[A-Za-z]/.test(code[wj])) wj++;
        var w = code.slice(i, wj);
        if (w === 'true' || w === 'false' || w === 'null') out += span('vce-tok-kw', w);
        else out += escapeHtml(w);
        i = wj;
        continue;
      }
      out += escapeHtml(ch);
      i++;
    }
    return out;
  }

  function highlightMarkdown(code) {
    var lines = String(code).split('\n');
    return lines.map(function (line) {
      if (/^#{1,6}\s/.test(line)) return span('vce-tok-kw', line);
      if (/^\s*```/.test(line)) return span('vce-tok-com', line);
      if (/^\s*>\s?/.test(line)) return span('vce-tok-com', line);
      if (/^\s*([-*+]|\d+\.)\s+/.test(line)) {
        var m = line.match(/^(\s*(?:[-*+]|\d+\.)\s+)(.*)$/);
        return span('vce-tok-tag', m[1]) + highlightMdInline(m[2]);
      }
      return highlightMdInline(line);
    }).join('\n');
  }

  function highlightMdInline(text) {
    var out = escapeHtml(text);
    out = out.replace(/`([^`]+)`/g, '<span class="vce-tok-str">`$1`</span>');
    out = out.replace(/\*\*([^*]+)\*\*/g, '<span class="vce-tok-fn">**$1**</span>');
    out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<span class="vce-tok-attr">[$1]</span>(<span class="vce-tok-str">$2</span>)');
    return out;
  }

  function highlightCode(code, language) {
    var src = String(code || '');
    var html;
    switch (language) {
      case 'javascript':
        html = highlightGenericCode(src, {
          keywords: JS_KEYWORDS,
          lineComment: '//',
          blockComment: true,
          backtick: true,
          highlightCalls: true
        });
        break;
      case 'python':
        html = highlightGenericCode(src, {
          keywords: PY_KEYWORDS,
          hashComment: true,
          tripleQuote: true,
          fstringPrefix: true,
          highlightCalls: true
        });
        break;
      case 'html':
        html = highlightHtml(src);
        break;
      case 'css':
        html = highlightCss(src);
        break;
      case 'json':
        html = highlightJson(src);
        break;
      case 'bash':
        html = highlightGenericCode(src, {
          keywords: BASH_KEYWORDS,
          hashComment: true,
          bashVars: true,
          allowDashIdent: false
        });
        break;
      case 'markdown':
        html = highlightMarkdown(src);
        break;
      default:
        html = escapeHtml(src);
        break;
    }
    // Trailing newline keeps <pre> height synced with <textarea>
    return html + (src.endsWith('\n') ? ' ' : '');
  }

  // ---------------------------------------------------------------------------
  // Offline Python Subset Interpreter
  // ---------------------------------------------------------------------------
  function stripPyComment(line) {
    var inS = false;
    var quote = '';
    for (var i = 0; i < line.length; i++) {
      var ch = line[i];
      if (inS) {
        if (ch === '\\') { i++; continue; }
        if (ch === quote) inS = false;
      } else {
        if (ch === '"' || ch === "'") { inS = true; quote = ch; }
        else if (ch === '#') return line.slice(0, i);
      }
    }
    return line;
  }

  function pyBool(v) {
    if (v === null || v === undefined || v === false || v === 0 || v === '') return false;
    if (Array.isArray(v)) return v.length > 0;
    if (typeof v === 'object') return Object.keys(v).length > 0;
    return true;
  }

  function pyStr(v) {
    if (v === null || v === undefined) return 'None';
    if (v === true) return 'True';
    if (v === false) return 'False';
    if (typeof v === 'string') return v;
    if (Array.isArray(v)) {
      return '[' + v.map(pyRepr).join(', ') + ']';
    }
    if (typeof v === 'object') {
      var keys = Object.keys(v);
      return '{' + keys.map(function (k) {
        return pyRepr(k) + ': ' + pyRepr(v[k]);
      }).join(', ') + '}';
    }
    return String(v);
  }

  function pyRepr(v) {
    if (typeof v === 'string') return "'" + v + "'";
    return pyStr(v);
  }

  function pyTypeName(v) {
    if (v === null || v === undefined) return 'NoneType';
    if (typeof v === 'boolean') return 'bool';
    if (typeof v === 'number') return Number.isInteger(v) ? 'int' : 'float';
    if (typeof v === 'string') return 'str';
    if (Array.isArray(v)) return 'list';
    if (typeof v === 'object') return 'dict';
    if (typeof v === 'function') return 'function';
    return typeof v;
  }

  function runPythonSubset(source) {
    var stdout = [];
    var stderr = [];
    var steps = 0;

    function tick() {
      if (++steps > MAX_PY_STEPS) {
        throw new Error('RuntimeError: Execution step limit exceeded (' + MAX_PY_STEPS + ' steps). Check for infinite loops.');
      }
    }

    var builtins = {
      print: function () {
        var args = Array.prototype.slice.call(arguments);
        stdout.push(args.map(pyStr).join(' '));
        return null;
      },
      len: function (x) {
        if (typeof x === 'string' || Array.isArray(x)) return x.length;
        if (x && typeof x === 'object') return Object.keys(x).length;
        throw new Error('TypeError: object has no len()');
      },
      range: function () {
        var a = arguments;
        var start = 0, stop = 0, step = 1;
        if (a.length === 1) { stop = Math.trunc(a[0]); }
        else if (a.length === 2) { start = Math.trunc(a[0]); stop = Math.trunc(a[1]); }
        else if (a.length >= 3) { start = Math.trunc(a[0]); stop = Math.trunc(a[1]); step = Math.trunc(a[2]); }
        if (step === 0) throw new Error('ValueError: range() arg 3 must not be zero');
        var res = [];
        if (step > 0) { for (var i = start; i < stop; i += step) res.push(i); }
        else { for (var j = start; j > stop; j += step) res.push(j); }
        return res;
      },
      str: function (x) { return x === undefined ? '' : pyStr(x); },
      int: function (x) {
        var n = parseInt(x, 10);
        if (Number.isNaN(n)) throw new Error("ValueError: invalid literal for int(): '" + x + "'");
        return n;
      },
      float: function (x) {
        var n = parseFloat(x);
        if (Number.isNaN(n)) throw new Error("ValueError: could not convert string to float: '" + x + "'");
        return n;
      },
      bool: function (x) { return pyBool(x); },
      abs: function (x) { return Math.abs(x); },
      min: function () {
        var arr = arguments.length === 1 && Array.isArray(arguments[0]) ? arguments[0] : Array.prototype.slice.call(arguments);
        return Math.min.apply(null, arr);
      },
      max: function () {
        var arr = arguments.length === 1 && Array.isArray(arguments[0]) ? arguments[0] : Array.prototype.slice.call(arguments);
        return Math.max.apply(null, arr);
      },
      sum: function (arr, start) {
        var acc = start !== undefined ? start : 0;
        for (var i = 0; i < arr.length; i++) acc += arr[i];
        return acc;
      },
      round: function (x, nd) {
        if (nd === undefined) return Math.round(x);
        var f = Math.pow(10, nd);
        return Math.round(x * f) / f;
      },
      list: function (x) {
        if (x === undefined) return [];
        if (Array.isArray(x)) return x.slice();
        if (typeof x === 'string') return x.split('');
        if (x && typeof x === 'object') return Object.keys(x);
        throw new Error('TypeError: object is not iterable');
      },
      dict: function () { return {}; },
      type: function (x) { return "<class '" + pyTypeName(x) + "'>"; },
      sorted: function (arr) {
        return arr.slice().sort(function (a, b) {
          if (a < b) return -1;
          if (a > b) return 1;
          return 0;
        });
      },
      reversed: function (arr) { return arr.slice().reverse(); },
      enumerate: function (arr, start) {
        var s = start || 0;
        return arr.map(function (v, idx) { return [s + idx, v]; });
      },
      zip: function () {
        var lists = Array.prototype.slice.call(arguments);
        if (!lists.length) return [];
        var minLen = Math.min.apply(null, lists.map(function (l) { return l.length; }));
        var out = [];
        for (var i = 0; i < minLen; i++) {
          out.push(lists.map(function (l) { return l[i]; }));
        }
        return out;
      },
      input: function () {
        stderr.push('[Note] input() is not interactive in the offline runner; returning empty string.');
        return '';
      }
    };

    // Split top-level args respecting brackets and quotes
    function splitTopLevel(str, delim) {
      var parts = [];
      var cur = '';
      var depth = 0;
      var inS = false;
      var q = '';
      for (var i = 0; i < str.length; i++) {
        var ch = str[i];
        if (inS) {
          cur += ch;
          if (ch === '\\' && i + 1 < str.length) { cur += str[++i]; continue; }
          if (ch === q) inS = false;
          continue;
        }
        if (ch === '"' || ch === "'") { inS = true; q = ch; cur += ch; continue; }
        if (ch === '(' || ch === '[' || ch === '{') { depth++; cur += ch; continue; }
        if (ch === ')' || ch === ']' || ch === '}') { depth--; cur += ch; continue; }
        if (depth === 0 && ch === delim) { parts.push(cur.trim()); cur = ''; continue; }
        cur += ch;
      }
      if (cur.trim().length > 0 || parts.length > 0) parts.push(cur.trim());
      return parts;
    }

    function lookupVar(name, env) {
      var cur = env;
      while (cur) {
        if (Object.prototype.hasOwnProperty.call(cur.vars, name)) return cur.vars[name];
        cur = cur.parent;
      }
      if (Object.prototype.hasOwnProperty.call(builtins, name)) return builtins[name];
      throw new Error("NameError: name '" + name + "' is not defined");
    }

    function findOperatorRight(expr, ops) {
      var depth = 0;
      var inS = false;
      var q = '';
      for (var i = expr.length - 1; i >= 0; i--) {
        var ch = expr[i];
        if (inS) {
          if (ch === q && expr[i - 1] !== '\\') inS = false;
          continue;
        }
        if (ch === '"' || ch === "'") { inS = true; q = ch; continue; }
        if (ch === ')' || ch === ']' || ch === '}') { depth++; continue; }
        if (ch === '(' || ch === '[' || ch === '{') { depth--; continue; }
        if (depth !== 0) continue;
        for (var k = 0; k < ops.length; k++) {
          var op = ops[k];
          var start = i - op.length + 1;
          if (start >= 0 && expr.slice(start, i + 1) === op) {
            if (/^[a-z]/.test(op)) {
              var before = expr[start - 1];
              var after = expr[i + 1];
              if (before && /[A-Za-z0-9_]/.test(before)) continue;
              if (after && /[A-Za-z0-9_]/.test(after)) continue;
            }
            // Distinguish binary +/- from unary or scientific notation
            if ((op === '+' || op === '-') && start === 0) continue;
            if ((op === '+' || op === '-')) {
              var prevNonSpace = start - 1;
              while (prevNonSpace >= 0 && /\s/.test(expr[prevNonSpace])) prevNonSpace--;
              if (prevNonSpace < 0 || '+-*/%([,{=:<>!'.indexOf(expr[prevNonSpace]) !== -1) continue;
            }
            // Avoid matching '=' inside '==', '!=', '<=', '>='
            if (op === '<' && expr[i + 1] === '=') continue;
            if (op === '>' && expr[i + 1] === '=') continue;
            return { idx: start, op: op };
          }
        }
      }
      return null;
    }

    function evalFString(inner, env, depth) {
      var out = '';
      var i = 0;
      while (i < inner.length) {
        if (inner[i] === '\\' && i + 1 < inner.length) {
          var nx = inner[++i];
          if (nx === 'n') out += '\n';
          else if (nx === 't') out += '\t';
          else out += nx;
          i++;
          continue;
        }
        if (inner[i] === '{') {
          if (inner[i + 1] === '{') { out += '{'; i += 2; continue; }
          var j = i + 1;
          var d = 1;
          while (j < inner.length && d > 0) {
            if (inner[j] === '{') d++;
            else if (inner[j] === '}') d--;
            j++;
          }
          var exprPart = inner.slice(i + 1, j - 1);
          var colonIdx = exprPart.indexOf(':');
          var fmt = null;
          if (colonIdx !== -1 && exprPart.indexOf('?', colonIdx) === -1) {
            // Simple format specifier support e.g. :.2f
            var maybeFmt = exprPart.slice(colonIdx + 1).trim();
            if (/^\.\d+f$/.test(maybeFmt)) {
              fmt = maybeFmt;
              exprPart = exprPart.slice(0, colonIdx);
            }
          }
          var val = evalExpr(exprPart.trim(), env, depth + 1);
          if (fmt && typeof val === 'number') {
            val = val.toFixed(parseInt(fmt.slice(1, -1), 10));
          }
          out += pyStr(val);
          i = j;
          continue;
        }
        if (inner[i] === '}' && inner[i + 1] === '}') { out += '}'; i += 2; continue; }
        out += inner[i++];
      }
      return out;
    }

    function unescapeString(s) {
      return s.replace(/\\(n|t|r|\\|'|"|0)/g, function (_, c) {
        if (c === 'n') return '\n';
        if (c === 't') return '\t';
        if (c === 'r') return '\r';
        if (c === '0') return '\0';
        return c;
      });
    }

    function isWrapped(s, open, close) {
      if (s[0] !== open || s[s.length - 1] !== close) return false;
      var depth = 0, inS = false, q = '';
      for (var i = 0; i < s.length; i++) {
        var ch = s[i];
        if (inS) {
          if (ch === '\\') { i++; continue; }
          if (ch === q) inS = false;
          continue;
        }
        if (ch === '"' || ch === "'") { inS = true; q = ch; continue; }
        if (ch === open) depth++;
        else if (ch === close) {
          depth--;
          if (depth === 0 && i < s.length - 1) return false;
        }
      }
      return depth === 0;
    }

    function callMethod(obj, method, args) {
      if (Array.isArray(obj)) {
        if (method === 'append') { obj.push(args[0]); return null; }
        if (method === 'pop') { return args.length ? obj.splice(args[0], 1)[0] : obj.pop(); }
        if (method === 'extend') { Array.prototype.push.apply(obj, args[0]); return null; }
        if (method === 'reverse') { obj.reverse(); return null; }
        if (method === 'sort') {
          obj.sort(function (a, b) { return a < b ? -1 : a > b ? 1 : 0; });
          return null;
        }
        if (method === 'clear') { obj.length = 0; return null; }
        if (method === 'copy') { return obj.slice(); }
      }
      if (typeof obj === 'string') {
        if (method === 'upper') return obj.toUpperCase();
        if (method === 'lower') return obj.toLowerCase();
        if (method === 'strip') return obj.trim();
        if (method === 'split') return args.length ? obj.split(args[0]) : obj.trim().split(/\s+/);
        if (method === 'join') return args[0].map(pyStr).join(obj);
        if (method === 'replace') return obj.split(args[0]).join(args[1]);
        if (method === 'startswith') return obj.startsWith(args[0]);
        if (method === 'endswith') return obj.endsWith(args[0]);
        if (method === 'title') return obj.replace(/\b\w/g, function (c) { return c.toUpperCase(); });
      }
      if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
        if (method === 'get') return Object.prototype.hasOwnProperty.call(obj, args[0]) ? obj[args[0]] : (args.length > 1 ? args[1] : null);
        if (method === 'keys') return Object.keys(obj);
        if (method === 'values') return Object.keys(obj).map(function (k) { return obj[k]; });
        if (method === 'items') return Object.keys(obj).map(function (k) { return [k, obj[k]]; });
        if (method === 'pop') { var v = obj[args[0]]; delete obj[args[0]]; return v; }
      }
      throw new Error("AttributeError: '" + pyTypeName(obj) + "' object has no attribute '" + method + "'");
    }

    function evalExpr(raw, env, depth) {
      if (depth > MAX_PY_DEPTH) throw new Error('RecursionError: maximum recursion depth exceeded');
      tick();
      var expr = raw.trim();
      if (!expr) return null;

      // Strip redundant outer parens
      while (isWrapped(expr, '(', ')')) {
        expr = expr.slice(1, -1).trim();
      }

      // Literals
      if (expr === 'True') return true;
      if (expr === 'False') return false;
      if (expr === 'None') return null;

      // Numeric literal
      if (/^-?\d+(\.\d+)?$/.test(expr)) return Number(expr);

      // F-string literal
      if ((expr.startsWith('f"') && expr.endsWith('"')) || (expr.startsWith("f'") && expr.endsWith("'"))) {
        if (expr.length >= 3) {
          var fq = expr[1];
          var fi = 2, fOk = true;
          while (fi < expr.length - 1) {
            if (expr[fi] === '\\') { fi += 2; continue; }
            if (expr[fi] === fq) { fOk = false; break; }
            fi++;
          }
          if (fOk) return evalFString(expr.slice(2, -1), env, depth + 1);
        }
      }

      // Regular string literal
      if ((expr.startsWith('"') && expr.endsWith('"')) || (expr.startsWith("'") && expr.endsWith("'"))) {
        var sq = expr[0];
        var si = 1, sOk = true;
        while (si < expr.length - 1) {
          if (expr[si] === '\\') { si += 2; continue; }
          if (expr[si] === sq) { sOk = false; break; }
          si++;
        }
        if (sOk) return unescapeString(expr.slice(1, -1));
      }

      // Boolean or
      var hit = findOperatorRight(expr, ['or']);
      if (hit) {
        var lv = evalExpr(expr.slice(0, hit.idx), env, depth + 1);
        return pyBool(lv) ? lv : evalExpr(expr.slice(hit.idx + hit.op.length), env, depth + 1);
      }
      // Boolean and
      hit = findOperatorRight(expr, ['and']);
      if (hit) {
        var la = evalExpr(expr.slice(0, hit.idx), env, depth + 1);
        return pyBool(la) ? evalExpr(expr.slice(hit.idx + hit.op.length), env, depth + 1) : la;
      }
      // Unary not
      if (/^not\s+/.test(expr)) {
        return !pyBool(evalExpr(expr.slice(4), env, depth + 1));
      }
      // Comparisons
      hit = findOperatorRight(expr, ['not in', 'is not', '==', '!=', '<=', '>=', '<', '>', 'in', 'is']);
      if (hit) {
        var cL = evalExpr(expr.slice(0, hit.idx), env, depth + 1);
        var cR = evalExpr(expr.slice(hit.idx + hit.op.length), env, depth + 1);
        switch (hit.op) {
          case '==': return cL === cR || (Array.isArray(cL) && Array.isArray(cR) && JSON.stringify(cL) === JSON.stringify(cR));
          case '!=': return cL !== cR;
          case '<': return cL < cR;
          case '<=': return cL <= cR;
          case '>': return cL > cR;
          case '>=': return cL >= cR;
          case 'in':
            if (typeof cR === 'string') return cR.indexOf(cL) !== -1;
            if (Array.isArray(cR)) return cR.indexOf(cL) !== -1;
            if (cR && typeof cR === 'object') return Object.prototype.hasOwnProperty.call(cR, cL);
            return false;
          case 'not in':
            if (typeof cR === 'string') return cR.indexOf(cL) === -1;
            if (Array.isArray(cR)) return cR.indexOf(cL) === -1;
            if (cR && typeof cR === 'object') return !Object.prototype.hasOwnProperty.call(cR, cL);
            return true;
          case 'is': return cL === cR;
          case 'is not': return cL !== cR;
        }
      }
      // Add / sub
      hit = findOperatorRight(expr, ['+', '-']);
      if (hit) {
        var aL = evalExpr(expr.slice(0, hit.idx), env, depth + 1);
        var aR = evalExpr(expr.slice(hit.idx + 1), env, depth + 1);
        if (hit.op === '+') {
          if (Array.isArray(aL) && Array.isArray(aR)) return aL.concat(aR);
          return aL + aR;
        }
        return aL - aR;
      }
      // Mul / div / mod
      hit = findOperatorRight(expr, ['//', '*', '/', '%']);
      if (hit) {
        var mL = evalExpr(expr.slice(0, hit.idx), env, depth + 1);
        var mR = evalExpr(expr.slice(hit.idx + hit.op.length), env, depth + 1);
        if (hit.op === '*') {
          if (typeof mL === 'string' && typeof mR === 'number') return mL.repeat(Math.max(0, mR));
          if (typeof mR === 'string' && typeof mL === 'number') return mR.repeat(Math.max(0, mL));
          return mL * mR;
        }
        if (hit.op === '/') {
          if (mR === 0) throw new Error('ZeroDivisionError: division by zero');
          return mL / mR;
        }
        if (hit.op === '//') {
          if (mR === 0) throw new Error('ZeroDivisionError: integer division or modulo by zero');
          return Math.floor(mL / mR);
        }
        if (hit.op === '%') {
          if (mR === 0) throw new Error('ZeroDivisionError: integer division or modulo by zero');
          return ((mL % mR) + mR) % mR;
        }
      }
      // Power
      hit = findOperatorRight(expr, ['**']);
      if (hit) {
        return Math.pow(evalExpr(expr.slice(0, hit.idx), env, depth + 1), evalExpr(expr.slice(hit.idx + 2), env, depth + 1));
      }
      // Unary +/-
      if (expr[0] === '-') return -evalExpr(expr.slice(1), env, depth + 1);
      if (expr[0] === '+') return +evalExpr(expr.slice(1), env, depth + 1);

      // List literal [...]
      if (isWrapped(expr, '[', ']')) {
        var innerL = expr.slice(1, -1).trim();
        if (!innerL) return [];
        return splitTopLevel(innerL, ',').filter(Boolean).map(function (item) {
          return evalExpr(item, env, depth + 1);
        });
      }

      // Dict literal {...}
      if (isWrapped(expr, '{', '}')) {
        var innerD = expr.slice(1, -1).trim();
        if (!innerD) return {};
        var obj = {};
        splitTopLevel(innerD, ',').filter(Boolean).forEach(function (pair) {
          var ci = pair.indexOf(':');
          if (ci === -1) throw new Error('SyntaxError: invalid dict literal');
          var k = evalExpr(pair.slice(0, ci), env, depth + 1);
          var v = evalExpr(pair.slice(ci + 1), env, depth + 1);
          obj[k] = v;
        });
        return obj;
      }

      // Function or method call: target(args...)
      if (expr.endsWith(')')) {
        var pDepth = 0, openIdx = -1, inS2 = false, q2 = '';
        for (var pi = expr.length - 1; pi >= 0; pi--) {
          var pc = expr[pi];
          if (inS2) {
            if (pc === q2 && expr[pi - 1] !== '\\') inS2 = false;
            continue;
          }
          if (pc === '"' || pc === "'") { inS2 = true; q2 = pc; continue; }
          if (pc === ')') pDepth++;
          else if (pc === '(') {
            pDepth--;
            if (pDepth === 0) { openIdx = pi; break; }
          }
        }
        if (openIdx > 0) {
          var calleeStr = expr.slice(0, openIdx).trim();
          var argStr = expr.slice(openIdx + 1, -1).trim();
          var args = argStr ? splitTopLevel(argStr, ',').filter(Boolean).map(function (a) {
            return evalExpr(a, env, depth + 1);
          }) : [];

          var dotIdx = calleeStr.lastIndexOf('.');
          if (dotIdx > 0) {
            var targetObj = evalExpr(calleeStr.slice(0, dotIdx), env, depth + 1);
            var mName = calleeStr.slice(dotIdx + 1).trim();
            return callMethod(targetObj, mName, args);
          }

          var fn = lookupVar(calleeStr, env);
          if (typeof fn === 'function') return fn.apply(null, args);
          throw new Error("TypeError: '" + pyTypeName(fn) + "' object is not callable");
        }
      }

      // Indexing / slicing: obj[idx]
      if (expr.endsWith(']')) {
        var bDepth = 0, bOpen = -1, inS3 = false, q3 = '';
        for (var bi = expr.length - 1; bi >= 0; bi--) {
          var bc = expr[bi];
          if (inS3) {
            if (bc === q3 && expr[bi - 1] !== '\\') inS3 = false;
            continue;
          }
          if (bc === '"' || bc === "'") { inS3 = true; q3 = bc; continue; }
          if (bc === ']') bDepth++;
          else if (bc === '[') {
            bDepth--;
            if (bDepth === 0) { bOpen = bi; break; }
          }
        }
        if (bOpen > 0) {
          var idxTarget = evalExpr(expr.slice(0, bOpen), env, depth + 1);
          var idxSpec = expr.slice(bOpen + 1, -1).trim();
          if (idxSpec.indexOf(':') !== -1) {
            var sParts = idxSpec.split(':');
            var sStart = sParts[0].trim() ? evalExpr(sParts[0], env, depth + 1) : 0;
            var sEnd = sParts[1].trim() ? evalExpr(sParts[1], env, depth + 1) : idxTarget.length;
            return idxTarget.slice(sStart, sEnd);
          }
          var idx = evalExpr(idxSpec, env, depth + 1);
          if (typeof idx === 'number' && idx < 0 && (Array.isArray(idxTarget) || typeof idxTarget === 'string')) {
            idx = idxTarget.length + idx;
          }
          return idxTarget[idx];
        }
      }

      // Variable identifier
      if (/^[A-Za-z_][A-Za-z0-9_]*$/.test(expr)) {
        return lookupVar(expr, env);
      }

      throw new Error('SyntaxError: unsupported expression: ' + expr);
    }

    // Parse lines into { indent, text }
    var rawLines = String(source || '').replace(/\r\n/g, '\n').split('\n');
    var parsed = [];
    for (var li = 0; li < rawLines.length; li++) {
      var noCom = stripPyComment(rawLines[li]);
      if (!noCom.trim()) continue;
      var indent = noCom.match(/^ */)[0].length;
      parsed.push({ indent: indent, text: noCom.trim(), lineNo: li + 1 });
    }

    function collectBlock(startIdx, parentIndent) {
      var end = startIdx;
      while (end < parsed.length && parsed[end].indent > parentIndent) end++;
      return end;
    }

    function execBlock(start, end, env, depth) {
      if (depth > MAX_PY_DEPTH) throw new Error('RecursionError: maximum recursion depth exceeded');
      var i = start;
      while (i < end) {
        tick();
        var stmt = parsed[i];
        var t = stmt.text;

        if (t === 'pass') { i++; continue; }
        if (t === 'break') return { signal: 'break' };
        if (t === 'continue') return { signal: 'continue' };

        // return statement
        if (t === 'return' || t.startsWith('return ')) {
          var rVal = t === 'return' ? null : evalExpr(t.slice(7), env, depth + 1);
          return { signal: 'return', value: rVal };
        }

        // import / from ... import ...
        var impMatch = t.match(/^import\s+([A-Za-z0-9_.,\s]+)/);
        var fromMatch = t.match(/^from\s+([A-Za-z0-9_.]+)\s+import\s+/);
        if (impMatch || fromMatch) {
          var modName = impMatch ? impMatch[1].split(',')[0].trim() : fromMatch[1];
          stderr.push(
            '[Unsupported Import] Module "' + modName +
            '" is not available in the offline VS Code Mini Python subset interpreter. ' +
            'Built-in features supported: print(), variables, arithmetic, f-strings, lists/dicts, if/elif/else, for/while, and def.'
          );
          i++;
          continue;
        }

        // def fn(params):
        var defMatch = t.match(/^def\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(([^)]*)\)\s*:\s*$/);
        if (defMatch) {
          var fnName = defMatch[1];
          var paramSpecs = defMatch[2].trim()
            ? splitTopLevel(defMatch[2], ',').filter(Boolean).map(function (ps) {
              var eqIdx = ps.indexOf('=');
              if (eqIdx === -1) return { name: ps.trim(), hasDefault: false };
              return {
                name: ps.slice(0, eqIdx).trim(),
                hasDefault: true,
                defaultExpr: ps.slice(eqIdx + 1).trim()
              };
            })
            : [];
          var bStart = i + 1;
          var bEnd = collectBlock(bStart, stmt.indent);
          (function (pSpecs, bodyS, bodyE, closureEnv) {
            env.vars[fnName] = function () {
              var localEnv = { vars: Object.create(null), parent: closureEnv };
              for (var p = 0; p < pSpecs.length; p++) {
                if (p < arguments.length) {
                  localEnv.vars[pSpecs[p].name] = arguments[p];
                } else if (pSpecs[p].hasDefault) {
                  localEnv.vars[pSpecs[p].name] = evalExpr(pSpecs[p].defaultExpr, closureEnv, depth + 1);
                } else {
                  throw new Error("TypeError: missing required positional argument: '" + pSpecs[p].name + "'");
                }
              }
              var res = execBlock(bodyS, bodyE, localEnv, depth + 1);
              return res && res.signal === 'return' ? res.value : null;
            };
          })(paramSpecs, bStart, bEnd, env);
          i = bEnd;
          continue;
        }

        // if / elif / else chain
        if (/^if\s+/.test(t) && t.endsWith(':')) {
          var branches = [];
          var cond0 = t.slice(3, -1).trim();
          var bs0 = i + 1;
          var be0 = collectBlock(bs0, stmt.indent);
          branches.push({ cond: cond0, start: bs0, end: be0 });
          var cur = be0;
          while (cur < end && parsed[cur].indent === stmt.indent) {
            var nt = parsed[cur].text;
            if (/^elif\s+/.test(nt) && nt.endsWith(':')) {
              var bs = cur + 1;
              var be = collectBlock(bs, stmt.indent);
              branches.push({ cond: nt.slice(5, -1).trim(), start: bs, end: be });
              cur = be;
            } else if (/^else\s*:\s*$/.test(nt)) {
              var ebs = cur + 1;
              var ebe = collectBlock(ebs, stmt.indent);
              branches.push({ cond: null, start: ebs, end: ebe });
              cur = ebe;
              break;
            } else {
              break;
            }
          }
          for (var br = 0; br < branches.length; br++) {
            var b = branches[br];
            if (b.cond === null || pyBool(evalExpr(b.cond, env, depth + 1))) {
              var brRes = execBlock(b.start, b.end, env, depth + 1);
              if (brRes) return brRes;
              break;
            }
          }
          i = cur;
          continue;
        }

        // for var in iterable:
        var forMatch = t.match(/^for\s+(.+?)\s+in\s+(.+)\s*:\s*$/);
        if (forMatch) {
          var targetNames = forMatch[1].split(',').map(function (s) { return s.trim(); });
          var iterable = evalExpr(forMatch[2], env, depth + 1);
          var fStart = i + 1;
          var fEnd = collectBlock(fStart, stmt.indent);
          var items = typeof iterable === 'string' ? iterable.split('')
            : Array.isArray(iterable) ? iterable
            : (iterable && typeof iterable === 'object' ? Object.keys(iterable) : null);
          if (!items) throw new Error('TypeError: object is not iterable');
          for (var fi = 0; fi < items.length; fi++) {
            tick();
            if (targetNames.length === 1) {
              env.vars[targetNames[0]] = items[fi];
            } else {
              var unpacked = items[fi];
              for (var u = 0; u < targetNames.length; u++) {
                env.vars[targetNames[u]] = unpacked[u];
              }
            }
            var fRes = execBlock(fStart, fEnd, env, depth + 1);
            if (fRes) {
              if (fRes.signal === 'break') break;
              if (fRes.signal === 'continue') continue;
              if (fRes.signal === 'return') return fRes;
            }
          }
          i = fEnd;
          continue;
        }

        // while cond:
        var whileMatch = t.match(/^while\s+(.+)\s*:\s*$/);
        if (whileMatch) {
          var wCond = whileMatch[1];
          var wStart = i + 1;
          var wEnd = collectBlock(wStart, stmt.indent);
          while (pyBool(evalExpr(wCond, env, depth + 1))) {
            tick();
            var wRes = execBlock(wStart, wEnd, env, depth + 1);
            if (wRes) {
              if (wRes.signal === 'break') break;
              if (wRes.signal === 'continue') continue;
              if (wRes.signal === 'return') return wRes;
            }
          }
          i = wEnd;
          continue;
        }

        // Augmented assignment += -= *= /= %= //=
        var augMatch = t.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*(\+=|-=|\*=|\/=|%=|\/\/=)\s*(.+)$/);
        if (augMatch) {
          var aName = augMatch[1];
          var aOp = augMatch[2];
          var aRhs = evalExpr(augMatch[3], env, depth + 1);
          var aCur = lookupVar(aName, env);
          if (aOp === '+=') env.vars[aName] = Array.isArray(aCur) && Array.isArray(aRhs) ? aCur.concat(aRhs) : aCur + aRhs;
          else if (aOp === '-=') env.vars[aName] = aCur - aRhs;
          else if (aOp === '*=') env.vars[aName] = aCur * aRhs;
          else if (aOp === '/=') env.vars[aName] = aCur / aRhs;
          else if (aOp === '%=') env.vars[aName] = ((aCur % aRhs) + aRhs) % aRhs;
          else if (aOp === '//=') env.vars[aName] = Math.floor(aCur / aRhs);
          i++;
          continue;
        }

        // Simple or indexed assignment (avoid matching ==, !=, <=, >=)
        var eqPos = -1;
        var eDepth = 0, eInS = false, eQ = '';
        for (var ei = 0; ei < t.length; ei++) {
          var ec = t[ei];
          if (eInS) {
            if (ec === '\\') { ei++; continue; }
            if (ec === eQ) eInS = false;
            continue;
          }
          if (ec === '"' || ec === "'") { eInS = true; eQ = ec; continue; }
          if (ec === '(' || ec === '[' || ec === '{') { eDepth++; continue; }
          if (ec === ')' || ec === ']' || ec === '}') { eDepth--; continue; }
          if (eDepth === 0 && ec === '=' && t[ei + 1] !== '=' && t[ei - 1] !== '=' && t[ei - 1] !== '!' && t[ei - 1] !== '<' && t[ei - 1] !== '>') {
            eqPos = ei;
            break;
          }
        }
        if (eqPos > 0) {
          var lhs = t.slice(0, eqPos).trim();
          var rhs = evalExpr(t.slice(eqPos + 1), env, depth + 1);
          var idxAssign = lhs.match(/^([A-Za-z_][A-Za-z0-9_]*)\[(.+)\]$/);
          if (idxAssign) {
            var containerObj = lookupVar(idxAssign[1], env);
            var keyVal = evalExpr(idxAssign[2], env, depth + 1);
            containerObj[keyVal] = rhs;
          } else if (lhs.indexOf(',') !== -1) {
            var lNames = lhs.split(',').map(function (s) { return s.trim(); });
            for (var u2 = 0; u2 < lNames.length; u2++) {
              env.vars[lNames[u2]] = rhs[u2];
            }
          } else if (/^[A-Za-z_][A-Za-z0-9_]*$/.test(lhs)) {
            env.vars[lhs] = rhs;
          } else {
            throw new Error('SyntaxError: invalid assignment target: ' + lhs);
          }
          i++;
          continue;
        }

        // Expression statement
        evalExpr(t, env, depth + 1);
        i++;
      }
      return null;
    }

    var globalEnv = { vars: Object.create(null), parent: null };
    try {
      execBlock(0, parsed.length, globalEnv, 0);
      return { ok: true, stdout: stdout, stderr: stderr };
    } catch (err) {
      stderr.push(err && err.message ? err.message : String(err));
      return { ok: false, stdout: stdout, stderr: stderr };
    }
  }

  // ---------------------------------------------------------------------------
  // Isolated JavaScript Runner
  // ---------------------------------------------------------------------------
  function runJavaScriptIsolated(code) {
    var logs = [];
    var mockConsole = {
      log: function () {
        var args = Array.prototype.slice.call(arguments);
        logs.push({ level: 'log', text: args.map(safeFormatValue).join(' ') });
      },
      info: function () {
        var args = Array.prototype.slice.call(arguments);
        logs.push({ level: 'log', text: args.map(safeFormatValue).join(' ') });
      },
      warn: function () {
        var args = Array.prototype.slice.call(arguments);
        logs.push({ level: 'warn', text: args.map(safeFormatValue).join(' ') });
      },
      error: function () {
        var args = Array.prototype.slice.call(arguments);
        logs.push({ level: 'error', text: args.map(safeFormatValue).join(' ') });
      }
    };

    try {
      var fn = new Function('console', '"use strict";\n' + code);
      var returnValue = fn(mockConsole);
      return { ok: true, logs: logs, returnValue: returnValue };
    } catch (err) {
      logs.push({
        level: 'error',
        text: err && err.stack ? err.name + ': ' + err.message : String(err)
      });
      return { ok: false, logs: logs, error: err };
    }
  }

  // ---------------------------------------------------------------------------
  // Fallback In-Memory VFS (used only if caller passes no VFS)
  // ---------------------------------------------------------------------------
  function createFallbackVfs() {
    var files = {
      '/workspace/hello.js': '// JavaScript runner example\nconst greet = (name) => `Hello, ${name}!`;\nconsole.log(greet("Ubuntu VS Code Mini"));\nconsole.warn("Running inside isolated Function scope");\nreturn 40 + 2;\n',
      '/workspace/demo.py': '# Python offline subset example\ndef fib(n):\n  if n <= 1:\n    return n\n  return fib(n - 1) + fib(n - 2)\n\nfor i in range(6):\n  print(f"fib({i}) = {fib(i)}")\n',
      '/workspace/index.html': '<!DOCTYPE html>\n<html>\n<head>\n  <style>\n    body { font-family: sans-serif; background: #1e1e1e; color: #d4d4d4; padding: 16px; }\n    h2 { color: #4ec9b0; margin: 0 0 8px; }\n    button { background: #007acc; color: #fff; border: 0; padding: 6px 12px; border-radius: 4px; cursor: pointer; }\n  </style>\n</head>\n<body>\n  <h2>Live HTML Sandbox</h2>\n  <p>Rendered inside <code>&lt;iframe sandbox="allow-scripts"&gt;</code>.</p>\n  <button onclick="this.textContent = \'Clicked! \u2713\'">Click Me</button>\n</body>\n</html>\n',
      '/workspace/README.md': '# Workspace\n\nOffline **Ubuntu VS Code Mini** editor.\n- `Ctrl+S` Save file\n- `Ctrl+Enter` Run active file\n- `Tab` Insert 2 spaces\n'
    };
    var dirs = new Set(['/', '/workspace']);

    return {
      listDir: function (dirPath) {
        var d = normalizePath(dirPath);
        var entries = [];
        var seen = new Set();
        var prefix = d === '/' ? '/' : d + '/';
        dirs.forEach(function (dp) {
          if (dp === d || !dp.startsWith(prefix)) return;
          var rest = dp.slice(prefix.length);
          var first = rest.split('/')[0];
          if (first && !seen.has('d:' + first)) {
            seen.add('d:' + first);
            entries.push({ name: first, path: joinPath(d, first), type: 'dir' });
          }
        });
        Object.keys(files).forEach(function (fp) {
          if (!fp.startsWith(prefix)) return;
          var rest = fp.slice(prefix.length);
          if (rest.indexOf('/') === -1 && !seen.has('f:' + rest)) {
            seen.add('f:' + rest);
            entries.push({ name: rest, path: fp, type: 'file' });
          }
        });
        return entries;
      },
      readFile: function (p) {
        var n = normalizePath(p);
        if (!Object.prototype.hasOwnProperty.call(files, n)) {
          throw new Error('ENOENT: No such file: ' + n);
        }
        return files[n];
      },
      writeFile: function (p, content) {
        var n = normalizePath(p);
        dirs.add(parentDir(n));
        files[n] = String(content);
      },
      deleteNode: function (p) {
        var n = normalizePath(p);
        delete files[n];
        dirs.delete(n);
        var prefix = n === '/' ? '/' : n + '/';
        Object.keys(files).forEach(function (fp) {
          if (fp.startsWith(prefix)) delete files[fp];
        });
        dirs.forEach(function (dp) {
          if (dp.startsWith(prefix)) dirs.delete(dp);
        });
      },
      mkdir: function (p) {
        dirs.add(normalizePath(p));
      }
    };
  }

  // ---------------------------------------------------------------------------
  // Scoped Dark VS Code Stylesheet Injection
  // ---------------------------------------------------------------------------
  function injectStyles() {
    if (typeof document === 'undefined') return;
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = [
      '.vce-root {',
      '  display: flex; flex-direction: column; width: 100%; height: 100%; min-height: 420px;',
      '  background: #1e1e1e; color: #d4d4d4; border: 1px solid #333;',
      '  font-family: "Ubuntu", system-ui, -apple-system, sans-serif; font-size: 13px;',
      '  box-sizing: border-box; overflow: hidden; border-radius: 4px;',
      '}',
      '.vce-root *, .vce-root *::before, .vce-root *::after { box-sizing: border-box; }',
      '.vce-toolbar {',
      '  display: flex; align-items: center; justify-content: space-between; gap: 8px;',
      '  padding: 6px 10px; background: #2d2d30; border-bottom: 1px solid #1b1b1c;',
      '  flex-wrap: wrap; direction: inherit;',
      '}',
      '.vce-toolbar-group { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }',
      '.vce-brand { font-weight: 600; color: #e8e8e8; font-size: 12px; letter-spacing: 0.2px; padding-inline-end: 6px; }',
      '.vce-btn {',
      '  background: #3c3c3c; color: #d4d4d4; border: 1px solid #4d4d4d; border-radius: 3px;',
      '  padding: 3px 9px; font-size: 12px; cursor: pointer; line-height: 1.4;',
      '}',
      '.vce-btn:hover { background: #4b4b4b; color: #ffffff; }',
      '.vce-btn-run { background: #0e639c; border-color: #1177bb; color: #ffffff; font-weight: 600; }',
      '.vce-btn-run:hover { background: #1177bb; }',
      '.vce-main { display: flex; flex: 1; min-height: 0; overflow: hidden; direction: ltr; }',
      '.vce-sidebar {',
      '  width: 210px; min-width: 150px; max-width: 300px; background: #252526;',
      '  border-right: 1px solid #1b1b1c; display: flex; flex-direction: column; overflow: hidden;',
      '}',
      '.vce-sidebar-hdr {',
      '  display: flex; align-items: center; justify-content: space-between;',
      '  padding: 6px 10px; font-size: 11px; font-weight: 700; letter-spacing: 0.6px;',
      '  color: #bbbbbb; text-transform: uppercase; border-bottom: 1px solid #2d2d30;',
      '}',
      '.vce-sidebar-actions { display: flex; gap: 4px; }',
      '.vce-icon-btn {',
      '  background: transparent; color: #cccccc; border: 0; cursor: pointer;',
      '  padding: 2px 5px; font-size: 12px; border-radius: 3px;',
      '}',
      '.vce-icon-btn:hover { background: #37373d; color: #ffffff; }',
      '.vce-tree { flex: 1; overflow-y: auto; padding: 4px 0; }',
      '.vce-tree-row {',
      '  display: flex; align-items: center; justify-content: space-between; gap: 4px;',
      '  padding: 3px 8px; cursor: pointer; user-select: none; white-space: nowrap;',
      '  font-size: 12px; color: #cccccc;',
      '}',
      '.vce-tree-row:hover { background: #2a2d2e; }',
      '.vce-tree-row.vce-active { background: #094771; color: #ffffff; }',
      '.vce-tree-label { display: flex; align-items: center; gap: 5px; overflow: hidden; text-overflow: ellipsis; flex: 1; }',
      '.vce-badge { font-family: monospace; font-size: 10px; font-weight: 700; width: 18px; text-align: center; flex-shrink: 0; }',
      '.vce-tree-del { opacity: 0; color: #f48771; font-size: 11px; border: 0; background: transparent; cursor: pointer; padding: 0 3px; }',
      '.vce-tree-row:hover .vce-tree-del { opacity: 0.85; }',
      '.vce-tree-del:hover { opacity: 1; }',
      '.vce-center { display: flex; flex-direction: column; flex: 1; min-width: 0; overflow: hidden; }',
      '.vce-tabs {',
      '  display: flex; align-items: center; background: #252526; border-bottom: 1px solid #1b1b1c;',
      '  overflow-x: auto; min-height: 32px; flex-shrink: 0;',
      '}',
      '.vce-tab {',
      '  display: flex; align-items: center; gap: 6px; padding: 6px 12px; cursor: pointer;',
      '  background: #2d2d2d; color: #969696; border-right: 1px solid #1b1b1c;',
      '  font-size: 12px; white-space: nowrap; flex-shrink: 0;',
      '}',
      '.vce-tab.vce-active { background: #1e1e1e; color: #ffffff; border-top: 2px solid #007acc; padding-top: 4px; }',
      '.vce-tab-dirty { width: 7px; height: 7px; border-radius: 50%; background: #e8e8e8; display: inline-block; }',
      '.vce-tab-close { border: 0; background: transparent; color: inherit; cursor: pointer; font-size: 13px; line-height: 1; padding: 0 2px; border-radius: 3px; }',
      '.vce-tab-close:hover { background: #454545; color: #ffffff; }',
      '.vce-editor-wrap { position: relative; display: flex; flex: 1; min-height: 140px; overflow: hidden; background: #1e1e1e; direction: ltr; }',
      '.vce-gutter {',
      '  width: 46px; padding: 10px 8px 10px 4px; background: #1e1e1e; color: #858585;',
      '  text-align: right; font-family: "Ubuntu Mono", "Fira Code", Consolas, monospace;',
      '  font-size: 13px; line-height: 20px; overflow: hidden; user-select: none;',
      '  border-right: 1px solid #2b2b2b; flex-shrink: 0; white-space: pre;',
      '}',
      '.vce-code-stage { position: relative; flex: 1; overflow: hidden; }',
      '.vce-highlight, .vce-textarea {',
      '  position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; padding: 10px 12px;',
      '  font-family: "Ubuntu Mono", "Fira Code", Consolas, monospace; font-size: 13px;',
      '  line-height: 20px; tab-size: 2; white-space: pre; overflow: auto;',
      '  border: 0; outline: none; resize: none; letter-spacing: 0; word-spacing: 0;',
      '  direction: ltr; text-align: left;',
      '}',
      '.vce-highlight { pointer-events: none; color: #d4d4d4; background: transparent; z-index: 1; }',
      '.vce-textarea { color: transparent; background: transparent; caret-color: #aeafad; z-index: 2; -webkit-text-fill-color: transparent; }',
      '.vce-textarea::selection { background: rgba(38, 79, 120, 0.75); }',
      '.vce-tok-kw { color: #569cd6; }',
      '.vce-tok-fn { color: #dcdcaa; }',
      '.vce-tok-str { color: #ce9178; }',
      '.vce-tok-num { color: #b5cea8; }',
      '.vce-tok-com { color: #6a9955; font-style: italic; }',
      '.vce-tok-tag { color: #569cd6; }',
      '.vce-tok-attr { color: #9cdcfe; }',
      '.vce-tok-var { color: #9cdcfe; }',
      '.vce-console {',
      '  height: 170px; min-height: 90px; background: #181818; border-top: 1px solid #333;',
      '  display: flex; flex-direction: column; overflow: hidden; flex-shrink: 0;',
      '}',
      '.vce-console.vce-collapsed { height: 28px; min-height: 28px; }',
      '.vce-console-hdr {',
      '  display: flex; align-items: center; justify-content: space-between; padding: 4px 10px;',
      '  background: #252526; border-bottom: 1px solid #2d2d30; font-size: 11px; color: #cccccc;',
      '  flex-shrink: 0; direction: ltr;',
      '}',
      '.vce-console-body {',
      '  flex: 1; overflow: auto; padding: 6px 10px;',
      '  font-family: "Ubuntu Mono", "Fira Code", Consolas, monospace; font-size: 12px; line-height: 18px;',
      '  direction: ltr; text-align: left;',
      '}',
      '.vce-log-line { white-space: pre-wrap; word-break: break-word; padding: 1px 0; }',
      '.vce-log-warn { color: #cca700; }',
      '.vce-log-err { color: #f48771; }',
      '.vce-log-ret { color: #4ec9b0; border-top: 1px dashed #333; margin-top: 4px; padding-top: 3px; }',
      '.vce-log-meta { color: #858585; font-style: italic; }',
      '.vce-iframe { width: 100%; height: 100%; min-height: 120px; border: 0; background: #ffffff; border-radius: 2px; }',
      '.vce-empty-state { display: flex; align-items: center; justify-content: center; flex: 1; color: #858585; font-size: 13px; }',
      '.vce-status {',
      '  display: flex; align-items: center; justify-content: space-between; gap: 12px;',
      '  padding: 2px 10px; background: #007acc; color: #ffffff; font-size: 11px;',
      '  height: 22px; flex-shrink: 0; direction: ltr;',
      '}',
      '.vce-status-group { display: flex; align-items: center; gap: 12px; white-space: nowrap; }'
    ].join('\n');
    document.head.appendChild(style);
  }

  // ---------------------------------------------------------------------------
  // Main Factory: createV10CodeEditor(container, vfs, options)
  // ---------------------------------------------------------------------------
  function createV10CodeEditor(container, vfs, options) {
    if (typeof document === 'undefined' || !container) {
      return {
        openFile: function () { return false; },
        getActiveFile: function () { return null; },
        runActiveFile: function () { return { ok: false, error: 'DOM unavailable in headless mode' }; },
        refreshTree: function () {},
        dispose: function () {}
      };
    }

    injectStyles();

    var opts = options || {};
    var rootDir = normalizePath(opts.rootDir || DEFAULT_ROOT);
    var adapter = vfs || createFallbackVfs();
    var disposed = false;

    // Editor state
    var tabs = []; // { path, content, savedContent, language, dirty }
    var activePath = null;
    var expandedDirs = new Set([rootDir]);
    var consoleCollapsed = false;

    // Build DOM skeleton
    var el = document.createElement('div');
    el.className = 'vce-root';
    el.innerHTML = [
      '<div class="vce-toolbar">',
      '  <div class="vce-toolbar-group">',
      '    <span class="vce-brand">Ubuntu VS Code Mini</span>',
      '    <button type="button" class="vce-btn" data-act="new-file" title="New File">+ File</button>',
      '    <button type="button" class="vce-btn" data-act="new-dir" title="New Folder">+ Folder</button>',
      '    <button type="button" class="vce-btn" data-act="save" title="Save (Ctrl+S)">Save</button>',
      '  </div>',
      '  <div class="vce-toolbar-group">',
      '    <button type="button" class="vce-btn vce-btn-run" data-act="run" title="Run (Ctrl+Enter)">&#9654; Run</button>',
      '    <button type="button" class="vce-btn" data-act="toggle-console">Console</button>',
      '  </div>',
      '</div>',
      '<div class="vce-main">',
      '  <aside class="vce-sidebar">',
      '    <div class="vce-sidebar-hdr">',
      '      <span>Explorer</span>',
      '      <span class="vce-sidebar-actions">',
      '        <button type="button" class="vce-icon-btn" data-act="new-file" title="New File">+</button>',
      '        <button type="button" class="vce-icon-btn" data-act="refresh" title="Refresh">&#8635;</button>',
      '      </span>',
      '    </div>',
      '    <div class="vce-tree" data-role="tree"></div>',
      '  </aside>',
      '  <section class="vce-center">',
      '    <div class="vce-tabs" data-role="tabs"></div>',
      '    <div class="vce-editor-wrap" data-role="editor-wrap">',
      '      <div class="vce-gutter" data-role="gutter">1</div>',
      '      <div class="vce-code-stage">',
      '        <pre class="vce-highlight" aria-hidden="true" data-role="highlight"></pre>',
      '        <textarea class="vce-textarea" spellcheck="false" autocomplete="off" autocorrect="off" autocapitalize="off" data-role="textarea"></textarea>',
      '      </div>',
      '    </div>',
      '    <div class="vce-console" data-role="console">',
      '      <div class="vce-console-hdr">',
      '        <span data-role="console-title">OUTPUT · Console</span>',
      '        <span>',
      '          <button type="button" class="vce-icon-btn" data-act="clear-console" title="Clear">Clear</button>',
      '          <button type="button" class="vce-icon-btn" data-act="toggle-console" title="Toggle">&#9662;</button>',
      '        </span>',
      '      </div>',
      '      <div class="vce-console-body" data-role="console-body"></div>',
      '    </div>',
      '  </section>',
      '</div>',
      '<footer class="vce-status">',
      '  <div class="vce-status-group">',
      '    <span data-role="st-file">No file open</span>',
      '    <span data-role="st-msg">Ready</span>',
      '  </div>',
      '  <div class="vce-status-group">',
      '    <span data-role="st-cursor">Ln 1, Col 1</span>',
      '    <span data-role="st-lang">Plain Text</span>',
      '    <span>UTF-8</span>',
      '  </div>',
      '</footer>'
    ].join('');

    container.appendChild(el);

    var treeEl = el.querySelector('[data-role="tree"]');
    var tabsEl = el.querySelector('[data-role="tabs"]');
    var gutterEl = el.querySelector('[data-role="gutter"]');
    var highlightEl = el.querySelector('[data-role="highlight"]');
    var textareaEl = el.querySelector('[data-role="textarea"]');
    var consoleEl = el.querySelector('[data-role="console"]');
    var consoleTitleEl = el.querySelector('[data-role="console-title"]');
    var consoleBodyEl = el.querySelector('[data-role="console-body"]');
    var stFileEl = el.querySelector('[data-role="st-file"]');
    var stMsgEl = el.querySelector('[data-role="st-msg"]');
    var stCursorEl = el.querySelector('[data-role="st-cursor"]');
    var stLangEl = el.querySelector('[data-role="st-lang"]');

    function setStatus(msg) {
      if (stMsgEl) stMsgEl.textContent = msg;
    }

    function getTab(path) {
      var n = normalizePath(path);
      for (var i = 0; i < tabs.length; i++) {
        if (tabs[i].path === n) return tabs[i];
      }
      return null;
    }

    function getActiveTab() {
      return activePath ? getTab(activePath) : null;
    }

    function updateCursorStatus() {
      var pos = textareaEl.selectionStart || 0;
      var before = textareaEl.value.slice(0, pos);
      var lines = before.split('\n');
      stCursorEl.textContent = 'Ln ' + lines.length + ', Col ' + (lines[lines.length - 1].length + 1);
    }

    function renderHighlightAndGutter() {
      var tab = getActiveTab();
      var code = tab ? tab.content : textareaEl.value;
      var lang = tab ? tab.language : 'plaintext';
      highlightEl.innerHTML = highlightCode(code, lang);
      var lineCount = Math.max(1, code.split('\n').length);
      var nums = [];
      for (var i = 1; i <= lineCount; i++) nums.push(i);
      gutterEl.textContent = nums.join('\n');
      syncScroll();
    }

    function syncScroll() {
      highlightEl.scrollTop = textareaEl.scrollTop;
      highlightEl.scrollLeft = textareaEl.scrollLeft;
      gutterEl.scrollTop = textareaEl.scrollTop;
    }

    function renderTabs() {
      tabsEl.innerHTML = '';
      tabs.forEach(function (tab) {
        var btn = document.createElement('div');
        btn.className = 'vce-tab' + (tab.path === activePath ? ' vce-active' : '');
        btn.title = tab.path;
        var badge = fileBadge(tab.path);
        var bSpan = document.createElement('span');
        bSpan.className = 'vce-badge';
        bSpan.style.color = badge.color;
        bSpan.textContent = badge.text;

        var title = document.createElement('span');
        title.textContent = baseName(tab.path);

        btn.appendChild(bSpan);
        btn.appendChild(title);

        if (tab.dirty) {
          var dot = document.createElement('span');
          dot.className = 'vce-tab-dirty';
          dot.title = 'Unsaved changes';
          btn.appendChild(dot);
        }

        var closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'vce-tab-close';
        closeBtn.textContent = '×';
        closeBtn.title = 'Close Tab';
        closeBtn.addEventListener('click', function (ev) {
          ev.stopPropagation();
          closeTab(tab.path);
        });
        btn.appendChild(closeBtn);

        btn.addEventListener('click', function () {
          activateTab(tab.path);
        });
        tabsEl.appendChild(btn);
      });
    }

    function activateTab(path) {
      var tab = getTab(path);
      if (!tab) return;
      activePath = tab.path;
      textareaEl.disabled = false;
      textareaEl.value = tab.content;
      stFileEl.textContent = tab.path;
      stLangEl.textContent = langLabel(tab.language);
      renderTabs();
      renderHighlightAndGutter();
      updateCursorStatus();
      renderTree();
    }

    function closeTab(path) {
      var n = normalizePath(path);
      var idx = tabs.findIndex(function (t) { return t.path === n; });
      if (idx === -1) return;
      tabs.splice(idx, 1);
      if (activePath === n) {
        if (tabs.length > 0) {
          var next = tabs[Math.min(idx, tabs.length - 1)];
          activateTab(next.path);
        } else {
          activePath = null;
          textareaEl.value = '';
          textareaEl.disabled = true;
          stFileEl.textContent = 'No file open';
          stLangEl.textContent = 'Plain Text';
          renderTabs();
          renderHighlightAndGutter();
          renderTree();
        }
      } else {
        renderTabs();
      }
    }

    function listEntriesNormalized(dirPath) {
      var raw = [];
      try {
        raw = adapter.listDir(dirPath) || [];
      } catch (e) {
        return [];
      }
      var list = raw.map(function (entry) {
        if (typeof entry === 'string') {
          var ep = joinPath(dirPath, entry);
          var isD = false;
          try {
            if (typeof adapter.readFile === 'function') {
              // Heuristic only if entry is bare string
              var sub = adapter.listDir(ep);
              if (Array.isArray(sub)) isD = true;
            }
          } catch (_) { isD = false; }
          return { name: entry, path: ep, isDir: isD };
        }
        var name = entry.name || baseName(entry.path || '');
        var p = entry.path ? normalizePath(entry.path) : joinPath(dirPath, name);
        var kind = (entry.type || entry.kind || '').toLowerCase();
        var dirFlag = !!(entry.isDir || entry.isDirectory || kind === 'dir' || kind === 'directory' || kind === 'folder');
        return { name: name, path: p, isDir: dirFlag };
      });
      list.sort(function (a, b) {
        if (a.isDir !== b.isDir) return a.isDir ? -1 : 1;
        return a.name.localeCompare(b.name);
      });
      return list;
    }

    function renderDirNodes(dirPath, depth) {
      var entries = listEntriesNormalized(dirPath);
      entries.forEach(function (ent) {
        var row = document.createElement('div');
        row.className = 'vce-tree-row' + (!ent.isDir && ent.path === activePath ? ' vce-active' : '');
        row.style.paddingLeft = (8 + depth * 14) + 'px';
        row.title = ent.path;

        var lbl = document.createElement('span');
        lbl.className = 'vce-tree-label';

        if (ent.isDir) {
          var expanded = expandedDirs.has(ent.path);
          var arrow = document.createElement('span');
          arrow.textContent = expanded ? '▾' : '▸';
          arrow.style.width = '12px';
          arrow.style.textAlign = 'center';
          lbl.appendChild(arrow);
          var nameEl = document.createElement('span');
          nameEl.textContent = ent.name;
          lbl.appendChild(nameEl);
          row.appendChild(lbl);

          var delBtnD = document.createElement('button');
          delBtnD.type = 'button';
          delBtnD.className = 'vce-tree-del';
          delBtnD.textContent = '×';
          delBtnD.title = 'Delete Folder';
          delBtnD.addEventListener('click', function (ev) {
            ev.stopPropagation();
            handleDelete(ent.path);
          });
          row.appendChild(delBtnD);

          row.addEventListener('click', function () {
            if (expandedDirs.has(ent.path)) expandedDirs.delete(ent.path);
            else expandedDirs.add(ent.path);
            renderTree();
          });
          treeEl.appendChild(row);

          if (expanded) renderDirNodes(ent.path, depth + 1);
        } else {
          var badge = fileBadge(ent.path);
          var bEl = document.createElement('span');
          bEl.className = 'vce-badge';
          bEl.style.color = badge.color;
          bEl.textContent = badge.text;
          lbl.appendChild(bEl);
          var fNameEl = document.createElement('span');
          fNameEl.textContent = ent.name;
          lbl.appendChild(fNameEl);
          row.appendChild(lbl);

          var delBtnF = document.createElement('button');
          delBtnF.type = 'button';
          delBtnF.className = 'vce-tree-del';
          delBtnF.textContent = '×';
          delBtnF.title = 'Delete File';
          delBtnF.addEventListener('click', function (ev) {
            ev.stopPropagation();
            handleDelete(ent.path);
          });
          row.appendChild(delBtnF);

          row.addEventListener('click', function () {
            openFile(ent.path);
          });
          treeEl.appendChild(row);
        }
      });
    }

    function renderTree() {
      treeEl.innerHTML = '';
      renderDirNodes(rootDir, 0);
    }

    function appendConsoleLine(text, cls) {
      var div = document.createElement('div');
      div.className = 'vce-log-line' + (cls ? ' ' + cls : '');
      div.textContent = text;
      consoleBodyEl.appendChild(div);
    }

    function clearConsole() {
      consoleBodyEl.innerHTML = '';
    }

    function openConsole() {
      consoleCollapsed = false;
      consoleEl.classList.remove('vce-collapsed');
    }

    function toggleConsole() {
      consoleCollapsed = !consoleCollapsed;
      consoleEl.classList.toggle('vce-collapsed', consoleCollapsed);
    }

    function saveActiveFile() {
      var tab = getActiveTab();
      if (!tab) return false;
      try {
        adapter.writeFile(tab.path, tab.content);
        tab.savedContent = tab.content;
        tab.dirty = false;
        renderTabs();
        renderTree();
        setStatus('Saved ' + baseName(tab.path));
        return true;
      } catch (err) {
        setStatus('Save failed: ' + (err.message || err));
        openConsole();
        appendConsoleLine('Save error: ' + (err.message || err), 'vce-log-err');
        return false;
      }
    }

    function handleNewFile() {
      var base = activePath ? parentDir(activePath) : rootDir;
      var input = typeof window !== 'undefined' && window.prompt
        ? window.prompt('New file path:', joinPath(base, 'untitled.js'))
        : null;
      if (!input) return;
      var p = normalizePath(input);
      try {
        adapter.writeFile(p, '');
        expandedDirs.add(parentDir(p));
        renderTree();
        openFile(p);
        setStatus('Created ' + baseName(p));
      } catch (err) {
        setStatus('Create failed: ' + (err.message || err));
      }
    }

    function handleNewDir() {
      var base = activePath ? parentDir(activePath) : rootDir;
      var input = typeof window !== 'undefined' && window.prompt
        ? window.prompt('New folder path:', joinPath(base, 'new_folder'))
        : null;
      if (!input) return;
      var p = normalizePath(input);
      try {
        adapter.mkdir(p);
        expandedDirs.add(parentDir(p));
        expandedDirs.add(p);
        renderTree();
        setStatus('Created folder ' + baseName(p));
      } catch (err) {
        setStatus('Folder error: ' + (err.message || err));
      }
    }

    function handleDelete(path) {
      var n = normalizePath(path);
      try {
        adapter.deleteNode(n);
        closeTab(n);
        renderTree();
        setStatus('Deleted ' + baseName(n));
      } catch (err) {
        setStatus('Delete failed: ' + (err.message || err));
      }
    }

    // -------------------------------------------------------------------------
    // Public API Methods
    // -------------------------------------------------------------------------
    function openFile(path) {
      var n = normalizePath(path);
      var existing = getTab(n);
      if (existing) {
        activateTab(n);
        return true;
      }
      try {
        var content = adapter.readFile(n);
        var text = content === null || content === undefined ? '' : String(content);
        tabs.push({
          path: n,
          content: text,
          savedContent: text,
          language: detectLanguage(n),
          dirty: false
        });
        expandedDirs.add(parentDir(n));
        activateTab(n);
        setStatus('Opened ' + baseName(n));
        return true;
      } catch (err) {
        setStatus('Open failed: ' + (err.message || err));
        return false;
      }
    }

    function getActiveFile() {
      var tab = getActiveTab();
      if (!tab) return null;
      return {
        path: tab.path,
        language: tab.language,
        content: tab.content,
        dirty: tab.dirty
      };
    }

    function runActiveFile() {
      var tab = getActiveTab();
      if (!tab) {
        setStatus('No active file to run');
        return { ok: false, error: 'No active file' };
      }
      openConsole();
      clearConsole();
      var lang = tab.language;
      consoleTitleEl.textContent = 'OUTPUT · ' + langLabel(lang) + ' (' + baseName(tab.path) + ')';

      if (lang === 'javascript') {
        var jsRes = runJavaScriptIsolated(tab.content);
        jsRes.logs.forEach(function (entry) {
          var cls = entry.level === 'error' ? 'vce-log-err' : entry.level === 'warn' ? 'vce-log-warn' : '';
          appendConsoleLine(entry.text, cls);
        });
        if (jsRes.ok && jsRes.returnValue !== undefined) {
          appendConsoleLine('← ' + safeFormatValue(jsRes.returnValue), 'vce-log-ret');
        }
        if (jsRes.ok && jsRes.logs.length === 0 && jsRes.returnValue === undefined) {
          appendConsoleLine('(Executed with no output)', 'vce-log-meta');
        }
        setStatus(jsRes.ok ? 'JS finished' : 'JS error');
        return jsRes;
      }

      if (lang === 'html') {
        var iframe = document.createElement('iframe');
        iframe.className = 'vce-iframe';
        iframe.setAttribute('sandbox', 'allow-scripts');
        iframe.setAttribute('srcdoc', tab.content);
        consoleBodyEl.appendChild(iframe);
        setStatus('HTML preview rendered');
        return { ok: true, runner: 'html' };
      }

      if (lang === 'python') {
        var pyRes = runPythonSubset(tab.content);
        pyRes.stdout.forEach(function (line) {
          appendConsoleLine(line, '');
        });
        pyRes.stderr.forEach(function (line) {
          appendConsoleLine(line, 'vce-log-err');
        });
        if (pyRes.ok && pyRes.stdout.length === 0 && pyRes.stderr.length === 0) {
          appendConsoleLine('(Executed with no output)', 'vce-log-meta');
        }
        setStatus(pyRes.ok ? 'Python finished' : 'Python error');
        return pyRes;
      }

      if (lang === 'json') {
        try {
          var parsed = JSON.parse(tab.content);
          appendConsoleLine('Valid JSON ✓', 'vce-log-ret');
          appendConsoleLine(JSON.stringify(parsed, null, 2), '');
          setStatus('Valid JSON');
          return { ok: true, value: parsed };
        } catch (err) {
          appendConsoleLine('JSON Error: ' + err.message, 'vce-log-err');
          setStatus('Invalid JSON');
          return { ok: false, error: err.message };
        }
      }

      appendConsoleLine(
        'No built-in runner for ' + langLabel(lang) + '. Supported runners: JavaScript, HTML, Python (plus JSON validation).',
        'vce-log-meta'
      );
      setStatus('No runner for ' + langLabel(lang));
      return { ok: false, error: 'Unsupported runner: ' + lang };
    }

    function refreshTree() {
      renderTree();
    }

    // -------------------------------------------------------------------------
    // Event Listeners
    // -------------------------------------------------------------------------
    function onInput() {
      var tab = getActiveTab();
      if (!tab) return;
      tab.content = textareaEl.value;
      var wasDirty = tab.dirty;
      tab.dirty = tab.content !== tab.savedContent;
      if (wasDirty !== tab.dirty) renderTabs();
      renderHighlightAndGutter();
      updateCursorStatus();
    }

    function onKeyDown(ev) {
      if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 's') {
        ev.preventDefault();
        saveActiveFile();
        return;
      }
      if ((ev.ctrlKey || ev.metaKey) && ev.key === 'Enter') {
        ev.preventDefault();
        runActiveFile();
        return;
      }
      if (ev.key === 'Tab') {
        ev.preventDefault();
        var start = textareaEl.selectionStart;
        var end = textareaEl.selectionEnd;
        var val = textareaEl.value;
        textareaEl.value = val.slice(0, start) + '  ' + val.slice(end);
        textareaEl.selectionStart = textareaEl.selectionEnd = start + 2;
        onInput();
      }
    }

    function onClickDelegate(ev) {
      var btn = ev.target.closest ? ev.target.closest('[data-act]') : null;
      if (!btn) return;
      var act = btn.getAttribute('data-act');
      if (act === 'new-file') handleNewFile();
      else if (act === 'new-dir') handleNewDir();
      else if (act === 'save') saveActiveFile();
      else if (act === 'run') runActiveFile();
      else if (act === 'refresh') refreshTree();
      else if (act === 'toggle-console') toggleConsole();
      else if (act === 'clear-console') clearConsole();
    }

    textareaEl.addEventListener('input', onInput);
    textareaEl.addEventListener('scroll', syncScroll);
    textareaEl.addEventListener('keydown', onKeyDown);
    textareaEl.addEventListener('click', updateCursorStatus);
    textareaEl.addEventListener('keyup', updateCursorStatus);
    el.addEventListener('click', onClickDelegate);

    function dispose() {
      if (disposed) return;
      disposed = true;
      textareaEl.removeEventListener('input', onInput);
      textareaEl.removeEventListener('scroll', syncScroll);
      textareaEl.removeEventListener('keydown', onKeyDown);
      textareaEl.removeEventListener('click', updateCursorStatus);
      textareaEl.removeEventListener('keyup', updateCursorStatus);
      el.removeEventListener('click', onClickDelegate);
      if (el.parentNode) el.parentNode.removeChild(el);
    }

    // Initial render
    textareaEl.disabled = true;
    renderTree();
    renderHighlightAndGutter();

    if (opts.initialFile) {
      openFile(opts.initialFile);
    } else if (!vfs) {
      expandedDirs.add('/workspace');
      renderTree();
      openFile('/workspace/hello.js');
    }

    return {
      element: el,
      openFile: openFile,
      getActiveFile: getActiveFile,
      runActiveFile: runActiveFile,
      saveActiveFile: saveActiveFile,
      refreshTree: refreshTree,
      dispose: dispose
    };
  }

  // ---------------------------------------------------------------------------
  // Exports (CommonJS + Browser Global)
  // ---------------------------------------------------------------------------
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { createV10CodeEditor: createV10CodeEditor };
  }
  if (typeof window !== 'undefined') {
    window.V10_04_CODE_EDITOR = { createV10CodeEditor: createV10CodeEditor };
  } else if (root && typeof root === 'object') {
    root.V10_04_CODE_EDITOR = { createV10CodeEditor: createV10CodeEditor };
  }
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
