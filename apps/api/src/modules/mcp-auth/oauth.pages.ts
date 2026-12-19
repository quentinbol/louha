/** Minimal sign-in pages for the MCP OAuth flow (shown in the user's browser by Claude/ChatGPT). */

const escapeHtml = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string,
  );

/** `formTarget`: where the form may lead. Chrome applies form-action to the redirect that follows
 *  the submission too, so the client app's callback origin must be allowed, not only this server. */
const layout = (body: string, formTarget?: string) =>
  new Response(
    `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Louha — connexion MCP</title>
<style>
  body { font-family: system-ui, sans-serif; max-width: 380px; margin: 12vh auto; padding: 0 20px; color: #1a1a1a; }
  h1 { font-size: 1.3rem; } p { color: #555; line-height: 1.45; }
  input, button { width: 100%; box-sizing: border-box; padding: 10px 12px; font-size: 1rem; margin-top: 10px; border-radius: 8px; }
  input { border: 1px solid #ccc; } button { border: 0; background: #1a1a1a; color: #fff; cursor: pointer; }
  .error { color: #b00020; }
</style>
</head>
<body>${body}</body>
</html>`,
    {
      headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "no-store",
        "x-frame-options": "DENY",
        "content-security-policy": `default-src 'none'; style-src 'unsafe-inline'; form-action 'self'${formTarget ? ` ${formTarget}` : ""}`,
      },
    },
  );

export const emailPage = (
  pendingId: string,
  clientName: string,
  redirectOrigin: string,
  error?: string,
) =>
  layout(
    `<h1>Connexion à Louha</h1>
<p><strong>${escapeHtml(clientName)}</strong> demande l'accès aux données Louha (lecture seule).</p>
<p>Entrez votre email : vous recevrez un code de connexion.</p>
${error ? `<p class="error">${escapeHtml(error)}</p>` : ""}
<form method="post" action="/oauth/authorize">
  <input type="hidden" name="pending" value="${escapeHtml(pendingId)}">
  <input type="hidden" name="step" value="email">
  <input type="email" name="email" required autofocus autocomplete="email" placeholder="vous@exemple.fr">
  <button type="submit">Recevoir un code</button>
</form>`,
    redirectOrigin,
  );

export const codePage = (
  pendingId: string,
  email: string,
  redirectOrigin: string,
  error?: string,
) =>
  layout(
    `<h1>Code de connexion</h1>
<p>Si <strong>${escapeHtml(email)}</strong> est autorisé, un code à 6 chiffres vient d'y être envoyé. Il est valable 10 minutes.</p>
${error ? `<p class="error">${escapeHtml(error)}</p>` : ""}
<form method="post" action="/oauth/authorize">
  <input type="hidden" name="pending" value="${escapeHtml(pendingId)}">
  <input type="hidden" name="step" value="code">
  <input name="code" required autofocus inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="one-time-code" placeholder="123456">
  <button type="submit">Se connecter</button>
</form>`,
    redirectOrigin,
  );

export const errorPage = (message: string, status = 400) => {
  const response = layout(
    `<h1>Connexion impossible</h1><p class="error">${escapeHtml(message)}</p>`,
  );
  return new Response(response.body, { status, headers: response.headers });
};
