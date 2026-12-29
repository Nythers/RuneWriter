import assert from "node:assert/strict";
import { Script } from "node:vm";

const PROJECT_ID = "prj_O2rr4ss9auLiyeFNGaI5PbDtYY5N";
const PROJECT_NAME = "runewriter";
const EVENT_NAME = process.env.EVENT_NAME || "";
const DEPLOYMENT_URL = process.env.DEPLOYMENT_URL || "";

function validateTarget() {
  assert.ok(DEPLOYMENT_URL, "Deployment URL is missing.");
  const target = new URL(DEPLOYMENT_URL);
  assert.equal(target.protocol, "https:", "Deployment URL must use HTTPS.");
  assert.equal(target.username, "", "Deployment URL cannot contain credentials.");
  assert.equal(target.password, "", "Deployment URL cannot contain credentials.");
  assert.equal(target.search, "", "Deployment URL cannot contain query parameters.");
  assert.equal(target.hash, "", "Deployment URL cannot contain a fragment.");
  assert.ok(target.pathname === "/" || target.pathname === "", "Deployment URL must be an origin.");

  if (EVENT_NAME === "workflow_dispatch") {
    assert.equal(target.hostname, "runewriter.vercel.app", "Manual checks must target the RuneWriter production domain.");
  } else {
    const payload = JSON.parse(process.env.CLIENT_PAYLOAD || "{}");
    assert.equal(payload.project?.id, PROJECT_ID, "Vercel project ID did not match.");
    assert.equal(payload.project?.name, PROJECT_NAME, "Vercel project name did not match.");
    assert.equal(payload.environment, "production", "Only production deployments are checked.");
    assert.match(payload.git?.sha || "", /^[0-9a-f]{40}$/i, "Deployment commit SHA is missing or invalid.");
    assert.match(
      target.hostname,
      /^runewriter-[a-z0-9-]+-verkxs-projects\.vercel\.app$/i,
      "Deployment URL is not a recognized RuneWriter Vercel deployment host."
    );
  }

  return target;
}

async function getTrustedSourceToken() {
  const requestUrl = process.env.ACTIONS_ID_TOKEN_REQUEST_URL;
  const requestToken = process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN;
  assert.ok(requestUrl && requestToken, "GitHub OIDC is unavailable. Check id-token: write and the Vercel Trusted Source configuration.");

  const url = new URL(requestUrl);
  url.searchParams.set("audience", "https://github.com/Nythers");
  const response = await fetch(url, {
    headers: { authorization: "Bearer " + requestToken },
    redirect: "error"
  });
  assert.equal(response.status, 200, "Could not obtain the GitHub Actions OIDC token.");
  const data = await response.json();
  assert.ok(data.value, "GitHub OIDC response did not contain a token.");
  return data.value;
}

const target = validateTarget();
const trustedToken = EVENT_NAME === "repository_dispatch" ? await getTrustedSourceToken() : null;

async function fetchFromDeployment(path) {
  const url = new URL(path, target.origin);
  assert.equal(url.origin, target.origin, "A test request attempted to leave the verified deployment origin.");

  const headers = trustedToken
    ? { "x-vercel-trusted-oidc-idp-token": trustedToken }
    : {};
  const response = await fetch(url, { headers, redirect: "manual" });
  assert.ok(
    response.status >= 200 && response.status < 300,
    "Request to " + url.pathname + " returned HTTP " + response.status + ". Check the deployment and Trusted Sources configuration."
  );
  return response;
}

function check(condition, message) {
  assert.ok(condition, message);
  console.log("PASS: " + message);
}

console.log("Testing " + target.origin + " for " + EVENT_NAME + ".");

const pageResponse = await fetchFromDeployment("/");
check(
  (pageResponse.headers.get("content-type") || "").includes("text/html"),
  "homepage is served as HTML"
);
const html = await pageResponse.text();
check(/<!doctype html>/i.test(html), "homepage contains an HTML doctype");
check(/<title>RuneWriter/i.test(html), "RuneWriter title is present");

for (const id of [
  "builtInFont",
  "textInput",
  "previewPages",
  "pageInfo",
  "paperSize",
  "orientation",
  "fontSize",
  "alignment",
  "textColor"
]) {
  check(new RegExp("\\bid=[\"']" + id + "[\"']").test(html), "required UI element #" + id + " exists");
}

check((html.match(/const BUILT_IN_FONTS\s*=/g) || []).length === 1, "built-in font configuration appears exactly once");
check(html.includes("url: '/fonts/elf.woff2'"), "Elf preset points to its WOFF2 asset");
check(html.includes("url: '/fonts/humblewood.woff2'"), "Humblewood preset points to its WOFF2 asset");
check(/async function loadFont\(file\)/.test(html), "custom font upload handler is declared");
check(/function renderPreview\(\)/.test(html), "paper preview renderer is declared");
check(/applyPaperBackground\(paper,layout,index\)/.test(html), "paper appearance is applied during preview rendering");
check(/\.paper\s*\{[^}]*background/i.test(html), "paper styling is present");

const inlineScripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
  .filter(match => !/\bsrc\s*=/.test(match[1]));
check(inlineScripts.length > 0, "inline application script exists");
for (let i = 0; i < inlineScripts.length; i++) {
  new Script(inlineScripts[i][2], { filename: "runewriter-inline-" + (i + 1) + ".js" });
}
check(true, "all inline JavaScript parses without syntax errors");

for (const asset of [
  { path: "/fonts/elf.woff2", label: "Elf" },
  { path: "/fonts/humblewood.woff2", label: "Humblewood" }
]) {
  const response = await fetchFromDeployment(asset.path);
  const contentType = response.headers.get("content-type") || "";
  check(contentType.includes("font/woff2"), asset.label + " font has WOFF2 content type");

  const bytes = new Uint8Array(await response.arrayBuffer());
  check(bytes.length > 1000, asset.label + " font asset is not truncated");
  check(
    bytes.length >= 4 && String.fromCharCode(...bytes.subarray(0, 4)) === "wOF2",
    asset.label + " font has a valid WOFF2 file signature"
  );
}

console.log("RuneWriter deployment smoke tests passed.");
