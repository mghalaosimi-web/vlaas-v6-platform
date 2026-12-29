/*
 * Al-Manar College of Science & Technology (M.C.S.T., Hajjah, Yemen)
 * Grand Lab & VLaaS Offline Documentation Browser (v10.04)
 *
 * Self-contained, 100% offline, zero external dependencies or network calls.
 * Safe to require() in headless Node.js (all DOM access is guarded).
 */
(function (root) {
  'use strict';

  var HAS_DOM = typeof document !== 'undefined' && typeof document.createElement === 'function';
  var STYLE_ID = 'v10-04-docs-browser-styles';

  var DEFAULT_BOOKMARKS = [
    { label: 'الرئيسية', url: 'almanar://home', icon: 'home' },
    { label: 'مشاريع محمد العصيمي', url: 'almanar://projects/mohammad', icon: 'code' },
    { label: 'مشاريع عرفات الكامل', url: 'almanar://projects/arafat', icon: 'server' },
    { label: 'دليل الطوابق F1–F7', url: 'almanar://labs/guide', icon: 'layers' },
    { label: 'ملفات VFS', url: 'almanar://vfs/', icon: 'folder' }
  ];

  var BUILTIN_PAGES = {
    'almanar://home': {
      title: 'بوابة المعمل الكبير — كلية المنار',
      render: function (ctx) {
        var fileCount = ctx.vfsFiles.length;
        return (
          '<section class="amb-hero">' +
            '<div class="amb-hero-badge">M.C.S.T. • حجة، اليمن • وضع عدم الاتصال (Offline)</div>' +
            '<h1 class="amb-hero-title">بوابة المعمل الكبير لكلية المنار للعلوم والتكنولوجيا</h1>' +
            '<p class="amb-hero-sub">متصفح التوثيق المحلي والمشاريع لمنظومة <strong>VLaaS Live</strong> ومعامل الطوابق <strong>F1–F7</strong>. يعمل محلياً بالكامل بدون أي اتصال خارجي.</p>' +
            '<div class="amb-hero-actions">' +
              '<button type="button" class="amb-btn amb-btn-gold" data-nav="almanar://labs/guide">استعراض دليل الطوابق F1–F7</button>' +
              '<button type="button" class="amb-btn amb-btn-cyan" data-nav="almanar://vfs/">تصفح ملفات VFS (' + fileCount + ')</button>' +
            '</div>' +
          '</section>' +
          '<section class="amb-grid amb-grid-2">' +
            '<article class="amb-card amb-card-clickable" data-nav="almanar://projects/mohammad">' +
              '<div class="amb-card-tag amb-tag-cyan">القيادة التقنية والمنتجات</div>' +
              '<h2>محمد غالب العصيمي (Mohammad Ghaleb Alaosimi)</h2>' +
              '<p>مشاريع <code>VLaaS Live</code>، <code>M.GH.AL Portfolio</code>، <code>Yemen AI</code>، <code>EduNivora AcademicOS</code>، <code>WAYNAH</code>، و<code>ReconcileDAG</code>.</p>' +
              '<span class="amb-card-link">فتح صفحة المشاريع ←</span>' +
            '</article>' +
            '<article class="amb-card amb-card-clickable" data-nav="almanar://projects/arafat">' +
              '<div class="amb-card-tag amb-tag-gold">البنية التحتية والشبكات</div>' +
              '<h2>عرفات الكامل (Arafat Al-Kamil)</h2>' +
              '<p>شريك قيادة <code>VLaaS Live</code>، معامل الأنظمة والشبكات وتطوير البنية التحتية للكلية.</p>' +
              '<span class="amb-card-link">فتح صفحة المشاريع ←</span>' +
            '</article>' +
            '<article class="amb-card amb-card-clickable" data-nav="almanar://labs/guide">' +
              '<div class="amb-card-tag amb-tag-navy">دليل التشغيل السريع</div>' +
              '<h2>دليل الطوابق F1–F7 وبيئة Ubuntu وVS Code</h2>' +
              '<p>توزيع المعامل حتى سطح <strong>F7 الكيد</strong>، أوامر Linux الأساسية، واختصارات محرر VS Code المصغّر.</p>' +
              '<span class="amb-card-link">فتح الدليل الكامل ←</span>' +
            '</article>' +
            '<article class="amb-card amb-card-clickable" data-nav="almanar://vfs/">' +
              '<div class="amb-card-tag amb-tag-cyan">نظام الملفات المشترك</div>' +
              '<h2>عارض ملفات VFS المباشر</h2>' +
              '<p>عرض آمن وفوري لملفات <code>.md</code>، <code>.txt</code>، <code>.html</code>، <code>.json</code>، <code>.js</code>، و<code>.py</code> مع محوّل Markdown محلي.</p>' +
              '<span class="amb-card-link">استعراض الملفات ←</span>' +
            '</article>' +
          '</section>' +
          '<section class="amb-panel">' +
            '<h3>روابط سريعة</h3>' +
            '<div class="amb-chip-row">' +
              '<button type="button" class="amb-chip" data-nav="almanar://home">almanar://home</button>' +
              '<button type="button" class="amb-chip" data-nav="almanar://projects/mohammad">almanar://projects/mohammad</button>' +
              '<button type="button" class="amb-chip" data-nav="almanar://projects/arafat">almanar://projects/arafat</button>' +
              '<button type="button" class="amb-chip" data-nav="almanar://labs/guide">almanar://labs/guide</button>' +
              '<button type="button" class="amb-chip" data-nav="almanar://vfs/">almanar://vfs/</button>' +
            '</div>' +
          '</section>'
        );
      }
    },

    'almanar://projects/mohammad': {
      title: 'مشاريع محمد غالب العصيمي',
      render: function () {
        var projects = [
          {
            name: 'VLaaS Live',
            badge: 'منصة معامل افتراضية',
            color: 'gold',
            desc: 'منظومة المعامل الافتراضية كخدمة (Virtual Labs as a Service) لكلية المنار، تتيح محاكاة الطوابق F1–F7 وبيئة عمل متكاملة في المتصفح بدون اعتماد على خوادم خارجية.',
            tags: ['Grand Lab', 'Offline-First', 'VFS']
          },
          {
            name: 'M.GH.AL Portfolio',
            badge: 'هوية ومعرض أعمال',
            color: 'cyan',
            desc: 'البوابة الشخصية والمهنية لعرض الأنظمة الهندسية، الأبحاث التطبيقية، ومبادرات البرمجيات المفتوحة.',
            tags: ['Portfolio', 'UI/UX', 'Web']
          },
          {
            name: 'Yemen AI',
            badge: 'ذكاء اصطناعي عربي',
            color: 'cyan',
            desc: 'مبادرة تطبيقات الذكاء الاصطناعي ومعالجة اللغة العربية الموجهة للسياق اليمني والتعليمي والتقني.',
            tags: ['AI', 'Arabic NLP', 'Education']
          },
          {
            name: 'EduNivora AcademicOS',
            badge: 'نظام تشغيل أكاديمي',
            color: 'gold',
            desc: 'منصة لإدارة العملية الأكاديمية، الجداول الدراسية، المقررات، المعامل، ومتابعة الأداء للطلاب والهيئة التدريسية.',
            tags: ['EdTech', 'AcademicOS', 'Workflows']
          },
          {
            name: 'WAYNAH',
            badge: 'تطبيق خدمات ومواقع',
            color: 'navy',
            desc: 'تطبيق ومبادرة تقنية لاستكشاف الأماكن والخدمات والوصول السريع للمعلومات الجغرافية والمحلية.',
            tags: ['Location', 'Discovery', 'Mobile/Web']
          },
          {
            name: 'ReconcileDAG',
            badge: 'محرك مطابقة وتدقيق',
            color: 'navy',
            desc: 'محرك لمطابقة البيانات والتحقق من الاتساق عبر الرسوم البيانية الموجهة غير الدورية (Directed Acyclic Graphs) لتقليل الأخطاء المحاسبية والبيانية.',
            tags: ['DAG', 'Data Integrity', 'Engine']
          }
        ];

        var cards = projects.map(function (p) {
          var tagsHtml = p.tags.map(function (t) {
            return '<span class="amb-pill">' + escapeHtml(t) + '</span>';
          }).join('');
          return (
            '<article class="amb-card">' +
              '<div class="amb-card-tag amb-tag-' + p.color + '">' + escapeHtml(p.badge) + '</div>' +
              '<h2>' + escapeHtml(p.name) + '</h2>' +
              '<p>' + escapeHtml(p.desc) + '</p>' +
              '<div class="amb-pill-row">' + tagsHtml + '</div>' +
            '</article>'
          );
        }).join('');

        return (
          '<section class="amb-page-header">' +
            '<div class="amb-breadcrumb">' +
              '<a href="almanar://home" data-nav="almanar://home">الرئيسية</a> / <span>المشاريع</span> / <strong>محمد غالب العصيمي</strong>' +
            '</div>' +
            '<h1>محمد غالب العصيمي <span class="amb-en-name">Mohammad Ghaleb Alaosimi</span></h1>' +
            '<p>مجموعة المشاريع والمنصات الهندسية ضمن منظومة المعمل الكبير لكلية المنار للعلوم والتكنولوجيا (M.C.S.T.).</p>' +
          '</section>' +
          '<section class="amb-grid amb-grid-2">' + cards + '</section>'
        );
      }
    },

    'almanar://projects/arafat': {
      title: 'مشاريع عرفات الكامل',
      render: function () {
        var pillars = [
          {
            name: 'شريك قيادة VLaaS Live',
            badge: 'قيادة مشتركة',
            color: 'gold',
            desc: 'المساهمة القيادية في تصميم وتشغيل منظومة المعامل الافتراضية لكلية المنار، ومواءمة تجربة المحاكاة مع متطلبات المقررات العملية.',
            tags: ['VLaaS Live', 'Leadership', 'Simulation']
          },
          {
            name: 'معامل الأنظمة والشبكات',
            badge: 'بنية معامل',
            color: 'cyan',
            desc: 'تنظيم وإدارة معامل أنظمة التشغيل Linux، التوجيه والتبديل (Routing & Switching)، والخدمات المحلية داخل الشبكة الجامعية.',
            tags: ['Systems', 'Networking', 'Linux']
          },
          {
            name: 'تطوير البنية التحتية للكلية',
            badge: 'بنية تحتية',
            color: 'navy',
            desc: 'رفع جاهزية الخوادم المحلية، الاستضافة الداخلية بدون إنترنت، وتوثيق مسارات الصيانة والتشغيل عبر طوابق الكلية.',
            tags: ['Infrastructure', 'On-Prem', 'M.C.S.T.']
          }
        ];

        var cards = pillars.map(function (p) {
          var tagsHtml = p.tags.map(function (t) {
            return '<span class="amb-pill">' + escapeHtml(t) + '</span>';
          }).join('');
          return (
            '<article class="amb-card">' +
              '<div class="amb-card-tag amb-tag-' + p.color + '">' + escapeHtml(p.badge) + '</div>' +
              '<h2>' + escapeHtml(p.name) + '</h2>' +
              '<p>' + escapeHtml(p.desc) + '</p>' +
              '<div class="amb-pill-row">' + tagsHtml + '</div>' +
            '</article>'
          );
        }).join('');

        return (
          '<section class="amb-page-header">' +
            '<div class="amb-breadcrumb">' +
              '<a href="almanar://home" data-nav="almanar://home">الرئيسية</a> / <span>المشاريع</span> / <strong>عرفات الكامل</strong>' +
            '</div>' +
            '<h1>عرفات الكامل <span class="amb-en-name">Arafat Al-Kamil</span></h1>' +
            '<p>شريك قيادة <strong>VLaaS Live</strong>، معامل الأنظمة والشبكات، وتطوير البنية التحتية لكلية المنار للعلوم والتكنولوجيا.</p>' +
          '</section>' +
          '<section class="amb-grid amb-grid-3">' + cards + '</section>' +
          '<section class="amb-panel">' +
            '<h3>نطاق العمل المشترك مع فريق المعمل الكبير</h3>' +
            '<ul class="amb-list">' +
              '<li>تشغيل وتحديث صور المعامل المحلية وربطها بمستودع الملفات المشترك (VFS).</li>' +
              '<li>تجهيز بيئات الشبكات الافتراضية والاختبار المعزول (Offline Lab Sandboxes).</li>' +
              '<li>دعم جاهزية الطوابق العملية من F1 حتى سطح <strong>F7 الكيد</strong>.</li>' +
            '</ul>' +
          '</section>'
        );
      }
    },

    'almanar://labs/guide': {
      title: 'دليل الطوابق F1–F7 وUbuntu وVS Code',
      render: function () {
        var floors = [
          { code: 'F1', name: 'الاستقبال وقاعات الأساسيات', desc: 'البوابة الرئيسية، مكتب الإرشاد، وقاعات المهارات الحاسوبية الأساسية.' },
          { code: 'F2', name: 'معامل البرمجة والتطوير', desc: 'تدريب الخوارزميات، هياكل البيانات، تطوير الويب، ومحررات الشيفرة.' },
          { code: 'F3', name: 'معامل الشبكات والأنظمة', desc: 'إدارة خوادم Linux/Ubuntu، بروتوكولات الشبكات، وأدوات التشخيص.' },
          { code: 'F4', name: 'قواعد البيانات وهندسة البرمجيات', desc: 'النمذجة، إدارة الأنظمة الأكاديمية، وتكامل مشاريع التخرج.' },
          { code: 'F5', name: 'الذكاء الاصطناعي وعلوم البيانات', desc: 'بيئات Python العلمية، تحليل البيانات، ومبادرات Yemen AI.' },
          { code: 'F6', name: 'الابتكار والإدارة التقنية', desc: 'غرف العصف الذهني، مراجعة المعمارية، وتخطيط منظومة VLaaS Live.' },
          { code: 'F7', name: 'سطح F7 الكيد', desc: 'السطح العلوي (F7 الكيد) — مساحة الإطلالة والاستراحة والفعاليات الطلابية المفتوحة.' }
        ];

        var floorRows = floors.map(function (f) {
          var cls = f.code === 'F7' ? ' class="amb-row-gold"' : '';
          return (
            '<tr' + cls + '>' +
              '<td><strong>' + escapeHtml(f.code) + '</strong></td>' +
              '<td>' + escapeHtml(f.name) + '</td>' +
              '<td>' + escapeHtml(f.desc) + '</td>' +
            '</tr>'
          );
        }).join('');

        var ubuntuCmds = [
          { cmd: 'pwd', desc: 'عرض المسار الحالي داخل الطرفية' },
          { cmd: 'ls -la', desc: 'عرض الملفات والمجلدات مع الصلاحيات والملفات المخفية' },
          { cmd: 'cd <dir>', desc: 'الانتقال إلى مجلد محدد' },
          { cmd: 'mkdir -p <path>', desc: 'إنشاء مجلد جديد مع المجلدات الأب إن لزم' },
          { cmd: 'cat <file>', desc: 'عرض محتوى ملف نصي مباشرة' },
          { cmd: 'cp -r <src> <dst>', desc: 'نسخ ملف أو مجلد بالكامل' },
          { cmd: 'mv <old> <new>', desc: 'نقل ملف أو إعادة تسميته' },
          { cmd: 'grep -rn "text" .', desc: 'البحث داخل محتوى الملفات في المجلد الحالي' },
          { cmd: 'node --check file.js', desc: 'التحقق من سلامة صياغة ملف JavaScript بدون تشغيله' },
          { cmd: 'python3 script.py', desc: 'تشغيل سكربت Python محلي' }
        ];

        var cmdRows = ubuntuCmds.map(function (c) {
          return (
            '<tr>' +
              '<td dir="ltr" class="amb-mono-cell"><code>' + escapeHtml(c.cmd) + '</code></td>' +
              '<td>' + escapeHtml(c.desc) + '</td>' +
            '</tr>'
          );
        }).join('');

        var shortcuts = [
          { key: 'Ctrl + P', desc: 'فتح سريع لأي ملف في المشروع' },
          { key: 'Ctrl + Shift + P', desc: 'لوحة الأوامر (Command Palette)' },
          { key: 'Ctrl + S', desc: 'حفظ الملف الحالي في الـ VFS' },
          { key: 'Ctrl + F', desc: 'بحث داخل الملف المفتوح' },
          { key: 'Ctrl + Shift + F', desc: 'بحث شامل في جميع الملفات' },
          { key: 'Ctrl + `', desc: 'إظهار / إخفاء الطرفية المدمجة' },
          { key: 'Ctrl + /', desc: 'تعليق أو إلغاء تعليق السطر الحالي' },
          { key: 'Ctrl + B', desc: 'إظهار / إخفاء الشريط الجانبي للملفات' }
        ];

        var shortcutRows = shortcuts.map(function (s) {
          return (
            '<tr>' +
              '<td dir="ltr" class="amb-mono-cell"><kbd>' + escapeHtml(s.key) + '</kbd></td>' +
              '<td>' + escapeHtml(s.desc) + '</td>' +
            '</tr>'
          );
        }).join('');

        return (
          '<section class="amb-page-header">' +
            '<div class="amb-breadcrumb">' +
              '<a href="almanar://home" data-nav="almanar://home">الرئيسية</a> / <strong>دليل المعمل الكبير (F1–F7)</strong>' +
            '</div>' +
            '<h1>دليل الطوابق F1–F7 وبيئة العمل</h1>' +
            '<p>المرجع السريع لتوزيع طوابق كلية المنار للعلوم والتكنولوجيا (بما فيها السطح <strong>F7 الكيد</strong>)، أوامر Ubuntu الأساسية، واختصارات VS Code المصغّر.</p>' +
          '</section>' +
          '<section class="amb-panel">' +
            '<h2>1. خريطة الطوابق (F1–F7)</h2>' +
            '<div class="amb-table-wrap">' +
              '<table class="amb-table">' +
                '<thead><tr><th>الطابق</th><th>الاسم</th><th>الوصف</th></tr></thead>' +
                '<tbody>' + floorRows + '</tbody>' +
              '</table>' +
            '</div>' +
          '</section>' +
          '<section class="amb-grid amb-grid-2">' +
            '<div class="amb-panel">' +
              '<h2>2. أوامر Ubuntu الأساسية</h2>' +
              '<div class="amb-table-wrap">' +
                '<table class="amb-table">' +
                  '<thead><tr><th>الأمر</th><th>الوظيفة</th></tr></thead>' +
                  '<tbody>' + cmdRows + '</tbody>' +
                '</table>' +
              '</div>' +
            '</div>' +
            '<div class="amb-panel">' +
              '<h2>3. اختصارات VS Code المصغّر</h2>' +
              '<div class="amb-table-wrap">' +
                '<table class="amb-table">' +
                  '<thead><tr><th>الاختصار</th><th>الوظيفة</th></tr></thead>' +
                  '<tbody>' + shortcutRows + '</tbody>' +
                '</table>' +
              '</div>' +
            '</div>' +
          '</section>'
        );
      }
    }
  };

  var SUPPORTED_EXTENSIONS = {
    '.md': true,
    '.txt': true,
    '.html': true,
    '.json': true,
    '.js': true,
    '.py': true
  };

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function escapeAttr(str) {
    return escapeHtml(str).replace(/`/g, '&#96;');
  }

  function normalizeVfsPath(rawPath) {
    var p = String(rawPath || '').replace(/\\/g, '/').trim();
    try {
      p = decodeURIComponent(p);
    } catch (_err) {
      /* keep raw */
    }
    p = p.replace(/^\/+/, '').replace(/\/+/g, '/');
    var parts = p.split('/');
    var out = [];
    for (var i = 0; i < parts.length; i++) {
      var seg = parts[i];
      if (!seg || seg === '.') continue;
      if (seg === '..') {
        out.pop();
      } else {
        out.push(seg);
      }
    }
    return out.join('/');
  }

  function getFileExtension(path) {
    var p = String(path || '');
    var idx = p.lastIndexOf('.');
    if (idx === -1) return '';
    return p.slice(idx).toLowerCase();
  }

  function sanitizeUrlForMarkdown(rawUrl) {
    var u = String(rawUrl || '').trim();
    if (/^almanar:\/\//i.test(u)) return u;
    if (/^#[a-zA-Z0-9_-]*$/.test(u)) return u;
    return '';
  }

  function renderInlineMarkdown(text) {
    var codeTokens = [];
    var s = String(text == null ? '' : text);

    // Protect inline code spans before escaping
    s = s.replace(/`([^`]+)`/g, function (_m, code) {
      var token = '\u0000CODE' + codeTokens.length + '\u0000';
      codeTokens.push('<code>' + escapeHtml(code) + '</code>');
      return token;
    });

    s = escapeHtml(s);

    // Links: only allow safe internal almanar:// or #anchor links (100% offline)
    s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, function (_m, label, rawUrl) {
      var safe = sanitizeUrlForMarkdown(rawUrl);
      if (safe) {
        if (/^almanar:\/\//i.test(safe)) {
          return '<a href="' + escapeAttr(safe) + '" data-nav="' + escapeAttr(safe) + '">' + label + '</a>';
        }
        return '<a href="' + escapeAttr(safe) + '">' + label + '</a>';
      }
      return '<span class="amb-blocked-link" title="رابط خارجي محجوب في وضع عدم الاتصال">' + label + '</span>';
    });

    // Bold & italic
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/__([^_]+)__/g, '<strong>$1</strong>');
    s = s.replace(/\*([^*]+)\*/g, '<em>$1</em>');
    s = s.replace(/~~([^~]+)~~/g, '<del>$1</del>');

    // Restore inline code
    s = s.replace(/\u0000CODE(\d+)\u0000/g, function (_m, idx) {
      return codeTokens[Number(idx)] || '';
    });

    return s;
  }

  function renderMarkdownSafe(markdown) {
    var lines = String(markdown == null ? '' : markdown).replace(/\r\n?/g, '\n').split('\n');
    var html = [];
    var inCode = false;
    var codeLang = '';
    var codeBuf = [];
    var inUl = false;
    var inOl = false;
    var inQuote = false;
    var tableRows = [];

    function closeLists() {
      if (inUl) { html.push('</ul>'); inUl = false; }
      if (inOl) { html.push('</ol>'); inOl = false; }
    }

    function closeQuote() {
      if (inQuote) { html.push('</blockquote>'); inQuote = false; }
    }

    function flushTable() {
      if (!tableRows.length) return;
      var header = tableRows[0];
      var bodyStart = 1;
      if (tableRows.length > 1 && /^[\s|:-]+$/.test(tableRows[1].join('|'))) {
        bodyStart = 2;
      }
      html.push('<div class="amb-table-wrap"><table class="amb-table"><thead><tr>');
      header.forEach(function (cell) {
        html.push('<th>' + renderInlineMarkdown(cell.trim()) + '</th>');
      });
      html.push('</tr></thead><tbody>');
      for (var r = bodyStart; r < tableRows.length; r++) {
        html.push('<tr>');
        tableRows[r].forEach(function (cell) {
          html.push('<td>' + renderInlineMarkdown(cell.trim()) + '</td>');
        });
        html.push('</tr>');
      }
      html.push('</tbody></table></div>');
      tableRows = [];
    }

    for (var i = 0; i < lines.length; i++) {
      var line = lines[i];

      if (/^```/.test(line.trim())) {
        closeLists();
        closeQuote();
        flushTable();
        if (!inCode) {
          inCode = true;
          codeLang = line.trim().slice(3).trim();
          codeBuf = [];
        } else {
          html.push(
            '<pre class="amb-pre" dir="ltr"><code' +
              (codeLang ? ' class="lang-' + escapeAttr(codeLang) + '"' : '') +
              '>' + escapeHtml(codeBuf.join('\n')) + '</code></pre>'
          );
          inCode = false;
          codeLang = '';
          codeBuf = [];
        }
        continue;
      }

      if (inCode) {
        codeBuf.push(line);
        continue;
      }

      var trimmed = line.trim();

      if (!trimmed) {
        closeLists();
        closeQuote();
        flushTable();
        continue;
      }

      // Table row
      if (trimmed.indexOf('|') !== -1 && /^\|?.+\|.+\|?$/.test(trimmed)) {
        closeLists();
        closeQuote();
        var cleaned = trimmed.replace(/^\|/, '').replace(/\|$/, '');
        tableRows.push(cleaned.split('|'));
        continue;
      } else {
        flushTable();
      }

      // Horizontal rule
      if (/^([-*_])\1{2,}$/.test(trimmed)) {
        closeLists();
        closeQuote();
        html.push('<hr class="amb-hr">');
        continue;
      }

      // Heading
      var headingMatch = trimmed.match(/^(#{1,6})\s+(.*)$/);
      if (headingMatch) {
        closeLists();
        closeQuote();
        var level = headingMatch[1].length;
        html.push('<h' + level + '>' + renderInlineMarkdown(headingMatch[2]) + '</h' + level + '>');
        continue;
      }

      // Blockquote
      var quoteMatch = trimmed.match(/^>\s?(.*)$/);
      if (quoteMatch) {
        closeLists();
        if (!inQuote) {
          html.push('<blockquote class="amb-quote">');
          inQuote = true;
        }
        html.push('<p>' + renderInlineMarkdown(quoteMatch[1]) + '</p>');
        continue;
      } else {
        closeQuote();
      }

      // Unordered list
      var ulMatch = trimmed.match(/^[-*+]\s+(.*)$/);
      if (ulMatch) {
        if (inOl) { html.push('</ol>'); inOl = false; }
        if (!inUl) { html.push('<ul class="amb-list">'); inUl = true; }
        html.push('<li>' + renderInlineMarkdown(ulMatch[1]) + '</li>');
        continue;
      }

      // Ordered list
      var olMatch = trimmed.match(/^\d+\.\s+(.*)$/);
      if (olMatch) {
        if (inUl) { html.push('</ul>'); inUl = false; }
        if (!inOl) { html.push('<ol class="amb-list">'); inOl = true; }
        html.push('<li>' + renderInlineMarkdown(olMatch[1]) + '</li>');
        continue;
      }

      closeLists();
      html.push('<p>' + renderInlineMarkdown(trimmed) + '</p>');
    }

    if (inCode) {
      html.push('<pre class="amb-pre" dir="ltr"><code>' + escapeHtml(codeBuf.join('\n')) + '</code></pre>');
    }
    closeLists();
    closeQuote();
    flushTable();

    return '<div class="amb-md">' + html.join('\n') + '</div>';
  }

  function createVfsAdapter(vfs) {
    function listFiles() {
      if (!vfs) return [];
      try {
        if (typeof vfs.listFiles === 'function') {
          var res = vfs.listFiles();
          return Array.isArray(res) ? res.map(normalizeVfsPath).filter(Boolean).sort() : [];
        }
        if (typeof vfs.list === 'function') {
          var res2 = vfs.list();
          if (Array.isArray(res2)) {
            return res2.map(function (item) {
              return normalizeVfsPath(typeof item === 'string' ? item : (item && (item.path || item.name)));
            }).filter(Boolean).sort();
          }
        }
        if (typeof vfs.keys === 'function' && typeof vfs.get === 'function') {
          return Array.from(vfs.keys()).map(normalizeVfsPath).filter(Boolean).sort();
        }
        if (vfs.files && typeof vfs.files === 'object') {
          if (typeof vfs.files.keys === 'function') {
            return Array.from(vfs.files.keys()).map(normalizeVfsPath).filter(Boolean).sort();
          }
          return Object.keys(vfs.files).map(normalizeVfsPath).filter(Boolean).sort();
        }
        if (typeof vfs === 'object') {
          return Object.keys(vfs).filter(function (k) {
            return typeof vfs[k] === 'string';
          }).map(normalizeVfsPath).filter(Boolean).sort();
        }
      } catch (_err) {
        return [];
      }
      return [];
    }

    function readFile(rawPath) {
      if (!vfs) return null;
      var norm = normalizeVfsPath(rawPath);
      var candidates = [norm, '/' + norm, String(rawPath || '')];
      for (var i = 0; i < candidates.length; i++) {
        var key = candidates[i];
        try {
          if (typeof vfs.readFile === 'function') {
            var val = vfs.readFile(key);
            if (typeof val === 'string') return val;
          }
          if (typeof vfs.read === 'function') {
            var val2 = vfs.read(key);
            if (typeof val2 === 'string') return val2;
          }
          if (typeof vfs.get === 'function') {
            var val3 = vfs.get(key);
            if (typeof val3 === 'string') return val3;
            if (val3 && typeof val3.content === 'string') return val3.content;
          }
          if (vfs.files && typeof vfs.files === 'object') {
            if (typeof vfs.files.get === 'function') {
              var val4 = vfs.files.get(key);
              if (typeof val4 === 'string') return val4;
              if (val4 && typeof val4.content === 'string') return val4.content;
            }
            if (Object.prototype.hasOwnProperty.call(vfs.files, key)) {
              var entry = vfs.files[key];
              if (typeof entry === 'string') return entry;
              if (entry && typeof entry.content === 'string') return entry.content;
            }
          }
          if (Object.prototype.hasOwnProperty.call(vfs, key) && typeof vfs[key] === 'string') {
            return vfs[key];
          }
        } catch (_err) {
          /* continue trying candidates */
        }
      }
      return null;
    }

    return {
      listFiles: listFiles,
      readFile: readFile
    };
  }

  function normalizeUrl(rawUrl) {
    var u = String(rawUrl || '').trim();
    if (!u) return 'almanar://home';
    if (/^almanar:\/\//i.test(u)) {
      var rest = u.slice('almanar://'.length);
      if (!rest || rest === '/') return 'almanar://home';
      if (/^vfs(\/|$)/i.test(rest)) {
        var vfsPart = rest.slice(3).replace(/^\/+/, '');
        return 'almanar://vfs/' + normalizeVfsPath(vfsPart);
      }
      return 'almanar://' + rest.replace(/\/+$/, '').toLowerCase();
    }
    // Convenience: bare path maps to almanar://vfs/<path>
    if (getFileExtension(u) && SUPPORTED_EXTENSIONS[getFileExtension(u)]) {
      return 'almanar://vfs/' + normalizeVfsPath(u);
    }
    return 'almanar://' + u.replace(/^\/+/, '').toLowerCase();
  }

  function getSvgIcon(name) {
    var paths = {
      back: '<path d="M15 18l-6-6 6-6"/>',
      forward: '<path d="M9 18l6-6-6-6"/>',
      refresh: '<path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/>',
      home: '<path d="M3 10.5L12 3l9 7.5"/><path d="M5 10v10h14V10"/>',
      plus: '<path d="M12 5v14M5 12h14"/>',
      close: '<path d="M18 6L6 18M6 6l12 12"/>',
      lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
      code: '<path d="M8 9l-3 3 3 3M16 9l3 3-3 3M13 6l-2 12"/>',
      server: '<rect x="3" y="4" width="18" height="6" rx="1.5"/><rect x="3" y="14" width="18" height="6" rx="1.5"/><circle cx="7" cy="7" r="1"/><circle cx="7" cy="17" r="1"/>',
      layers: '<path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 13l9 5 9-5"/>',
      folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z"/>'
    };
    return (
      '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      (paths[name] || '') +
      '</svg>'
    );
  }

  function injectStyles() {
    if (!HAS_DOM) return;
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = [
      '.amb-root{--amb-navy:#0F2958;--amb-deep:#081833;--amb-cyan:#0EA5E9;--amb-gold:#D4AF37;--amb-surface:#0d2147;--amb-card:#112954;--amb-border:rgba(14,165,233,0.28);--amb-text:#F1F5F9;--amb-muted:#CBD5E1;display:flex;flex-direction:column;width:100%;height:100%;min-height:420px;background:var(--amb-deep);color:var(--amb-text);font-family:"Cairo","Tajawal","Segoe UI",Tahoma,Arial,sans-serif;direction:rtl;box-sizing:border-box;overflow:hidden;border-radius:10px;border:1px solid var(--amb-border);}',
      '.amb-root *,.amb-root *::before,.amb-root *::after{box-sizing:border-box;}',
      '.amb-tabs{display:flex;align-items:center;gap:4px;background:var(--amb-deep);padding:6px 8px 0;border-bottom:1px solid rgba(212,175,55,0.25);overflow-x:auto;}',
      '.amb-tab{display:inline-flex;align-items:center;gap:8px;max-width:220px;padding:7px 12px;border-radius:8px 8px 0 0;background:rgba(15,41,88,0.55);color:var(--amb-muted);border:1px solid transparent;border-bottom:none;cursor:pointer;font-size:12.5px;white-space:nowrap;transition:background .15s,color .15s;}',
      '.amb-tab:hover{background:rgba(15,41,88,0.9);color:var(--amb-text);}',
      '.amb-tab.is-active{background:var(--amb-navy);color:#fff;border-color:rgba(14,165,233,0.4);border-top:2px solid var(--amb-gold);font-weight:700;}',
      '.amb-tab-title{overflow:hidden;text-overflow:ellipsis;max-width:155px;}',
      '.amb-tab-close{display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border:none;border-radius:4px;background:transparent;color:inherit;cursor:pointer;opacity:.75;padding:0;}',
      '.amb-tab-close:hover{background:rgba(255,255,255,0.16);opacity:1;}',
      '.amb-tab-add{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;margin-bottom:4px;border:1px solid rgba(14,165,233,0.3);border-radius:6px;background:rgba(15,41,88,0.5);color:var(--amb-cyan);cursor:pointer;flex-shrink:0;}',
      '.amb-tab-add:hover{background:var(--amb-navy);color:var(--amb-gold);border-color:var(--amb-gold);}',
      '.amb-toolbar{display:flex;align-items:center;gap:8px;padding:8px 10px;background:var(--amb-navy);border-bottom:1px solid rgba(255,255,255,0.08);}',
      '.amb-nav-group{display:inline-flex;align-items:center;gap:4px;flex-shrink:0;}',
      '.amb-icon-btn{display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:6px;border:1px solid rgba(255,255,255,0.14);background:rgba(8,24,51,0.55);color:var(--amb-text);cursor:pointer;}',
      '.amb-icon-btn:hover:not(:disabled){border-color:var(--amb-cyan);color:var(--amb-cyan);}',
      '.amb-icon-btn:disabled{opacity:.38;cursor:not-allowed;}',
      '.amb-address-form{flex:1;display:flex;align-items:center;gap:6px;background:var(--amb-deep);border:1px solid rgba(14,165,233,0.35);border-radius:8px;padding:3px 8px;}',
      '.amb-address-form:focus-within{border-color:var(--amb-gold);box-shadow:0 0 0 2px rgba(212,175,55,0.2);}',
      '.amb-lock{display:inline-flex;align-items:center;color:var(--amb-gold);flex-shrink:0;}',
      '.amb-address-input{flex:1;border:none;outline:none;background:transparent;color:#fff;font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:12.5px;padding:4px 2px;direction:ltr;text-align:left;}',
      '.amb-go-btn{border:none;border-radius:6px;padding:5px 12px;background:var(--amb-cyan);color:#061326;font-weight:700;font-size:12px;cursor:pointer;}',
      '.amb-go-btn:hover{background:#38bdf8;}',
      '.amb-bookmarks{display:flex;align-items:center;gap:6px;padding:6px 10px;background:#0b1e42;border-bottom:1px solid rgba(14,165,233,0.2);overflow-x:auto;}',
      '.amb-bm-btn{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:999px;border:1px solid rgba(255,255,255,0.12);background:rgba(15,41,88,0.65);color:var(--amb-text);font-size:12px;cursor:pointer;white-space:nowrap;}',
      '.amb-bm-btn:hover{border-color:var(--amb-gold);color:var(--amb-gold);}',
      '.amb-viewport{flex:1;overflow-y:auto;padding:20px;background:radial-gradient(circle at top left,rgba(14,165,233,0.12),transparent 42%),linear-gradient(180deg,var(--amb-deep) 0%,#0b1f44 100%);}',
      '.amb-hero{background:linear-gradient(135deg,var(--amb-navy) 0%,#0b1f46 65%,#081833 100%);border:1px solid rgba(212,175,55,0.45);border-radius:14px;padding:24px;margin-bottom:18px;box-shadow:0 12px 30px rgba(0,0,0,0.28);}',
      '.amb-hero-badge{display:inline-block;padding:4px 12px;border-radius:999px;background:rgba(212,175,55,0.16);border:1px solid rgba(212,175,55,0.5);color:var(--amb-gold);font-size:12px;font-weight:700;margin-bottom:10px;}',
      '.amb-hero-title{margin:0 0 8px;font-size:24px;line-height:1.35;color:#fff;}',
      '.amb-hero-sub{margin:0 0 16px;color:var(--amb-muted);font-size:14.5px;line-height:1.7;max-width:780px;}',
      '.amb-hero-actions{display:flex;flex-wrap:wrap;gap:10px;}',
      '.amb-btn{border:none;border-radius:8px;padding:9px 16px;font-weight:700;font-size:13px;cursor:pointer;font-family:inherit;}',
      '.amb-btn-gold{background:var(--amb-gold);color:#081833;}',
      '.amb-btn-gold:hover{filter:brightness(1.08);}',
      '.amb-btn-cyan{background:var(--amb-cyan);color:#061326;}',
      '.amb-btn-cyan:hover{filter:brightness(1.08);}',
      '.amb-btn-ghost{background:rgba(15,41,88,0.8);color:var(--amb-text);border:1px solid rgba(14,165,233,0.35);}',
      '.amb-btn-ghost:hover{border-color:var(--amb-gold);color:var(--amb-gold);}',
      '.amb-grid{display:grid;gap:14px;margin-bottom:18px;}',
      '.amb-grid-2{grid-template-columns:repeat(auto-fit,minmax(260px,1fr));}',
      '.amb-grid-3{grid-template-columns:repeat(auto-fit,minmax(220px,1fr));}',
      '.amb-card{background:var(--amb-card);border:1px solid var(--amb-border);border-radius:12px;padding:16px;display:flex;flex-direction:column;gap:8px;}',
      '.amb-card-clickable{cursor:pointer;transition:transform .14s,border-color .14s,box-shadow .14s;}',
      '.amb-card-clickable:hover{transform:translateY(-2px);border-color:var(--amb-gold);box-shadow:0 8px 20px rgba(0,0,0,0.28);}',
      '.amb-card h2{margin:0;font-size:16.5px;color:#fff;}',
      '.amb-card p{margin:0;color:var(--amb-muted);font-size:13.5px;line-height:1.65;}',
      '.amb-card-link{margin-top:auto;color:var(--amb-cyan);font-size:13px;font-weight:700;}',
      '.amb-card-tag{display:inline-block;align-self:flex-start;padding:2px 9px;border-radius:999px;font-size:11.5px;font-weight:700;}',
      '.amb-tag-cyan{background:rgba(14,165,233,0.16);color:#7dd3fc;border:1px solid rgba(14,165,233,0.4);}',
      '.amb-tag-gold{background:rgba(212,175,55,0.16);color:#fde68a;border:1px solid rgba(212,175,55,0.45);}',
      '.amb-tag-navy{background:rgba(15,41,88,0.9);color:#e2e8f0;border:1px solid rgba(148,163,184,0.35);}',
      '.amb-pill-row,.amb-chip-row{display:flex;flex-wrap:wrap;gap:6px;margin-top:auto;padding-top:4px;}',
      '.amb-pill{padding:2px 8px;border-radius:6px;background:rgba(8,24,51,0.7);border:1px solid rgba(14,165,233,0.28);color:var(--amb-cyan);font-size:11.5px;font-family:ui-monospace,Consolas,monospace;direction:ltr;}',
      '.amb-chip{padding:5px 10px;border-radius:8px;border:1px solid rgba(14,165,233,0.3);background:var(--amb-deep);color:var(--amb-cyan);font-family:ui-monospace,Consolas,monospace;font-size:12px;cursor:pointer;direction:ltr;}',
      '.amb-chip:hover{border-color:var(--amb-gold);color:var(--amb-gold);}',
      '.amb-page-header{margin-bottom:16px;padding-bottom:12px;border-bottom:1px solid rgba(212,175,55,0.28);}',
      '.amb-page-header h1{margin:6px 0;font-size:22px;color:#fff;}',
      '.amb-page-header p{margin:0;color:var(--amb-muted);font-size:14px;line-height:1.6;}',
      '.amb-en-name{font-size:14px;font-weight:500;color:var(--amb-gold);margin-right:8px;direction:ltr;display:inline-block;}',
      '.amb-breadcrumb{font-size:12.5px;color:var(--amb-muted);}',
      '.amb-breadcrumb a{color:var(--amb-cyan);text-decoration:none;}',
      '.amb-breadcrumb a:hover{text-decoration:underline;}',
      '.amb-panel{background:var(--amb-card);border:1px solid var(--amb-border);border-radius:12px;padding:16px;margin-bottom:14px;}',
      '.amb-panel h2,.amb-panel h3{margin:0 0 10px;color:#fff;font-size:16px;}',
      '.amb-table-wrap{overflow-x:auto;}',
      '.amb-table{width:100%;border-collapse:collapse;font-size:13px;}',
      '.amb-table th,.amb-table td{padding:8px 10px;border-bottom:1px solid rgba(255,255,255,0.08);text-align:right;vertical-align:top;}',
      '.amb-table th{color:var(--amb-gold);background:rgba(8,24,51,0.55);font-weight:700;}',
      '.amb-row-gold td{background:rgba(212,175,55,0.09);}',
      '.amb-mono-cell{text-align:left !important;white-space:nowrap;}',
      '.amb-root code{font-family:ui-monospace,SFMono-Regular,Consolas,monospace;background:rgba(8,24,51,0.75);color:#7dd3fc;padding:1px 5px;border-radius:4px;font-size:.92em;direction:ltr;display:inline-block;}',
      '.amb-root kbd{font-family:ui-monospace,SFMono-Regular,Consolas,monospace;background:#081833;border:1px solid var(--amb-gold);color:var(--amb-gold);padding:2px 7px;border-radius:5px;font-size:12px;}',
      '.amb-pre{background:#061326;border:1px solid rgba(14,165,233,0.3);border-radius:10px;padding:14px;overflow-x:auto;color:#e2e8f0;font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:12.5px;line-height:1.6;margin:10px 0;text-align:left;}',
      '.amb-pre code{background:transparent;padding:0;color:inherit;display:block;}',
      '.amb-list{margin:8px 0;padding-right:20px;line-height:1.75;color:var(--amb-muted);}',
      '.amb-quote{margin:10px 0;padding:8px 14px;border-right:3px solid var(--amb-gold);background:rgba(8,24,51,0.45);color:#e2e8f0;border-radius:4px;}',
      '.amb-hr{border:none;border-top:1px solid rgba(14,165,233,0.28);margin:14px 0;}',
      '.amb-md h1,.amb-md h2,.amb-md h3{color:#fff;margin:14px 0 8px;}',
      '.amb-md p{line-height:1.75;color:var(--amb-text);margin:8px 0;}',
      '.amb-md a{color:var(--amb-cyan);}',
      '.amb-blocked-link{color:#94a3b8;text-decoration:line-through;cursor:not-allowed;}',
      '.amb-vfs-header{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:12px;padding-bottom:10px;border-bottom:1px solid rgba(14,165,233,0.25);}',
      '.amb-vfs-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:8px;}',
      '.amb-vfs-item{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 12px;border-radius:8px;border:1px solid rgba(14,165,233,0.25);background:rgba(8,24,51,0.65);color:var(--amb-text);cursor:pointer;text-align:right;font-size:12.5px;}',
      '.amb-vfs-item:hover{border-color:var(--amb-gold);color:var(--amb-gold);}',
      '.amb-iframe{width:100%;min-height:360px;border:1px solid var(--amb-border);border-radius:8px;background:#fff;}',
      '.amb-statusbar{display:flex;align-items:center;justify-content:space-between;padding:4px 12px;background:var(--amb-deep);border-top:1px solid rgba(255,255,255,0.08);font-size:11.5px;color:var(--amb-muted);}',
      '.amb-status-url{font-family:ui-monospace,Consolas,monospace;direction:ltr;color:var(--amb-cyan);}',
      '.amb-error-box{background:rgba(127,29,29,0.25);border:1px solid rgba(248,113,113,0.45);border-radius:10px;padding:16px;color:#fecaca;}'
    ].join('\n');
    document.head.appendChild(style);
  }

  function createV10DocsBrowser(container, vfs, options) {
    var opts = options || {};
    var vfsAdapter = createVfsAdapter(vfs);
    var disposed = false;
    var tabSeq = 1;
    var tabs = [];
    var activeTabId = null;

    var initialUrl = normalizeUrl(opts.initialUrl || 'almanar://home');

    function createTabObject(url) {
      var id = 'tab-' + (tabSeq++);
      return {
        id: id,
        title: 'علامة تبويب جديدة',
        history: [normalizeUrl(url)],
        index: 0,
        htmlPreviewMode: 'source'
      };
    }

    function getActiveTab() {
      for (var i = 0; i < tabs.length; i++) {
        if (tabs[i].id === activeTabId) return tabs[i];
      }
      return tabs[0] || null;
    }

    function resolvePage(url) {
      var norm = normalizeUrl(url);
      if (Object.prototype.hasOwnProperty.call(BUILTIN_PAGES, norm)) {
        var page = BUILTIN_PAGES[norm];
        return {
          url: norm,
          title: page.title,
          html: page.render({ vfsFiles: vfsAdapter.listFiles() })
        };
      }

      if (/^almanar:\/\/vfs\//i.test(norm)) {
        var filePath = normalizeVfsPath(norm.slice('almanar://vfs/'.length));
        if (!filePath) {
          var files = vfsAdapter.listFiles();
          var itemsHtml = files.length
            ? files.map(function (f) {
                var ext = getFileExtension(f) || 'file';
                return (
                  '<button type="button" class="amb-vfs-item" data-nav="almanar://vfs/' + escapeAttr(f) + '">' +
                    '<span dir="ltr">' + escapeHtml(f) + '</span>' +
                    '<span class="amb-pill">' + escapeHtml(ext) + '</span>' +
                  '</button>'
                );
              }).join('')
            : '<p class="amb-list">لا توجد ملفات متاحة حالياً في الـ VFS المشترك.</p>';

          return {
            url: 'almanar://vfs/',
            title: 'ملفات VFS (' + files.length + ')',
            html:
              '<section class="amb-page-header">' +
                '<div class="amb-breadcrumb"><a href="almanar://home" data-nav="almanar://home">الرئيسية</a> / <strong>مستعرض VFS</strong></div>' +
                '<h1>ملفات نظام VFS المشترك</h1>' +
                '<p>يدعم العرض المباشر لملفات <code>.md</code>، <code>.txt</code>، <code>.html</code>، <code>.json</code>، <code>.js</code>، و<code>.py</code> بدون إنترنت.</p>' +
              '</section>' +
              '<section class="amb-panel">' +
                '<div class="amb-vfs-list">' + itemsHtml + '</div>' +
              '</section>'
          };
        }

        var content = vfsAdapter.readFile(filePath);
        if (content == null) {
          return {
            url: norm,
            title: 'ملف غير موجود',
            html:
              '<div class="amb-error-box">' +
                '<h2>تعذّر العثور على الملف داخل VFS</h2>' +
                '<p>المسار: <code dir="ltr">' + escapeHtml(filePath) + '</code></p>' +
                '<button type="button" class="amb-btn amb-btn-ghost" data-nav="almanar://vfs/">العودة إلى قائمة ملفات VFS</button>' +
              '</div>'
          };
        }

        var ext = getFileExtension(filePath);
        var activeTab = getActiveTab();
        var bodyHtml = '';
        var toggleHtml = '';

        if (ext === '.md') {
          bodyHtml = renderMarkdownSafe(content);
        } else if (ext === '.json') {
          var formatted = content;
          try {
            formatted = JSON.stringify(JSON.parse(content), null, 2);
          } catch (_err) {
            /* keep raw */
          }
          bodyHtml = '<pre class="amb-pre" dir="ltr"><code>' + escapeHtml(formatted) + '</code></pre>';
        } else if (ext === '.html') {
          var mode = activeTab ? activeTab.htmlPreviewMode : 'source';
          toggleHtml =
            '<button type="button" class="amb-btn amb-btn-ghost" data-action="toggle-html">' +
              (mode === 'preview' ? 'عرض الشيفرة المصدرية' : 'معاينة معزولة (Sandbox)') +
            '</button>';
          if (mode === 'preview') {
            bodyHtml =
              '<iframe class="amb-iframe" sandbox="" title="' + escapeAttr(filePath) + '" srcdoc="' + escapeAttr(content) + '"></iframe>';
          } else {
            bodyHtml = '<pre class="amb-pre" dir="ltr"><code>' + escapeHtml(content) + '</code></pre>';
          }
        } else if (ext === '.txt' || ext === '.js' || ext === '.py' || !SUPPORTED_EXTENSIONS[ext]) {
          bodyHtml = '<pre class="amb-pre" dir="ltr"><code>' + escapeHtml(content) + '</code></pre>';
        }

        var editBtnHtml = typeof opts.onOpenInEditor === 'function'
          ? '<button type="button" class="amb-btn amb-btn-cyan" data-open-editor="' + escapeAttr(filePath) + '">فتح في المحرر</button>'
          : '';

        return {
          url: norm,
          title: filePath.split('/').pop() || filePath,
          html:
            '<section class="amb-panel">' +
              '<div class="amb-vfs-header">' +
                '<div>' +
                  '<div class="amb-breadcrumb"><a href="almanar://home" data-nav="almanar://home">الرئيسية</a> / <a href="almanar://vfs/" data-nav="almanar://vfs/">VFS</a> / <strong dir="ltr">' + escapeHtml(filePath) + '</strong></div>' +
                  '<h2 style="margin-top:6px" dir="ltr">' + escapeHtml(filePath) + ' <span class="amb-pill">' + escapeHtml(ext || 'text') + '</span></h2>' +
                '</div>' +
                '<div style="display:flex;gap:8px;flex-wrap:wrap">' + toggleHtml + editBtnHtml + '</div>' +
              '</div>' +
              bodyHtml +
            '</section>'
        };
      }

      return {
        url: norm,
        title: 'صفحة غير معروفة',
        html:
          '<div class="amb-error-box">' +
            '<h2>العنوان غير مدعوم في الوضع المحلي</h2>' +
            '<p>المتصفح يعمل 100% بدون اتصال خارجي ويدعم عناوين <code>almanar://</code> فقط.</p>' +
            '<p>العنوان المطلوب: <code dir="ltr">' + escapeHtml(norm) + '</code></p>' +
            '<button type="button" class="amb-btn amb-btn-gold" data-nav="almanar://home">العودة إلى الرئيسية</button>' +
          '</div>'
      };
    }

    // Initialize first tab
    var firstTab = createTabObject(initialUrl);
    tabs.push(firstTab);
    activeTabId = firstTab.id;

    // DOM Elements (only built when running in a DOM environment with a container)
    var rootEl = null;
    var tabsEl = null;
    var backBtn = null;
    var fwdBtn = null;
    var refreshBtn = null;
    var homeBtn = null;
    var addrForm = null;
    var addrInput = null;
    var bookmarksEl = null;
    var viewportEl = null;
    var statusUrlEl = null;

    function getCurrentUrl() {
      var tab = getActiveTab();
      return tab ? tab.history[tab.index] : 'almanar://home';
    }

    function renderUI() {
      if (disposed || !rootEl) return;
      var active = getActiveTab();
      if (!active) return;

      var currentUrl = active.history[active.index];
      var resolved = resolvePage(currentUrl);
      active.title = resolved.title;

      // Render tabs
      tabsEl.innerHTML = '';
      tabs.forEach(function (t) {
        var btn = document.createElement('div');
        btn.className = 'amb-tab' + (t.id === active.id ? ' is-active' : '');
        btn.setAttribute('role', 'tab');
        btn.setAttribute('aria-selected', t.id === active.id ? 'true' : 'false');
        btn.setAttribute('data-tab-id', t.id);

        var titleSpan = document.createElement('span');
        titleSpan.className = 'amb-tab-title';
        titleSpan.textContent = t.title || t.history[t.index];
        btn.appendChild(titleSpan);

        if (tabs.length > 1) {
          var closeBtn = document.createElement('button');
          closeBtn.type = 'button';
          closeBtn.className = 'amb-tab-close';
          closeBtn.title = 'إغلاق علامة التبويب';
          closeBtn.setAttribute('data-close-tab', t.id);
          closeBtn.innerHTML = getSvgIcon('close');
          btn.appendChild(closeBtn);
        }
        tabsEl.appendChild(btn);
      });

      var addBtn = document.createElement('button');
      addBtn.type = 'button';
      addBtn.className = 'amb-tab-add';
      addBtn.title = 'علامة تبويب جديدة';
      addBtn.setAttribute('data-add-tab', '1');
      addBtn.innerHTML = getSvgIcon('plus');
      tabsEl.appendChild(addBtn);

      // Navigation state
      backBtn.disabled = active.index <= 0;
      fwdBtn.disabled = active.index >= active.history.length - 1;
      addrInput.value = resolved.url;
      statusUrlEl.textContent = resolved.url;
      viewportEl.innerHTML = resolved.html;
      viewportEl.scrollTop = 0;

      if (typeof opts.onTitleChange === 'function') {
        opts.onTitleChange(resolved.title, resolved.url);
      }
    }

    function openUrl(url, replaceCurrent) {
      if (disposed) return '';
      var norm = normalizeUrl(url);
      var active = getActiveTab();
      if (!active) {
        active = createTabObject(norm);
        tabs.push(active);
        activeTabId = active.id;
      } else if (replaceCurrent) {
        active.history[active.index] = norm;
      } else if (active.history[active.index] !== norm) {
        active.history = active.history.slice(0, active.index + 1);
        active.history.push(norm);
        active.index = active.history.length - 1;
      }

      if (HAS_DOM && rootEl) {
        renderUI();
      } else {
        active.title = resolvePage(norm).title;
      }

      if (typeof opts.onNavigate === 'function') {
        opts.onNavigate(norm);
      }
      return norm;
    }

    function openVfsFile(path) {
      return openUrl('almanar://vfs/' + normalizeVfsPath(path));
    }

    function handleClick(ev) {
      var target = ev.target;
      if (!target || !target.closest) return;

      var closeTabBtn = target.closest('[data-close-tab]');
      if (closeTabBtn) {
        ev.stopPropagation();
        var cid = closeTabBtn.getAttribute('data-close-tab');
        if (tabs.length > 1) {
          var idx = tabs.findIndex(function (t) { return t.id === cid; });
          if (idx !== -1) {
            tabs.splice(idx, 1);
            if (activeTabId === cid) {
              activeTabId = tabs[Math.max(0, idx - 1)].id;
            }
            renderUI();
          }
        }
        return;
      }

      var addTabBtn = target.closest('[data-add-tab]');
      if (addTabBtn) {
        var newTab = createTabObject('almanar://home');
        tabs.push(newTab);
        activeTabId = newTab.id;
        renderUI();
        return;
      }

      var tabEl = target.closest('[data-tab-id]');
      if (tabEl) {
        activeTabId = tabEl.getAttribute('data-tab-id');
        renderUI();
        return;
      }

      var toggleHtmlBtn = target.closest('[data-action="toggle-html"]');
      if (toggleHtmlBtn) {
        var tab = getActiveTab();
        if (tab) {
          tab.htmlPreviewMode = tab.htmlPreviewMode === 'preview' ? 'source' : 'preview';
          renderUI();
        }
        return;
      }

      var editorBtn = target.closest('[data-open-editor]');
      if (editorBtn && typeof opts.onOpenInEditor === 'function') {
        opts.onOpenInEditor(editorBtn.getAttribute('data-open-editor'));
        return;
      }

      var navEl = target.closest('[data-nav]');
      if (navEl) {
        ev.preventDefault();
        openUrl(navEl.getAttribute('data-nav'));
      }
    }

    function handleBack() {
      var tab = getActiveTab();
      if (tab && tab.index > 0) {
        tab.index -= 1;
        renderUI();
      }
    }

    function handleForward() {
      var tab = getActiveTab();
      if (tab && tab.index < tab.history.length - 1) {
        tab.index += 1;
        renderUI();
      }
    }

    function handleRefresh() {
      renderUI();
    }

    function handleHome() {
      openUrl('almanar://home');
    }

    function handleAddressSubmit(ev) {
      ev.preventDefault();
      openUrl(addrInput.value);
    }

    if (HAS_DOM && container && typeof container.appendChild === 'function') {
      injectStyles();
      rootEl = document.createElement('div');
      rootEl.className = 'amb-root';
      rootEl.setAttribute('dir', 'rtl');

      tabsEl = document.createElement('div');
      tabsEl.className = 'amb-tabs';
      tabsEl.setAttribute('role', 'tablist');

      var toolbar = document.createElement('div');
      toolbar.className = 'amb-toolbar';

      var navGroup = document.createElement('div');
      navGroup.className = 'amb-nav-group';

      backBtn = document.createElement('button');
      backBtn.type = 'button';
      backBtn.className = 'amb-icon-btn';
      backBtn.title = 'رجوع';
      backBtn.innerHTML = getSvgIcon('back');

      fwdBtn = document.createElement('button');
      fwdBtn.type = 'button';
      fwdBtn.className = 'amb-icon-btn';
      fwdBtn.title = 'تقدم';
      fwdBtn.innerHTML = getSvgIcon('forward');

      refreshBtn = document.createElement('button');
      refreshBtn.type = 'button';
      refreshBtn.className = 'amb-icon-btn';
      refreshBtn.title = 'تحديث';
      refreshBtn.innerHTML = getSvgIcon('refresh');

      homeBtn = document.createElement('button');
      homeBtn.type = 'button';
      homeBtn.className = 'amb-icon-btn';
      homeBtn.title = 'الرئيسية';
      homeBtn.innerHTML = getSvgIcon('home');

      navGroup.appendChild(backBtn);
      navGroup.appendChild(fwdBtn);
      navGroup.appendChild(refreshBtn);
      navGroup.appendChild(homeBtn);

      addrForm = document.createElement('form');
      addrForm.className = 'amb-address-form';

      var lockSpan = document.createElement('span');
      lockSpan.className = 'amb-lock';
      lockSpan.title = 'وضع محلي آمن بدون اتصال';
      lockSpan.innerHTML = getSvgIcon('lock');

      addrInput = document.createElement('input');
      addrInput.type = 'text';
      addrInput.className = 'amb-address-input';
      addrInput.setAttribute('aria-label', 'شريط العنوان');
      addrInput.placeholder = 'almanar://home';

      var goBtn = document.createElement('button');
      goBtn.type = 'submit';
      goBtn.className = 'amb-go-btn';
      goBtn.textContent = 'انتقال';

      addrForm.appendChild(lockSpan);
      addrForm.appendChild(addrInput);
      addrForm.appendChild(goBtn);

      toolbar.appendChild(navGroup);
      toolbar.appendChild(addrForm);

      bookmarksEl = document.createElement('div');
      bookmarksEl.className = 'amb-bookmarks';
      var bookmarks = Array.isArray(opts.bookmarks) && opts.bookmarks.length ? opts.bookmarks : DEFAULT_BOOKMARKS;
      bookmarks.forEach(function (bm) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'amb-bm-btn';
        b.setAttribute('data-nav', bm.url);
        b.innerHTML = (bm.icon ? getSvgIcon(bm.icon) : '') + '<span>' + escapeHtml(bm.label) + '</span>';
        bookmarksEl.appendChild(b);
      });

      viewportEl = document.createElement('div');
      viewportEl.className = 'amb-viewport';

      var statusbar = document.createElement('div');
      statusbar.className = 'amb-statusbar';
      statusbar.innerHTML = '<span>كلية المنار للعلوم والتكنولوجيا • محلي 100% (Offline)</span>';
      statusUrlEl = document.createElement('span');
      statusUrlEl.className = 'amb-status-url';
      statusbar.appendChild(statusUrlEl);

      rootEl.appendChild(tabsEl);
      rootEl.appendChild(toolbar);
      rootEl.appendChild(bookmarksEl);
      rootEl.appendChild(viewportEl);
      rootEl.appendChild(statusbar);

      rootEl.addEventListener('click', handleClick);
      backBtn.addEventListener('click', handleBack);
      fwdBtn.addEventListener('click', handleForward);
      refreshBtn.addEventListener('click', handleRefresh);
      homeBtn.addEventListener('click', handleHome);
      addrForm.addEventListener('submit', handleAddressSubmit);

      container.appendChild(rootEl);
      renderUI();
    }

    function dispose() {
      if (disposed) return;
      disposed = true;
      if (rootEl) {
        rootEl.removeEventListener('click', handleClick);
        if (backBtn) backBtn.removeEventListener('click', handleBack);
        if (fwdBtn) fwdBtn.removeEventListener('click', handleForward);
        if (refreshBtn) refreshBtn.removeEventListener('click', handleRefresh);
        if (homeBtn) homeBtn.removeEventListener('click', handleHome);
        if (addrForm) addrForm.removeEventListener('submit', handleAddressSubmit);
        if (rootEl.parentNode) rootEl.parentNode.removeChild(rootEl);
      }
      rootEl = null;
      tabs = [];
    }

    return {
      openUrl: openUrl,
      getCurrentUrl: getCurrentUrl,
      openVfsFile: openVfsFile,
      dispose: dispose
    };
  }

  if (typeof window !== 'undefined') {
    window.V10_04_DOCS_BROWSER = { createV10DocsBrowser: createV10DocsBrowser };
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { createV10DocsBrowser: createV10DocsBrowser };
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
