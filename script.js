(() => {
  const articles = window.legalArticles || [];
  if (location.pathname === '/artigos') {
    const legacySlug = new URLSearchParams(location.search).get('slug');
    if (legacySlug && articles.some(article => article.slug === legacySlug)) {
      location.replace(`/artigos/${encodeURIComponent(legacySlug)}`);
      return;
    }
  }
  let accountSession = null;
  let isAdminAuthenticated = false;
  const year = document.querySelector('#year');
  if (year) year.textContent = String(new Date().getFullYear());

  const topButton = document.createElement('button');
  topButton.type = 'button';
  topButton.className = 'back-to-top';
  topButton.setAttribute('aria-label', 'Voltar ao topo da página');
  topButton.setAttribute('title', 'Voltar ao topo');
  topButton.innerHTML = '<span aria-hidden="true">↑</span>';
  topButton.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  document.body.append(topButton);

  const updateTopButton = () => {
    topButton.classList.toggle('is-visible', window.scrollY > 360);
  };
  window.addEventListener('scroll', updateTopButton, { passive: true });
  updateTopButton();

  const assistant = document.createElement('aside');
  assistant.className = 'site-assistant';
  assistant.setAttribute('aria-label', 'Assistente virtual da Yan Renat Advocacia');
  assistant.innerHTML = `
    <button class="assistant-toggle" type="button" aria-expanded="false" aria-controls="assistant-panel" aria-label="Abrir chat de atendimento">
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M5.5 4.5h13a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-4.5 3v-3h-1.5a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2Z"></path>
        <path d="M8 10h.01M12 10h.01M16 10h.01"></path>
      </svg>
      <span>Assistente virtual</span>
    </button>
    <section class="assistant-panel" id="assistant-panel" aria-labelledby="assistant-title" hidden>
      <header class="assistant-header">
        <div>
          <span class="assistant-status"><i></i> Assistente virtual</span>
          <h2 id="assistant-title">Como podemos ajudar?</h2>
        </div>
        <button class="assistant-close" type="button" aria-label="Fechar chat">×</button>
      </header>
      <div class="assistant-messages" id="assistant-messages" role="log" aria-live="polite">
        <div class="assistant-message assistant-message--bot">
          <p>Olá! Posso ajudar com informações sobre áreas de atuação, atendimento e contato.</p>
        </div>
      </div>
      <div class="assistant-suggestions" aria-label="Perguntas sugeridas">
        <button type="button" data-question="Quais áreas vocês atendem?">Áreas de atuação</button>
        <button type="button" data-question="Como agendar uma consulta?">Agendar consulta</button>
        <button type="button" data-question="Qual é o endereço do escritório?">Endereço</button>
      </div>
      <form class="assistant-form" id="assistant-form">
        <label class="sr-only" for="assistant-input">Digite sua pergunta</label>
        <input id="assistant-input" type="text" maxlength="240" autocomplete="off"
          placeholder="Digite sua pergunta…">
        <button type="submit" aria-label="Enviar pergunta">
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="m21 3-8.1 18-2.2-7.7L3 10.9 21 3Z"></path>
          </svg>
        </button>
      </form>
      <p class="assistant-disclaimer">Respostas informativas. O atendimento jurídico exige análise individual.</p>
    </section>`;
  document.body.append(assistant);

  const assistantToggle = assistant.querySelector('.assistant-toggle');
  const assistantPanel = assistant.querySelector('.assistant-panel');
  const assistantClose = assistant.querySelector('.assistant-close');
  const assistantForm = assistant.querySelector('#assistant-form');
  const assistantInput = assistant.querySelector('#assistant-input');
  const assistantMessages = assistant.querySelector('#assistant-messages');

  function setAssistantOpen(open) {
    assistantPanel.hidden = !open;
    assistantToggle.setAttribute('aria-expanded', String(open));
    assistantToggle.setAttribute('aria-label', open ? 'Fechar chat de atendimento' : 'Abrir chat de atendimento');
    assistant.classList.toggle('is-open', open);
    if (open) {
      window.requestAnimationFrame(() => assistantInput.focus());
    }
  }

  assistantToggle.addEventListener('click', () => {
    setAssistantOpen(assistantPanel.hidden);
  });
  assistantClose.addEventListener('click', () => setAssistantOpen(false));

  function addAssistantMessage(text, sender) {
    const message = document.createElement('div');
    message.className = `assistant-message assistant-message--${sender}`;
    const paragraph = document.createElement('p');
    paragraph.textContent = text;
    message.append(paragraph);
    assistantMessages.append(message);
    assistantMessages.scrollTop = assistantMessages.scrollHeight;
  }

  function findAssistantAnswer(question) {
    const normalized = question
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

    if (/trabalh|demiss|rescis|empresa|clt|empreg/.test(normalized)) {
      return 'Atendemos questões de Direito do Trabalho para trabalhadores e empresas, incluindo rescisões, acordos e relações de trabalho. Para uma orientação adequada, fale conosco pelo WhatsApp ou envie seu contato.';
    }
    if (/previd|aposent|inss|pensao|beneficio|auxilio/.test(normalized)) {
      return 'Na área previdenciária, podemos orientar sobre aposentadorias, pensões, auxílios, revisão de benefícios e processos junto ao INSS. O procedimento pode variar conforme o histórico contributivo.';
    }
    if (/migr|visto|cidadania|residencia|imigr|estrangeir/.test(normalized)) {
      return 'Na área migratória, oferecemos orientação sobre vistos, residência, cidadania, imigração e direitos de estrangeiros no Brasil.';
    }
    if (/area|atuac|especialidad|servic/.test(normalized)) {
      return 'O escritório atua nas áreas de Direito do Trabalho, Direito Previdenciário e Direito Migratório.';
    }
    if (/agend|consulta|atend|conversa|falar|contato|whatsapp/.test(normalized)) {
      return 'Você pode solicitar um atendimento pelo WhatsApp (71 99144-8479), pelo e-mail yanrenatadv@gmail.com ou pela seção “Fale conosco” do site.';
    }
    if (/endereco|local|onde fica|morada|escritorio/.test(normalized)) {
      return 'O escritório fica na Rua Luís Eduardo Magalhães, 33 — Residencial Três Flores, casa 16, Itapuã, Salvador — BA, 41630-700.';
    }
    if (/horario|hora|aberto|funciona/.test(normalized)) {
      return 'O horário de atendimento pode ser combinado diretamente com a equipe pelo WhatsApp ou e-mail.';
    }
    if (/valor|preco|honorario|quanto custa|custo/.test(normalized)) {
      return 'Os honorários dependem da natureza e da complexidade de cada caso. Você pode solicitar uma avaliação pelo WhatsApp ou pelos canais de contato.';
    }
    if (/oi|ola|bom dia|boa tarde|boa noite|obrigad|valeu/.test(normalized)) {
      return 'Estou à disposição. Você pode perguntar sobre áreas de atuação, atendimento, contato ou endereço do escritório.';
    }
    return 'Posso orientar sobre Direito do Trabalho, Previdenciário e Migratório, bem como horários, contato e agendamento. Para sua situação específica, prefira falar diretamente com a equipe pelo WhatsApp ou e-mail.';
  }

  function submitAssistantQuestion(question) {
    const cleanQuestion = question.trim();
    if (!cleanQuestion) return;
    addAssistantMessage(cleanQuestion, 'user');
    assistantInput.value = '';
    window.setTimeout(() => {
      addAssistantMessage(findAssistantAnswer(cleanQuestion), 'bot');
    }, 350);
  }

  assistantForm.addEventListener('submit', event => {
    event.preventDefault();
    submitAssistantQuestion(assistantInput.value);
  });

  assistant.querySelectorAll('[data-question]').forEach(button => {
    button.addEventListener('click', () => {
      submitAssistantQuestion(button.dataset.question || '');
    });
  });

  const list = document.querySelector('#article-list');
  if (list) {
    list.innerHTML = articles.map((article, index) => `
      <a class="article-card ${index === 0 ? 'featured' : ''}" href="/artigos/${encodeURIComponent(article.slug)}">
        <div class="article-meta"><span class="category">${article.category}</span><span>·</span><time>${article.date}</time></div>
        <h3>${article.title}</h3><p>${article.summary}</p>
        <span class="article-read">Ler artigo <span aria-hidden="true">↗</span></span>
      </a>`).join('');
  }

  async function parseApiResponse(response) {
    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      throw new Error(
        `A API retornou uma resposta inesperada (HTTP ${response.status}). Verifique se o servidor está disponível.`
      );
    }

    let payload;
    try {
      payload = await response.json();
    } catch {
      throw new Error('A API retornou uma resposta JSON inválida.');
    }

    if (!response.ok) {
      throw new Error(payload.error || 'Não foi possível concluir a solicitação.');
    }
    return payload;
  }

  function commentTokenKey(commentId) {
    return `yan-renat-comment-token:${commentId}`;
  }

  function readCommentToken(commentId) {
    try {
      return localStorage.getItem(commentTokenKey(commentId)) || '';
    } catch (error) {
      console.error('Não foi possível acessar o armazenamento local:', error);
      return '';
    }
  }

  function renderComments(slug, comments, listElement, formStatus, loadStatus) {
    listElement.replaceChildren();
    if (comments.length === 0) {
      loadStatus.textContent = 'Ainda não há comentários neste artigo.';
      return;
    }

    loadStatus.textContent = '';
    comments.forEach(comment => {
      const card = document.createElement('article');
      card.className = 'comment-card';

      const header = document.createElement('header');
      const name = document.createElement('strong');
      name.textContent = comment.nome;
      const date = document.createElement('time');
      const publishedAt = new Date(comment.data);
      date.textContent = Number.isNaN(publishedAt.getTime())
        ? ''
        : publishedAt.toLocaleString('pt-BR');
      if (!Number.isNaN(publishedAt.getTime())) {
        date.dateTime = publishedAt.toISOString();
      }
      header.append(name, date);

      const text = document.createElement('p');
      text.textContent = comment.texto;
      card.append(header, text);

      const authorToken = readCommentToken(comment._id);
      if (authorToken || comment.isOwner || isAdminAuthenticated) {
        const removeButton = document.createElement('button');
        removeButton.className = 'comment-delete';
        removeButton.type = 'button';
        removeButton.textContent = isAdminAuthenticated ? 'Excluir comentário' : 'Remover meu comentário';
        removeButton.addEventListener('click', async () => {
          const confirmation = isAdminAuthenticated
            ? 'Deseja excluir este comentário permanentemente?'
            : 'Deseja remover este comentário?';
          if (!window.confirm(confirmation)) return;
          removeButton.disabled = true;
          try {
            const headers = isAdminAuthenticated || !authorToken
              ? {}
              : { 'x-autor-token': authorToken };
            const response = await fetch(`/api/comentarios/${encodeURIComponent(comment._id)}`, {
              method: 'DELETE',
              headers
            });
            await parseApiResponse(response);
            localStorage.removeItem(commentTokenKey(comment._id));
            formStatus.textContent = 'Comentário removido.';
            await loadComments(slug, listElement, loadStatus);
          } catch (error) {
            formStatus.textContent = error.message || 'Não foi possível remover o comentário.';
          } finally {
            removeButton.disabled = false;
          }
        });
        card.append(removeButton);
      }

      listElement.append(card);
    });
  }

  async function loadComments(slug, listElement, loadStatus) {
    loadStatus.textContent = 'Carregando comentários…';
    try {
      const response = await fetch(`/api/comentarios/${encodeURIComponent(slug)}?limit=100`);
      const payload = await parseApiResponse(response);
      renderComments(slug, payload.comments, listElement, document.querySelector('#comment-form-status'), loadStatus);
    } catch (error) {
      loadStatus.textContent = error.message || 'Não foi possível carregar os comentários.';
    }
  }

  const mount = document.querySelector('#article-content');
  if (mount) {
    const pathMatch = location.pathname.match(/^\/artigos\/([^/]+)\/?$/);
    const slug = pathMatch
      ? decodeURIComponent(pathMatch[1])
      : new URLSearchParams(location.search).get('slug');
    const article = articles.find(item => item.slug === slug);
    if (article) {
      document.title = `${article.title} | Yan Renat Advocacia`;
      let canonical = document.querySelector('link[rel="canonical"]');
      if (!canonical) {
        canonical = document.createElement('link');
        canonical.rel = 'canonical';
        document.head.append(canonical);
      }
      canonical.href = `${window.location.origin}/artigos/${encodeURIComponent(article.slug)}`;
      if (location.pathname !== `/artigos/${article.slug}`) {
        window.history.replaceState(null, '', `/artigos/${encodeURIComponent(article.slug)}`);
      }
      mount.innerHTML = `
        <section class="article-hero">
          <div class="article-hero-inner">
            <a class="back-link" href="/artigos">← Voltar aos artigos</a>
            <p class="article-kicker">${article.category}</p>
            <h1>${article.title}</h1>
            <p class="article-byline">Publicado em ${article.date} · Atualizado em ${article.updated} · Yan Renat</p>
          </div>
        </section>
        <article class="article-body">
          ${article.paragraphs.map(paragraph => `<p>${paragraph}</p>`).join('')}
          <aside class="article-sources" aria-labelledby="article-sources-heading">
            <h2 id="article-sources-heading">Fontes e leituras complementares</h2>
            <ul>${article.sources.map(source => `<li><a href="${source.url}" target="_blank" rel="noopener noreferrer">${source.title}</a></li>`).join('')}</ul>
          </aside>
          <aside class="article-notice">Conteúdo informativo. A legislação e os entendimentos podem mudar; a orientação adequada depende da análise individual de cada situação.</aside>
        </article>
        <section class="comments-section" aria-labelledby="comments-heading">
          <div class="comments-header">
            <h2 id="comments-heading">Comentários</h2>
            <p>Comente como visitante informando seu nome ou acesse sua conta pelo ícone de usuário no topo para comentar com seu nome cadastrado. Os comentários são públicos; não inclua dados pessoais ou informações confidenciais.</p>
          </div>
          <form id="comment-form" class="comment-form">
            <div id="visitor-name-field">
              <label for="comment-name">Seu nome</label>
              <input id="comment-name" name="nome" type="text" maxlength="100" autocomplete="name" required>
            </div>
            <p id="account-commenting-as" class="commenting-as" hidden></p>
            <label for="comment-text">Comentário</label>
            <textarea id="comment-text" name="texto" rows="5" maxlength="2000" required></textarea>
            <button class="button button-dark" type="submit">Publicar comentário</button>
            <p id="comment-form-status" class="comment-status" role="status" aria-live="polite"></p>
          </form>
          <div id="comments-list" class="comments-list" aria-live="polite"></div>
          <p id="comments-load-status" class="comment-status" role="status" aria-live="polite"></p>
        </section>`;

      const form = document.querySelector('#comment-form');
      const formStatus = document.querySelector('#comment-form-status');
      const listElement = document.querySelector('#comments-list');
      const loadStatus = document.querySelector('#comments-load-status');
      const visitorNameField = document.querySelector('#visitor-name-field');
      const nameInput = document.querySelector('#comment-name');
      const accountCommentingAs = document.querySelector('#account-commenting-as');

      function updateAccountControls() {
        isAdminAuthenticated = accountSession?.role === 'admin';
        const signedIn = Boolean(accountSession);
        visitorNameField.hidden = signedIn;
        nameInput.required = !signedIn;
        nameInput.value = signedIn ? accountSession.name : '';
        accountCommentingAs.hidden = !signedIn;
        accountCommentingAs.textContent = signedIn
          ? `Você está comentando como ${accountSession.name}.`
          : '';
      }

      async function refreshAccountSession() {
        let sessionError = '';
        try {
          const response = await fetch('/api/auth/session');
          const payload = await parseApiResponse(response);
          accountSession = payload.authenticated ? payload.account : null;
        } catch (error) {
          accountSession = null;
          sessionError = error.message || 'Não foi possível verificar a sessão.';
        } finally {
          updateAccountControls();
          if (sessionError) formStatus.textContent = sessionError;
          await loadComments(article.slug, listElement, loadStatus);
        }
      }

      refreshAccountSession();
      form.addEventListener('submit', async event => {
        event.preventDefault();
        const submitButton = form.querySelector('button[type="submit"]');
        const formData = new FormData(form);
        submitButton.disabled = true;
        formStatus.textContent = 'Enviando comentário…';
        try {
          const response = await fetch(`/api/comentarios/${encodeURIComponent(article.slug)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              nome: formData.get('nome'),
              texto: formData.get('texto')
            })
          });
          const payload = await parseApiResponse(response);
          let tokenSaved = !payload.autorToken;
          if (payload.autorToken) {
            try {
              localStorage.setItem(commentTokenKey(payload.comment._id), payload.autorToken);
              tokenSaved = true;
            } catch (error) {
              console.error('Não foi possível guardar o token de remoção:', error);
            }
          }
          form.reset();
          if (accountSession) nameInput.value = accountSession.name;
          formStatus.textContent = tokenSaved
            ? 'Comentário publicado.'
            : 'Comentário publicado, mas este navegador não conseguiu guardar o token para removê-lo.';
          await loadComments(article.slug, listElement, loadStatus);
        } catch (error) {
          formStatus.textContent = error.message || 'Não foi possível publicar o comentário.';
        } finally {
          submitButton.disabled = false;
        }
      });
    } else {
      mount.innerHTML = `<section class="article-missing"><p class="eyebrow">Yan Renat Advocacia</p><h1>Artigo não encontrado</h1><p>Este endereço não corresponde a um artigo disponível. Volte à página inicial para consultar as publicações.</p><a href="/artigos">Ver artigos jurídicos →</a></section>`;
    }
  }
})();
