// Fixed elements use layout coordinates. The keyboard can shrink the visible
// rectangle, pan it, or resize the entire WebView (no additional offset).
export function viewportBox(layoutHeight, visual, telegramHeight) {
  const height = Math.max(1, layoutHeight);
  const top = Math.max(0, Math.min(height - 1, visual?.offsetTop || 0));
  // Telegram reports a height, not a bottom coordinate. Both APIs may
  // report the same keyboard reduction while iOS pans to the focused input.
  const bottom = Math.min(height, top + Math.min(visual?.height || height,
    telegramHeight > 0 ? telegramHeight : height));
  return {top, visible: bottom - top, inset: height - bottom};
}

// Match the safe-area intersection used by --room in comfort.css.
export function usableHeight(box, safeTop = 0, safeBottom = 0) {
  return Math.max(0, box.visible - Math.max(0, safeTop - box.top) - Math.max(0, safeBottom - box.inset));
}

export function fieldDelta(rect, top, bottom) {
  if (rect.top < top) return rect.top - top;
  if (rect.bottom > bottom) return Math.min(rect.top - top, rect.bottom - bottom);
  return 0;
}

const editor = 'input:not([readonly]):not([type=hidden],[type=range],[type=checkbox],[type=radio],[type=file],[type=button],[type=submit]),textarea,select';
const closing = new WeakMap();
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let frame = 0, settle, lastBox, reveal = false, release;

function cancelReveal() {
  reveal = false;
  clearTimeout(settle);
}

export function refreshViewport(ensureField = false) {
  reveal ||= ensureField;
  if (!frame) frame = requestAnimationFrame(syncViewport);
}

function syncViewport() {
  frame = 0;
  const html = document.documentElement, field = document.activeElement;
  const tg = globalThis.Telegram?.WebApp;
  const box = viewportBox(window.innerHeight, window.visualViewport, tg?.initData ? tg.viewportHeight : 0);
  const inDialog = !!document.querySelector('dialog[open]');
  const extraTop = parseFloat(html.style.getPropertyValue('--content-top'))||0;
  const extraBottom = (tg?.safeAreaInset?.bottom || 0) + (tg?.contentSafeAreaInset?.bottom || 0);
  const editing = field?.matches(editor);
  if (editing) {
    resizing.get(field.closest('dialog'))?.cancel();
    clearTimeout(release);
    html.classList.add('editing-field');
  } else if (html.classList.contains('editing-field')) {
    clearTimeout(release);
    // Keep the bar out of the way until the keyboard has finished retracting.
    release = setTimeout(() => {
      if (!document.activeElement?.matches(editor)) html.classList.remove('editing-field');
    }, 140);
  }
  if (!lastBox || box.visible !== lastBox.visible || box.top !== lastBox.top || box.inset !== lastBox.inset) {
    html.style.setProperty('--visible-height', box.visible + 'px');
    html.style.setProperty('--visible-top', box.top + 'px');
    html.style.setProperty('--keyboard-offset', box.inset + 'px');
    lastBox = box;
  }
  html.classList.toggle('short-view', usableHeight(box, extraTop, extraBottom) < 350);
  html.classList.toggle('modal-open', inDialog);
  if (editing && reveal) {
    clearTimeout(settle);
    settle = setTimeout(() => {
      if (field !== document.activeElement || !field.isConnected) return;
      const dialog = field.closest('dialog');
      if (dialog && (!dialog.open || closing.has(dialog))) return;
      const header = dialog?.querySelector('.sheet-header');
      const footer = dialog?.querySelector('.sheet-footer');
      const margin = 12;
      const hint = field.dataset.validationHint && document.getElementById(field.dataset.validationHint);
      const safe = !dialog && document.querySelector('.app-shell');
      const top = dialog ? Math.max(lastBox.top,header?.getBoundingClientRect().bottom || 0)
        : Math.max(lastBox.top, extraTop, safe ? parseFloat(getComputedStyle(safe).paddingTop) || 0 : 0);
      let bottom = lastBox.top + lastBox.visible;
      if (dialog) bottom = Math.min(bottom, dialog.getBoundingClientRect().bottom, footer?.getBoundingClientRect().top ?? Infinity);
      const rect=field.getBoundingClientRect();
      const bounds={top:rect.top,bottom:hint?hint.getBoundingClientRect().bottom:rect.bottom};
      const delta = fieldDelta(bounds, top + margin, bottom - margin);
      if (Math.abs(delta) > 1) (dialog || window).scrollBy({top:delta,behavior:reduce()?'instant':'smooth'});
    }, 75);
  }
  reveal = false;
}

export function watchViewport() {
  const ensure = () => refreshViewport(true);
  document.addEventListener('focusin', ensure);
  document.addEventListener('focusout', () => {cancelReveal(); refreshViewport();});
  // A deliberate scroll wins over a pending keyboard correction.
  document.addEventListener('touchmove', cancelReveal, {passive:true});
  document.addEventListener('wheel', cancelReveal, {passive:true});
  window.visualViewport?.addEventListener('resize', ensure);
  window.visualViewport?.addEventListener('scroll', () => refreshViewport(window.visualViewport.offsetTop!==lastBox?.top));
  window.addEventListener('resize', ensure);
  window.addEventListener('pageshow', ensure);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)ensure();});
  document.addEventListener('close', () => refreshViewport(), true);
  document.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.isComposing && e.target.matches(editor) && !e.target.form && e.target.tagName === 'INPUT') {
      e.preventDefault();
      e.target.blur();
    }
  });
  ensure();
}

// Keep the native modal, including focus trapping, through the short exit.
// A following step can reuse the same dialog before the animation finishes.
export function present(dialog) {
  const pending = closing.get(dialog);
  if (pending) {
    closing.delete(dialog);
    pending.cancel();
    dialog.classList.remove('leaving');
  }
  const alreadyOpen = dialog.open;
  if (!alreadyOpen) {
    if (document.activeElement?.matches(editor)) document.activeElement.blur();
    dialog.showModal();
  }
  refreshViewport();
  if (alreadyOpen) {
    dialog.querySelector('.sheet-header h2')?.focus({preventScroll:true});
    animatePage(dialog.querySelector('.sheet-body'));
  }
  dialog.scrollTop = 0;
}

export function animatePage(page) {
  if (!page || reduce()) return;
  page.animate?.([{opacity:0.35,translate:'0 4px'},{opacity:1,translate:'0 0'}],{duration:145,easing:'ease-out'});
}

export function dismiss(dialog, done) {
  if (!dialog.open || closing.has(dialog)) return;
  cancelReveal();
  resizing.get(dialog)?.cancel();
  resizing.delete(dialog);
  const finish = () => {
    closing.delete(dialog);
    dialog.close();
    dialog.classList.remove('leaving');
    done?.();
    refreshViewport();
  };
  if (reduce() || !dialog.animate) return finish();
  dialog.classList.add('leaving');
  const exit = dialog.animate([{opacity:1,translate:'0 0'},{opacity:0,translate:'0 9px'}],{duration:120,easing:'ease-in',fill:'forwards'});
  closing.set(dialog,exit);
  // A backgrounded WebView can suspend animation frames mid-dismissal.
  const complete = () => {
    clearTimeout(deadline);
    if (closing.get(dialog) !== exit) return;
    finish();
    exit.cancel();
  };
  const deadline = setTimeout(complete, 280);
  exit.onfinish = complete;
}

export function bindDialog(dialog, close) {
  dialog.addEventListener('invalid',showHint,true);
  dialog.addEventListener('input',e=>clearHint(e.target));
  dialog.addEventListener('cancel', e => {e.preventDefault();close();});
  const outside = e => {
    const rect = dialog.getBoundingClientRect();
    return e.target === dialog && (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom);
  };
  let start;
  dialog.addEventListener('pointerdown', e => {start = outside(e) ? [e.clientX,e.clientY] : null;});
  dialog.addEventListener('pointermove', e => {
    if (start && Math.hypot(e.clientX-start[0], e.clientY-start[1]) >= 10) start = null;
  });
  dialog.addEventListener('pointercancel', () => {start = null;});
  dialog.addEventListener('close', () => {start = null;});
  dialog.addEventListener('click', e => {
    if (start && outside(e) && Math.hypot(e.clientX-start[0], e.clientY-start[1]) < 10) close();
    start = null;
  });
  dialog.addEventListener('submit', e => {
    if (closing.has(dialog)) {e.preventDefault();e.stopImmediatePropagation();}
  },true);
}

// Let the browser determine validity. Put its message next to the first
// invalid field so the native bubble cannot cover the form's submit button.
function clearHint(field) {
  if(!field.hasAttribute('data-validation-hint'))return;
  document.getElementById(field.dataset.validationHint)?.remove();
  field.removeAttribute('aria-invalid');
  field.removeAttribute('aria-errormessage');
  delete field.dataset.validationHint;
}
function showHint(e) {
  const field=e.target;
  const container=field.closest('.field,.quantity-picker');
  if(!container||!field.form||field.closest('[hidden]'))return;
  e.preventDefault();
  if(field!==field.form.querySelector(':invalid'))return;
  const id=field.closest('.quantity-dialog')?'quantity-error':'sheet-error';
  const previous=field.form.querySelector('[data-validation-hint]');
  if(previous)clearHint(previous);
  const hint=document.createElement('span');
  hint.className='field-hint-error';
  hint.id=id;
  hint.setAttribute('role','alert');
  hint.textContent=field.validity.valueMissing?'Заполни это поле':field.validationMessage;
  container.append(hint);
  field.setAttribute('aria-invalid','true');
  field.setAttribute('aria-errormessage',id);
  field.dataset.validationHint=id;
  field.focus({preventScroll:true});
  refreshViewport(true);
}

// Animate only content changes. Resizing the keyboard has its own animation,
// and stacking a second one over it makes the buttons chase the pointer.
const resizing=new WeakMap();
export function beforeSheetChange(dialog) {
  if(!dialog.open || reduce() || !dialog.animate || lastBox?.inset>0 ||
    document.documentElement.classList.contains('editing-field'))return;
  const start=dialog.getBoundingClientRect().height;
  resizing.get(dialog)?.cancel();
  resizing.delete(dialog);
  requestAnimationFrame(()=>{
    if(!dialog.open || closing.has(dialog) || resizing.has(dialog) || lastBox?.inset>0 ||
      document.activeElement?.matches(editor) || document.documentElement.classList.contains('editing-field'))return;
    const end=dialog.getBoundingClientRect().height;
    if(Math.abs(start-end)<5)return;
    const motion=dialog.animate([{height:start+'px'},{height:end+'px'}],{duration:165,easing:'cubic-bezier(.2,.8,.2,1)'});
    resizing.set(dialog,motion);
    motion.oncancel=motion.onfinish=()=>{if(resizing.get(dialog)===motion)resizing.delete(dialog);};
  });
}
