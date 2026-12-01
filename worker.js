export default {
  async fetch(request) {
    const reqUrl = new URL(request.url);
    const rawItems = reqUrl.searchParams.get("i");
    const title = reqUrl.searchParams.get("t") || "Compra Mercadona";

    // MODO 1: Si viene con ?i=... devolvemos el HTML Schema.org que lee el servidor de Bring!
    if (rawItems !== null && rawItems.trim() !== "") {
      const items = rawItems
        .split(/\||\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean);

      return new Response(renderRecipeHtml(title, items, reqUrl.toString()), {
        headers: {
          "content-type": "text/html; charset=utf-8",
          "cache-control": "public, max-age=3600",
        },
      });
    }

    // MODO 2: Sin parámetros devolvemos la mini-app web para pegar listas desde el móvil
    return new Response(renderAppHtml(), {
      headers: {
        "content-type": "text/html; charset=utf-8",
      },
    });
  },
};

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderRecipeHtml(title, items, currentUrl) {
  const safeTitle = escapeHtml(title);
  const bringDeeplink =
    "https://api.getbring.com/rest/bringrecipes/deeplink?url=" +
    encodeURIComponent(currentUrl) +
    "&source=web&baseQuantity=1&requestedQuantity=1";

  const jsonLd = JSON.stringify({
    "@context": "https://schema.org/",
    "@type": "Recipe",
    name: title,
    author: { "@type": "Person", name: "Lista Semanal" },
    recipeYield: "1",
    recipeIngredient: items,
  }).replace(/</g, "\\u003c");

  const listItems = items
    .map((item) => '<li itemprop="ingredients">' + escapeHtml(item) + "</li>")
    .join("\n      ");

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${safeTitle}</title>
  <script type="application/ld+json">${jsonLd}</script>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; max-width: 600px; margin: 24px auto; padding: 0 16px; color: #263238; }
    .btn { display: inline-block; margin: 16px 0; padding: 14px 20px; background: #4fb186; color: #fff; text-decoration: none; border-radius: 10px; font-weight: 700; }
    ul { line-height: 1.7; padding-left: 20px; }
  </style>
</head>
<body>
  <div itemscope itemtype="http://schema.org/Recipe">
    <h1 itemprop="name">${safeTitle}</h1>
    <div><span>Por: </span><span itemprop="author">Lista Semanal</span></div>
    <div><span>Raciones: </span><span itemprop="yield">1</span></div>
    <a class="btn" href="${escapeHtml(bringDeeplink)}">Importar ${items.length} productos en Bring!</a>
    <ul>
      ${listItems}
    </ul>
  </div>
</body>
</html>`;
}

function renderAppHtml() {
  return String.raw`<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Pasar lista a Bring!</title>
  <style>
    :root { --bg: #f4f6f7; --card: #ffffff; --primary: #4fb186; --dark: #37474f; --muted: #607d8b; --border: #dce3e6; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: var(--bg); color: var(--dark); padding: 16px; }
    .wrap { max-width: 640px; margin: 0 auto; }
    .card { background: var(--card); border-radius: 14px; padding: 18px; box-shadow: 0 2px 10px rgba(0,0,0,0.06); margin-bottom: 14px; }
    h1 { margin: 0 0 6px; font-size: 1.35rem; }
    p.sub { margin: 0 0 14px; color: var(--muted); font-size: 0.9rem; }
    label { display: block; font-weight: 600; font-size: 0.85rem; margin-bottom: 6px; }
    input[type="text"], textarea { width: 100%; border: 1px solid var(--border); border-radius: 10px; padding: 10px 12px; font-size: 0.95rem; font-family: inherit; }
    textarea { min-height: 170px; resize: vertical; }
    .row { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 12px; }
    button { border: 0; border-radius: 10px; padding: 12px 16px; font-size: 0.95rem; font-weight: 700; cursor: pointer; }
    .btn-primary { background: var(--primary); color: #fff; flex: 1; min-width: 180px; }
    .btn-primary:disabled { opacity: 0.45; cursor: not-allowed; }
    .btn-sec { background: #e8eef0; color: var(--dark); }
    .opt { display: flex; align-items: center; gap: 8px; margin-top: 10px; font-size: 0.88rem; color: var(--muted); }
    .list { list-style: none; padding: 0; margin: 12px 0 0; max-height: 360px; overflow-y: auto; }
    .list li { display: flex; align-items: center; gap: 10px; padding: 8px 4px; border-bottom: 1px solid #f0f3f4; font-size: 0.95rem; }
    .list li:last-child { border-bottom: 0; }
    .list input[type="checkbox"] { width: 18px; height: 18px; accent-color: var(--primary); }
    .badge { background: #e3f5ec; color: #246b4b; padding: 2px 8px; border-radius: 999px; font-size: 0.8rem; font-weight: 700; }
    .warn { background: #fff4e5; color: #8a4b08; padding: 10px 12px; border-radius: 10px; font-size: 0.85rem; margin-top: 10px; display: none; }
    .status { font-size: 0.85rem; color: var(--primary); font-weight: 600; margin-top: 8px; min-height: 1.2em; }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="card">
      <h1>Pasar lista a Bring!</h1>
      <p class="sub">Pega la lista de la compra (incluso con casillas o secciones), desmarca lo que ya tengas y pulsa el botón.</p>
      <label for="title">Nombre de la lista</label>
      <input id="title" type="text" value="Compra Mercadona">
      <label for="raw" style="margin-top:12px;">Ingredientes (uno por línea)</label>
      <textarea id="raw" placeholder="Pega aquí la lista de la compra..."></textarea>
      <label class="opt">
        <input id="reorderQty" type="checkbox" checked>
        Mover cantidades al principio (ej. "Calabacines (3 unidades)" → "3 unidades Calabacines") para que Bring! detecte mejor iconos y cantidades.
      </label>
      <div class="row">
        <button class="btn-sec" type="button" id="pasteBtn">Pegar portapapeles</button>
        <button class="btn-sec" type="button" id="clearBtn">Limpiar</button>
      </div>
    </div>

    <div class="card">
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <strong>Vista previa</strong>
        <span class="badge" id="countBadge">0 productos</span>
      </div>
      <div class="warn" id="lenWarn">La lista es muy larga para un único enlace. Se enviará en 2 bloques rápidos para que Bring! no recorte ningún producto.</div>
      <ul class="list" id="preview"></ul>
      <div class="row" id="actions">
        <button class="btn-primary" type="button" id="sendBtn" disabled>Abrir en Bring!</button>
        <button class="btn-sec" type="button" id="copyLinkBtn" disabled>Copiar enlace</button>
      </div>
      <div class="status" id="status"></div>
    </div>
  </div>

  <script>
    var rawEl = document.getElementById('raw');
    var titleEl = document.getElementById('title');
    var reorderEl = document.getElementById('reorderQty');
    var previewEl = document.getElementById('preview');
    var countBadge = document.getElementById('countBadge');
    var sendBtn = document.getElementById('sendBtn');
    var copyLinkBtn = document.getElementById('copyLinkBtn');
    var lenWarn = document.getElementById('lenWarn');
    var statusEl = document.getElementById('status');

    var parsedItems = [];

    function cleanLine(line, reorderQty) {
      var s = line.trim();
      if (!s) return null;
      // Ignorar separadores y cabeceras de sección
      if (/^[-_=*#]{2,}/.test(s)) return null;
      if (/^---.*---$/.test(s)) return null;

      var hasBullet = /^([*\-•]|\[\s*\]|\d+\.)\s*/.test(s);
      // Quitar viñetas, casillas y negritas markdown
      s = s.replace(/^([*\-•]\s*)?(\[[ xX]?\]\s*)?/, '');
      s = s.replace(/\*\*/g, '').replace(/🛒/g, '').trim();

      // Ignorar títulos de sección sueltos sin viñeta
      if (!hasBullet && /^(frutería|pescadería|carnicería|lácteos|despensa|congelados|opcional|charcutería|panadería)/i.test(s)) {
        return null;
      }

      // Limpiar notas tras guion largo dentro de paréntesis: "(3 lomos — cena martes)" -> "(3 lomos)"
      s = s.replace(/\(([^)]*?)\s*[—–]\s*[^)]*\)/g, '($1)').trim();
      // Quitar paréntesis vacíos o notas tipo "(opcional)"
      s = s.replace(/\((opcional|si falta|solo si[^)]*)\)/gi, '').trim();

      if (reorderQty) {
        var m = s.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
        if (m) {
          var name = m[1].trim();
          var extra = m[2].trim();
          if (/^(\d|un|una|pack|bote|bolsa|malla|docena|tarrina|bandeja|paquete|lata|brik|lomo|filete)/i.test(extra)) {
            s = extra + ' ' + name;
          } else {
            s = name;
          }
        }
      }
      return s.trim() || null;
    }

    function buildBringUrl(items, customTitle) {
      var recipeUrl = window.location.origin + '/?t=' + encodeURIComponent(customTitle) + '&i=' + encodeURIComponent(items.join('|'));
      return 'https://api.getbring.com/rest/bringrecipes/deeplink?url=' + encodeURIComponent(recipeUrl) + '&source=web&baseQuantity=1&requestedQuantity=1';
    }

    function getSelectedItems() {
      var checks = previewEl.querySelectorAll('input[type="checkbox"]');
      var out = [];
      for (var i = 0; i < checks.length; i++) {
        if (checks[i].checked) out.push(parsedItems[i]);
      }
      return out;
    }

    function updateButtons() {
      var selected = getSelectedItems();
      countBadge.textContent = selected.length + ' productos';
      sendBtn.disabled = selected.length === 0;
      copyLinkBtn.disabled = selected.length === 0;
      var url = selected.length ? buildBringUrl(selected, titleEl.value.trim() || 'Compra Mercadona') : '';
      lenWarn.style.display = url.length > 3500 ? 'block' : 'none';
      sendBtn.textContent = selected.length ? 'Abrir en Bring! (' + selected.length + ')' : 'Abrir en Bring!';
    }

    function renderPreview() {
      var lines = rawEl.value.split(/\r?\n/);
      parsedItems = [];
      for (var i = 0; i < lines.length; i++) {
        var cleaned = cleanLine(lines[i], reorderEl.checked);
        if (cleaned) parsedItems.push(cleaned);
      }
      previewEl.innerHTML = '';
      for (var j = 0; j < parsedItems.length; j++) {
        var li = document.createElement('li');
        var cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.checked = true;
        cb.addEventListener('change', updateButtons);
        var span = document.createElement('span');
        span.textContent = parsedItems[j];
        li.appendChild(cb);
        li.appendChild(span);
        previewEl.appendChild(li);
      }
      updateButtons();
    }

    rawEl.addEventListener('input', renderPreview);
    reorderEl.addEventListener('change', renderPreview);
    titleEl.addEventListener('input', updateButtons);

    document.getElementById('pasteBtn').addEventListener('click', function() {
      if (navigator.clipboard && navigator.clipboard.readText) {
        navigator.clipboard.readText().then(function(txt) {
          rawEl.value = txt;
          renderPreview();
          statusEl.textContent = 'Lista pegada.';
        }).catch(function() {
          statusEl.textContent = 'Pega manualmente manteniendo pulsado en el cuadro.';
        });
      } else {
        statusEl.textContent = 'Pega manualmente manteniendo pulsado en el cuadro.';
      }
    });

    document.getElementById('clearBtn').addEventListener('click', function() {
      rawEl.value = '';
      statusEl.textContent = '';
      renderPreview();
    });

    sendBtn.addEventListener('click', function() {
      var selected = getSelectedItems();
      if (!selected.length) return;
      var t = titleEl.value.trim() || 'Compra Mercadona';
      var fullUrl = buildBringUrl(selected, t);
      if (fullUrl.length > 3500) {
        var half = Math.ceil(selected.length / 2);
        window.open(buildBringUrl(selected.slice(0, half), t + ' (1/2)'), '_blank');
        statusEl.textContent = 'Bloque 1 abierto. Cuando lo guardes en Bring!, vuelve y pulsa de nuevo para el bloque 2.';
        // Desmarcamos el primer bloque para que el siguiente toque envíe el resto
        var checks = previewEl.querySelectorAll('input[type="checkbox"]');
        var unchecked = 0;
        for (var k = 0; k < checks.length && unchecked < half; k++) {
          if (checks[k].checked) { checks[k].checked = false; unchecked++; }
        }
        updateButtons();
      } else {
        window.location.href = fullUrl;
      }
    });

    copyLinkBtn.addEventListener('click', function() {
      var selected = getSelectedItems();
      if (!selected.length) return;
      var url = buildBringUrl(selected, titleEl.value.trim() || 'Compra Mercadona');
      navigator.clipboard.writeText(url).then(function() {
        statusEl.textContent = 'Enlace de Bring! copiado (puedes enviárselo a Sandra por WhatsApp).';
      });
    });

    renderPreview();
  </script>
</body>
</html>`;
}
