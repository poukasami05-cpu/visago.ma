#!/usr/bin/env node
// E2E API de bout en bout : création -> consentement -> 4 uploads signés ->
// analyse IA -> ADVISOR_REVIEW. Nécessite les services hébergés (Supabase,
// Postgres, Redis, MongoDB, agent IA) et l'API démarrée.
//
// Variables :
//   E2E_API_URL   URL de l'API (ex. http://localhost:4000) — absent = ignoré
//   E2E_EMAIL     e-mail du demandeur (doit correspondre au dossier)
//   E2E_PHONE     téléphone du demandeur (format marocain)
//   E2E_OTP_CODE  code OTP reçu par e-mail (optionnel : sans lui, le suivi
//                 authentifié n'est pas vérifié)
//   E2E_WAIT_MS   délai max d'attente du rapport IA (défaut 180000)
import process from 'node:process';
import { createInterface } from 'node:readline/promises';

const BASE = (process.env.E2E_API_URL ?? '').replace(/\/+$/, '');
const EMAIL = process.env.E2E_EMAIL ?? '';
const PHONE = process.env.E2E_PHONE ?? '';
const OTP_CODE = process.env.E2E_OTP_CODE ?? '';
const WAIT_MS = Number.parseInt(process.env.E2E_WAIT_MS ?? '180000', 10);
const PACK_ID = process.env.E2E_PACK_ID ?? 'premium';
const CONSENT_VERSION = process.env.CONSENT_TEXT_VERSION ?? 'law-09-08-v1';
const PLANNED_RETURN_DATE = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
  .toISOString()
  .slice(0, 10);

const PNG_1X1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);
const JPEG_1X1 = Buffer.from(
  '/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAABAAEDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD3+iiigD//2Q==',
  'base64',
);
const PDF_MINIMAL = Buffer.from(
  '%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Kids [] /Count 0 >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n',
  'utf8',
);

const FILES = [
  { slot: 'photo', fileName: 'photo.png', mimeType: 'image/png', bytes: PNG_1X1 },
  { slot: 'passport', fileName: 'passeport.pdf', mimeType: 'application/pdf', bytes: PDF_MINIMAL },
  { slot: 'cinRecto', fileName: 'cin-recto.jpg', mimeType: 'image/jpeg', bytes: JPEG_1X1 },
  { slot: 'cinVerso', fileName: 'cin-verso.jpg', mimeType: 'image/jpeg', bytes: JPEG_1X1 },
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function api(path, init = {}) {
  const headers = { 'content-type': 'application/json', ...(init.headers ?? {}) };
  const response = await fetch(`${BASE}${path}`, { ...init, headers });
  const text = await response.text();
  let body = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = text;
  }
  if (!response.ok) {
    const detail = typeof body === 'string' ? body : JSON.stringify(body);
    throw new Error(`${init.method ?? 'GET'} ${path} -> ${response.status} : ${detail}`);
  }
  return body;
}

function assertUploadType(mimeType, bytes) {
  const startsWith = (...values) => values.every((value, index) => bytes[index] === value);
  const valid =
    (mimeType === 'image/png' && startsWith(0x89, 0x50, 0x4e, 0x47)) ||
    (mimeType === 'image/jpeg' && startsWith(0xff, 0xd8, 0xff)) ||
    (mimeType === 'application/pdf' && startsWith(0x25, 0x50, 0x44, 0x46));
  if (!valid) throw new Error(`Fichier synthétique invalide pour ${mimeType}.`);
}

async function main() {
  if (!BASE) {
    console.log(
      'e2e:api ignoré — définissez E2E_API_URL (ex. http://localhost:4000) et les services hébergés.',
    );
    return;
  }
  if (!EMAIL || !PHONE) {
    throw new Error('E2E_EMAIL et E2E_PHONE sont requis.');
  }
  for (const file of FILES) assertUploadType(file.mimeType, file.bytes);

  await api('/health');
  const created = await api('/v1/applications', {
    method: 'POST',
    body: JSON.stringify({
      packId: PACK_ID,
      locale: 'fr',
      applicant: {
        firstName: 'Test',
        lastName: 'E2E',
        email: EMAIL,
        phone: PHONE,
        birthDate: '1990-01-01',
        nationality: 'MA',
        plannedReturnDate: PLANNED_RETURN_DATE,
      },
    }),
  });
  console.log(`Dossier créé : ${created.reference} (${created.id})`);

  await api(`/v1/applications/${created.id}/consent`, {
    method: 'POST',
    body: JSON.stringify({ accepted: true, consentVersion: CONSENT_VERSION }),
  });

  let lastCompletion = null;
  for (const file of FILES) {
    const urls = await api(`/v1/applications/${created.id}/upload-urls`, {
      method: 'POST',
      body: JSON.stringify({
        slot: file.slot,
        files: [{ fileName: file.fileName, mimeType: file.mimeType, sizeBytes: file.bytes.length }],
      }),
    });
    const target = urls?.uploads?.[0];
    if (!target?.uploadUrl || !target?.docId) {
      throw new Error(`URL signée manquante pour ${file.slot}.`);
    }
    const upload = await fetch(target.uploadUrl, {
      method: 'PUT',
      headers: { 'content-type': file.mimeType },
      body: file.bytes,
    });
    if (!upload.ok) {
      throw new Error(`Upload ${file.slot} -> ${upload.status} ${await upload.text()}`);
    }
    lastCompletion = await api(
      `/v1/applications/${created.id}/documents/${target.docId}/complete`,
      { method: 'POST' },
    );
    console.log(`Document ${file.slot} vérifié.`);
  }

  if (lastCompletion?.applicationStatus !== 'AI_REVIEWING') {
    throw new Error(
      `Statut inattendu après dépôt : ${lastCompletion?.applicationStatus ?? 'inconnu'}.`,
    );
  }
  if (lastCompletion?.analysisQueued !== true) {
    throw new Error("L'analyse IA n'a pas été mise en file d'attente.");
  }
  console.log('Les 4 documents requis sont déposés, analyse IA en cours...');

  await api('/v1/tracking/otp', {
    method: 'POST',
    body: JSON.stringify({ reference: created.reference, email: EMAIL }),
  });

  let otpCode = OTP_CODE;
  if (!otpCode) {
    const terminal = createInterface({ input: process.stdin, output: process.stdout });
    otpCode = (await terminal.question('Code OTP reçu pour le dossier : ')).trim();
    terminal.close();
  }
  if (!otpCode) throw new Error('Un code OTP est requis pour vérifier le suivi.');

  const verified = await api('/v1/tracking/verify', {
    method: 'POST',
    body: JSON.stringify({ reference: created.reference, code: otpCode }),
  });

  const deadline = Date.now() + WAIT_MS;
  while (Date.now() < deadline) {
    const summary = await api(`/v1/tracking/${encodeURIComponent(created.reference)}`, {
      headers: { 'x-tracking-token': verified.token },
    });
    console.log(`Statut de suivi : ${summary.status}`);
    if (summary.status === 'ADVISOR_REVIEW') {
      const verdict = summary.aiSummary?.verdict ?? 'absent';
      console.log(`OK — dossier en revue conseiller (verdict IA : ${verdict}).`);
      return;
    }
    await sleep(2000);
  }
  throw new Error('Timeout : le dossier n’est pas passé en ADVISOR_REVIEW.');
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
