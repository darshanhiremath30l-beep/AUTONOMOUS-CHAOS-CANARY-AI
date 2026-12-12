from typing import Any, Dict, List


_DOM_SCAN_SCRIPT = """
({ includeHidden, maxElements }) => {
  const seen = new Set();
  const candidates = [];

  const MENU_ROLES = new Set([
    'menu', 'menubar', 'menuitem', 'menuitemcheckbox', 'menuitemradio',
    'navigation', 'tab', 'tablist', 'treeitem'
  ]);
  const INPUT_ROLES = new Set([
    'textbox', 'searchbox', 'combobox', 'listbox', 'checkbox',
    'radio', 'switch', 'slider', 'spinbutton'
  ]);
  const BUTTON_ROLES = new Set(['button']);
  const LINK_ROLES = new Set(['link']);
  const FORM_ROLES = new Set(['form']);
  const OTHER_ROLES = new Set(['option', 'gridcell', 'dialog', 'scrollbar']);

  function collectRoots(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT);
    let node = walker.currentNode;
    while (node) {
      if (!seen.has(node)) {
        seen.add(node);
        candidates.push(node);
      }
      if (node.shadowRoot) {
        collectRoots(node.shadowRoot);
      }
      node = walker.nextNode();
    }
  }

  collectRoots(document.documentElement || document.body);

  function sanitizeUrl(raw) {
    if (!raw || typeof raw !== 'string') return null;
    try {
      const u = new URL(raw, window.location.href);
      u.username = '';
      u.password = '';
      return u.toString().slice(0, 300);
    } catch {
      return raw.slice(0, 300);
    }
  }

  function isElementVisible(el) {
    if (!el || !el.getBoundingClientRect) return false;
    const style = window.getComputedStyle(el);
    if (!style) return false;
    if (style.display === 'none' || style.visibility === 'hidden' || parseFloat(style.opacity || '1') === 0) {
      return false;
    }
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  function getAccessibleLabel(el, tag, inputType) {
    const ariaLabel = el.getAttribute('aria-label');
    if (ariaLabel && ariaLabel.trim()) return ariaLabel.trim().slice(0, 255);

    const labelledBy = el.getAttribute('aria-labelledby');
    if (labelledBy) {
      const parts = labelledBy.split(/\\s+/).map((id) => {
        const ref = document.getElementById(id);
        return ref ? (ref.innerText || ref.textContent || '').trim() : '';
      }).filter(Boolean);
      if (parts.length) return parts.join(' ').slice(0, 255);
    }

    if (el.id) {
      try {
        const lbl = document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
        if (lbl) {
          const txt = (lbl.innerText || lbl.textContent || '').replace(/\\s+/g, ' ').trim();
          if (txt) return txt.slice(0, 255);
        }
      } catch {}
    }

    const parentLabel = el.closest && el.closest('label');
    if (parentLabel) {
      const txt = (parentLabel.innerText || parentLabel.textContent || '').replace(/\\s+/g, ' ').trim();
      if (txt) return txt.slice(0, 255);
    }

    if (tag !== 'input' && tag !== 'textarea' && tag !== 'select' && tag !== 'form') {
      const text = (el.innerText || el.textContent || '').replace(/\\s+/g, ' ').trim();
      if (text) return text.slice(0, 255);
    }

    if (tag === 'input' && ['button', 'submit', 'reset'].includes(inputType)) {
      const val = el.getAttribute('value');
      if (val && val.trim()) return val.trim().slice(0, 255);
    }

    const placeholder = el.getAttribute('placeholder');
    if (placeholder && placeholder.trim()) return placeholder.trim().slice(0, 255);

    const title = el.getAttribute('title');
    if (title && title.trim()) return title.trim().slice(0, 255);

    const alt = el.getAttribute('alt');
    if (alt && alt.trim()) return alt.trim().slice(0, 255);

    const name = el.getAttribute('name');
    if (name && name.trim()) return name.trim().slice(0, 255);

    if (el.id) return `#${el.id}`.slice(0, 255);
    return null;
  }

  function isUniqueSelector(sel) {
    try {
      return document.querySelectorAll(sel).length === 1;
    } catch {
      return false;
    }
  }

  function buildSelector(el, tag) {
    for (const attr of ['data-testid', 'data-cy', 'data-test']) {
      const val = el.getAttribute(attr);
      if (val) {
        const sel = `[${attr}="${val.replace(/"/g, '\\\\"')}"]`;
        if (isUniqueSelector(sel)) return sel.slice(0, 512);
      }
    }

    if (el.id) {
      try {
        const idSel = `#${CSS.escape(el.id)}`;
        if (isUniqueSelector(idSel)) return idSel.slice(0, 512);
      } catch {}
    }

    const nameAttr = el.getAttribute('name');
    if (nameAttr) {
      const nameSel = `${tag}[name="${nameAttr.replace(/"/g, '\\\\"')}"]`;
      if (isUniqueSelector(nameSel)) return nameSel.slice(0, 512);
    }

    const ariaLabel = el.getAttribute('aria-label');
    if (ariaLabel && ariaLabel.length <= 80) {
      const ariaSel = `${tag}[aria-label="${ariaLabel.replace(/"/g, '\\\\"')}"]`;
      if (isUniqueSelector(ariaSel)) return ariaSel.slice(0, 512);
    }

    const segments = [];
    let cur = el;
    let depth = 0;
    while (cur && cur.nodeType === Node.ELEMENT_NODE && depth < 6) {
      const curTag = cur.tagName.toLowerCase();
      if (cur.id) {
        try {
          segments.unshift(`#${CSS.escape(cur.id)}`);
          break;
        } catch {}
      }
      let idx = 1;
      let sib = cur.previousElementSibling;
      while (sib) {
        if (sib.tagName === cur.tagName) idx++;
        sib = sib.previousElementSibling;
      }
      segments.unshift(`${curTag}:nth-of-type(${idx})`);
      if (curTag === 'body') break;
      cur = cur.parentElement;
      depth++;
    }
    return segments.join(' > ').slice(0, 512);
  }

  function buildXPath(el) {
    if (el.id) {
      return `//*[@id="${el.id.replace(/"/g, '')}"]`.slice(0, 512);
    }
    const parts = [];
    let cur = el;
    let depth = 0;
    while (cur && cur.nodeType === Node.ELEMENT_NODE && depth < 7) {
      const curTag = cur.tagName.toLowerCase();
      let idx = 1;
      let sib = cur.previousElementSibling;
      while (sib) {
        if (sib.tagName === cur.tagName) idx++;
        sib = sib.previousElementSibling;
      }
      parts.unshift(`${curTag}[${idx}]`);
      if (curTag === 'body') break;
      cur = cur.parentElement;
      depth++;
    }
    return ('/' + parts.join('/')).slice(0, 512);
  }

  function classify(el) {
    const tag = (el.tagName || '').toLowerCase();
    if (!tag || ['html', 'head', 'body', 'script', 'style', 'meta', 'link', 'noscript', 'title'].includes(tag)) {
      return null;
    }

    const role = (el.getAttribute('role') || '').toLowerCase().trim() || null;
    const typeAttr = (el.getAttribute('type') || '').toLowerCase().trim() || null;
    const isContentEditable = el.getAttribute('contenteditable') === 'true' || el.isContentEditable;

    if (tag === 'input' && typeAttr === 'hidden') {
      return null;
    }

    // 1. Forms
    if (tag === 'form' || (role && FORM_ROLES.has(role))) {
      return { category: 'form', tag, elementType: null, role, score: 0.96 };
    }

    // 2. Button inputs & native buttons
    if (tag === 'input' && typeAttr && ['button', 'submit', 'reset', 'image'].includes(typeAttr)) {
      return { category: 'button', tag, elementType: typeAttr, role, score: 0.98 };
    }

    // 3. Inputs / Selects / Textareas / Form controls
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || isContentEditable || (role && INPUT_ROLES.has(role))) {
      return {
        category: 'input',
        tag,
        elementType: typeAttr || (tag === 'select' ? 'select' : tag === 'textarea' ? 'textarea' : isContentEditable ? 'contenteditable' : 'text'),
        role,
        score: 0.97,
      };
    }

    // 4. Menus & Navigation structures
    const hasPopup = el.hasAttribute('aria-haspopup');
    if (tag === 'nav' || tag === 'menu' || tag === 'details' || tag === 'summary' || hasPopup || (role && MENU_ROLES.has(role))) {
      return {
        category: 'menu',
        tag,
        elementType: hasPopup ? el.getAttribute('aria-haspopup') : tag,
        role,
        score: 0.92,
      };
    }

    // 5. Buttons
    if (tag === 'button' || (role && BUTTON_ROLES.has(role))) {
      return { category: 'button', tag, elementType: typeAttr || 'button', role, score: 0.98 };
    }

    // 6. Links
    if ((tag === 'a' && el.hasAttribute('href')) || (role && LINK_ROLES.has(role))) {
      return { category: 'link', tag, elementType: 'anchor', role, score: 0.96 };
    }

    // 7. Other interactive controls (tabindex>=0, onclick, ARIA interactive roles, clickable non-container)
    const hasOnClick = el.hasAttribute('onclick');
    const tabIndex = el.getAttribute('tabindex');
    const hasTabIndex = tabIndex !== null && tabIndex !== '-1';
    const isOtherAria = role && OTHER_ROLES.has(role);

    if (hasOnClick || hasTabIndex || isOtherAria) {
      return { category: 'other_interactive', tag, elementType: hasOnClick ? 'onclick' : 'tabindex', role, score: 0.80 };
    }

    return null;
  }

  const results = [];
  for (const el of candidates) {
    if (results.length >= maxElements) break;

    const info = classify(el);
    if (!info) continue;

    const visible = isElementVisible(el);
    if (!includeHidden && !visible) continue;

    const rect = el.getBoundingClientRect();
    const disabled = Boolean(el.disabled) || el.getAttribute('aria-disabled') === 'true';
    const required = Boolean(el.required) || el.getAttribute('aria-required') === 'true';
    const label = getAccessibleLabel(el, info.tag, info.elementType);
    const autocomplete = (el.getAttribute('autocomplete') || '').toLowerCase();
    const isSensitive = info.elementType === 'password' || autocomplete.includes('password') || autocomplete.includes('cc-');

    const attrs = {};
    if (el.id) attrs.id = el.id.slice(0, 120);
    if (el.getAttribute('name')) attrs.name = el.getAttribute('name').slice(0, 120);
    if (el.getAttribute('data-testid')) attrs.data_testid = el.getAttribute('data-testid').slice(0, 120);
    if (el.getAttribute('placeholder')) attrs.placeholder = el.getAttribute('placeholder').slice(0, 120);
    if (info.tag === 'a' && el.getAttribute('href')) attrs.href = sanitizeUrl(el.getAttribute('href'));
    if (info.tag === 'form') {
      if (el.getAttribute('action')) attrs.action = sanitizeUrl(el.getAttribute('action'));
      attrs.method = (el.getAttribute('method') || 'get').toUpperCase();
    }
    if (isSensitive) attrs.is_sensitive = true;

    let confidence = info.score;
    if (!visible) confidence = Math.max(0.5, confidence - 0.15);
    if (label) confidence = Math.min(1.0, confidence + 0.02);

    results.push({
      category: info.category,
      tag_name: info.tag,
      element_type: info.elementType,
      role: info.role,
      label,
      selector: buildSelector(el, info.tag),
      xpath: buildXPath(el),
      is_visible: visible,
      is_enabled: !disabled,
      is_required: required,
      bounding_box: {
        x: Math.round(rect.x),
        y: Math.round(rect.y),
        width: Math.round(rect.width),
        height: Math.round(rect.height),
      },
      attributes: attrs,
      confidence_score: Number(confidence.toFixed(2)),
    });
  }

  return results;
}
"""


async def extract_interactive_elements(
    page: Any,
    include_hidden: bool = False,
    max_elements: int = 250,
) -> List[Dict[str, Any]]:
    """
    Walk the rendered Playwright DOM (including open shadow roots) in read-only mode
    to identify and classify buttons, links, forms, inputs, menus, and other interactive elements.
    Never captures password or form field values.
    """
    raw_items = await page.evaluate(
        _DOM_SCAN_SCRIPT,
        {"includeHidden": include_hidden, "maxElements": max_elements},
    )
    return raw_items or []
