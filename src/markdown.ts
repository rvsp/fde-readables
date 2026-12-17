import {DIAGRAMS} from './diagrams';

export interface TocItem {
  id: string;
  text: string;
  level: 2 | 3;
}

export interface RenderedMarkdown {
  html: string;
  toc: TocItem[];
  checklistCount: number;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[`*_~]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function highlightCode(code: string, lang: string): string {
  const escaped = escapeHtml(code);
  const normalized = lang.toLowerCase();

  if (normalized === 'text' || normalized === 'markdown' || normalized === 'md') {
    return escaped;
  }

  // Tokenize comments and strings safely in a single pass so regexes never nest inside HTML tags
  const keywordsByLang: Record<string, Set<string>> = {
    python: new Set([
      'import', 'from', 'as', 'def', 'async', 'await', 'class', 'return', 'if', 'elif', 'else',
      'for', 'in', 'while', 'try', 'except', 'raise', 'with', 'yield', 'True', 'False', 'None', 'not', 'and', 'or',
    ]),
    sql: new Set([
      'SELECT', 'FROM', 'WHERE', 'WITH', 'RECURSIVE', 'AS', 'JOIN', 'LEFT', 'INNER', 'ON', 'GROUP', 'BY',
      'ORDER', 'LIMIT', 'OVER', 'PARTITION', 'DESC', 'ASC', 'AND', 'OR', 'NOT', 'NULL', 'IS', 'TRUE', 'FALSE',
      'UNION', 'ALL', 'ROWS', 'BETWEEN', 'PRECEDING', 'CURRENT', 'ROW', 'CASE', 'WHEN', 'THEN', 'END', 'INSERT', 'INTO',
    ]),
    hcl: new Set(['terraform', 'backend', 'module', 'output', 'variable', 'resource', 'provider', 'true', 'false']),
    dockerfile: new Set(['FROM', 'AS', 'COPY', 'WORKDIR', 'RUN', 'ENV', 'USER', 'EXPOSE', 'CMD']),
    yaml: new Set(['true', 'false', 'null']),
    bash: new Set(['cd', 'uv', 'export', 'echo', 'if', 'then', 'fi']),
  };

  const kwSet = keywordsByLang[normalized] ?? new Set<string>();
  const tokenPattern =
    normalized === 'sql'
      ? /(--.*$)|(&quot;[^&]*?&quot;|&#39;[^&]*?&#39;)|\b([A-Za-z_][A-Za-z0-9_]*)\b|\b(\d+(?:\.\d+)?)\b/gm
      : /(#.*$)|(&quot;[^&]*?&quot;|&#39;[^&]*?&#39;)|\b([A-Za-z_][A-Za-z0-9_]*)\b|\b(\d+(?:\.\d+)?)\b/gm;

  return escaped.replace(tokenPattern, (match, comment, str, ident, num) => {
    if (comment) return `<span class="tok-com">${comment}</span>`;
    if (str) return `<span class="tok-str">${str}</span>`;
    if (ident && kwSet.has(ident)) return `<span class="tok-kw">${ident}</span>`;
    if (num) return `<span class="tok-num">${num}</span>`;
    return match;
  });
}

function renderInline(raw: string): string {
  // Split out inline code spans first so markdown symbols inside code stay untouched
  const parts = raw.split(/(`[^`]+`)/g);
  return parts
    .map((part) => {
      if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
        return `<code>${escapeHtml(part.slice(1, -1))}</code>`;
      }
      let out = escapeHtml(part);
      // Links [label](url) - allow only http(s), hash, or relative paths
      out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_m, label: string, url: string) => {
        const cleanUrl = url.trim();
        const safe =
          cleanUrl.startsWith('https://') ||
          cleanUrl.startsWith('http://') ||
          cleanUrl.startsWith('#') ||
          cleanUrl.startsWith('/');
        if (!safe) return label;
        const external = cleanUrl.startsWith('http');
        return `<a href="${cleanUrl}"${external ? ' target="_blank" rel="noopener noreferrer"' : ''}>${label}</a>`;
      });
      // Bold
      out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
      // Italic
      out = out.replace(/(?<!\*)\*([^*]+)\*(?!\*)/g, '<em>$1</em>');
      return out;
    })
    .join('');
}

export function renderMarkdown(markdown: string, moduleId: string, checkedSet: Set<string>): RenderedMarkdown {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const htmlParts: string[] = [];
  const toc: TocItem[] = [];
  const usedSlugs = new Map<string, number>();
  let checklistIdx = 0;

  const uniqueSlug = (base: string): string => {
    const clean = slugify(base) || 'section';
    const count = usedSlugs.get(clean) ?? 0;
    usedSlugs.set(clean, count + 1);
    return count === 0 ? clean : `${clean}-${count + 1}`;
  };

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    // Blank line
    if (!trimmed) {
      i++;
      continue;
    }

    // Custom diagram embed :::diagram{id="..."}:::
    const diagramMatch = trimmed.match(/^:::diagram\{id="([^"]+)"\}:::$/);
    if (diagramMatch) {
      const diagram = DIAGRAMS[diagramMatch[1]];
      if (diagram) {
        htmlParts.push(
          `<figure class="fde-diagram-frame"><div class="fde-diagram-canvas">${diagram.svg}</div><figcaption class="fde-diagram-caption">${escapeHtml(diagram.caption)}</figcaption></figure>`,
        );
      }
      i++;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim() || 'text';
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      i++; // skip closing fence
      const rawCode = codeLines.join('\n');
      const highlighted = highlightCode(rawCode, lang);
      const encoded = encodeURIComponent(rawCode);
      htmlParts.push(`
        <div class="fde-code-block">
          <div class="fde-code-header">
            <span>${escapeHtml(lang)}</span>
            <button type="button" data-copy-code="${encoded}" class="px-2.5 py-1 rounded text-xs font-sans font-medium text-slate-300 hover:text-white hover:bg-slate-700/80 transition-colors cursor-pointer whitespace-nowrap shrink-0">Copy</button>
          </div>
          <pre><code>${highlighted}</code></pre>
        </div>
      `);
      continue;
    }

    // Horizontal rule
    if (/^[-*_]{3,}$/.test(trimmed)) {
      htmlParts.push('<hr />');
      i++;
      continue;
    }

    // Headings
    const headingMatch = trimmed.match(/^(#{2,4})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length as 2 | 3 | 4;
      const rawText = headingMatch[2].trim();
      const id = uniqueSlug(rawText);
      if (level === 2 || level === 3) {
        toc.push({id, text: rawText.replace(/[`*]/g, ''), level});
      }
      htmlParts.push(`<h${level} id="${id}">${renderInline(rawText)}</h${level}>`);
      i++;
      continue;
    }

    // Blockquote / Editorial Callout
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      const joined = quoteLines.join(' ');
      const calloutMatch = joined.match(/^\*\*([^:*]+):\*\*\s*(.*)$/);
      if (calloutMatch) {
        htmlParts.push(
          `<aside class="fde-callout"><div class="fde-callout-title">${escapeHtml(calloutMatch[1])}</div><p>${renderInline(calloutMatch[2])}</p></aside>`,
        );
      } else {
        htmlParts.push(`<aside class="fde-callout"><p>${renderInline(joined)}</p></aside>`);
      }
      continue;
    }

    // Markdown Table
    if (trimmed.includes('|') && i + 1 < lines.length && /^\s*\|?[\s:-]+\|[\s|:-]*$/.test(lines[i + 1])) {
      const parseRow = (rowStr: string): string[] =>
        rowStr
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((cell) => cell.trim());

      const headers = parseRow(lines[i]);
      i += 2; // skip header + separator
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().includes('|') && lines[i].trim() !== '') {
        rows.push(parseRow(lines[i]));
        i++;
      }
      const thead = `<thead><tr>${headers.map((h) => `<th>${renderInline(h)}</th>`).join('')}</tr></thead>`;
      const tbody = `<tbody>${rows
        .map((r) => `<tr>${headers.map((_h, idx) => `<td class="tabular-nums">${renderInline(r[idx] ?? '')}</td>`).join('')}</tr>`)
        .join('')}</tbody>`;
      htmlParts.push(`<div class="fde-table-wrap"><table>${thead}${tbody}</table></div>`);
      continue;
    }

    // Checklist (- [ ] or - [x])
    if (/^[-*]\s+\[[ xX]\]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+\[[ xX]\]\s+/.test(lines[i].trim())) {
        const text = lines[i].trim().replace(/^[-*]\s+\[[ xX]\]\s+/, '');
        const key = `${moduleId}:check:${checklistIdx}`;
        checklistIdx++;
        const isChecked = checkedSet.has(key);
        items.push(
          `<li><input type="checkbox" data-checklist-key="${key}" ${isChecked ? 'checked' : ''} class="mt-1 h-4 w-4 rounded border-slate-300 dark:border-slate-600 text-blue-700 focus:ring-blue-600 shrink-0 cursor-pointer" /><span class="${isChecked ? 'line-through text-slate-400 dark:text-slate-500' : ''}">${renderInline(text)}</span></li>`,
        );
        i++;
      }
      htmlParts.push(`<ul class="fde-checklist">${items.join('')}</ul>`);
      continue;
    }

    // Unordered list (supports 2+ space nested sub-lists)
    if (/^\s*[-*]\s+/.test(line) && !/^\s*[-*]\s+\[[ xX]\]\s+/.test(line)) {
      const items: string[] = [];
      let subItems: string[] = [];
      const flushSub = () => {
        if (subItems.length > 0 && items.length > 0) {
          const last = items.pop()!;
          items.push(last.replace(/<\/li>$/, `<ul class="mt-2 mb-1">${subItems.join('')}</ul></li>`));
          subItems = [];
        }
      };

      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i]) && !/^\s*[-*]\s+\[[ xX]\]\s+/.test(lines[i])) {
        const currentLine = lines[i];
        const indentMatch = currentLine.match(/^(\s*)[-*]\s+(.*)$/);
        if (!indentMatch) break;
        const indentLen = indentMatch[1].length;
        const text = indentMatch[2];
        if (indentLen >= 2 && items.length > 0) {
          subItems.push(`<li>${renderInline(text)}</li>`);
        } else {
          flushSub();
          items.push(`<li>${renderInline(text)}</li>`);
        }
        i++;
      }
      flushSub();
      htmlParts.push(`<ul>${items.join('')}</ul>`);
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        const text = lines[i].trim().replace(/^\d+\.\s+/, '');
        items.push(`<li>${renderInline(text)}</li>`);
        i++;
      }
      htmlParts.push(`<ol>${items.join('')}</ol>`);
      continue;
    }

    // Paragraph (gather consecutive plain lines)
    const paraLines: string[] = [trimmed];
    i++;
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^(#{2,4}\s|```|>|[-*]\s|\d+\.\s|:::diagram|[-*_]{3,}$)/.test(lines[i].trim())
    ) {
      if (lines[i].includes('|') && i + 1 < lines.length && /^\s*\|?[\s:-]+\|/.test(lines[i + 1])) {
        break;
      }
      paraLines.push(lines[i].trim());
      i++;
    }
    htmlParts.push(`<p>${renderInline(paraLines.join(' '))}</p>`);
  }

  return {
    html: htmlParts.join('\n'),
    toc,
    checklistCount: checklistIdx,
  };
}
