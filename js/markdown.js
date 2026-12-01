/* Zero-dependency safe Markdown renderer with XSS escaping */
window.MarkdownEngine = (() => {
  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function sanitizeUrl(url) {
    const trimmed = String(url || '').trim();
    if (/^(https?:\/\/|mailto:|\.?\/|assets\/)/i.test(trimmed)) {
      return trimmed.replace(/"/g, '%22');
    }
    return '#';
  }

  function renderInline(raw) {
    let text = escapeHtml(raw);
    const codeTokens = [];

    text = text.replace(/`([^`]+)`/g, (_, code) => {
      const idx = codeTokens.length;
      codeTokens.push(`<code>${code}</code>`);
      return `@@CODE_${idx}@@`;
    });

    text = text.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_, alt, url) => {
      const safe = sanitizeUrl(url);
      return `<figure class="md-figure"><img src="${safe}" alt="${alt}" loading="lazy" />${alt ? `<figcaption>${alt}</figcaption>` : ''}</figure>`;
    });

    text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, url) => {
      const safe = sanitizeUrl(url);
      const isExternal = /^https?:\/\//i.test(safe);
      return `<a href="${safe}"${isExternal ? ' target="_blank" rel="noopener noreferrer"' : ''}>${label}</a>`;
    });

    text = text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    text = text.replace(/__([^_]+)__/g, '<strong>$1</strong>');
    text = text.replace(/~~([^~]+)~~/g, '<del>$1</del>');
    text = text.replace(/(^|[\s(（【])\*([^*]+)\*(?=[\s).,。，；：！？）】]|$)/g, '$1<em>$2</em>');

    text = text.replace(/@@CODE_(\d+)@@/g, (_, idx) => codeTokens[Number(idx)] || '');
    return text;
  }

  function render(markdown) {
    if (!markdown || !String(markdown).trim()) return '';
    const lines = String(markdown).replace(/\r\n/g, '\n').split('\n');
    const html = [];
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];

      // Fenced code block
      if (/^```/.test(line.trim())) {
        const lang = escapeHtml(line.trim().slice(3).trim());
        const codeLines = [];
        i++;
        while (i < lines.length && !/^```/.test(lines[i].trim())) {
          codeLines.push(escapeHtml(lines[i]));
          i++;
        }
        i++; // skip closing fence
        html.push(`<pre class="md-pre"><code${lang ? ` data-lang="${lang}"` : ''}>${codeLines.join('\n')}</code></pre>`);
        continue;
      }

      // Blank line
      if (!line.trim()) {
        i++;
        continue;
      }

      // Horizontal rule
      if (/^(\*{3,}|-{3,}|_{3,})$/.test(line.trim())) {
        html.push('<hr class="md-hr" />');
        i++;
        continue;
      }

      // Headings
      const headingMatch = line.match(/^(#{1,4})\s+(.+)$/);
      if (headingMatch) {
        const level = headingMatch[1].length;
        html.push(`<h${level} class="md-h${level}">${renderInline(headingMatch[2].trim())}</h${level}>`);
        i++;
        continue;
      }

      // Blockquote
      if (/^>\s?/.test(line)) {
        const quoteLines = [];
        while (i < lines.length && /^>\s?/.test(lines[i])) {
          quoteLines.push(lines[i].replace(/^>\s?/, ''));
          i++;
        }
        html.push(`<blockquote class="md-quote">${render(quoteLines.join('\n'))}</blockquote>`);
        continue;
      }

      // Markdown table
      if (line.includes('|') && i + 1 < lines.length && /^\s*\|?[\s:-]+\|[\s|:-]*$/.test(lines[i + 1])) {
        const parseRow = (row) =>
          row
            .trim()
            .replace(/^\|/, '')
            .replace(/\|$/, '')
            .split('|')
            .map((c) => c.trim());
        const headers = parseRow(line);
        i += 2;
        const bodyRows = [];
        while (i < lines.length && lines[i].includes('|') && lines[i].trim()) {
          bodyRows.push(parseRow(lines[i]));
          i++;
        }
        const thead = `<thead><tr>${headers.map((h) => `<th>${renderInline(h)}</th>`).join('')}</tr></thead>`;
        const tbody = `<tbody>${bodyRows
          .map((r) => `<tr>${r.map((c) => `<td>${renderInline(c)}</td>`).join('')}</tr>`)
          .join('')}</tbody>`;
        html.push(`<div class="md-table-wrap"><table class="md-table">${thead}${tbody}</table></div>`);
        continue;
      }

      // Unordered / Task list
      if (/^\s*[-*+]\s+/.test(line)) {
        const items = [];
        let isTaskList = false;
        while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
          const content = lines[i].replace(/^\s*[-*+]\s+/, '');
          const taskMatch = content.match(/^\[( |x|X)\]\s+(.*)$/);
          if (taskMatch) {
            isTaskList = true;
            const checked = taskMatch[1].toLowerCase() === 'x';
            items.push(
              `<li class="md-task-item ${checked ? 'is-checked' : ''}"><span class="md-checkbox" aria-hidden="true">${checked ? '✓' : ''}</span><span>${renderInline(taskMatch[2])}</span></li>`
            );
          } else {
            items.push(`<li>${renderInline(content)}</li>`);
          }
          i++;
        }
        html.push(`<ul class="md-ul${isTaskList ? ' md-task-list' : ''}">${items.join('')}</ul>`);
        continue;
      }

      // Ordered list
      if (/^\s*\d+\.\s+/.test(line)) {
        const items = [];
        while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
          const content = lines[i].replace(/^\s*\d+\.\s+/, '');
          items.push(`<li>${renderInline(content)}</li>`);
          i++;
        }
        html.push(`<ol class="md-ol">${items.join('')}</ol>`);
        continue;
      }

      // Paragraph
      const paraLines = [];
      while (
        i < lines.length &&
        lines[i].trim() &&
        !/^(#{1,4}\s+|>\s?|```|\s*[-*+]\s+|\s*\d+\.\s+|(\*{3,}|-{3,}|_{3,})$)/.test(lines[i])
      ) {
        paraLines.push(renderInline(lines[i]));
        i++;
      }
      html.push(`<p class="md-p">${paraLines.join('<br />')}</p>`);
    }

    return html.join('\n');
  }

  function toPlainText(markdown) {
    return String(markdown || '')
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/!\[[^\]]*\]\([^)]+\)/g, ' ')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/^#{1,6}\s+/gm, '')
      .replace(/^>\s?/gm, '')
      .replace(/[-*+]\s+\[[ xX]\]\s+/g, '')
      .replace(/[*_~`#]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function countWords(markdown) {
    const plain = toPlainText(markdown);
    if (!plain) return 0;
    const cjk = (plain.match(/[\u4e00-\u9fff]/g) || []).length;
    const nonCjkWords = (plain.replace(/[\u4e00-\u9fff]/g, ' ').match(/[A-Za-z0-9]+/g) || []).length;
    return cjk + nonCjkWords;
  }

  function excerpt(markdown, maxLen = 110) {
    const plain = toPlainText(markdown);
    if (plain.length <= maxLen) return plain;
    return plain.slice(0, maxLen).trim() + '…';
  }

  return { render, escapeHtml, toPlainText, countWords, excerpt };
})();
