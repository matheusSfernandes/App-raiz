// Perfil > Google Agenda: ligar a agenda pelo endereço secreto no formato iCal (só leitura).
// O link é gravado no banco e nunca volta para o app; aqui só aparece o status.
import { useEffect, useState } from 'react';
import { useAppData } from '../context/AppDataContext';
import { isOnline } from '../lib/offline';
import { calendarStatus, setCalendarUrl, removeCalendar, syncCalendarNow } from '../lib/calendar';

function ago(iso) {
  if (!iso) return '';
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (min < 1) return 'agora há pouco';
  if (min < 60) return `há ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `há ${h} h`;
  return `em ${new Date(iso).toLocaleDateString('pt-BR')}`;
}

export default function CalendarSettings() {
  const { showToast } = useAppData();
  const [status, setStatus] = useState(null);
  const [editing, setEditing] = useState(false);
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState('');
  const [help, setHelp] = useState(false);

  async function refresh() {
    if (!isOnline()) return;
    try { setStatus(await calendarStatus()); } catch { /* sem conexão: tenta depois */ }
  }
  useEffect(() => { refresh(); }, []);

  async function runSync(requestFirst) {
    const r = await syncCalendarNow({ requestFirst });
    await refresh();
    if (r.ok) showToast(`Agenda sincronizada: ${r.count} evento(s).`);
    else if (r.error) showToast(r.error);
    else if (r.pending) showToast('O Google está demorando. A agenda atualiza sozinha em alguns minutos.');
  }

  async function connect() {
    const v = url.trim();
    if (!v) return;
    if (!isOnline()) { showToast('Para ligar a agenda é preciso estar com internet.'); return; }
    setBusy('connect');
    try {
      await setCalendarUrl(v);
      setUrl('');
      setEditing(false);
      await refresh();
      await runSync(false); // o banco já pediu o primeiro download ao gravar
    } catch (e) {
      showToast(e.message || 'Não deu para salvar o link agora.', undefined, { urgent: true });
    }
    setBusy('');
  }

  async function syncNow() {
    if (!isOnline()) { showToast('Sem internet agora.'); return; }
    setBusy('sync');
    try { await runSync(true); } catch { showToast('Não deu para sincronizar agora.'); }
    setBusy('');
  }

  async function remove() {
    if (!window.confirm('Desligar o Google Agenda? Os eventos somem do Hábito Raiz (nada muda no Google).')) return;
    setBusy('remove');
    try { await removeCalendar(); await refresh(); showToast('Google Agenda desligado.'); }
    catch { showToast('Não deu para desligar agora.'); }
    setBusy('');
  }

  const connected = status?.connected;
  const showForm = !connected || editing;
  let sub = 'Veja os eventos da sua agenda no Seu dia e na Semana';
  if (connected) {
    sub = status.last_error ? status.last_error
      : status.last_sync ? `Ligada · atualizada ${ago(status.last_sync)} · ${status.event_count} evento(s) nos próximos 60 dias`
      : 'Ligada · buscando os eventos…';
  }

  return (
    <>
      <div className="setting-row cal-row">
        <div>
          <div className="setting-text">Google Agenda</div>
          <div className={`setting-sub ${connected && status.last_error ? 'danger-text' : ''}`}>{sub}</div>
        </div>
        {connected && <span className="cal-dot" aria-hidden="true" />}
      </div>

      <div className="setting-group">
        {showForm && (
          <div className="cal-form">
            <button className="link-btn" onClick={() => setHelp(h => !h)} aria-expanded={help}>
              {help ? 'Ocultar passo a passo' : 'Como pegar o link da agenda'}
            </button>
            {help && (
              <ol className="cal-help">
                <li>No computador, abra <b>calendar.google.com</b>.</li>
                <li>Em <b>Minhas agendas</b>, passe o mouse na sua agenda, clique nos três pontos e em <b>Configurações e compartilhamento</b>.</li>
                <li>Role até <b>Integrar agenda</b> e copie o <b>Endereço secreto no formato iCal</b> (termina em .ics).</li>
                <li>Cole o endereço abaixo e selecione <b>Ligar agenda</b>.</li>
              </ol>
            )}
            <label className="form-label" htmlFor="calendar-url">Endereço secreto iCal</label>
            <input id="calendar-url" type="url" inputMode="url" autoComplete="off" spellCheck="false" placeholder="Cole aqui o endereço secreto iCal"
              value={url} onChange={e => setUrl(e.target.value)} onKeyDown={e => e.key === 'Enter' && connect()} />
            <div className="cal-note">Esse link é secreto: quem tiver ele vê sua agenda. O Hábito Raiz guarda o link protegido, não mostra de volta e só lê os eventos, nunca altera nada no Google.</div>
            <div className="btn-row">
              {editing && <button className="btn ghost" onClick={() => { setEditing(false); setUrl(''); }} disabled={!!busy}>Cancelar</button>}
              <button className="btn" onClick={connect} disabled={!url.trim() || !!busy}>{busy === 'connect' ? 'Ligando…' : 'Ligar agenda'}</button>
            </div>
          </div>
        )}
        {connected && !editing && (
          <div className="cal-actions">
            <button className="link-btn" onClick={syncNow} disabled={!!busy}>{busy === 'sync' ? 'Sincronizando…' : 'Sincronizar agora'}</button>
            <button className="link-btn" onClick={() => setEditing(true)} disabled={!!busy}>Trocar link</button>
            <button className="link-btn danger-text" onClick={remove} disabled={!!busy}>{busy === 'remove' ? 'Desligando…' : 'Desligar'}</button>
          </div>
        )}
        <div className="cal-note">Atualiza sozinho a cada 15 minutos. Mudanças feitas no Google podem levar um tempo para chegar pelo link iCal.</div>
      </div>
    </>
  );
}
