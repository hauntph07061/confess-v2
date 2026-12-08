(function () {
  const startField = document.getElementById('anger-start');
  const endField = document.getElementById('anger-end');
  const error = document.getElementById('form-error');
  const units = ['days', 'hours', 'minutes', 'seconds'].map(id => document.getElementById(id));
  const defaultStart = '2026-12-03T21:43';
  let tick;

  const sharedParams = new URLSearchParams(window.location.hash.slice(1));
  const hasSharedTime = sharedParams.has('start') || sharedParams.has('end');
  [startField, endField].forEach(field => {
    const key = field === startField ? 'start' : 'end';
    const sharedValue = sharedParams.get(key);
    const saved = localStorage.getItem(`gian-nhau-${field.id}`);
    field.value = hasSharedTime
      ? (sharedValue || '')
      : (saved || (field === startField ? defaultStart : ''));
    const saveField = () => {
      if (field.value) localStorage.setItem(`gian-nhau-${field.id}`, field.value);
      else localStorage.removeItem(`gian-nhau-${field.id}`);
      updateShareLink();
      if (field === startField) updateStartDate();
      updateTimer();
    };
    field.addEventListener('input', saveField);
    field.addEventListener('change', saveField);
    field.addEventListener('blur', saveField);
  });

  function updateShareLink() {
    const params = new URLSearchParams();
    if (startField.value) params.set('start', startField.value);
    if (endField.value) params.set('end', endField.value);
    const nextUrl = new URL(window.location.href);
    nextUrl.hash = params.toString();
    try {
      window.history.replaceState(null, '', nextUrl.href);
    } catch (_) {
      window.location.hash = params.toString();
    }
    const preview = document.getElementById('share-url-preview');
    if (preview) preview.value = window.location.href;
  }

  function showBlank() {
    units.forEach(unit => { unit.textContent = '—'; });
    document.getElementById('total-seconds').textContent = '—';
  }
  function updateStartDate() {
    const stamp = document.getElementById('date-stamp');
    const display = document.getElementById('start-date-value');
    const date = startField.value ? new Date(startField.value) : null;
    if (!date || Number.isNaN(date.getTime())) {
      stamp.textContent = '尚未选择开始日期';
      display.textContent = '点击日历图标选择时间';
      return;
    }
    stamp.textContent = new Intl.DateTimeFormat('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
    display.textContent = new Intl.DateTimeFormat('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' }).format(date);
  }
  function updateTimer() {
    clearInterval(tick);
    error.textContent = '';
    const start = startField.value ? new Date(startField.value).getTime() : null;
    const end = endField.value ? new Date(endField.value).getTime() : null;
    if (!start) { showBlank(); return; }
    if (start > Date.now()) {
      showBlank();
      error.textContent = '开始时间不能晚于当前时间。';
      return;
    }
    if (end && end < start) {
      showBlank();
      error.textContent = '结束时间不能早于开始时间。';
      return;
    }
    const render = () => {
      const total = Math.max(0, Math.floor(((end ?? Date.now()) - start) / 1000));
      document.getElementById('total-seconds').textContent = total.toLocaleString('zh-CN');
      units[0].textContent = String(Math.floor(total / 86400)).padStart(2, '0');
      units[1].textContent = String(Math.floor(total / 3600) % 24).padStart(2, '0');
      units[2].textContent = String(Math.floor(total / 60) % 60).padStart(2, '0');
      units[3].textContent = String(total % 60).padStart(2, '0');
    };
    render();
    if (!end) tick = setInterval(render, 1000);
  }

  document.getElementById('reset-button').addEventListener('click', () => {
    startField.value = defaultStart;
    endField.value = '';
    localStorage.setItem(`gian-nhau-${startField.id}`, defaultStart);
    localStorage.removeItem(`gian-nhau-${endField.id}`);
    updateShareLink();
    updateStartDate();
    updateTimer();
  });

  document.querySelectorAll('.copy-link-button').forEach(button => {
    button.addEventListener('click', async () => {
      const originalLabel = button.dataset.label || button.textContent;
      button.dataset.label = originalLabel;
      updateShareLink();
      const shareUrl = window.location.href;
      try {
        await navigator.clipboard.writeText(shareUrl);
        button.textContent = '已复制链接 ✓';
        setTimeout(() => { button.textContent = originalLabel; }, 1800);
      } catch (_) {
        let fallback = button.parentElement.querySelector('.share-url-fallback');
        if (!fallback) {
          fallback = document.createElement('input');
          fallback.className = 'share-url-fallback';
          fallback.type = 'text';
          fallback.readOnly = true;
          fallback.setAttribute('aria-label', '分享链接，长按即可复制');
          button.insertAdjacentElement('afterend', fallback);
        }
        fallback.value = shareUrl;
        fallback.hidden = false;
        fallback.focus();
        fallback.select();
        button.textContent = '链接显示在下方 ↓';
      }
    });
  });

  const backdrop = document.getElementById('settings-backdrop');
  const closeSettings = () => { backdrop.hidden = true; };
  document.getElementById('open-settings').addEventListener('click', () => {
    backdrop.hidden = false;
    startField.focus();
  });
  document.getElementById('close-settings').addEventListener('click', closeSettings);
  backdrop.addEventListener('click', event => { if (event.target === backdrop) closeSettings(); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && !backdrop.hidden) closeSettings(); });
  updateShareLink();
  updateStartDate();
  updateTimer();

  const musicButton = document.getElementById('music-toggle');
  const audio = document.getElementById('background-music');
  const musicLabel = document.getElementById('music-label');
  function setMusicState(playing) {
    musicButton.setAttribute('aria-pressed', String(playing));
    musicButton.setAttribute('aria-label', playing ? '关闭音乐' : '开启音乐');
    musicLabel.textContent = playing ? '关闭音乐' : '开启音乐';
    musicButton.classList.toggle('is-playing', playing);
  }
  audio.addEventListener('play', () => setMusicState(true));
  audio.addEventListener('pause', () => setMusicState(false));
  audio.play().catch(() => setMusicState(false));
  musicButton.addEventListener('click', () => {
    if (audio.paused) audio.play().catch(() => setMusicState(false));
    else audio.pause();
  });
})();
