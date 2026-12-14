import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const base = ".next/server/app";
const origin = "https://www.siraj-orient.com";
const html = path => readFileSync(`${base}/${path === "/" ? "index" : path.slice(1)}.html`, "utf8");
const publicRoutes = ["/","/departures","/destinations","/comment-ca-marche","/faq","/proposer","/contact","/politique-transport","/politique-confidentialite","/conditions-utilisation","/destinations/france","/destinations/belgique","/destinations/maroc","/destinations/algerie","/destinations/egypte"];
const privateRoutes = ["/checkout","/panier","/connexion","/inscription","/reservation","/tracking","/retrait","/mon-compte","/mon-compte/retrait","/dashboard","/paiement/confirmation","/mot-de-passe-oublie","/nouveau-mot-de-passe","/renvoyer-confirmation"];

test("sitemap contains exactly the 15 public canonical destinations and pages", () => {
  const xml = readFileSync(`${base}/sitemap.xml.body`,"utf8");
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
  assert.deepEqual(urls.sort(),publicRoutes.map(p=>origin+p).sort());
});

test("public pages have unique canonical, index and sharing metadata", () => {
  const titles = new Set();
  for (const p of publicRoutes) {
    const source = html(p);
    assert.match(source, /name="robots" content="index, follow"/, p);
    const canonical = source.match(/rel="canonical" href="([^"]+)"/)?.[1];
    assert.equal(new URL(canonical).href, origin+p,p);
    assert.match(source,/property="og:image" content="https:\/\/www\.siraj-orient\.com\/seo\/partage\.jpg"/,p);
    const title = source.match(/<title>(.*?)<\/title>/)?.[1];
    assert.ok(title && !titles.has(title),p);
    titles.add(title);
  }
});

test("private routes and operational tracking are not indexable", () => {
  for (const p of privateRoutes) assert.match(html(p),/name="robots" content="noindex, nofollow"/,p);
});

test("robots points to sitemap and social image is present", () => {
  const body = readFileSync(`${base}/robots.txt.body`,"utf8");
  assert.ok(body.includes(`Sitemap: ${origin}/sitemap.xml`));
  assert.ok(existsSync("public/seo/partage.jpg"));
});

test("organisation and breadcrumbs are server-rendered", () => {
  assert.match(html("/"), /"@type":"Organization"/);
  assert.match(html("/destinations/france"), /"@type":"BreadcrumbList"/);
  assert.match(html("/destinations/france"), /Paris Charles-de-Gaulle/);
});
