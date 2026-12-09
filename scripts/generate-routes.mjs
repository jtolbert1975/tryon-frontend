// Builds routes.txt for Angular prerendering from the blog post slugs.
import { readFileSync, writeFileSync } from 'node:fs';

const src = readFileSync(new URL('../src/app/data/blog-posts.ts', import.meta.url), 'utf8');
const slugs = [...src.matchAll(/^\s*slug:\s*'([a-z0-9-]+)'/gm)].map((m) => m[1]);
const dates = [...src.matchAll(/^\s*date:\s*'(\d{4}-\d{2}-\d{2})'/gm)].map((m) => m[1]);

const routes = ['/', '/blog', ...slugs.map((s) => `/blog/${s}`), '/affiliate-disclosure', '/privacy', '/terms'];
writeFileSync(new URL('../routes.txt', import.meta.url), routes.join('\n') + '\n');
console.log(`routes.txt: ${routes.length} routes (${slugs.length} posts)`);

// robots.txt + sitemap.xml (served from public/, copied into the build). Only prerendered, indexable pages are listed.
const BASE = 'https://adattamento.app';
const postDate = Object.fromEntries(slugs.map((s, i) => [`/blog/${s}`, dates[i]]));
const urls = routes
  .map((r) => `  <url><loc>${BASE}${r === '/' ? '/' : r}</loc>${postDate[r] ? `<lastmod>${postDate[r]}</lastmod>` : ''}</url>`)
  .join('\n');
writeFileSync(
  new URL('../public/sitemap.xml', import.meta.url),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
);
writeFileSync(
  new URL('../public/robots.txt', import.meta.url),
  `User-agent: *\nAllow: /\nDisallow: /tryon\nDisallow: /login\nDisallow: /register\nDisallow: /forgot-password\nDisallow: /reset-password\n\nSitemap: ${BASE}/sitemap.xml\n`,
);
console.log('public/sitemap.xml and public/robots.txt written');

// Also emit the CloudFront Function (paste into CloudFront > Functions > adattamento-rewrite > Publish).
// Prerendered routes -> their folder index.html; any other extensionless route -> SPA shell.
const prerendered = routes.filter((r) => r !== '/');
const fn = `function handler(event) {
  var request = event.request;
  var host = request.headers.host ? request.headers.host.value : '';

  // www -> apex (one canonical URL)
  if (host === 'www.adattamento.app') {
    return {
      statusCode: 301,
      statusDescription: 'Moved Permanently',
      headers: { location: { value: 'https://adattamento.app' + request.uri } }
    };
  }

  var prerendered = ${JSON.stringify(prerendered)};
  var uri = request.uri;
  if (uri.length > 1 && uri.charAt(uri.length - 1) === '/') {
    uri = uri.slice(0, -1);
  }

  if (uri === '/') {
    request.uri = '/index.html';
  } else if (prerendered.indexOf(uri) !== -1) {
    request.uri = uri + '/index.html';
  } else if (uri.indexOf('.') === -1) {
    // Client-rendered app route (login, dashboard, try-on, ...)
    request.uri = '/index.csr.html';
  }
  return request;
}
`;
writeFileSync(new URL('./cloudfront-rewrite.js', import.meta.url), fn);
console.log('scripts/cloudfront-rewrite.js written');
