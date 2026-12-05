declare const Netlify: { env: { get(name: string): string | undefined } };

const COOKIE_NAME = "birthday_access";
const SESSION_SECONDS = 60 * 60 * 24 * 14; // 14 days
const encoder = new TextEncoder();

function responseHeaders(extra: Record<string, string> = {}) {
  return {
    "content-type": "text/html; charset=utf-8",
    "cache-control": "no-store, no-cache, must-revalidate",
    "pragma": "no-cache",
    "x-content-type-options": "nosniff",
    "referrer-policy": "no-referrer",
    ...extra,
  };
}

function loginPage(message = "", setupMissing = false) {
  const safeMessage = message;
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#fff3ef"><meta name="robots" content="noindex,nofollow,noarchive"><title>A little gift for you</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Dancing+Script:wght@600;700&family=Lato:wght@400;700;900&family=Playfair+Display:wght@600;700&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;min-height:100svh;display:grid;place-items:center;padding:24px;background:radial-gradient(ellipse at 20% 15%,#fff 0,transparent 35%),linear-gradient(145deg,#fff7f1,#ffe5e4 55%,#fff2ed);font-family:Lato,Arial,sans-serif;color:#552632;overflow:hidden}.card{width:min(100%,390px);padding:34px 25px 30px;text-align:center;border:1px solid rgba(255,255,255,.9);border-radius:30px;background:rgba(255,250,246,.78);box-shadow:0 24px 60px rgba(124,32,61,.15),inset 0 1px #fff;position:relative}.card:before,.card:after{content:'✿';position:absolute;color:#d8788f;opacity:.5;font-size:34px}.card:before{left:15px;top:10px}.card:after{right:15px;bottom:5px}.heart{font-size:38px;color:#c64b69;margin-bottom:8px}.script{font:700 34px 'Dancing Script',cursive;color:#7c203d;margin:0 0 6px}.title{font:700 25px 'Playfair Display',Georgia,serif;color:#7c203d;margin:0}.sub{margin:10px 0 22px;color:#865d66;font-size:14px;line-height:1.6}.field{width:100%;height:54px;border:1px solid #edc6cc;border-radius:15px;background:#fffaf7;padding:0 16px;color:#552632;font-size:16px;outline:none;text-align:center}.field:focus{border-color:#a72e53;box-shadow:0 0 0 3px rgba(167,46,83,.1)}.button{width:100%;height:54px;margin-top:13px;border:0;border-radius:999px;background:linear-gradient(135deg,#ce5874,#912044);color:#fff;font-weight:900;font-size:15px;box-shadow:0 10px 22px rgba(135,34,66,.22);cursor:pointer}.error{min-height:20px;margin:13px 0 0;color:#a21e43;font-size:13px}.note{font:600 20px 'Dancing Script',cursive;color:#a26976;margin:18px 0 0}.petal{position:fixed;width:18px;height:26px;border-radius:90% 8% 90% 8%;background:#e9869c;opacity:.17;transform:rotate(35deg)}.p1{top:10%;left:8%}.p2{top:23%;right:9%;transform:rotate(90deg)}.p3{bottom:12%;left:14%;transform:rotate(120deg)}
</style></head><body><i class="petal p1"></i><i class="petal p2"></i><i class="petal p3"></i>
<main class="card"><div class="heart">♡</div><p class="script">a little gift for you</p><h1 class="title">A birthday surprise</h1><p class="sub">This little corner was made just for you.<br>Enter your secret word to open it.</p>
<form method="post" action="/_birthday-login"><input class="field" type="password" name="password" placeholder="Your secret word" autocomplete="current-password" required minlength="1" maxlength="128" aria-label="Password"><button class="button" type="submit">Open my gift&nbsp; ♡</button></form>
<p class="error" role="alert">${safeMessage}</p>${setupMissing ? '<p class="sub">The owner still needs to finish the site protection setup.</p>' : ''}<p class="note">made with love</p></main></body></html>`;
}

async function digestHex(value: string) {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function constantTimeEqual(left: string, right: string) {
  const [a, b] = await Promise.all([digestHex(left), digestHex(right)]);
  let difference = 0;
  for (let i = 0; i < a.length; i += 1) difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return difference === 0;
}

async function signExpiry(expiry: string, secret: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(`birthday-gift:v1:${expiry}`));
  return Array.from(new Uint8Array(signature), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function readCookie(request: Request) {
  const cookieHeader = request.headers.get("cookie") || "";
  for (const part of cookieHeader.split(";")) {
    const [name, ...valueParts] = part.trim().split("=");
    if (name === COOKIE_NAME) return valueParts.join("=");
  }
  return "";
}

async function hasValidSession(request: Request, secret: string) {
  const value = readCookie(request);
  const match = value.match(/^(\d{10})\.([a-f0-9]{64})$/);
  if (!match) return false;
  const expiry = match[1];
  if (Number(expiry) <= Math.floor(Date.now() / 1000)) return false;
  const expected = await signExpiry(expiry, secret);
  return constantTimeEqual(match[2], expected);
}

function redirectWithCookie(location: string, cookie: string) {
  return new Response(null, {
    status: 303,
    headers: {
      location,
      "set-cookie": cookie,
      "cache-control": "no-store",
    },
  });
}

export default async (request: Request) => {
  const url = new URL(request.url);
  const password = Netlify.env.get("BIRTHDAY_PASSWORD") || "";
  const secret = Netlify.env.get("BIRTHDAY_SECRET") || "";

  if (url.pathname === "/_birthday-logout" && request.method === "POST") {
    return redirectWithCookie("/", `${COOKIE_NAME}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`);
  }

  if (url.pathname === "/_birthday-login" && request.method === "POST") {
    if (!password || secret.length < 32) {
      return new Response(loginPage("Site protection is not configured yet.", true), {
        status: 503,
        headers: responseHeaders(),
      });
    }
    const rawBody = await request.text();
    if (rawBody.length > 1024) {
      return new Response(loginPage("That password was too long. Try again."), { status: 400, headers: responseHeaders() });
    }
    const formBody = new URLSearchParams(rawBody);
    const submittedPassword = formBody.get("password") || "";
    const validPassword = submittedPassword.length <= 128 && await constantTimeEqual(submittedPassword, password);
    if (!validPassword) {
      return new Response(loginPage("That secret word did not match. Try again."), {
        status: 401,
        headers: responseHeaders(),
      });
    }
    const expiry = String(Math.floor(Date.now() / 1000) + SESSION_SECONDS);
    const signature = await signExpiry(expiry, secret);
    const cookie = `${COOKIE_NAME}=${expiry}.${signature}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_SECONDS}`;
    return redirectWithCookie("/", cookie);
  }

  if (!password || secret.length < 32) {
    return new Response(loginPage("Site protection is not configured yet.", true), {
      status: 503,
      headers: responseHeaders(),
    });
  }

  if (await hasValidSession(request, secret)) return;

  return new Response(loginPage(), {
    status: 200,
    headers: responseHeaders({ "x-frame-options": "DENY" }),
  });
};

export const config = { path: "/*" };
