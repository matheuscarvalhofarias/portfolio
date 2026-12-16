(() => {
  if (window.__mfAiMounted) return;
  window.__mfAiMounted = true;

  const HINT_DISMISSED_KEY = 'mf:ai-hint-dismissed';
  const SUGGESTIONS = [
    'Qual foi sua experiência na HEX360?',
    'Quero ver reportagens sobre seus projetos',
    'Quais tecnologias e ferramentas você domina?',
    'Você está disponível para vagas agora?'
  ];

  const INSTANT_ANSWERS = new Map([
    [
      'qual foi sua experiencia na hex360',
      'Na HEX360 (jan/2025 a set/2026), atuei como Desenvolvedor Front-End. Desenvolvi o Skyfield (agronegócio) e o SmartEye, plataforma de monitoramento por câmeras adotada pela Polícia Militar de São Paulo, junto com a equipe de desenvolvimento, e fiz manutenção do Skynet, produto principal da HEX360, prototipando novas telas para o front-end, trabalhando com Vue 3, TypeScript, MapLibre, Deck.gl e Figma.'
    ],
    [
      'quero ver reportagens sobre seus projetos',
      'O sistema SmartEye / Muralha Paulista que ajudei a desenvolver para a Polícia Militar de São Paulo (PMSP) saiu no G1, Agência SP, Comunitas, Pauta São Paulo, MepeNews e YouTube — são mais de 10 mil câmeras, 98% das cidades paulistas e 19.300+ prisões (incluindo GP de F1, Neo Química Arena, Vila Belmiro, Allianz Parque e Metrô). Reuni todas as matérias e vídeos aqui: /#muralha-paulista'
    ],
    [
      'quais tecnologias e ferramentas voce domina',
      'No front-end trabalho com Vue 3, TypeScript, JavaScript, HTML, CSS, MapLibre e Deck.gl. Também sou especialista em WordPress, WooCommerce, PHP (plugins customizados), SEO técnico e performance web, além de Figma e Design Systems.'
    ],
    [
      'voce esta disponivel para vagas agora',
      'Sim! Estou disponível para novas oportunidades presenciais ou híbridas em Brasília (DF) e também remotas. Pode falar comigo direto pelo https://web.whatsapp.com/send?phone=5561996488260 , pelo e-mail matheusffarias.98@gmail.com ou no linkedin.com/in/matheusfariasdecarvalho.'
    ]
  ]);

  function normalizeQuestion(text) {
    return text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[?!.,;:]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function ensureStyles() {
    if (document.querySelector('link[href="/ai-assistant.css"]')) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = '/ai-assistant.css';
    document.head.appendChild(link);
  }

  function appendFormattedText(container, text, onInternalNavigate) {
    const tokenRegex = /\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/#[^\s)]+)\)|(matheusffarias\.98@gmail\.com|https?:\/\/[^\s)]+|\/#muralha-paulista|linkedin\.com\/in\/matheusfariasdecarvalho|github\.com\/matheuscarvalhofarias)/gi;
    let last = 0;
    let match;
    while ((match = tokenRegex.exec(text)) !== null) {
      if (match.index > last) {
        container.appendChild(document.createTextNode(text.slice(last, match.index)));
      }
      const mdLabel = match[1];
      const mdUrl = match[2];
      const raw = mdUrl || match[3];
      const a = document.createElement('a');
      if (raw.startsWith('/#')) {
        a.href = raw;
        a.textContent = mdLabel || 'Ver reportagens do Muralha Paulista ↓';
        a.addEventListener('click', (event) => {
          const targetId = raw.slice(2);
          const targetEl = document.getElementById(targetId);
          if (targetEl) {
            event.preventDefault();
            if (onInternalNavigate) onInternalNavigate();
            targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
          } else {
            try { sessionStorage.setItem('portfolio:return-home', JSON.stringify({ at: Date.now() })); } catch {}
          }
        });
      } else if (raw.includes('@') && !mdUrl) {
        a.href = `mailto:${raw}`;
        a.textContent = raw;
      } else if (/whatsapp\.com|wa\.me/i.test(raw)) {
        a.href = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.textContent = 'WhatsApp Web ↗';
      } else {
        a.href = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.textContent = mdLabel || raw;
      }
      container.appendChild(a);
      last = match.index + match[0].length;
    }
    if (last < text.length) {
      container.appendChild(document.createTextNode(text.slice(last)));
    }
  }

  function mount() {
    if (document.querySelector('.mf-ai-dock')) return;
    ensureStyles();

    const dock = document.createElement('aside');
    dock.className = 'mf-ai-dock';
    dock.setAttribute('aria-label', 'Assistente de IA sobre mim');

    dock.innerHTML = `
      <div class="mf-ai-popover" role="dialog" aria-label="Tire dúvidas sobre mim">
        <div class="mf-ai-pop-head">
          <div class="mf-ai-pop-title">
            <span class="mf-ai-pop-dot" aria-hidden="true"></span>
            <span>Pergunte à minha IA</span>
            <span class="mf-ai-pop-sub">· sobre mim</span>
          </div>
          <div class="mf-ai-pop-actions">
            <button type="button" class="mf-ai-clear" hidden>Limpar</button>
            <button type="button" class="mf-ai-close" aria-label="Minimizar">×</button>
          </div>
        </div>
        <div class="mf-ai-body" aria-live="polite"></div>
      </div>
      <div class="mf-ai-hint" hidden aria-hidden="true">
        <span class="mf-ai-hint-inner">pergunte sobre mim!</span>
      </div>
      <form class="mf-ai-bar" novalidate>
        <span class="mf-ai-icon" aria-hidden="true">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
            <path d="M12 2.5L14.4 9.1L21 11.5L14.4 13.9L12 20.5L9.6 13.9L3 11.5L9.6 9.1L12 2.5Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
            <path d="M19 3.5V6.5M17.5 5H20.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
          </svg>
        </span>
        <input
          type="text"
          class="mf-ai-input"
          placeholder="Pergunte algo sobre mim..."
          aria-label="Pergunte algo sobre mim"
          maxlength="500"
          autocomplete="off"
        />
        <button type="button" class="mf-ai-toggle" hidden aria-label="Abrir ou fechar respostas" aria-expanded="false">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M6 15L12 9L18 15" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </button>
        <button type="submit" class="mf-ai-send" aria-label="Enviar pergunta">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M12 19V5M12 5L6 11M12 5L18 11" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </button>
      </form>
    `;

    document.body.appendChild(dock);

    const form = dock.querySelector('.mf-ai-bar');
    const input = dock.querySelector('.mf-ai-input');
    const sendBtn = dock.querySelector('.mf-ai-send');
    const toggleBtn = dock.querySelector('.mf-ai-toggle');
    const closeBtn = dock.querySelector('.mf-ai-close');
    const clearBtn = dock.querySelector('.mf-ai-clear');
    const bodyEl = dock.querySelector('.mf-ai-body');
    const hintEl = dock.querySelector('.mf-ai-hint');

    let history = [];
    let askedSuggestions = new Set();
    let busy = false;
    let hintTimer = null;

    function dismissHint() {
      clearTimeout(hintTimer);
      hintEl.hidden = true;
      try { sessionStorage.setItem(HINT_DISMISSED_KEY, '1'); } catch {}
    }

    try {
      if (!sessionStorage.getItem(HINT_DISMISSED_KEY)) {
        hintTimer = setTimeout(() => {
          if (!dock.hasAttribute('data-open') && history.length === 0) {
            hintEl.hidden = false;
          }
        }, 1600);
      }
    } catch {}

    function setOpen(open) {
      dock.toggleAttribute('data-open', open);
      toggleBtn.setAttribute('aria-expanded', String(open));
      if (open) dismissHint();
    }

    function renderEmptyState() {
      bodyEl.innerHTML = '';
      const wrap = document.createElement('div');
      wrap.className = 'mf-ai-empty';

      const intro = document.createElement('p');
      intro.textContent = 'Tire dúvidas rápidas sobre minhas experiências, projetos, stack, formação ou disponibilidade.';
      wrap.appendChild(intro);

      const chips = document.createElement('div');
      chips.className = 'mf-ai-chips';
      for (const text of SUGGESTIONS) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'mf-ai-chip';
        btn.textContent = text;
        btn.addEventListener('click', () => ask(text));
        chips.appendChild(btn);
      }
      wrap.appendChild(chips);
      bodyEl.appendChild(wrap);
      clearBtn.hidden = true;
      toggleBtn.hidden = true;
    }

    function appendMessage(kind, text) {
      const el = document.createElement('div');
      el.className = `mf-ai-msg mf-ai-msg-${kind}`;
      if (kind === 'model') {
        appendFormattedText(el, text, () => setOpen(false));
      } else {
        el.textContent = text;
      }
      bodyEl.appendChild(el);
      bodyEl.scrollTop = bodyEl.scrollHeight;
      return el;
    }

    function showTyping() {
      const el = document.createElement('div');
      el.className = 'mf-ai-msg mf-ai-msg-model mf-ai-typing';
      el.setAttribute('aria-label', 'Pensando...');
      el.innerHTML = '<span></span><span></span><span></span>';
      bodyEl.appendChild(el);
      bodyEl.scrollTop = bodyEl.scrollHeight;
      return el;
    }

    function clearFollowups() {
      bodyEl.querySelectorAll('.mf-ai-followups').forEach((el) => el.remove());
    }

    function renderFollowupSuggestions() {
      clearFollowups();
      const remaining = SUGGESTIONS.filter((text) => !askedSuggestions.has(normalizeQuestion(text)));
      if (remaining.length === 0) return;

      const wrap = document.createElement('div');
      wrap.className = 'mf-ai-followups';

      const chips = document.createElement('div');
      chips.className = 'mf-ai-chips';
      for (const text of remaining) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'mf-ai-chip';
        btn.textContent = text;
        btn.addEventListener('click', () => ask(text));
        chips.appendChild(btn);
      }

      wrap.appendChild(chips);
      bodyEl.appendChild(wrap);
      bodyEl.scrollTop = bodyEl.scrollHeight;
    }

    async function ask(rawQuestion) {
      const question = rawQuestion.trim();
      if (!question || busy) return;

      if (history.length === 0) {
        bodyEl.innerHTML = '';
      } else {
        clearFollowups();
      }

      const normalized = normalizeQuestion(question);
      askedSuggestions.add(normalized);

      setOpen(true);
      clearBtn.hidden = false;
      toggleBtn.hidden = false;
      input.value = '';

      appendMessage('user', question);

      const instant = INSTANT_ANSWERS.get(normalized);
      if (instant) {
        busy = true;
        sendBtn.disabled = true;
        const typingEl = showTyping();
        setTimeout(() => {
          typingEl.remove();
          appendMessage('model', instant);
          history.push({ role: 'user', text: question }, { role: 'model', text: instant });
          if (history.length > 6) history = history.slice(-6);
          renderFollowupSuggestions();
          busy = false;
          sendBtn.disabled = false;
          input.focus();
        }, 180);
        return;
      }

      const typingEl = showTyping();

      busy = true;
      sendBtn.disabled = true;

      try {
        const res = await fetch('/api/ask', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ question, history })
        });
        const data = await res.json().catch(() => ({}));
        typingEl.remove();

        if (!res.ok) {
          appendMessage('error', data.error || 'Não consegui responder agora. Tente novamente.');
        } else {
          const answer = data.answer || 'Só consigo responder dúvidas sobre mim — como minhas experiências, projetos, habilidades, formação ou contato.';
          appendMessage('model', answer);
          history.push({ role: 'user', text: question }, { role: 'model', text: answer });
          if (history.length > 6) history = history.slice(-6);
        }
        renderFollowupSuggestions();
      } catch {
        typingEl.remove();
        appendMessage('error', 'Sem conexão com o servidor do portfólio. Tente novamente.');
        renderFollowupSuggestions();
      } finally {
        busy = false;
        sendBtn.disabled = false;
        input.focus();
      }
    }

    renderEmptyState();

    input.addEventListener('focus', () => {
      setOpen(true);
    });

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      ask(input.value);
    });

    toggleBtn.addEventListener('click', () => {
      setOpen(!dock.hasAttribute('data-open'));
    });

    closeBtn.addEventListener('click', () => {
      setOpen(false);
    });

    clearBtn.addEventListener('click', () => {
      history = [];
      askedSuggestions.clear();
      renderEmptyState();
      input.focus();
    });

    document.addEventListener('mousedown', (event) => {
      if (dock.hasAttribute('data-open') && !dock.contains(event.target)) {
        setOpen(false);
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && dock.hasAttribute('data-open')) {
        setOpen(false);
        input.blur();
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount);
  } else {
    mount();
  }
})();
