import express from 'express';
import { execFile, spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const execFileAsync = promisify(execFile);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const COMPILE_TIMEOUT_MS = 15_000;
const MAX_CONCURRENT_COMPILES = 2;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 30;
const SAFE_TEX_FILENAME = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,60}\.(tex|cls|sty)$/;

let activeCompiles = 0;
let cachedTectonicPath: string | null | undefined;
const requestHits = new Map<string, number[]>();

const compileRequestSchema = z.object({
  mainTex: z.string().min(10).max(200_000),
  auxFiles: z
    .array(
      z.object({
        filename: z.string().regex(SAFE_TEX_FILENAME, 'Invalid auxiliary filename'),
        content: z.string().max(150_000),
      }),
    )
    .max(8)
    .default([]),
});

async function detectTectonic(): Promise<string | null> {
  if (cachedTectonicPath !== undefined) return cachedTectonicPath;
  const configured = process.env.TECTONIC_PATH?.trim();
  const candidates = configured ? [configured] : ['tectonic'];
  for (const bin of candidates) {
    try {
      await execFileAsync(bin, ['--version'], { timeout: 3000 });
      cachedTectonicPath = bin;
      return bin;
    } catch {
      // Binary not available
    }
  }
  cachedTectonicPath = null;
  return null;
}

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const timestamps = (requestHits.get(ip) ?? []).filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  if (timestamps.length >= RATE_LIMIT_MAX_REQUESTS) {
    requestHits.set(ip, timestamps);
    return true;
  }
  timestamps.push(now);
  requestHits.set(ip, timestamps);
  if (requestHits.size > 500) {
    for (const [k, list] of requestHits.entries()) {
      const fresh = list.filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
      if (fresh.length === 0) requestHits.delete(k);
      else requestHits.set(k, fresh);
    }
  }
  return false;
}

function stripTempPaths(log: string, tmpDir: string): string {
  return log.replaceAll(tmpDir, '<sandbox>').slice(-4000);
}

async function runTectonicCompile(
  tectonicBin: string,
  mainTex: string,
  auxFiles: { filename: string; content: string }[],
): Promise<{ ok: true; pdf: Buffer } | { ok: false; code: number; log: string; timedOut: boolean }> {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'foliotex-'));
  const resolvedBase = path.resolve(tmpDir);

  try {
    const safeWrite = async (filename: string, content: string) => {
      if (!SAFE_TEX_FILENAME.test(filename)) {
        throw new Error('Blocked unsafe filename');
      }
      const target = path.resolve(resolvedBase, filename);
      if (!target.startsWith(resolvedBase + path.sep)) {
        throw new Error('Blocked path traversal');
      }
      await fs.writeFile(target, content, 'utf8');
    };

    await safeWrite('main.tex', mainTex);
    for (const file of auxFiles) {
      if (file.filename === 'main.tex') continue;
      await safeWrite(file.filename, file.content);
    }

    const result = await new Promise<{ code: number; log: string; timedOut: boolean }>((resolve) => {
      let stdout = '';
      let stderr = '';
      let timedOut = false;
      let finished = false;

      const child = spawn(
        tectonicBin,
        ['-X', 'compile', '--untrusted', '--keep-logs', 'main.tex'],
        {
          cwd: resolvedBase,
          shell: false,
          env: {
            PATH: process.env.PATH || '/usr/local/bin:/usr/bin:/bin',
            HOME: resolvedBase,
            TMPDIR: resolvedBase,
            TECTONIC_UNTRUSTED_MODE: '1',
          },
          stdio: ['ignore', 'pipe', 'pipe'],
        },
      );

      const timer = setTimeout(() => {
        timedOut = true;
        child.kill('SIGKILL');
      }, COMPILE_TIMEOUT_MS);

      child.stdout.on('data', (chunk: Buffer) => {
        if (stdout.length < 16_000) stdout += chunk.toString('utf8');
      });
      child.stderr.on('data', (chunk: Buffer) => {
        if (stderr.length < 16_000) stderr += chunk.toString('utf8');
      });

      const done = (code: number) => {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        resolve({ code, log: stripTempPaths(`${stdout}\n${stderr}`.trim(), resolvedBase), timedOut });
      };

      child.on('error', (err) => {
        stderr += err.message;
        done(1);
      });
      child.on('close', (code) => {
        done(code ?? 1);
      });
    });

    if (result.timedOut || result.code !== 0) {
      return { ok: false, code: result.code, log: result.log, timedOut: result.timedOut };
    }

    const pdfPath = path.resolve(resolvedBase, 'main.pdf');
    if (!pdfPath.startsWith(resolvedBase + path.sep)) {
      return { ok: false, code: 1, log: 'Invalid output path.', timedOut: false };
    }
    const pdfBuffer = await fs.readFile(pdfPath);
    return { ok: true, pdf: pdfBuffer };
  } finally {
    await fs.rm(resolvedBase, { recursive: true, force: true }).catch(() => {});
  }
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '512kb' }));

  app.get('/api/compile/status', async (_req, res) => {
    const bin = await detectTectonic();
    res.json({
      available: Boolean(bin),
      engine: 'tectonic',
      shellEscape: false,
      timeoutMs: COMPILE_TIMEOUT_MS,
      message: bin
        ? 'Tectonic is available with untrusted mode enabled (shell escape disabled).'
        : 'Tectonic is not installed on this server host. Live paginated preview, vector PDF download, .tex/.cls ZIP export, and Overleaf handoff are ready to use.',
    });
  });

  app.post('/api/compile', async (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (isRateLimited(clientIp)) {
      res.status(429).json({
        error: 'rate_limited',
        message: 'Too many compile requests. Please wait a few seconds and try again.',
      });
      return;
    }

    const parsed = compileRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'invalid_request',
        message: 'Invalid LaTeX compile payload.',
      });
      return;
    }

    const bin = await detectTectonic();
    if (!bin) {
      res.status(503).json({
        error: 'tectonic_unavailable',
        message: 'Tectonic is not installed on this server. Use Download PDF (instant vector PDF) or Open in Overleaf.',
      });
      return;
    }

    if (activeCompiles >= MAX_CONCURRENT_COMPILES) {
      res.status(503).json({
        error: 'server_busy',
        message: 'Compiler is currently busy. Please retry in a moment.',
      });
      return;
    }

    activeCompiles += 1;
    try {
      const outcome = await runTectonicCompile(bin, parsed.data.mainTex, parsed.data.auxFiles);
      if (!outcome.ok) {
        res.status(outcome.timedOut ? 408 : 422).json({
          error: outcome.timedOut ? 'compile_timeout' : 'compile_failed',
          message: outcome.timedOut
            ? 'Compilation timed out after 15 seconds.'
            : 'LaTeX compilation failed. Check the compiler log.',
          log: outcome.log,
        });
        return;
      }

      let pageCount = 1;
      try {
        const { PDFDocument } = await import('pdf-lib');
        const loaded = await PDFDocument.load(outcome.pdf, { ignoreEncryption: true });
        pageCount = loaded.getPageCount();
      } catch {
        // Fallback count if PDF metadata is unusual
        const text = outcome.pdf.toString('latin1');
        const matches = text.match(/\/Type\s*\/Page[^s]/g);
        if (matches && matches.length > 0) pageCount = matches.length;
      }

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'inline; filename="cv.pdf"');
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('X-PDF-Page-Count', String(pageCount));
      res.send(outcome.pdf);
    } catch {
      res.status(500).json({
        error: 'internal_error',
        message: 'Unexpected error while preparing the LaTeX sandbox.',
      });
    } finally {
      activeCompiles -= 1;
    }
  });

  // Strict DOI lookup via Crossref public REST API (fixed HTTPS origin, no SSRF)
  app.get('/api/publications/doi', async (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (isRateLimited(clientIp)) {
      res.status(429).json({ error: 'rate_limited', message: 'Too many requests. Please wait a moment.' });
      return;
    }

    const rawDoi = typeof req.query.doi === 'string' ? req.query.doi : '';
    const cleaned = rawDoi.trim().replace(/^https?:\/\/(dx\.)?doi\.org\//i, '').trim();
    if (!/^10\.\d{4,9}\/[-._;()/:A-Z0-9]+$/i.test(cleaned)) {
      res.status(400).json({ error: 'invalid_doi', message: 'Please enter a valid DOI (e.g. 10.1038/s41586-023-06291-2).' });
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const url = `https://api.crossref.org/works/${encodeURIComponent(cleaned)}`;
      const response = await fetch(url, {
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
          'User-Agent': 'FolioTeX/1.0 (https://foliotex.local)',
        },
      });
      if (!response.ok) {
        res.status(response.status === 404 ? 404 : 502).json({
          error: 'doi_not_found',
          message: response.status === 404 ? 'DOI not found in Crossref.' : 'Crossref lookup temporarily unavailable.',
        });
        return;
      }

      const json = (await response.json()) as {
        message?: {
          type?: string;
          title?: string[];
          author?: { given?: string; family?: string; name?: string }[];
          'container-title'?: string[];
          issued?: { 'date-parts'?: number[][] };
          published?: { 'date-parts'?: number[][] };
          volume?: string;
          issue?: string;
          page?: string;
          DOI?: string;
          URL?: string;
        };
      };
      const m = json.message;
      if (!m || !m.title?.length) {
        res.status(404).json({ error: 'empty_record', message: 'No metadata returned for this DOI.' });
        return;
      }

      const rawType = (m.type || '').toLowerCase();
      const pubType = rawType.includes('journal')
        ? 'journal'
        : rawType.includes('proceedings')
          ? 'conference'
          : rawType.includes('posted-content')
            ? 'preprint'
            : rawType.includes('book-chapter')
              ? 'chapter'
              : rawType.includes('book')
                ? 'book'
                : 'other';

      const authors = (m.author ?? [])
        .map((a) => (a.name ? a.name.trim() : `${a.given ?? ''} ${a.family ?? ''}`.trim()))
        .filter(Boolean);
      const year = m.issued?.['date-parts']?.[0]?.[0] || m.published?.['date-parts']?.[0]?.[0] || new Date().getFullYear();
      const firstLast = (m.author?.[0]?.family || 'paper').toLowerCase().replace(/[^a-z0-9]/g, '');

      res.json({
        item: {
          key: `${firstLast}${year}`,
          type: pubType,
          title: m.title[0].replace(/<[^>]+>/g, '').trim(),
          authors,
          venue: m['container-title']?.[0] || '',
          year,
          volume: m.volume || undefined,
          number: m.issue || undefined,
          pages: m.page || undefined,
          doi: m.DOI || cleaned,
          url: m.URL || `https://doi.org/${cleaned}`,
        },
      });
    } catch {
      res.status(502).json({
        error: 'network_error',
        message: 'Could not reach Crossref from this server. Try importing via BibTeX instead.',
      });
    } finally {
      clearTimeout(timer);
    }
  });

  // Strict ORCID public API lookup (fixed HTTPS origin, no SSRF)
  app.get('/api/publications/orcid', async (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (isRateLimited(clientIp)) {
      res.status(429).json({ error: 'rate_limited', message: 'Too many requests. Please wait a moment.' });
      return;
    }

    const rawOrcid = typeof req.query.orcid === 'string' ? req.query.orcid : '';
    const cleaned = rawOrcid.trim().replace(/^https?:\/\/(www\.)?orcid\.org\//i, '').toUpperCase().trim();
    if (!/^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/.test(cleaned)) {
      res.status(400).json({ error: 'invalid_orcid', message: 'Please enter a valid ORCID iD (e.g. 0000-0002-1825-0097).' });
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const url = `https://pub.orcid.org/v3.0/${encodeURIComponent(cleaned)}/works`;
      const response = await fetch(url, {
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
          'User-Agent': 'FolioTeX/1.0 (https://foliotex.local)',
        },
      });
      if (!response.ok) {
        res.status(response.status === 404 ? 404 : 502).json({
          error: 'orcid_not_found',
          message: response.status === 404 ? 'ORCID profile not found.' : 'ORCID public API temporarily unavailable.',
        });
        return;
      }

      const json = (await response.json()) as {
        group?: {
          'work-summary'?: {
            title?: { title?: { value?: string } };
            type?: string;
            'journal-title'?: { value?: string } | null;
            'publication-date'?: { year?: { value?: string } | null } | null;
            'external-ids'?: {
              'external-id'?: {
                'external-id-type'?: string;
                'external-id-value'?: string;
                'external-id-url'?: { value?: string } | null;
              }[];
            };
          }[];
        }[];
      };

      const items = (json.group ?? [])
        .slice(0, 40)
        .map((g, idx) => {
          const w = g['work-summary']?.[0];
          if (!w?.title?.title?.value) return null;
          const t = (w.type || '').toLowerCase();
          const pubType = t.includes('journal')
            ? 'journal'
            : t.includes('conference')
              ? 'conference'
              : t.includes('preprint')
                ? 'preprint'
                : t.includes('book-chapter')
                  ? 'chapter'
                  : t.includes('book')
                    ? 'book'
                    : t.includes('dissertation') || t.includes('thesis')
                      ? 'thesis'
                      : t.includes('patent')
                        ? 'patent'
                        : 'other';

          const doiEntry = w['external-ids']?.['external-id']?.find(
            (e) => (e['external-id-type'] || '').toLowerCase() === 'doi',
          );
          const doi = doiEntry?.['external-id-value']?.trim();
          const year = Number(w['publication-date']?.year?.value) || new Date().getFullYear();

          return {
            key: `orcid${year}_${idx + 1}`,
            type: pubType,
            title: w.title.title.value.trim(),
            authors: [],
            venue: w['journal-title']?.value?.trim() || '',
            year,
            doi: doi || undefined,
            url: doi ? `https://doi.org/${doi}` : doiEntry?.['external-id-url']?.value || undefined,
          };
        })
        .filter((item): item is NonNullable<typeof item> => Boolean(item));

      res.json({ items });
    } catch {
      res.status(502).json({
        error: 'network_error',
        message: 'Could not reach ORCID from this server. Try importing via BibTeX instead.',
      });
    } finally {
      clearTimeout(timer);
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, __dirname.endsWith('dist') ? '.' : 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'not_found' });
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FolioTeX server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start FolioTeX server:', err);
  process.exit(1);
});
