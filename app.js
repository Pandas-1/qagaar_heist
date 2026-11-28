(function () {
  'use strict';

  var PUBLIC_BOOTSTRAP_KEY = 'qagaar-heist-public-v1';
  var STORAGE_KEY = 'qagaar_heist_progress_v2';

  var data = window.HUNT_DATA;
  var jwt = window.QagaarJWT;

  if (!data || !jwt) {
    document.getElementById('clue-text').textContent =
      'Hunt data failed to load. Make sure jwt-codec.js and hunt-data.js are present.';
    return;
  }

  var boot = jwt.openToken(data.initialToken, PUBLIC_BOOTSTRAP_KEY, -1);
  if (!boot.ok) {
    document.getElementById('clue-text').textContent =
      'Could not initialize hunt configuration.';
    return;
  }

  var meta = boot.data;
  var totalStages = data.stageTokens.length;

  var els = {
    title: document.getElementById('hunt-title'),
    subtitle: document.getElementById('hunt-subtitle'),
    badge: document.getElementById('stage-badge'),
    progressFill: document.getElementById('progress-fill'),
    clueCard: document.getElementById('clue-card'),
    clueLabel: document.getElementById('clue-label'),
    clueText: document.getElementById('clue-text'),
    clueMedia: document.getElementById('clue-media'),
    clueImage: document.getElementById('clue-image'),
    form: document.getElementById('unlock-form'),
    input: document.getElementById('passphrase-input'),
    errorMsg: document.getElementById('error-msg'),
    victoryCard: document.getElementById('victory-card'),
    victoryTitle: document.getElementById('victory-title'),
    victoryText: document.getElementById('victory-text'),
    victoryMedia: document.getElementById('victory-media'),
    victoryImage: document.getElementById('victory-image'),
    historySection: document.getElementById('history-section'),
    historyToggle: document.getElementById('history-toggle'),
    historyCount: document.getElementById('history-count'),
    historyList: document.getElementById('history-list'),
    resetBtn: document.getElementById('reset-btn')
  };

  function makeClue(text, image, imageAlt) {
    return {
      text: text || '',
      image: image || null,
      imageAlt: imageAlt || 'Clue image'
    };
  }

  function defaultState() {
    return {
      totalStages: totalStages,
      currentStage: 0,
      clues: [makeClue(meta.initialHint, meta.initialImage, meta.initialImageAlt)],
      completed: false,
      victory: null
    };
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      var parsed = JSON.parse(raw);
      if (
        !parsed ||
        parsed.totalStages !== totalStages ||
        typeof parsed.currentStage !== 'number' ||
        !Array.isArray(parsed.clues) ||
        parsed.clues.length === 0
      ) {
        return defaultState();
      }
      return parsed;
    } catch (e) {
      return defaultState();
    }
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      // Ignore storage errors in private browsing modes.
    }
  }

  var state = loadState();
  var resetTimer = null;

  function showError(message) {
    els.errorMsg.textContent = message;
    els.errorMsg.hidden = false;
    els.clueCard.classList.remove('shake');
    void els.clueCard.offsetWidth;
    els.clueCard.classList.add('shake');
  }

  function clearError() {
    els.errorMsg.hidden = true;
    els.errorMsg.textContent = '';
  }

  function renderMedia(figureEl, imgEl, src, alt) {
    if (src) {
      imgEl.src = src;
      imgEl.alt = alt || 'Clue image';
      figureEl.hidden = false;
    } else {
      imgEl.removeAttribute('src');
      figureEl.hidden = true;
    }
  }

  function render() {
    document.title = meta.title + ' — Treasure Hunt';
    els.title.textContent = meta.title;
    els.subtitle.textContent = meta.subtitle || '';

    var solvedCount = state.completed ? totalStages : state.currentStage;
    var pct = totalStages > 0 ? Math.round((solvedCount / totalStages) * 100) : 0;
    els.progressFill.style.width = pct + '%';

    if (state.completed && state.victory) {
      els.badge.textContent = 'Completed • ' + totalStages + ' / ' + totalStages;
      els.clueCard.hidden = true;
      els.victoryCard.hidden = false;
      els.victoryTitle.textContent = state.victory.title;
      els.victoryText.textContent = state.victory.message;
      renderMedia(els.victoryMedia, els.victoryImage, state.victory.image, state.victory.imageAlt);
    } else {
      var activeClue = state.clues[state.currentStage];
      els.badge.textContent = 'Clue ' + (state.currentStage + 1) + ' of ' + totalStages;
      els.clueCard.hidden = false;
      els.victoryCard.hidden = true;
      els.clueLabel.textContent = 'Clue #' + (state.currentStage + 1);
      els.clueText.textContent = activeClue.text || '';
      els.clueText.hidden = !activeClue.text;
      renderMedia(els.clueMedia, els.clueImage, activeClue.image, activeClue.imageAlt);
    }

    var previousClues = state.completed ? state.clues : state.clues.slice(0, -1);
    if (previousClues.length > 0) {
      els.historySection.hidden = false;
      els.historyCount.textContent = String(previousClues.length);
      els.historyList.innerHTML = '';
      previousClues.forEach(function (clue) {
        var li = document.createElement('li');
        if (clue.text) {
          var span = document.createElement('span');
          span.textContent = clue.text;
          li.appendChild(span);
        }
        if (clue.image) {
          var img = document.createElement('img');
          img.className = 'history-image';
          img.src = clue.image;
          img.alt = clue.imageAlt || 'Clue image';
          li.appendChild(img);
        }
        els.historyList.appendChild(li);
      });
    } else {
      els.historySection.hidden = true;
    }
  }

  els.form.addEventListener('submit', function (event) {
    event.preventDefault();
    clearError();

    var rawInput = els.input.value;
    var normalized = jwt.normalizePassword(rawInput, meta.caseSensitivePasswords);
    if (!normalized) {
      showError('Please enter a passphrase.');
      els.input.focus();
      return;
    }

    var token = data.stageTokens[state.currentStage];
    var result = jwt.openToken(token, normalized, state.currentStage);

    if (!result.ok) {
      showError('Incorrect passphrase. Double-check the clue and try again.');
      els.input.focus();
      els.input.select();
      return;
    }

    els.input.value = '';
    if (result.data.type === 'victory') {
      state.completed = true;
      state.victory = {
        title: result.data.title,
        message: result.data.message,
        image: result.data.image || null,
        imageAlt: result.data.imageAlt || 'Victory image'
      };
    } else {
      state.currentStage += 1;
      state.clues.push(makeClue(result.data.hint, result.data.image, result.data.imageAlt));
    }

    saveState(state);
    render();
    if (!state.completed) {
      els.input.focus();
    }
  });

  els.input.addEventListener('input', clearError);

  els.historyToggle.addEventListener('click', function () {
    var expanded = els.historyToggle.getAttribute('aria-expanded') === 'true';
    els.historyToggle.setAttribute('aria-expanded', String(!expanded));
    els.historyList.hidden = expanded;
  });

  els.resetBtn.addEventListener('click', function () {
    if (!els.resetBtn.classList.contains('confirming')) {
      els.resetBtn.classList.add('confirming');
      els.resetBtn.textContent = 'Tap again to confirm reset';
      clearTimeout(resetTimer);
      resetTimer = setTimeout(function () {
        els.resetBtn.classList.remove('confirming');
        els.resetBtn.textContent = 'Reset Progress';
      }, 4000);
      return;
    }

    clearTimeout(resetTimer);
    els.resetBtn.classList.remove('confirming');
    els.resetBtn.textContent = 'Reset Progress';
    state = defaultState();
    saveState(state);
    clearError();
    els.input.value = '';
    render();
  });

  render();
})();
