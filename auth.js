/**
 * GARRA ON LINE — Conta / Login (Supabase Auth).
 * Módulo isolado: não altera app.js nem o workspace operacional.
 */
(() => {
  const statusEl = document.getElementById("garra-auth-status");
  const configEl = document.getElementById("garra-auth-config");
  const form = document.getElementById("garra-auth-form");
  const emailInput = document.getElementById("garra-auth-email");
  const passwordInput = document.getElementById("garra-auth-password");
  const loginBtn = document.getElementById("garra-btn-login");
  const signupBtn = document.getElementById("garra-btn-cadastro");
  const googleBtn = document.getElementById("garra-btn-google");
  const logoutBtn = document.getElementById("garra-btn-logout");

  let client = null;
  let session = null;
  let busy = false;

  function setStatus(message, tone = "info") {
    if (!statusEl) return;
    statusEl.textContent = message;
    statusEl.dataset.tone = tone;
  }

  function readMeta(name) {
    return document.querySelector(`meta[name="${name}"]`)?.content?.trim() || "";
  }

  function readConfig() {
    return {
      url: (window.GARRA_SUPABASE_URL || readMeta("garra-supabase-url") || "").trim(),
      anonKey: (window.GARRA_SUPABASE_ANON_KEY || readMeta("garra-supabase-anon-key") || "").trim()
    };
  }

  function updateControls() {
    const loggedIn = Boolean(session?.user);
    window.GARRA_AUTH_SESSION = session || null;
    document.dispatchEvent(new CustomEvent("garra:auth-state", { detail: { session } }));
    window.GARRA_AUTH_SESSION_INFO = { session };
    if (logoutBtn) logoutBtn.hidden = !loggedIn;
    for (const el of [form, signupBtn, googleBtn]) {
      if (el) el.classList.toggle("garra-auth-hidden", loggedIn);
    }
  }

  function renderSession(source = "session") {
    const user = session?.user;
    if (user?.email) {
      setStatus(`Operador autenticado: ${user.email}`, "ok");
    } else if (!client) {
      setStatus("Supabase Auth não configurado nesta página.", "warn");
    } else {
      setStatus("Sessão não iniciada. Entre com e-mail, senha ou Google.", "info");
    }
    updateControls();
    if (source === "initial" && configEl) {
      configEl.hidden = Boolean(client);
    }
  }

  function validate() {
    if (!emailInput?.checkValidity()) {
      emailInput?.reportValidity();
      return false;
    }
    if (!passwordInput?.checkValidity()) {
      passwordInput?.reportValidity();
      return false;
    }
    return true;
  }

  function setBusy(value) {
    busy = value;
    if (loginBtn) loginBtn.disabled = value;
    if (signupBtn) signupBtn.disabled = value;
    if (googleBtn) googleBtn.disabled = value;
    if (logoutBtn) logoutBtn.disabled = value;
  }

  async function waitForSupabase(timeoutMs = 4000) {
    const started = Date.now();
    while (!window.supabase?.createClient && Date.now() - started < timeoutMs) {
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    return Boolean(window.supabase?.createClient);
  }

  async function initialize() {
    const config = readConfig();
    if (!config.url || !config.anonKey) {
      renderSession("initial");
      return;
    }
    const supabaseReady = await waitForSupabase();
    if (!supabaseReady) {
      setStatus("Não foi possível carregar o Supabase Auth. Verifique a conexão.", "err");
      return;
    }
    client = window.supabase.createClient(config.url, config.anonKey);
    window.GARRA_SUPABASE_CLIENT = client;
    try {
      const result = await client.auth.getSession();
      session = result?.data?.session || null;
      updateControls();
      client.auth.onAuthStateChange((_event, nextSession) => {
        session = nextSession || null;
        renderSession("state");
      });
    } catch (error) {
      setStatus("Não foi possível verificar a sessão atual.", "err");
    }
    renderSession("initial");
  }

  loginBtn?.closest("form")?.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!client || busy) return;
    if (!validate()) return;
    setBusy(true);
    setStatus("Autenticando...", "info");
    try {
      const result = await client.auth.signInWithPassword({
        email: emailInput.value.trim(),
        password: passwordInput.value
      });
      if (result?.error) throw result.error;
      session = result?.data?.session || null;
      renderSession("state");
    } catch (error) {
      setStatus(error?.message || "Credenciais inválidas.", "err");
    } finally {
      setBusy(false);
    }
  });

  signupBtn?.addEventListener("click", async () => {
    if (!client || busy) return;
    if (!validate()) return;
    setBusy(true);
    setStatus("Criando conta...", "info");
    try {
      const result = await client.auth.signUp({
        email: emailInput.value.trim(),
        password: passwordInput.value
      });
      if (result?.error) throw result.error;
      session = result?.data?.session || null;
      setStatus(result?.data?.session
        ? "Conta criada e sessão iniciada."
        : "Conta criada. Confirme o e-mail para entrar.",
        "ok");
      renderSession("state");
    } catch (error) {
      setStatus(error?.message || "Não foi possível criar a conta.", "err");
    } finally {
      setBusy(false);
    }
  });

  googleBtn?.addEventListener("click", async () => {
    if (!client || busy) return;
    setBusy(true);
    setStatus("Abrindo login seguro do Google...", "info");
    try {
      const result = await client.auth.signInWithOAuth({ provider: "google" });
      if (result?.error) throw result.error;
    } catch (error) {
      setStatus(error?.message || "Não foi possível abrir o login do Google.", "err");
      setBusy(false);
    }
  });

  logoutBtn?.addEventListener("click", async () => {
    if (!client || busy) return;
    setBusy(true);
    try {
      const result = await client.auth.signOut();
      if (result?.error) throw result.error;
      session = null;
      renderSession("state");
    } catch (error) {
      setStatus(error?.message || "Não foi possível sair.", "err");
    } finally {
      setBusy(false);
    }
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialize, { once: true });
  } else {
    initialize();
  }
})();
