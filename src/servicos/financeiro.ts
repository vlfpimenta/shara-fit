import { ServicoArmazenamento } from './armazenamento';
import { StatusTransacao, TipoTransacao, TransacaoFinanceira } from '../tipos';

const TIMEOUT_MS = 10000;

export function formatarMoedaBr(valor: number): string {
  const num = Number.isFinite(valor) ? valor : 0;
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(num);
}

/**
 * Converte texto monetário brasileiro (ex: "180,50" ou "1.200,00") em número finito positivo.
 */
export function parsearValorMonetario(entrada: string): number | null {
  const limpo = entrada.trim().replace(/\s+/g, '');
  if (!limpo) return null;
  const normalizado = limpo.includes(',')
    ? limpo.replace(/\./g, '').replace(',', '.')
    : limpo;
  const num = Number(normalizado);
  if (!Number.isFinite(num) || num <= 0 || num > 1_000_000) return null;
  return Math.round(num * 100) / 100;
}

function sanitizarCelulaCsv(valor: unknown): string {
  let texto = String(valor ?? '').replace(/\r?\n/g, ' ').trim();
  if (/^[=+\-@]/.test(texto)) {
    texto = `'${texto}`;
  }
  if (texto.includes(';') || texto.includes('"') || texto.includes(',')) {
    texto = `"${texto.replace(/"/g, '""')}"`;
  }
  return texto;
}

export function exportarTransacoesCsv(transacoes: TransacaoFinanceira[], rotuloPeriodo: string): void {
  const cabecalho = ['Data', 'Tipo', 'Descrição', 'Aluno', 'Método', 'Status', 'Valor (BRL)'];
  const linhas = transacoes.map((t) => [
    sanitizarCelulaCsv(t.data),
    sanitizarCelulaCsv(t.tipo === 'receita' ? 'Receita' : 'Despesa'),
    sanitizarCelulaCsv(t.descricao),
    sanitizarCelulaCsv(t.alunoNome || '-'),
    sanitizarCelulaCsv(t.metodo),
    sanitizarCelulaCsv(t.status),
    sanitizarCelulaCsv(t.valor.toFixed(2).replace('.', ','))
  ].join(';'));

  const bom = '\uFEFF';
  const conteudo = bom + [cabecalho.join(';'), ...linhas].join('\r\n');
  const blob = new Blob([conteudo], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const sufixo = rotuloPeriodo.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  link.href = url;
  link.download = `shara-ef-financeiro-${sufixo || 'geral'}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function escaparHtml(valor?: string | number | null): string {
  return String(valor ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function emitirReciboPdf(transacao: TransacaoFinanceira): void {
  const prof = ServicoArmazenamento.obterDadosProfessora();
  const nomeProf = escaparHtml(prof.nome || 'Sara');
  const crefProf = escaparHtml(prof.cref || '012345-G/SP');
  const valorFmt = escaparHtml(formatarMoedaBr(transacao.valor));
  const dataEmissao = new Date().toLocaleDateString('pt-BR');

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <title>Recibo - Shara-EF</title>
  <style>
    @page { size: A4; margin: 18mm; }
    body { font-family: 'Inter', system-ui, sans-serif; color: #0f172a; margin: 0; padding: 24px; background: #fff; }
    .caixa { max-width: 680px; margin: 0 auto; border: 1px solid #cbd5e1; border-radius: 12px; padding: 28px; }
    .topo { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #e11d48; padding-bottom: 14px; margin-bottom: 20px; }
    .marca { font-size: 22px; font-weight: 800; }
    .marca span { color: #e11d48; }
    .valor-box { background: #fff1f2; border: 1px solid #fecdd3; color: #be123c; font-family: 'JetBrains Mono', monospace; font-size: 20px; font-weight: 800; padding: 8px 14px; border-radius: 8px; }
    .corpo { font-size: 14px; line-height: 1.75; margin-bottom: 28px; }
    .detalhes { width: 100%; border-collapse: collapse; margin-bottom: 28px; font-size: 13px; }
    .detalhes td { padding: 8px 10px; border-bottom: 1px solid #e2e8f0; }
    .detalhes td:first-child { color: #64748b; width: 38%; font-weight: 600; }
    .assinatura { margin-top: 40px; text-align: center; }
    .linha { width: 260px; border-top: 1px solid #0f172a; margin: 0 auto 6px; }
    .acoes { text-align: right; margin-bottom: 14px; }
    .btn { background: #e11d48; color: #fff; border: none; padding: 8px 16px; border-radius: 6px; font-weight: 700; cursor: pointer; }
    @media print { .acoes { display: none; } body { padding: 0; } .caixa { border: none; } }
  </style>
</head>
<body>
  <div class="acoes">
    <button class="btn" onclick="window.print()">🖨️ Salvar PDF / Imprimir</button>
  </div>
  <div class="caixa">
    <div class="topo">
      <div>
        <div class="marca">Shara<span>.</span>ef</div>
        <div style="font-size: 12px; color: #64748b; margin-top: 4px;">Recibo de Prestação de Serviços — Educação Física</div>
      </div>
      <div class="valor-box">${valorFmt}</div>
    </div>

    <div class="corpo">
      Recebi de <strong>${escaparHtml(transacao.alunoNome || 'Cliente')}</strong> a importância de
      <strong>${valorFmt}</strong>, referente a <strong>${escaparHtml(transacao.descricao)}</strong>,
      pago via <strong>${escaparHtml(transacao.metodo)}</strong> na data de <strong>${escaparHtml(transacao.data)}</strong>.
    </div>

    <table class="detalhes">
      <tr><td>Profissional</td><td>Prof. ${nomeProf} — CREF ${crefProf}</td></tr>
      <tr><td>Status</td><td>${escaparHtml(transacao.status)}</td></tr>
      <tr><td>Forma de Pagamento</td><td>${escaparHtml(transacao.metodo)}</td></tr>
      <tr><td>Data de Emissão</td><td>${escaparHtml(dataEmissao)}</td></tr>
    </table>

    <div class="assinatura">
      <div class="linha"></div>
      <div style="font-weight: 700;">Prof. ${nomeProf}</div>
      <div style="font-size: 12px; color: #64748b;">CREF: ${crefProf}</div>
    </div>
  </div>
</body>
</html>`;

  const janela = window.open('', '_blank');
  if (janela) {
    janela.document.open();
    janela.document.write(html);
    janela.document.close();
  }
}

async function requisicaoFinanceiro(caminho: string, opcoes: RequestInit = {}) {
  const urlBase = ServicoArmazenamento.obterUrlApi();
  const token = ServicoArmazenamento.obterToken();
  const controlador = new AbortController();
  const temporizador = setTimeout(() => controlador.abort(), TIMEOUT_MS);

  try {
    const cabecalhos: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json'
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
    if (!resposta.ok || dados.sucesso === false) {
      throw new Error(dados.mensagem || `Erro HTTP ${resposta.status}`);
    }
    return dados;
  } finally {
    clearTimeout(temporizador);
  }
}

export class ServicoFinanceiro {
  static async listar(): Promise<TransacaoFinanceira[]> {
    const dados = await requisicaoFinanceiro('/api/financeiro', { method: 'GET' });
    return Array.isArray(dados.transacoes) ? dados.transacoes : [];
  }

  static async criar(payload: {
    tipo: TipoTransacao;
    descricao: string;
    alunoId?: string;
    alunoNome?: string;
    valor: number;
    data: string;
    metodo: string;
    status: StatusTransacao;
  }): Promise<TransacaoFinanceira> {
    const dados = await requisicaoFinanceiro('/api/financeiro', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    return dados.transacao as TransacaoFinanceira;
  }

  static async alterarStatus(id: string, status: StatusTransacao): Promise<void> {
    await requisicaoFinanceiro(`/api/financeiro/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    });
  }

  static async excluir(id: string): Promise<void> {
    await requisicaoFinanceiro(`/api/financeiro/${encodeURIComponent(id)}`, {
      method: 'DELETE'
    });
  }
}
