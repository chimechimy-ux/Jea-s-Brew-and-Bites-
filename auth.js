(function () {
  const form = document.getElementById("authForm");
  if (!form) return;

  const config = window.SUPABASE_CONFIG;
  const status = document.getElementById("authStatus");
  const signInMode = document.getElementById("signInMode");
  const signUpMode = document.getElementById("signUpMode");
  const nameField = document.getElementById("authNameField");
  const nameInput = document.getElementById("authName");
  const passwordInput = document.getElementById("authPassword");
  const submitButton = document.getElementById("authSubmit");
  const authCard = document.querySelector(".auth-card");
  const brandEyebrow = document.querySelector(".auth-card > .eyebrow");
  const authTitle = document.getElementById("authTitle");
  const authIntro = document.getElementById("authIntro");
  const authModes = document.querySelector(".auth-modes");
  const sessionPanel = document.getElementById("authSession");
  const sessionName = document.getElementById("sessionName");
  const signOutButton = document.getElementById("authSignOut");
  let mode = "sign-in";
  let supabaseClient;
  let redirectingToOrder = false;

  function disableControls() {
    form.querySelectorAll("input, button").forEach(function (element) { element.disabled = true; });
    signInMode.disabled = true;
    signUpMode.disabled = true;
  }

  function showStatus(message, isError) {
    status.textContent = message;
    status.dataset.state = isError ? "error" : "success";
    status.hidden = false;
  }

  function setMode(nextMode) {
    mode = nextMode;
    const signingUp = mode === "sign-up";
    signInMode.setAttribute("aria-pressed", String(!signingUp));
    signUpMode.setAttribute("aria-pressed", String(signingUp));
    nameField.hidden = !signingUp;
    nameInput.required = signingUp;
    passwordInput.autocomplete = signingUp ? "new-password" : "current-password";
    authTitle.textContent = signingUp ? "Create your account" : "Welcome back";
    authIntro.textContent = signingUp
      ? "Create a customer account with your email and a password."
      : "Sign in to your account, or create a customer account to get started.";
    submitButton.textContent = signingUp ? "Create account" : "Sign in";
    status.hidden = true;
  }

  function renderSession(user) {
    const signedIn = Boolean(user);
    form.hidden = signedIn;
    authModes.hidden = signedIn;
    brandEyebrow.hidden = signedIn;
    authTitle.hidden = signedIn;
    authIntro.hidden = signedIn;
    sessionPanel.hidden = !signedIn;
    authCard.setAttribute("aria-labelledby", signedIn ? "sessionTitle" : "authTitle");
    if (!signedIn) return;

    const metadataName = user.user_metadata && typeof user.user_metadata.name === "string"
      ? user.user_metadata.name.trim()
      : "";
    sessionName.textContent = metadataName || user.email || "there";
    status.hidden = true;
  }

  function getOrderReturnPage() {
    const returnTo = new URLSearchParams(window.location.search).get("returnTo");
    return returnTo === "index.html" || returnTo === "menu.html" ? returnTo : null;
  }

  function returnToOrderPage() {
    if (redirectingToOrder) return;
    const returnTo = getOrderReturnPage();
    if (returnTo !== "index.html" && returnTo !== "menu.html") return;
    redirectingToOrder = true;
    window.location.assign(returnTo + "?openCart=1");
  }

  signInMode.addEventListener("click", function () { setMode("sign-in"); });
  signUpMode.addEventListener("click", function () { setMode("sign-up"); });

  if (!config || !config.url || !config.publishableKey ||
      config.url.indexOf("YOUR_") === 0 || config.publishableKey.indexOf("YOUR_") === 0) {
    showStatus("Authentication is not configured yet. Add your Supabase project URL and publishable/anon key to auth-config.js.", true);
    disableControls();
    return;
  }

  if (!window.supabase || typeof window.supabase.createClient !== "function") {
    showStatus("The authentication service could not be loaded. Check your internet connection and reload the page.", true);
    disableControls();
    return;
  }

  try {
    supabaseClient = window.supabase.createClient(config.url, config.publishableKey);
  } catch (error) {
    showStatus("The Supabase configuration is invalid: " + error.message, true);
    disableControls();
    return;
  }

  supabaseClient.auth.getSession().then(function (result) {
    if (result.error) {
      showStatus("Could not check your sign-in status: " + result.error.message, true);
      return;
    }
    renderSession(result.data.session && result.data.session.user);
    if (result.data.session) returnToOrderPage();
  }).catch(function (error) {
    showStatus("Could not check your sign-in status: " + error.message, true);
  });

  supabaseClient.auth.onAuthStateChange(function (_event, session) {
    renderSession(session && session.user);
    if (session) returnToOrderPage();
  });

  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    status.hidden = true;
    submitButton.disabled = true;

    const email = document.getElementById("authEmail").value.trim();
    const password = passwordInput.value;
    try {
      let result;
      if (mode === "sign-up") {
        result = await supabaseClient.auth.signUp({
          email: email,
          password: password,
          options: {
            data: { name: nameInput.value.trim() },
            emailRedirectTo: (function () {
              const redirectUrl = new URL(window.location.pathname, window.location.origin);
              const returnTo = getOrderReturnPage();
              if (returnTo) redirectUrl.searchParams.set("returnTo", returnTo);
              return redirectUrl.toString();
            }())
          }
        });
        if (result.error) throw result.error;
        if (result.data.session) {
          renderSession(result.data.session.user);
          returnToOrderPage();
        } else {
          showStatus("Account created. Check your email for a confirmation link before signing in.", false);
        }
      } else {
        result = await supabaseClient.auth.signInWithPassword({ email: email, password: password });
        if (result.error) throw result.error;
        renderSession(result.data.user);
        returnToOrderPage();
      }
    } catch (error) {
      showStatus(error.message || "Authentication failed. Please try again.", true);
    } finally {
      submitButton.disabled = false;
    }
  });

  signOutButton.addEventListener("click", async function () {
    signOutButton.disabled = true;
    try {
      const result = await supabaseClient.auth.signOut();
      if (result.error) throw result.error;
      showStatus("You have signed out.", false);
    } catch (error) {
      showStatus("Could not sign out: " + error.message, true);
    } finally {
      signOutButton.disabled = false;
    }
  });
}());
// ---------- helpers ----------
function getUsers() {
  return JSON.parse(localStorage.getItem("users") || "[]");
}
function saveUsers(users) {
  localStorage.setItem("users", JSON.stringify(users));
}

// ---------- default admin (created once) ----------
(function seedAdmin() {
  const users = getUsers();
  if (!users.some(u => u.role === "admin")) {
    users.push({ name: "Admin", email: "admin@jeas.com", password: "admin123", role: "admin" });
    saveUsers(users);
  }
})();

// ---------- logout ----------
function logout() {
  localStorage.removeItem("loggedInUser");
  window.location.href = "login.html";
}

// ---------- register ----------
const registerForm = document.getElementById("registerForm");
if (registerForm) {
  registerForm.addEventListener("submit", function (e) {
    e.preventDefault();
    const name = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim().toLowerCase();
    const password = document.getElementById("password").value;
    const message = document.getElementById("message");

    const users = getUsers();
    if (users.some(u => u.email === email)) {
      message.textContent = "That email is already registered.";
      return;
    }
    users.push({ name, email, password, role: "customer" });
    saveUsers(users);
    alert("Account created! You can now log in.");
    window.location.href = "login.html";
  });
}

// ---------- login ----------
const loginForm = document.getElementById("loginForm");
if (loginForm) {
  loginForm.addEventListener("submit", function (e) {
    e.preventDefault();
    const email = document.getElementById("email").value.trim().toLowerCase();
    const password = document.getElementById("password").value;
    const message = document.getElementById("message");

    const user = getUsers().find(u => u.email === email && u.password === password);
    if (!user) {
      alert("Wrong email or password.");
      return;
    }
    localStorage.setItem("loggedInUser", JSON.stringify(user));
    window.location.href = user.role === "admin" ? "admin.html" : "customer.html";
  });
}
