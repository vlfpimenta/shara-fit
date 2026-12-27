import { ServicoArmazenamento } from './armazenamento';

const TIMEOUT_MS = 10000;

function base64UrlParaUint8Array(base64Url: string): Uint8Array {
  const padding = '='.repeat((4 - (base64Url.length % 4)) % 4);
  const base64 = (base64Url + padding).replace(/-/g, '+').replace(/_/g, '/');
  const bruto = window.atob(base64);
  const saida = new Uint8Array(bruto.length);
  for (let i = 0; i < bruto.length; i++) {
    saida[i] = bruto.charCodeAt(i);
  }
  return saida;
}

async function requisicaoPush(caminho: string, opcoes: RequestInit = {}) {
  const urlBase = ServicoArmazenamento.obterUrlApi();
  const token = ServicoArmazenamento.obterToken();
  const controlador = new AbortController();
  const temporizador = setTimeout(() => controlador.abort(), TIMEOUT_MS);

  try {
    const cabecalhos: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(opcoes.headers as Record<string, string> | undefined)
    };
    if (token) {
      cabecalhos.Authorization = `Bearer ${token}`;
    }

    const resposta = await fetch(`${urlBase}${caminho}`, {
      ...opcoes,
      signal: controlador.signal,
      headers: cabecalhos
    });

    const dados = await resposta.json().catch(() => ({}));
    if (!resposta.ok) {
      throw new Error(dados.mensagem || dados.erro || `Erro HTTP ${resposta.status}`);
    }
    return dados;
  } finally {
    clearTimeout(temporizador);
  }
}

export function pushSuportadoNoNavegador(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

export async function verificarPushAtivo(): Promise<boolean> {
  if (!pushSuportadoNoNavegador()) return false;
  try {
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if (!sub || Notification.permission !== 'granted') return false;

    const jsonSub = sub.toJSON();
    if (jsonSub?.endpoint && jsonSub?.keys?.p256dh && jsonSub?.keys?.auth) {
      await requisicaoPush('/api/push/inscrever', {
        method: 'POST',
        body: JSON.stringify({
          endpoint: jsonSub.endpoint,
          keys: jsonSub.keys
        })
      }).catch(() => {});
    }
    return true;
  } catch {
    return false;
  }
}

export async function ativarNotificacoesPush(): Promise<boolean> {
  if (!pushSuportadoNoNavegador()) {
    throw new Error('Notificações não suportadas neste navegador. No iPhone, instale o app na Tela de Início.');
  }

  const permissao = await Notification.requestPermission();
  if (permissao !== 'granted') {
    throw new Error('Permissão de notificação negada nas configurações do aparelho.');
  }

  const dadosChave = await requisicaoPush('/api/push/vapid-public-key', { method: 'GET' });
  const publicKey = dadosChave?.publicKey as string | undefined;
  if (!publicKey) {
    throw new Error('Serviço de notificações (vlfp-hub) ainda não configurado no servidor.');
  }

  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: base64UrlParaUint8Array(publicKey) as unknown as BufferSource
    });
  }

  const jsonSub = sub.toJSON();
  await requisicaoPush('/api/push/inscrever', {
    method: 'POST',
    body: JSON.stringify({
      endpoint: jsonSub.endpoint,
      keys: jsonSub.keys
    })
  });

  return true;
}

export async function desativarNotificacoesPush(): Promise<boolean> {
  if (!pushSuportadoNoNavegador()) return true;
  const reg = await navigator.serviceWorker.ready;
  const sub = await reg.pushManager.getSubscription();
  if (sub) {
    await requisicaoPush('/api/push/inscrever', {
      method: 'DELETE',
      body: JSON.stringify({ endpoint: sub.endpoint })
    }).catch(() => {});
    await sub.unsubscribe().catch(() => {});
  }
  return true;
}

export async function testarNotificacaoPush(): Promise<number> {
  const res = await requisicaoPush('/api/push/testar', { method: 'POST' });
  return Number(res?.enviados || 0);
}

const INDICE_DIA_SEMANA: Record<string, number> = {
  Domingo: 0,
  Segunda: 1,
  Terça: 2,
  Quarta: 3,
  Quinta: 4,
  Sexta: 5,
  Sábado: 6
};

/**
 * Gera os próximos 7 dias de lembretes de treino com base na anamnese e sincroniza via vlfp-hub.
 */
export async function sincronizarLembretesTreino(
  diasDisponiveis: string[],
  horarioPreferencial?: string
): Promise<boolean> {
  if (!Array.isArray(diasDisponiveis) || diasDisponiveis.length === 0) return false;

  const matchHora = (horarioPreferencial || '').match(/(\d{1,2})[:h](\d{2})?/);
  const hora = matchHora ? Math.min(23, Math.max(5, Number(matchHora[1]))) : 18;
  const minuto = matchHora && matchHora[2] ? Math.min(59, Number(matchHora[2])) : 0;

  const diasAlvo = new Set(
    diasDisponiveis
      .map((d) => INDICE_DIA_SEMANA[d])
      .filter((n): n is number => typeof n === 'number')
  );
  if (diasAlvo.size === 0) return false;

  const agora = new Date();
  const lembretes: Array<{ id: string; titulo: string; corpo: string; url: string; horarioIso: string }> = [];

  for (let offset = 0; offset < 7; offset++) {
    const dt = new Date(agora);
    dt.setDate(agora.getDate() + offset);
    dt.setHours(hora, minuto, 0, 0);
    if (!diasAlvo.has(dt.getDay())) continue;
    if (dt.getTime() <= Date.now() + 60_000) continue;

    const dataChave = dt.toISOString().split('T')[0];
    lembretes.push({
      id: `treino-${dataChave}`,
      titulo: 'Hora do treino — Shara-EF',
      corpo: 'Seu treino de hoje está te esperando. Abra sua ficha para registrar as cargas!',
      url: '/',
      horarioIso: dt.toISOString()
    });
  }

  if (lembretes.length === 0) return false;

  try {
    await requisicaoPush('/api/push/lembretes/sincronizar', {
      method: 'POST',
      body: JSON.stringify({ lembretes })
    });
    return true;
  } catch {
    return false;
  }
}
