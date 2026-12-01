// Leitet alle Varianten auf eine einzige Adresse um, damit Google nur
// https://www.autotransport-europa.ch/... sieht (keine Duplikate).
const HOST = 'www.autotransport-europa.ch';

// Webseite offline: true = alle Seiten zeigen nur "Webseite in Process"
// (HTTP 503). Wieder online: auf false setzen und auf main pushen.
const OFFLINE = true;

// Text auf der Offline-Seite. Standard: 'Webseite in Process'
const OFFLINE_TEXT = 'Webseite in Process';

const OFFLINE_PAGE = `<!DOCTYPE html>
<html lang="de-CH">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${OFFLINE_TEXT}</title>
<style>
  body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;
    background:#8b7355;color:#f6efe4;font-family:system-ui,sans-serif;text-align:center;padding:16px}
  h1{font-weight:500;font-size:1.6rem;margin:0}
</style>
</head>
<body><h1>${OFFLINE_TEXT}</h1></body>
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
