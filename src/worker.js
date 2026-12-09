// Leitet alle Varianten auf eine einzige Adresse um, damit Google nur
// https://www.autotransport-europa.ch/... sieht (keine Duplikate).
const HOST = 'www.autotransport-europa.ch';

// Webseite offline: true = alle Seiten zeigen nur den Wartungshinweis unten
// (HTTP 503). Wieder online: auf false setzen und auf main pushen.
const OFFLINE = false;

// Inhalt der Offline-Seite (Titel im Browser-Tab und Text auf der Seite).
const OFFLINE_TITLE = 'Wartungsarbeiten';
const OFFLINE_HTML = `<h1>Wir haben Wartungsarbeiten und bitten Sie um etwas Geduld.</h1>
<p>Im Notfall für einen Transport wenden Sie sich bitte an <a href="tel:+41799566661">0041 79 956 66 61</a>.</p>`;

const OFFLINE_PAGE = `<!DOCTYPE html>
<html lang="de-CH">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${OFFLINE_TITLE}</title>
<style>
  body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;
    background:#8b7355;color:#f6efe4;font-family:system-ui,sans-serif;text-align:center;padding:16px}
  main{max-width:36rem}
  h1{font-weight:500;font-size:1.6rem;margin:0 0 1em;line-height:1.3}
  p{font-size:1.15rem;margin:0;line-height:1.5}
  a{color:#f6efe4;font-weight:600;white-space:nowrap;text-decoration-color:#6ca6cd;text-underline-offset:3px}
</style>
</head>
<body><main>${OFFLINE_HTML}</main></body>
</html>`;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // http://, autotransport-europa.ch (ohne www) und *.workers.dev -> https://www.
    const wrongHost = url.hostname === 'autotransport-europa.ch' || url.hostname.endsWith('.workers.dev');
    if (wrongHost || (url.hostname === HOST && url.protocol === 'http:')) {
      url.protocol = 'https:';
      url.hostname = HOST;
      return Response.redirect(url.toString(), 301);
    }

    if (OFFLINE) {
      return new Response(OFFLINE_PAGE, {
        status: 503,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store',
          'X-Robots-Tag': 'noindex',
        },
      });
    }

    const res = await env.ASSETS.fetch(request);

    // Cloudflare leitet /index.html -> / und /agb.html -> /agb nur
    // vorübergehend (307) um. Für Google dauerhaft (301) daraus machen.
    if (res.status === 307 || res.status === 308) {
      const location = res.headers.get('Location');
      if (location) return Response.redirect(new URL(location, url).toString(), 301);
    }
    return res;
  },
};
