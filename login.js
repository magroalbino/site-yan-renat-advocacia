(() => {
  const authApi = '/api/auth';
  const loginForm = document.querySelector('#login-form');
  const registerForm = document.querySelector('#register-form');
  const loginModeButton = document.querySelector('#show-login');
  const registerModeButton = document.querySelector('#show-register');
  const status = document.querySelector('#account-status');
  const sessionPanel = document.querySelector('#account-session');
  const sessionInfo = document.querySelector('#account-session-info');
  const adminPanel = document.querySelector('#admin-account-panel');
  const logoutButton = document.querySelector('#account-logout');

  function showMode(mode) {
    const showLogin = mode === 'login';
    loginForm.hidden = !showLogin;
    registerForm.hidden = showLogin;
    loginModeButton.setAttribute('aria-pressed', String(showLogin));
    registerModeButton.setAttribute('aria-pressed', String(!showLogin));
    status.textContent = '';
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

  function showSession(account) {
    loginForm.hidden = true;
    registerForm.hidden = true;
    sessionPanel.hidden = false;
    adminPanel.hidden = account.role !== 'admin';
    loginModeButton.hidden = true;
    registerModeButton.hidden = true;
    sessionInfo.textContent = `Você está conectado como ${account.name}.`;
    status.textContent = '';
  }

  async function submitAccountForm(form, path, values) {
    const submitButton = form.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    status.textContent = path.endsWith('register') ? 'Criando sua conta…' : 'Verificando seus dados…';

    try {
      const response = await fetch(`${authApi}/${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values)
      });
      const payload = await parseApiResponse(response);
      showSession(payload.account);
    } catch (error) {
      status.textContent = error.message || 'Não foi possível concluir a solicitação.';
    } finally {
      submitButton.disabled = false;
    }
  }

  loginModeButton.addEventListener('click', () => showMode('login'));
  registerModeButton.addEventListener('click', () => showMode('register'));

  loginForm.addEventListener('submit', event => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(loginForm));
    submitAccountForm(loginForm, 'login', values);
  });

  registerForm.addEventListener('submit', event => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(registerForm));
    submitAccountForm(registerForm, 'register', values);
  });

  logoutButton.addEventListener('click', async () => {
    logoutButton.disabled = true;
    try {
      const response = await fetch(`${authApi}/logout`, { method: 'POST' });
      await parseApiResponse(response);
      sessionPanel.hidden = true;
      loginModeButton.hidden = false;
      registerModeButton.hidden = false;
      showMode('login');
      status.textContent = 'Você saiu da sua conta.';
    } catch (error) {
      status.textContent = error.message || 'Não foi possível sair da conta.';
    } finally {
      logoutButton.disabled = false;
    }
  });

  async function checkSession() {
    try {
      const response = await fetch(`${authApi}/session`);
      const payload = await parseApiResponse(response);
      if (payload.authenticated && payload.account) {
        showSession(payload.account);
      }
    } catch (error) {
      status.textContent = error.message || 'Não foi possível verificar sua sessão.';
    }
  }

  checkSession();
})();
