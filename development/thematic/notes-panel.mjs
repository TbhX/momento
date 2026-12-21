// Isolated pilot only. rpc(name, args) returns data or throws, using the current
// authenticated member session. Never pass a service-role client to this panel.
const uuid = value => typeof value === 'string' && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(value);
const PAGE = 12;
const DISPLAY_MS = 30000;

function panel(host, heading) {
 const doc = host.ownerDocument, win = doc.defaultView;
 let disposed = false, generation = 0, timer;
 const root = doc.createElement('section');
 root.className = 'pilot-notes-panel';
 function element(tag, label, parent = root) {
  const node = doc.createElement(tag);
  node.textContent = label;
  parent.append(node);
  return node;
 }
 function button(label, action, parent = root) {
  const node = element('button', label, parent);
  node.type = 'button';
  node.addEventListener('click', () => { if (active()) void action(); });
  return node;
 }
 element('h2', heading);
 const status = element('p', '');
 status.setAttribute('role', 'status');
 host.replaceChildren(root);
 function active() { return !disposed && root.isConnected && !doc.hidden; }
 function invalidate() { win.clearTimeout(timer); timer = undefined; return ++generation; }
 let clear = () => {};
 function reset(message) { invalidate(); clear(); status.textContent = message; }
 function visibility() { reset('Affichage fermé. Actualisez pour continuer.'); }
 doc.addEventListener('visibilitychange', visibility);
 win.addEventListener('pagehide', visibility);
 return {
  element, button, status, root, active, invalidate,
  current: token => active() && token === generation,
  onClear: fn => { clear = fn; },
  reset,
  expiry: () => { win.clearTimeout(timer); timer = win.setTimeout(() => reset('Affichage expiré. Actualisez pour continuer.'), DISPLAY_MS); },
  dispose() {
   disposed = true; invalidate(); clear();
   doc.removeEventListener('visibilitychange', visibility);
   win.removeEventListener('pagehide', visibility);
   root.remove();
  }
 };
}

function checkItems(data, ownOnly) {
 if (!Array.isArray(data?.items) || data.items.length > PAGE ||
     new Set(data.items.map(item => item?.id)).size !== data.items.length ||
     !data.items.every(item => uuid(item?.id) && typeof item.content === 'string' &&
       item.content.length > 0 && [...item.content].length <= 500 &&
       (ownOnly || typeof item.mine === 'boolean'))) throw new Error('invalid_response');
 return data.items;
}

export function mountMatchNotes(host, matchId, rpc) {
 if (!uuid(matchId)) throw new TypeError('Invalid match');
 const ui = panel(host, 'Messages du match');
 const {element, button, status} = ui;
 element('p', 'Vous devez tous les deux autoriser les messages. Vous pouvez retirer votre accord à tout moment. Pour votre confidentialité, les messages et le brouillon sont effacés de l’affichage après 30 secondes.');
 const actions = element('div', '');
 actions.className = 'pilot-notes-actions';
 let busy = false, enabled = false, view = 'read', cursor = null;
 const refresh = button('Actualiser', () => run(view), actions);
 const allow = button('Autoriser les messages', () => run('allow'), actions);
 const withdraw = button('Retirer mon accord', () => run('withdraw'), actions);
 const own = button('Mes messages envoyés', () => run('export'), actions);
 const conversation = button('Conversation', () => run('read'), actions);
 button('Masquer', () => ui.reset('Messages masqués. Actualisez pour continuer.'), actions);
 const list = element('div', '');
 list.className = 'pilot-notes-list';
 const more = button('Messages précédents', () => run(view, {before: cursor}));
 const compose = element('div', '');
 compose.className = 'pilot-notes-compose';
 const label = element('label', 'Votre message');
 compose.append(label);
 const draft = element('textarea', '', label);
 draft.maxLength = 500;
 draft.rows = 3;
 draft.placeholder = 'Écrivez un petit mot…';
 const send = button('Envoyer', () => {
  const text = draft.value.trim();
  if (!enabled || view !== 'read' || !text || [...text].length > 500) return;
  return run('send', {key: host.ownerDocument.defaultView.crypto.randomUUID(), text});
 }, compose);
 const confirm = element('div', '');
 confirm.className = 'pilot-notes-confirm';
 function controls() {
  for (const control of [refresh, allow, own, conversation, more, send, draft]) control.disabled = busy;
  withdraw.disabled = busy;
  more.hidden = !cursor;
  compose.hidden = !enabled || view !== 'read';
  own.hidden = view === 'export';
  conversation.hidden = view === 'read';
 }
 function clear() {
  list.replaceChildren(); confirm.replaceChildren();
  draft.value = ''; cursor = null;
  enabled = false; controls();
 }
 ui.onClear(clear);
 function confirmation(action, item) {
  confirm.replaceChildren();
  element('p', action === 'report' ? 'Signaler ce message bloque aussi cette personne et coupe vos échanges.' : 'Effacer définitivement le texte de ce message ?', confirm);
  button(action === 'report' ? 'Signaler et bloquer' : 'Effacer le texte', () => run(action, {key:item.id}), confirm);
  button('Annuler', () => confirm.replaceChildren(), confirm);
 }
 function show(data, action) {
  const items = checkItems(data, action === 'export');
  for (const item of items) {
   const row = element('article', '', list);
   element('strong', action === 'export' || item.mine ? 'Vous' : 'Votre match', row);
   element('p', item.content, row);
   button(action === 'export' || item.mine ? 'Effacer' : 'Signaler', () => confirmation(action === 'export' || item.mine ? 'erase' : 'report', item), row);
  }
  cursor = items.length === PAGE ? items.at(-1).id : null;
  status.textContent = items.length ? (action === 'export' ? 'Vos messages envoyés.' : 'Conversation actualisée.') : 'Aucun message sur cette page.';
 }
 async function run(action, {key = null, text = null, before = null} = {}) {
  if (!ui.active() || busy) return;
  const token = ui.invalidate();
  // Remove previously authorised text while we recheck, including on pagination.
  list.replaceChildren(); confirm.replaceChildren(); cursor = null;
  draft.value = '';
  busy = true; enabled = false; controls();
  status.textContent = 'Vérification…';
  let sent = false;
  try {
   const data = await rpc('pilot_match_notes', {p_match:matchId,p_action:action,p_key:key,p_text:text,p_before:before});
   if (!ui.current(token)) return;
   if (action === 'report') {
    if (data?.reported !== true || data?.blocked !== true) throw new Error('invalid_response');
    ui.reset('Message signalé. Les échanges sont bloqués.'); return;
   }
   if (action === 'withdraw') {
    if (data?.enabled !== false) throw new Error('invalid_response');
    ui.reset('Accord retiré.'); return;
   }
   if (action === 'erase') {
    if (data?.erased !== true) throw new Error('invalid_response');
    ui.reset('Texte effacé. Actualisez pour vérifier vos messages.'); return;
   }
   if (action === 'export') {
    view = 'export'; show(data, view); return;
   }
   view = 'read';
   if (typeof data?.enabled !== 'boolean') throw new Error('invalid_response');
   if (!data.enabled) {
    ui.reset('Messages indisponibles tant que les deux accords ne sont pas actifs.'); return;
   }
   enabled = true;
   if (action === 'send') {
    if (!uuid(data.id)) throw new Error('invalid_response');
    sent = true;
    status.textContent = 'Message envoyé.';
   } else if (action === 'read') show(data, 'read');
   else status.textContent = 'Vous pouvez maintenant échanger des messages.';
  } catch {
   if (!ui.current(token)) return;
   // Do not keep sensitive text or replay any write after a denied or uncertain response.
   // Where delivery is uncertain, consult the conversation before composing again.
   ui.reset(action === 'send'
    ? 'Envoi non confirmé. Actualisez la conversation avant de réécrire.'
    : action === 'report' || action === 'withdraw' || action === 'erase'
     ? 'Action non confirmée. Actualisez pour vérifier son résultat.'
     : 'Messages indisponibles. Actualisez ou reconnectez-vous.');
   return;
  } finally {
   busy = false; controls();
   if (ui.current(token)) ui.expiry();
  }
  if (sent && ui.current(token)) await run('read');
 }
 clear();
 status.textContent = 'Actualisez pour vérifier vos échanges.';
 return ui.dispose;
}

export function mountReportedNote(host, reportId, rpc) {
 if (!uuid(reportId)) throw new TypeError('Invalid report');
 const ui = panel(host, 'Message signalé');
 const {element, button, status} = ui;
 element('p', 'Seul le texte lié à ce signalement peut être consulté pendant son traitement.');
 const content = element('blockquote', '');
 content.className = 'pilot-notes-report';
 const show = button('Consulter le message', async () => {
  const token = ui.invalidate();
  content.textContent = ''; show.disabled = true;
  status.textContent = 'Vérification de l’accès…';
  try {
   const data = await rpc('pilot_review_note', {p_report:reportId});
   if (!ui.current(token)) return;
   if (data?.erased === true && !Object.hasOwn(data, 'content')) status.textContent = 'Le texte a été effacé.';
   else if (typeof data?.content === 'string' && data.content.length && [...data.content].length <= 500 && !Object.hasOwn(data, 'erased')) {
    content.textContent = data.content;
    status.textContent = 'Message signalé · affichage temporaire.';
   } else throw new Error('invalid_response');
   ui.expiry();
  } catch {
   if (ui.current(token)) ui.reset('Message indisponible. Vérifiez le statut du signalement et votre session.');
  } finally {
   if (ui.current(token)) show.disabled = false;
  }
 });
 button('Masquer le message', () => ui.reset('Message masqué.'));
 ui.onClear(() => { content.textContent = ''; show.disabled = false; });
 return ui.dispose;
}
