#!/usr/bin/env node
/**
 * Minimal Resend helper for local/automation use.
 *
 * Reads RESEND_API_KEY from the environment, falling back to .env.local.
 *
 * Usage:
 *   node scripts/resend-mail.mjs list [limit]
 *   node scripts/resend-mail.mjs get <emailId>
 *   node scripts/resend-mail.mjs send <message.json>
 *
 * "send" expects a JSON file shaped like:
 *   { "from": "...", "to": ["..."], "subject": "...", "text": "...", "html": "..." }
 *
 * The API key is never printed. Errors include provider status and message.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const envPath = resolve(process.cwd(), ".env.local");

function readEnvValue(name) {
  if (process.env[name]) return process.env[name];
  try {
    const raw = readFileSync(envPath, "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
      if (!match || match[1] !== name) continue;
      return match[2].trim().replace(/^["']|["']$/g, "");
    }
  } catch {
    // fall through
  }
  return undefined;
}

const apiKey = readEnvValue("RESEND_API_KEY");
if (!apiKey) {
  console.error("RESEND_API_KEY is not configured (set it in .env.local).");
  process.exit(1);
}

const base = "https://api.resend.com";

async function api(path, init = {}) {
  const response = await fetch(`${base}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  });
  const text = await response.text();
  let payload;
  try {
    payload = text ? JSON.parse(text) : {};
  } catch {
    payload = { raw: text };
  }
  if (!response.ok) {
    const detail =
      payload?.message ?? payload?.error?.message ?? payload?.name ?? text;
    throw new Error(`Resend ${response.status}: ${detail}`);
  }
  return payload;
}

function htmlToText(html) {
  return String(html ?? "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<\/(p|div|h[1-6]|li|tr|table)>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<li[^>]*>/gi, "- ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const [command, ...args] = process.argv.slice(2);

try {
  if (command === "list") {
    const limit = Math.min(Number(args[0] ?? 100) || 100, 100);
    const payload = await api(`/emails?limit=${limit}`);
    const rows = (payload.data ?? []).map((email) => ({
      id: email.id,
      created_at: email.created_at,
      from: email.from,
      to: email.to,
      subject: email.subject,
      last_event: email.last_event ?? null,
    }));
    console.log(JSON.stringify({ has_more: payload.has_more ?? false, count: rows.length, emails: rows }, null, 2));
  } else if (command === "get") {
    const id = args[0];
    if (!id) throw new Error("Usage: get <emailId>");
    const email = await api(`/emails/${id}`);
    console.log(
      JSON.stringify(
        {
          id: email.id,
          created_at: email.created_at,
          from: email.from,
          to: email.to,
          subject: email.subject,
          last_event: email.last_event ?? null,
          text: email.text ?? htmlToText(email.html),
          html: email.html ?? null,
        },
        null,
        2,
      ),
    );
  } else if (command === "send") {
    const file = args[0];
    if (!file) throw new Error("Usage: send <message.json>");
    const message = JSON.parse(readFileSync(resolve(process.cwd(), file), "utf8"));
    const result = await api("/emails", {
      method: "POST",
      body: JSON.stringify(message),
    });
    console.log(JSON.stringify({ ok: true, id: result.id ?? null }, null, 2));
  } else if (command === "send-module") {
    const file = args[0];
    if (!file) throw new Error("Usage: send-module <module.mjs>");
    const mod = await import(pathToFileURL(resolve(process.cwd(), file)).href);
    const message = mod.default;
    if (!message) throw new Error("Module must default-export a message object.");
    if (args.includes("--dry-run")) {
      console.log(
        JSON.stringify(
          {
            dry_run: true,
            from: message.from,
            to: message.to,
            subject: message.subject,
            text_chars: message.text.length,
            html_chars: message.html.length,
          },
          null,
          2,
        ),
      );
      process.exit(0);
    }
    const result = await api("/emails", {
      method: "POST",
      body: JSON.stringify(message),
    });
    console.log(JSON.stringify({ ok: true, id: result.id ?? null }, null, 2));
  } else {
    console.error("Unknown command. Use: list | get <id> | send <message.json>");
    process.exit(1);
  }
} catch (error) {
  console.error(String(error?.message ?? error));
  process.exit(1);
}
