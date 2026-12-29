(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.V10_02_GRUB = factory();
  }
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this), function () {
  'use strict';

  var OS_PROFILES = {
    ubuntu: {
      id: 'ubuntu',
      name: 'Ubuntu 24.04 LTS (Noble Numbat)',
      shortName: 'Ubuntu 24.04 LTS',
      grubLabel: 'Ubuntu 24.04 LTS (Noble Numbat) — Linux 6.8.0-49-generic',
      kernel: '6.8.0-49-generic',
      pkgMgr: 'apt',
      accent: '#E95420',
      bg: '#2C001E',
      bg2: '#5E2750',
      prompt: 'student@almanar-ubuntu',
      user: 'student',
      hostname: 'almanar-ubuntu',
      shell: 'bash',
      ipPrefix: '10.10.24.',
      osRelease: 'PRETTY_NAME="Ubuntu 24.04.1 LTS"\nNAME="Ubuntu"\nVERSION_ID="24.04"\nVERSION="24.04.1 LTS (Noble Numbat)"\nVERSION_CODENAME=noble\nID=ubuntu\nID_LIKE=debian\nHOME_URL="https://www.ubuntu.com/"\nUBUNTU_CODENAME=noble',
      bootLines: [
        '[  OK  ] Started systemd-journald.service - Journal Service.',
        '[  OK  ] Started systemd-udevd.service - Rule-based Manager for Device Events.',
        '[  OK  ] Mounted snap-core22.mount - Mount unit for core22.',
        '[  OK  ] Reached target network-pre.target - Preparation for Network.',
        '[  OK  ] Started NetworkManager.service - Network Manager.',
        '[  OK  ] Started systemd-resolved.service - Network Name Resolution.',
        '[  OK  ] Started ssh.service - OpenBSD Secure Shell server.',
        '[  OK  ] Started gdm.service - GNOME Display Manager.',
        '[  OK  ] Reached target multi-user.target - Multi-User System.'
      ],
      neofetchAscii: '      .-/+oossssoo+/-.\n  `:+ssssssssssssssssss+:`\n-+sssssssdMMMNyssssssssss+-\n/ssssssshdmmNNmmyNMMMMhsss/\n.ossssssdMMMNhsssssshNMMMs.\n  `:+ssssssssssssssssss+:`\n      .-/+oossssoo+/-.',
      defaultApps: ['terminal', 'files', 'firefox', 'vscode', 'sysmon', 'settings']
    },
    kali: {
      id: 'kali',
      name: 'Kali Linux 2024.3 (Rolling)',
      shortName: 'Kali Linux 2024.3',
      grubLabel: 'Kali GNU/Linux Rolling 2024.3 — Linux 6.8.11-amd64',
      kernel: '6.8.11-amd64',
      pkgMgr: 'apt',
      accent: '#367BF0',
      bg: '#0A111F',
      bg2: '#11223E',
      prompt: 'student@almanar-kali',
      user: 'student',
      hostname: 'almanar-kali',
      shell: 'zsh',
      ipPrefix: '10.10.99.',
      osRelease: 'PRETTY_NAME="Kali GNU/Linux Rolling"\nNAME="Kali GNU/Linux"\nVERSION_ID="2024.3"\nVERSION="2024.3"\nVERSION_CODENAME=kali-rolling\nID=kali\nID_LIKE=debian\nHOME_URL="https://www.kali.org/"\nSUPPORT_URL="https://forums.kali.org/"',
      bootLines: [
        '[  OK  ] Started systemd-journald.service - Journal Service.',
        '[  OK  ] Started apparmor.service - Load AppArmor profiles.',
        '[  OK  ] Started haveged.service - Entropy Daemon based on HAVEGE.',
        '[  OK  ] Started NetworkManager.service - Network Manager.',
        '[  OK  ] Started wpa_supplicant.service - WPA supplicant.',
        '[  OK  ] Started ssh.service - OpenBSD Secure Shell server.',
        '[  OK  ] Started postgresql.service - PostgreSQL Cluster 16-main.',
        '[  OK  ] Started lightdm.service - Light Display Manager.',
        '[  OK  ] Reached target graphical.target - Graphical Interface.'
      ],
      neofetchAscii: '  ..,;:ccc,.\n......\'\';lxO.\n.....\'\'\'\'...:ld;\n   .;;;:::;,.x,\n  ..;;\'..  0Xxoc:,.',
      defaultApps: ['terminal', 'nmap', 'wireshark', 'burpsuite', 'files', 'firefox']
    },
    debian: {
      id: 'debian',
      name: 'Debian GNU/Linux 12 (Bookworm)',
      shortName: 'Debian 12 (Bookworm)',
      grubLabel: 'Debian GNU/Linux 12 (Bookworm) — Linux 6.1.0-26-amd64',
      kernel: '6.1.0-26-amd64',
      pkgMgr: 'apt',
      accent: '#D70A53',
      bg: '#161B26',
      bg2: '#283044',
      prompt: 'student@almanar-debian',
      user: 'student',
      hostname: 'almanar-debian',
      shell: 'bash',
      ipPrefix: '10.10.12.',
      osRelease: 'PRETTY_NAME="Debian GNU/Linux 12 (bookworm)"\nNAME="Debian GNU/Linux"\nVERSION_ID="12"\nVERSION="12 (bookworm)"\nVERSION_CODENAME=bookworm\nID=debian\nHOME_URL="https://www.debian.org/"\nSUPPORT_URL="https://www.debian.org/support"',
      bootLines: [
        '[  OK  ] Started systemd-journald.service - Journal Service.',
        '[  OK  ] Started systemd-udevd.service - Rule-based Manager for Device Events.',
        '[  OK  ] Started cron.service - Regular background program processing daemon.',
        '[  OK  ] Started networking.service - Raise network interfaces.',
        '[  OK  ] Started systemd-timesyncd.service - Network Time Synchronization.',
        '[  OK  ] Started ssh.service - OpenBSD Secure Shell server.',
        '[  OK  ] Started exim4.service - LSB: exim Mail Transport Agent.',
        '[  OK  ] Started lightdm.service - Light Display Manager.',
        '[  OK  ] Reached target multi-user.target - Multi-User System.'
      ],
      neofetchAscii: '   _,met$$$$$gg.\n ,g$$P"   """Y$$."\n,$$P    ,ggs.  `$$b:\n$$P    d$\'  ,   $$P\n`$$:   $$.  -  ,d$$\n  `Y$b._   _,d$P\'',
      defaultApps: ['terminal', 'files', 'firefox', 'vim', 'sysmon', 'settings']
    },
    rocky: {
      id: 'rocky',
      name: 'Rocky Linux 9.4 (Blue Onyx)',
      shortName: 'Rocky Linux 9.4',
      grubLabel: 'Rocky Linux 9.4 (Blue Onyx) — Linux 5.14.0-427.el9.x86_64',
      kernel: '5.14.0-427.el9.x86_64',
      pkgMgr: 'dnf',
      accent: '#10B981',
      bg: '#0B1A16',
      bg2: '#14332A',
      prompt: 'student@almanar-rocky',
      user: 'student',
      hostname: 'almanar-rocky',
      shell: 'bash',
      ipPrefix: '10.10.94.',
      osRelease: 'NAME="Rocky Linux"\nVERSION="9.4 (Blue Onyx)"\nID="rocky"\nID_LIKE="rhel centos fedora"\nVERSION_ID="9.4"\nPLATFORM_ID="platform:el9"\nPRETTY_NAME="Rocky Linux 9.4 (Blue Onyx)"\nHOME_URL="https://rockylinux.org/"\nROCKY_SUPPORT_PRODUCT="Rocky-Linux-9"',
      bootLines: [
        '[  OK  ] Started systemd-journald.service - Journal Service.',
        '[  OK  ] Started auditd.service - Security Auditing Service.',
        '[  OK  ] Started firewalld.service - firewalld - dynamic firewall daemon.',
        '[  OK  ] Started NetworkManager.service - Network Manager.',
        '[  OK  ] Started chronyd.service - NTP client/server.',
        '[  OK  ] Started sshd.service - OpenSSH server daemon.',
        '[  OK  ] Started cockpit.socket - Cockpit Web Service Socket.',
        '[  OK  ] Started crond.service - Command Scheduler.',
        '[  OK  ] Reached target multi-user.target - Multi-User System.'
      ],
      neofetchAscii: '      __wgliliiligw_,\n   _%iiiiiilililiiiiw_\n  mlliililiiiiiiilililm\n %iliiiiililililililili%\n  `"%ililililililili%"\'\n     `""%wliililw%""\'',
      defaultApps: ['terminal', 'cockpit', 'files', 'firefox', 'sysmon', 'settings']
    }
  };

  var OS_ORDER = ['ubuntu', 'kali', 'debian', 'rocky'];

  function hasDom() {
    return typeof document !== 'undefined' && typeof document.createElement === 'function';
  }

  function createGrubBootSwitcher(options) {
    var opts = options || {};
    var defaultCountdown = typeof opts.countdown === 'number' && opts.countdown > 0 ? Math.floor(opts.countdown) : 0;
    var activeCleanup = null;

    function getProfiles() {
      return OS_ORDER.map(function (id) { return OS_PROFILES[id]; });
    }

    function getProfile(osId) {
      return OS_PROFILES[osId] || OS_PROFILES.ubuntu;
    }

    function clearActive() {
      if (typeof activeCleanup === 'function') {
        activeCleanup();
        activeCleanup = null;
      }
    }

    function renderGrubCanvas(ctx, w, h, selectedOsId, countdown) {
      if (!ctx || !w || !h) return;
      var profiles = getProfiles();
      var selected = getProfile(selectedOsId || OS_ORDER[0]);

      ctx.save();
      ctx.fillStyle = '#080A0F';
      ctx.fillRect(0, 0, w, h);

      var pad = Math.max(12, Math.round(Math.min(w, h) * 0.06));
      var fontSize = Math.max(11, Math.min(18, Math.round(h / 24)));
      ctx.font = fontSize + 'px monospace';
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#D6DCE6';
      ctx.textAlign = 'center';
      ctx.fillText('GNU GRUB  version 2.12', w / 2, pad);

      var boxTop = pad + fontSize * 2;
      var boxHeight = h - boxTop - pad - fontSize * 3.5;
      ctx.strokeStyle = '#6E7A8E';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(pad, boxTop, w - pad * 2, boxHeight);

      ctx.textAlign = 'left';
      var rowH = Math.max(fontSize * 1.9, 26);
      profiles.forEach(function (profile, idx) {
        var y = boxTop + 10 + idx * rowH;
        var isSel = profile.id === selected.id;
        if (isSel) {
          ctx.fillStyle = profile.accent;
          ctx.fillRect(pad + 6, y - 3, w - pad * 2 - 12, rowH - 2);
          ctx.fillStyle = '#080A0F';
        } else {
          ctx.fillStyle = '#C8D0DC';
        }
        ctx.fillText((isSel ? '* ' : '  ') + profile.grubLabel, pad + 14, y + 2);
      });

      var footerY = boxTop + boxHeight + fontSize;
      ctx.fillStyle = '#8F9BB0';
      ctx.fillText('Use ↑/↓ keys to select, Enter to boot highlighted OS.', pad, footerY);
      if (typeof countdown === 'number' && countdown > 0) {
        ctx.fillStyle = selected.accent;
        ctx.fillText('Highlighted entry will execute automatically in ' + Math.ceil(countdown) + 's.', pad, footerY + fontSize * 1.5);
      }
      ctx.restore();
    }

    function showGrub(container, cfg) {
      clearActive();
      var config = cfg || {};
      var onSelect = typeof config.onSelect === 'function' ? config.onSelect : function () {};
      var currentIdx = OS_ORDER.indexOf(config.currentOsId || 'ubuntu');
      if (currentIdx < 0) currentIdx = 0;

      if (!hasDom() || !container) {
        return {
          selectedOsId: OS_ORDER[currentIdx],
          destroy: function () {},
          select: function (id) {
            var chosen = getProfile(id || OS_ORDER[currentIdx]);
            onSelect(chosen.id, chosen);
          }
        };
      }

      var remaining = typeof config.countdown === 'number' ? config.countdown : defaultCountdown;
      var timerId = null;
      var closed = false;

      container.innerHTML = '';
      var rootEl = document.createElement('div');
      rootEl.className = 'v10-grub-screen';
      rootEl.tabIndex = 0;
      rootEl.style.cssText = 'background:#080A0F;color:#D6DCE6;font-family:monospace;padding:20px;height:100%;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between;outline:none;user-select:none;';

      var header = document.createElement('div');
      header.style.cssText = 'text-align:center;font-size:15px;letter-spacing:1px;margin-bottom:12px;';
      header.textContent = 'GNU GRUB  version 2.12  [' + (config.workstationId || 'WS-LAB') + ']';

      var menu = document.createElement('div');
      menu.style.cssText = 'border:1px solid #6E7A8E;padding:10px;flex:1;overflow:auto;';

      var rows = getProfiles().map(function (profile, idx) {
        var row = document.createElement('div');
        row.setAttribute('data-os-id', profile.id);
        row.style.cssText = 'padding:8px 12px;margin-bottom:4px;cursor:pointer;font-size:13px;';
        row.addEventListener('click', function () { currentIdx = idx; confirmSelection(); });
        row.addEventListener('mouseenter', function () { currentIdx = idx; updateHighlight(); });
        menu.appendChild(row);
        return row;
      });

      var footer = document.createElement('div');
      footer.style.cssText = 'margin-top:12px;font-size:12px;color:#8F9BB0;line-height:1.6;';

      function updateHighlight() {
        var selected = OS_PROFILES[OS_ORDER[currentIdx]];
        rows.forEach(function (row, idx) {
          var p = OS_PROFILES[OS_ORDER[idx]];
          var isSel = idx === currentIdx;
          row.style.background = isSel ? p.accent : 'transparent';
          row.style.color = isSel ? '#080A0F' : '#C8D0DC';
          row.textContent = (isSel ? '* ' : '  ') + p.grubLabel;
        });
        footer.textContent = 'Use ArrowUp/ArrowDown to select, Enter to boot ' + selected.shortName + '.' + (remaining > 0 ? '  Auto-boot in ' + remaining + 's.' : '');
      }

      function stopTimer() {
        if (timerId !== null) {
          clearInterval(timerId);
          timerId = null;
        }
        remaining = 0;
      }

      function destroy() {
        if (closed) return;
        closed = true;
        stopTimer();
        if (typeof window !== 'undefined' && window.removeEventListener) {
          window.removeEventListener('keydown', onKeyDown);
        }
        if (rootEl.parentNode) rootEl.parentNode.removeChild(rootEl);
      }

      function confirmSelection() {
        var chosen = OS_PROFILES[OS_ORDER[currentIdx]];
        destroy();
        onSelect(chosen.id, chosen);
      }

      function onKeyDown(ev) {
        if (closed) return;
        if (ev.key === 'ArrowUp' || ev.key === 'ArrowDown') {
          ev.preventDefault();
          stopTimer();
          var delta = ev.key === 'ArrowUp' ? -1 : 1;
          currentIdx = (currentIdx + delta + OS_ORDER.length) % OS_ORDER.length;
          updateHighlight();
        } else if (ev.key === 'Enter') {
          ev.preventDefault();
          confirmSelection();
        }
      }

      rootEl.appendChild(header);
      rootEl.appendChild(menu);
      rootEl.appendChild(footer);
      container.appendChild(rootEl);
      updateHighlight();

      if (typeof window !== 'undefined' && window.addEventListener) {
        window.addEventListener('keydown', onKeyDown);
      }
      if (remaining > 0) {
        timerId = setInterval(function () {
          remaining -= 1;
          if (remaining <= 0) confirmSelection();
          else updateHighlight();
        }, 1000);
      }

      activeCleanup = destroy;
      return { destroy: destroy, confirm: confirmSelection };
    }

    function runBootSequence(container, osId, cfg) {
      clearActive();
      var config = cfg || {};
      var profile = getProfile(osId);
      var onComplete = typeof config.onComplete === 'function' ? config.onComplete : function () {};
      var stepMs = config.fast ? 55 : 140;

      if (!hasDom() || !container) {
        onComplete(profile.id, profile);
        return { destroy: function () {}, profile: profile };
      }

      container.innerHTML = '';
      var logEl = document.createElement('pre');
      logEl.className = 'v10-boot-log';
      logEl.style.cssText = 'margin:0;padding:16px;height:100%;box-sizing:border-box;background:#05070A;color:#C9D1D9;font:12px/1.55 monospace;overflow:auto;white-space:pre-wrap;';
      logEl.textContent = 'Booting ' + profile.name + ' (' + profile.kernel + ') on ' + (config.workstationId || 'WS-LAB') + '...\n\n';
      container.appendChild(logEl);

      var idx = 0;
      var timerId = setInterval(function () {
        if (idx < profile.bootLines.length) {
          logEl.textContent += profile.bootLines[idx] + '\n';
          logEl.scrollTop = logEl.scrollHeight;
          idx += 1;
        } else {
          clearInterval(timerId);
          timerId = null;
          setTimeout(function () { onComplete(profile.id, profile); }, config.fast ? 90 : 250);
        }
      }, stepMs);

      function destroy() {
        if (timerId !== null) {
          clearInterval(timerId);
          timerId = null;
        }
      }

      activeCleanup = destroy;
      return { destroy: destroy, profile: profile };
    }

    return {
      getProfiles: getProfiles,
      getProfile: getProfile,
      showGrub: showGrub,
      runBootSequence: runBootSequence,
      renderGrubCanvas: renderGrubCanvas
    };
  }

  return { OS_PROFILES: OS_PROFILES, createGrubBootSwitcher: createGrubBootSwitcher };
});
