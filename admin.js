(() => {
  const articles = window.legalArticles || [];
  const status = document.querySelector('#admin-status');
  const accessRequired = document.querySelector('#admin-access-required');
  const dashboard = document.querySelector('#admin-dashboard');
  const accountName = document.querySelector('#admin-account-name');
  const articlesContainer = document.querySelector('#admin-articles');
  const logoutButton = document.querySelector('#admin-logout');

  async function parseApiResponse(response) {
    const payload = await response.json();
    if (!response.ok) {
      throw new Error(payload.error || 'Não foi possível concluir a solicitação.');
    }
    return payload;
  }

  function createArticlePanel(article) {
    const section = document.createElement('section');
    section.className = 'admin-article';

    const header = document.createElement('header');
    const title = document.createElement('h2');
    title.textContent = article.title;
    const summary = document.createElement('p');
    summary.className = 'comment-status';
    summary.textContent = 'Carregando comentários…';
    header.append(title, summary);

    const commentsList = document.createElement('div');
    commentsList.className = 'comments-list';
    section.append(header, commentsList);
    return { section, summary, commentsList };
  }

  function createCommentCard(comment, article, panel) {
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

    const removeButton = document.createElement('button');
    removeButton.className = 'comment-delete';
    removeButton.type = 'button';
    removeButton.textContent = 'Excluir comentário';
    removeButton.addEventListener('click', async () => {
      if (!window.confirm('Deseja excluir este comentário permanentemente?')) return;
      removeButton.disabled = true;
      try {
        const response = await fetch(`/api/comentarios/${encodeURIComponent(comment._id)}`, {
          method: 'DELETE'
        });
        await parseApiResponse(response);
        await loadArticleComments(article, panel);
      } catch (error) {
        panel.summary.textContent = error.message || 'Não foi possível excluir o comentário.';
      } finally {
        removeButton.disabled = false;
      }
    });
    card.append(removeButton);
    return card;
  }

  async function loadArticleComments(article, panel) {
    panel.summary.textContent = 'Carregando comentários…';
    panel.commentsList.replaceChildren();
    try {
      const comments = [];
      let page = 1;
      let pages = 1;
      while (page <= pages) {
        const response = await fetch(
          `/api/comentarios/${encodeURIComponent(article.slug)}?limit=100&page=${page}`
        );
        const payload = await parseApiResponse(response);
        comments.push(...payload.comments);
        pages = payload.paginacao.pages;
        page += 1;
      }

      panel.summary.textContent = `${comments.length} comentário(s)`;
      if (comments.length === 0) {
        const emptyMessage = document.createElement('p');
        emptyMessage.className = 'admin-empty';
        emptyMessage.textContent = 'Nenhum comentário neste artigo.';
        panel.commentsList.append(emptyMessage);
        return;
      }

      comments.forEach(comment => {
        panel.commentsList.append(createCommentCard(comment, article, panel));
      });
    } catch (error) {
      panel.summary.textContent = error.message || 'Não foi possível carregar os comentários.';
    }
  }

  async function showAdminDashboard(account) {
    status.hidden = true;
    accessRequired.hidden = true;
    dashboard.hidden = false;
    accountName.textContent = `Administrador: ${account.name}`;

    if (articles.length === 0) {
      status.hidden = false;
      status.textContent = 'Não há artigos disponíveis para moderar.';
      return;
    }

    const panels = articles.map(article => {
      const panel = createArticlePanel(article);
      articlesContainer.append(panel.section);
      return loadArticleComments(article, panel);
    });
    await Promise.all(panels);
  }

  async function checkAdminSession() {
    try {
      const response = await fetch('/api/auth/session');
      const payload = await parseApiResponse(response);
      if (!payload.authenticated) {
        status.textContent = 'Entre na sua conta administrativa para acessar este painel.';
        accessRequired.hidden = false;
        return;
      }
      if (payload.account.role !== 'admin') {
        status.textContent = 'Esta conta não tem permissão para acessar o painel administrativo.';
        return;
      }
      await showAdminDashboard(payload.account);
    } catch (error) {
      status.textContent = error.message || 'Não foi possível verificar o acesso administrativo.';
      accessRequired.hidden = false;
    }
  }

  logoutButton.addEventListener('click', async () => {
    logoutButton.disabled = true;
    try {
      const response = await fetch('/api/auth/logout', { method: 'POST' });
      await parseApiResponse(response);
      window.location.replace('/inicio');
    } catch (error) {
      status.hidden = false;
      status.textContent = error.message || 'Não foi possível sair da conta.';
    } finally {
      logoutButton.disabled = false;
    }
  });

  checkAdminSession();
})();
