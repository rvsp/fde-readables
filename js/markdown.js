(function (global) {
  'use strict';

  function escapeHtml(raw) {
    return String(raw)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function slugify(text) {
    return String(text)
      .toLowerCase()
      .replace(/[`*_~]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }

  var KEYWORDS = {
    python: new Set([
      'import', 'from', 'as', 'def', 'async', 'await', 'class', 'return', 'if', 'elif', 'else',
      'for', 'in', 'while', 'try', 'except', 'finally', 'raise', 'with', 'yield', 'pass', 'break',
      'continue', 'lambda', 'True', 'False', 'None', 'not', 'and', 'or', 'is'
    ]),
    sql: new Set([
      'SELECT', 'FROM', 'WHERE', 'WITH', 'RECURSIVE', 'AS', 'JOIN', 'LEFT', 'RIGHT', 'INNER',
      'OUTER', 'ON', 'GROUP', 'BY', 'ORDER', 'LIMIT', 'OVER', 'PARTITION', 'DESC', 'ASC',
      'AND', 'OR', 'NOT', 'NULL', 'IS', 'TRUE', 'FALSE', 'UNION', 'ALL', 'ROWS', 'BETWEEN',
      'PRECEDING', 'CURRENT', 'ROW', 'CASE', 'WHEN', 'THEN', 'END', 'INSERT', 'INTO',
      'VALUES', 'ON', 'CONFLICT', 'DO', 'UPDATE', 'SET', 'CREATE', 'INDEX', 'USING', 'IF',
      'EXISTS', 'TABLE', 'VIEW', 'ANALYZE', 'EXPLAIN', 'BUFFERS', 'QUALIFY', 'HAVING'
    ]),
    hcl: new Set([
      'terraform', 'required_version', 'backend', 'module', 'output', 'variable', 'resource',
      'provider', 'locals', 'data', 'true', 'false', 'string', 'list', 'bool', 'number'
    ]),
    dockerfile: new Set([
      'FROM', 'AS', 'COPY', 'WORKDIR', 'RUN', 'ENV', 'USER', 'EXPOSE', 'CMD', 'ENTRYPOINT', 'ARG'
    ]),
    yaml: new Set(['true', 'false', 'null']),
    bash: new Set(['cd', 'uv', 'export', 'echo', 'if', 'then', 'fi', 'set', 'docker', 'terraform', 'pytest', 'dbt']),
    json: new Set(['true', 'false', 'null']),
    javascript: new Set([
      'const', 'let', 'var', 'function', 'return', 'if', 'else', 'for', 'while', 'async', 'await',
      'try', 'catch', 'throw', 'new', 'true', 'false', 'null', 'undefined'
    ])
  };

  function highlightCode(code, lang) {
    var normalized = String(lang || 'text').toLowerCase();
    if (normalized === 'text' || normalized === 'markdown' || normalized === 'md' || normalized === 'http') {
      return escapeHtml(code);
    }

    var kwSet = KEYWORDS[normalized] || new Set();
    var pattern;
    if (normalized === 'sql') {
      pattern = /(--[^\n]*)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|\b([A-Za-z_][A-Za-z0-9_]*)\b|\b(\d+(?:\.\d+)?)\b/gm;
    } else if (normalized === 'json') {
      pattern = /("(?:[^"\\]|\\.)*")|\b(true|false|null)\b|\b(\d+(?:\.\d+)?)\b/gm;
    } else if (normalized === 'javascript') {
      pattern = /(\/\/[^\n]*)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`)|\b([A-Za-z_][A-Za-z0-9_]*)\b|\b(\d+(?:\.\d+)?)\b/gm;
    } else {
      pattern = /(#[^\n]*)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|\b([A-Za-z_][A-Za-z0-9_]*)\b|\b(\d+(?:\.\d+)?)\b/gm;
    }

    var out = '';
    var lastIndex = 0;
    var match;
    while ((match = pattern.exec(code)) !== null) {
      if (match.index > lastIndex) {
        out += escapeHtml(code.slice(lastIndex, match.index));
      }
      if (normalized === 'json') {
        if (match[1]) {
          out += '<span class="tok-str">' + escapeHtml(match[1]) + '</span>';
        } else if (match[2]) {
          out += '<span class="tok-kw">' + escapeHtml(match[2]) + '</span>';
        } else if (match[3]) {
          out += '<span class="tok-num">' + escapeHtml(match[3]) + '</span>';
        } else {
          out += escapeHtml(match[0]);
        }
      } else {
        var comment = match[1];
        var str = match[2];
        var ident = match[3];
        var num = match[4];
        if (comment) {
          out += '<span class="tok-com">' + escapeHtml(comment) + '</span>';
        } else if (str) {
          out += '<span class="tok-str">' + escapeHtml(str) + '</span>';
        } else if (ident && kwSet.has(ident)) {
          out += '<span class="tok-kw">' + escapeHtml(ident) + '</span>';
        } else if (num) {
          out += '<span class="tok-num">' + escapeHtml(num) + '</span>';
        } else {
          out += escapeHtml(match[0]);
        }
      }
      lastIndex = pattern.lastIndex;
    }
    if (lastIndex < code.length) {
      out += escapeHtml(code.slice(lastIndex));
    }
    return out;
  }

  function renderInline(raw) {
    var parts = String(raw).split(/(`[^`]+`)/g);
    return parts.map(function (part) {
      if (part.charAt(0) === '`' && part.charAt(part.length - 1) === '`' && part.length >= 2) {
        return '<code>' + escapeHtml(part.slice(1, -1)) + '</code>';
      }
      var out = escapeHtml(part);
      out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, function (_m, label, url) {
        var cleanUrl = url.trim();
        var safe =
          cleanUrl.indexOf('https://') === 0 ||
          cleanUrl.indexOf('http://') === 0 ||
          cleanUrl.indexOf('#') === 0 ||
          cleanUrl.indexOf('/') === 0;
        if (!safe) return label;
        var external = cleanUrl.indexOf('http') === 0;
        return '<a href="' + cleanUrl + '"' + (external ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' + label + '</a>';
      });
      out = out.replace(/\*\*\*([^*]+)\*\*\*/g, '<strong><em>$1</em></strong>');
      out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
      out = out.replace(/(^|[^*])\*([^*]+)\*(?!\*)/g, '$1<em>$2</em>');
      out = out.replace(/(^|[^A-Za-z0-9_])_([^_]+)_(?![A-Za-z0-9_])/g, '$1<em>$2</em>');
      return out;
    }).join('');
  }

  function renderMarkdown(markdown, moduleId, checkedSet) {
    var diagrams = global.FDE_DIAGRAMS || {};
    var lines = String(markdown || '').replace(/\r\n/g, '\n').split('\n');
    var htmlParts = [];
    var toc = [];
    var usedSlugs = new Map();
    var checklistIdx = 0;

    function uniqueSlug(base) {
      var clean = slugify(base) || 'section';
      var count = usedSlugs.get(clean) || 0;
      usedSlugs.set(clean, count + 1);
      return count === 0 ? clean : clean + '-' + (count + 1);
    }

    var i = 0;
    while (i < lines.length) {
      var line = lines[i];
      var trimmed = line.trim();

      if (!trimmed) {
        i++;
        continue;
      }

      var diagramMatch = trimmed.match(/^:::diagram\{id="([^"]+)"\}:::$/);
      if (diagramMatch) {
        var diagram = diagrams[diagramMatch[1]];
        if (diagram) {
          htmlParts.push(
            '<figure class="fde-diagram-frame">' +
            '<div class="fde-diagram-canvas">' + diagram.svg + '</div>' +
            '<figcaption class="fde-diagram-caption">' + escapeHtml(diagram.caption) + '</figcaption>' +
            '</figure>'
          );
        }
        i++;
        continue;
      }

      if (trimmed.indexOf('```') === 0) {
        var lang = trimmed.slice(3).trim() || 'text';
        var codeLines = [];
        i++;
        while (i < lines.length && lines[i].trim().indexOf('```') !== 0) {
          codeLines.push(lines[i]);
          i++;
        }
        i++;
        var rawCode = codeLines.join('\n');
        var highlighted = highlightCode(rawCode, lang);
        var encoded = encodeURIComponent(rawCode);
        htmlParts.push(
          '<div class="fde-code-block">' +
          '<div class="fde-code-header">' +
          '<span>' + escapeHtml(lang) + '</span>' +
          '<button type="button" data-copy-code="' + encoded + '" class="copy-code-btn">Copy</button>' +
          '</div>' +
          '<pre><code>' + highlighted + '</code></pre>' +
          '</div>'
        );
        continue;
      }

      if (/^[-*_]{3,}$/.test(trimmed)) {
        htmlParts.push('<hr />');
        i++;
        continue;
      }

      var headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
      if (headingMatch) {
        var level = headingMatch[1].length;
        var rawText = headingMatch[2].trim();
        var id = uniqueSlug(rawText);
        if (level === 2 || level === 3) {
          toc.push({ id: id, text: rawText.replace(/[`*]/g, ''), level: level });
        }
        htmlParts.push('<h' + level + ' id="' + id + '">' + renderInline(rawText) + '</h' + level + '>');
        i++;
        continue;
      }

      if (trimmed.charAt(0) === '>') {
        var quoteLines = [];
        while (i < lines.length && lines[i].trim().charAt(0) === '>') {
          quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
          i++;
        }
        var joined = quoteLines.join(' ');
        var calloutMatch = joined.match(/^\*\*([^:*]+):\*\*\s*(.*)$/);
        if (calloutMatch) {
          htmlParts.push(
            '<aside class="fde-callout"><div class="fde-callout-title">' +
            escapeHtml(calloutMatch[1]) +
            '</div><p>' + renderInline(calloutMatch[2]) + '</p></aside>'
          );
        } else {
          htmlParts.push('<aside class="fde-callout"><p>' + renderInline(joined) + '</p></aside>');
        }
        continue;
      }

      if (trimmed.indexOf('|') !== -1 && i + 1 < lines.length && /^\s*\|?[\s:-]+\|[\s|:-]*$/.test(lines[i + 1])) {
        var parseRow = function (rowStr) {
          return rowStr.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(function (c) {
            return c.trim();
          });
        };
        var headers = parseRow(lines[i]);
        i += 2;
        var rows = [];
        while (i < lines.length && lines[i].trim().indexOf('|') !== -1 && lines[i].trim() !== '') {
          rows.push(parseRow(lines[i]));
          i++;
        }
        var thead = '<thead><tr>' + headers.map(function (h) { return '<th>' + renderInline(h) + '</th>'; }).join('') + '</tr></thead>';
        var tbody = '<tbody>' + rows.map(function (r) {
          return '<tr>' + headers.map(function (_h, idx) {
            return '<td class="tabular-nums">' + renderInline(r[idx] !== undefined ? r[idx] : '') + '</td>';
          }).join('') + '</tr>';
        }).join('') + '</tbody>';
        htmlParts.push('<div class="fde-table-wrap"><table>' + thead + tbody + '</table></div>');
        continue;
      }

      if (/^[-*]\s+\[[ xX]\]\s+/.test(trimmed)) {
        var checkItems = [];
        while (i < lines.length && /^[-*]\s+\[[ xX]\]\s+/.test(lines[i].trim())) {
          var text = lines[i].trim().replace(/^[-*]\s+\[[ xX]\]\s+/, '');
          var key = moduleId + ':check:' + checklistIdx;
          checklistIdx++;
          var isChecked = checkedSet && checkedSet.has(key);
          checkItems.push(
            '<li><input type="checkbox" data-checklist-key="' + key + '" ' +
            (isChecked ? 'checked ' : '') +
            'class="fde-check-input" /><span class="' +
            (isChecked ? 'is-checked' : '') + '">' + renderInline(text) + '</span></li>'
          );
          i++;
        }
        htmlParts.push('<ul class="fde-checklist">' + checkItems.join('') + '</ul>');
        continue;
      }

      if (/^\s*[-*]\s+/.test(line) && !/^\s*[-*]\s+\[[ xX]\]\s+/.test(line)) {
        var listItems = [];
        var subItems = [];
        var flushSub = function () {
          if (subItems.length > 0 && listItems.length > 0) {
            var last = listItems.pop();
            listItems.push(last.replace(/<\/li>$/, '<ul>' + subItems.join('') + '</ul></li>'));
            subItems = [];
          }
        };
        while (i < lines.length && /^\s*[-*]\s+/.test(lines[i]) && !/^\s*[-*]\s+\[[ xX]\]\s+/.test(lines[i])) {
          var indentMatch = lines[i].match(/^(\s*)[-*]\s+(.*)$/);
          if (!indentMatch) break;
          if (indentMatch[1].length >= 2 && listItems.length > 0) {
            subItems.push('<li>' + renderInline(indentMatch[2]) + '</li>');
          } else {
            flushSub();
            listItems.push('<li>' + renderInline(indentMatch[2]) + '</li>');
          }
          i++;
        }
        flushSub();
        htmlParts.push('<ul>' + listItems.join('') + '</ul>');
        continue;
      }

      if (/^\d+\.\s+/.test(trimmed)) {
        var ordItems = [];
        while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
          ordItems.push('<li>' + renderInline(lines[i].trim().replace(/^\d+\.\s+/, '')) + '</li>');
          i++;
        }
        htmlParts.push('<ol>' + ordItems.join('') + '</ol>');
        continue;
      }

      var paraLines = [trimmed];
      i++;
      while (
        i < lines.length &&
        lines[i].trim() !== '' &&
        !/^(#{1,4}\s|```|>|[-*]\s|\d+\.\s|:::diagram|[-*_]{3,}$)/.test(lines[i].trim())
      ) {
        if (lines[i].indexOf('|') !== -1 && i + 1 < lines.length && /^\s*\|?[\s:-]+\|/.test(lines[i + 1])) {
          break;
        }
        paraLines.push(lines[i].trim());
        i++;
      }
      htmlParts.push('<p>' + renderInline(paraLines.join(' ')) + '</p>');
    }

    return {
      html: htmlParts.join('\n'),
      toc: toc,
      checklistCount: checklistIdx
    };
  }

  global.FDE_MARKDOWN = {
    escapeHtml: escapeHtml,
    slugify: slugify,
    renderMarkdown: renderMarkdown
  };
})(window);
