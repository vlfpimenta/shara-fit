import React, { useEffect, useMemo, useState } from 'react';
import { BotaoSegurarExcluir } from '../../componentes/comum/BotaoSegurarExcluir';
import { IconeCheck, IconeDownload, IconeFechar, IconeMais, IconePdf } from '../../componentes/icones';
import {
  emitirReciboPdf,
  exportarTransacoesCsv,
  formatarMoedaBr,
  parsearValorMonetario,
  ServicoFinanceiro
} from '../../servicos/financeiro';
import { StatusTransacao, TipoTransacao, TransacaoFinanceira, UsuarioAluno } from '../../tipos';

interface PropriedadesAbaFinanceiro {
  alunos: UsuarioAluno[];
}

const MESES_PT = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

function extrairMesAno(dataStr: string): { mes: number; ano: number } | null {
  const partes = (dataStr || '').split('/');
  if (partes.length !== 3) return null;
  const mes = Number(partes[1]);
  const ano = Number(partes[2]);
  if (!Number.isFinite(mes) || !Number.isFinite(ano)) return null;
  return { mes, ano };
}

export const AbaFinanceiro: React.FC<PropriedadesAbaFinanceiro> = ({ alunos }) => {
  const agora = new Date();
  const [transacoes, setTransacoes] = useState<TransacaoFinanceira[]>([]);
  const [carregando, setCarregando] = useState<boolean>(true);
  const [erroCarga, setErroCarga] = useState<string>('');
  const [mesSelecionado, setMesSelecionado] = useState<number>(agora.getMonth() + 1);
  const [anoSelecionado, setAnoSelecionado] = useState<number>(agora.getFullYear());
  const [todosMeses, setTodosMeses] = useState<boolean>(false);
  const [filtroTipo, setFiltroTipo] = useState<'todos' | 'receita' | 'despesa' | 'pendentes'>('todos');

  // Modal de novo lançamento
  const [modalAberto, setModalAberto] = useState<boolean>(false);
  const [tipo, setTipo] = useState<TipoTransacao>('receita');
  const [alunoId, setAlunoId] = useState<string>('');
  const [descricao, setDescricao] = useState<string>('');
  const [valorTexto, setValorTexto] = useState<string>('');
  const [metodo, setMetodo] = useState<string>('Pix');
  const [status, setStatus] = useState<StatusTransacao>('Recebido');
  const [dataTexto, setDataTexto] = useState<string>(() => new Date().toLocaleDateString('pt-BR'));
  const [erroFormulario, setErroFormulario] = useState<string>('');
  const [salvando, setSalvando] = useState<boolean>(false);

  const carregarTransacoes = async () => {
    setCarregando(true);
    setErroCarga('');
    try {
      const lista = await ServicoFinanceiro.listar();
      setTransacoes(lista);
    } catch (erro) {
      setErroCarga(erro instanceof Error ? erro.message : 'Erro ao carregar dados financeiros.');
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    carregarTransacoes();
  }, []);

  const alterarMes = (delta: number) => {
    setTodosMeses(false);
    let novoMes = mesSelecionado + delta;
    let novoAno = anoSelecionado;
    if (novoMes < 1) {
      novoMes = 12;
      novoAno -= 1;
    } else if (novoMes > 12) {
      novoMes = 1;
      novoAno += 1;
    }
    setMesSelecionado(novoMes);
    setAnoSelecionado(novoAno);
  };

  const transacoesDoPeriodo = useMemo(() => {
    if (todosMeses) return transacoes;
    return transacoes.filter((tr) => {
      const ma = extrairMesAno(tr.data);
      return ma !== null && ma.mes === mesSelecionado && ma.ano === anoSelecionado;
    });
  }, [transacoes, todosMeses, mesSelecionado, anoSelecionado]);

  const receitasRecebidas = useMemo(
    () =>
      transacoesDoPeriodo
        .filter((t) => t.tipo === 'receita' && t.status === 'Recebido')
        .reduce((acc, t) => acc + t.valor, 0),
    [transacoesDoPeriodo]
  );

  const receitasPendentes = useMemo(
    () =>
      transacoesDoPeriodo
        .filter((t) => t.tipo === 'receita' && t.status === 'Pendente')
        .reduce((acc, t) => acc + t.valor, 0),
    [transacoesDoPeriodo]
  );

  const despesasTotais = useMemo(
    () =>
      transacoesDoPeriodo
        .filter((t) => t.tipo === 'despesa')
        .reduce((acc, t) => acc + t.valor, 0),
    [transacoesDoPeriodo]
  );

  const saldoLiquido = receitasRecebidas - despesasTotais;

  const transacoesFiltradas = useMemo(() => {
    return transacoesDoPeriodo.filter((tr) => {
      if (filtroTipo === 'todos') return true;
      if (filtroTipo === 'pendentes') return tr.status === 'Pendente';
      return tr.tipo === filtroTipo;
    });
  }, [transacoesDoPeriodo, filtroTipo]);

  const abrirModalNovo = () => {
    setTipo('receita');
    setAlunoId('');
    setDescricao('');
    setValorTexto('');
    setMetodo('Pix');
    setStatus('Recebido');
    setDataTexto(new Date().toLocaleDateString('pt-BR'));
    setErroFormulario('');
    setModalAberto(true);
  };

  const salvarLancamento = async (e: React.FormEvent) => {
    e.preventDefault();
    setErroFormulario('');

    const valorNum = parsearValorMonetario(valorTexto);
    if (valorNum === null) {
      setErroFormulario('Informe um valor válido maior que zero (ex: 180,00).');
      return;
    }

    const alunoSelecionado = alunos.find((a) => a.id === alunoId);
    const descFinal =
      descricao.trim() ||
      (tipo === 'receita' && alunoSelecionado
        ? `Mensalidade — ${alunoSelecionado.nome}`
        : '');

    if (!descFinal || descFinal.length > 255) {
      setErroFormulario('Informe uma descrição (máximo 255 caracteres).');
      return;
    }

    if (!/^\d{2}\/\d{2}\/\d{4}$/.test(dataTexto.trim())) {
      setErroFormulario('Data deve estar no formato DD/MM/AAAA.');
      return;
    }

    setSalvando(true);
    try {
      const criada = await ServicoFinanceiro.criar({
        tipo,
        descricao: descFinal,
        alunoId: alunoSelecionado?.id,
        alunoNome: alunoSelecionado?.nome,
        valor: valorNum,
        data: dataTexto.trim(),
        metodo,
        status
      });
      setTransacoes((prev) => [criada, ...prev]);
      setModalAberto(false);
    } catch (erro) {
      setErroFormulario(erro instanceof Error ? erro.message : 'Erro ao salvar lançamento.');
    } finally {
      setSalvando(false);
    }
  };

  const alternarStatus = async (tr: TransacaoFinanceira) => {
    const proximo: StatusTransacao =
      tr.status === 'Pendente'
        ? tr.tipo === 'receita'
          ? 'Recebido'
          : 'Pago'
        : 'Pendente';
    try {
      await ServicoFinanceiro.alterarStatus(tr.id, proximo);
      setTransacoes((prev) => prev.map((item) => (item.id === tr.id ? { ...item, status: proximo } : item)));
    } catch {
      alert('Não foi possível atualizar o status. Tente novamente.');
    }
  };

  const excluirLancamento = async (id: string) => {
    try {
      await ServicoFinanceiro.excluir(id);
      setTransacoes((prev) => prev.filter((item) => item.id !== id));
    } catch {
      alert('Não foi possível excluir o lançamento.');
    }
  };

  const rotuloPeriodo = todosMeses ? 'Todos os meses' : `${MESES_PT[mesSelecionado - 1]} / ${anoSelecionado}`;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
      {/* Barra de Período + Ações */}
      <div
        className="cartao"
        style={{
          padding: '0.7rem 0.9rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '0.6rem',
          flexWrap: 'wrap'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
          <button
            type="button"
            className="botao-secundario"
            onClick={() => alterarMes(-1)}
            style={{ padding: '0.3rem 0.6rem', fontSize: '0.8rem' }}
            aria-label="Mês anterior"
          >
            ◀
          </button>
          <span style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--texto-principal)', minWidth: '132px', textAlign: 'center' }}>
            {rotuloPeriodo}
          </span>
          <button
            type="button"
            className="botao-secundario"
            onClick={() => alterarMes(1)}
            style={{ padding: '0.3rem 0.6rem', fontSize: '0.8rem' }}
            aria-label="Próximo mês"
          >
            ▶
          </button>
          <button
            type="button"
            className={todosMeses ? 'botao-primario' : 'botao-secundario'}
            onClick={() => setTodosMeses((prev) => !prev)}
            style={{ padding: '0.3rem 0.65rem', fontSize: '0.75rem' }}
          >
            {todosMeses ? 'Por mês' : 'Ver tudo'}
          </button>
        </div>

        <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="botao-secundario"
            onClick={() => exportarTransacoesCsv(transacoesFiltradas, rotuloPeriodo)}
            disabled={transacoesFiltradas.length === 0}
            style={{ padding: '0.4rem 0.7rem', fontSize: '0.78rem' }}
          >
            <IconeDownload tamanho={14} />
            <span>CSV</span>
          </button>
          <button
            type="button"
            className="botao-primario"
            onClick={abrirModalNovo}
            style={{ padding: '0.4rem 0.8rem', fontSize: '0.78rem' }}
          >
            <IconeMais tamanho={15} />
            <span>Novo Lançamento</span>
          </button>
        </div>
      </div>

      {/* Cards de Métricas: Receitas e Despesas lado a lado no mobile + Saldo abaixo */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
        <div className="cartao" style={{ padding: '0.75rem 0.9rem' }}>
          <div style={{ fontSize: '0.74rem', color: '#94a3b8', fontWeight: 600 }}>Receitas Recebidas</div>
          <div className="fonte-mono" style={{ fontSize: '1.15rem', fontWeight: 800, color: '#10b981', marginTop: '0.2rem' }}>
            {formatarMoedaBr(receitasRecebidas)}
          </div>
          <div style={{ fontSize: '0.72rem', color: '#94a3b8', marginTop: '0.15rem' }}>
            A receber: <strong className="fonte-mono" style={{ color: '#fcd34d' }}>{formatarMoedaBr(receitasPendentes)}</strong>
          </div>
        </div>

        <div className="cartao" style={{ padding: '0.75rem 0.9rem' }}>
          <div style={{ fontSize: '0.74rem', color: '#94a3b8', fontWeight: 600 }}>Despesas</div>
          <div className="fonte-mono" style={{ fontSize: '1.15rem', fontWeight: 800, color: '#ef4444', marginTop: '0.2rem' }}>
            {formatarMoedaBr(despesasTotais)}
          </div>
        </div>

        <div
          className="cartao"
          style={{
            gridColumn: '1 / -1',
            padding: '0.65rem 0.9rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}
        >
          <span style={{ fontSize: '0.82rem', color: '#cbd5e1', fontWeight: 600 }}>Saldo Líquido ({rotuloPeriodo})</span>
          <span
            className="fonte-mono"
            style={{
              fontSize: '1.1rem',
              fontWeight: 800,
              color: saldoLiquido >= 0 ? '#38bdf8' : '#f87171'
            }}
          >
            {formatarMoedaBr(saldoLiquido)}
          </span>
        </div>
      </div>

      {/* Filtros Rápidos */}
      <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
        {([
          ['todos', 'Todos'],
          ['receita', 'Receitas'],
          ['despesa', 'Despesas'],
          ['pendentes', 'Pendentes']
        ] as const).map(([chave, rotulo]) => (
          <button
            key={chave}
            type="button"
            onClick={() => setFiltroTipo(chave)}
            style={{
              padding: '0.35rem 0.75rem',
              borderRadius: '9999px',
              border: filtroTipo === chave ? '1px solid var(--primaria)' : '1px solid var(--borda)',
              background: filtroTipo === chave ? 'var(--primaria)' : 'var(--fundo-cartao)',
              color: filtroTipo === chave ? '#ffffff' : 'var(--texto-mutado)',
              fontSize: '0.76rem',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            {rotulo}
          </button>
        ))}
      </div>

      {/* Lista de Lançamentos */}
      <div className="cartao" style={{ padding: '0.75rem' }}>
        {carregando ? (
          <div style={{ padding: '1.5rem', textAlign: 'center', color: '#94a3b8', fontSize: '0.85rem' }}>
            Carregando lançamentos...
          </div>
        ) : erroCarga ? (
          <div style={{ padding: '1.25rem', textAlign: 'center', color: '#fca5a5', fontSize: '0.84rem' }}>
            {erroCarga}
            <div style={{ marginTop: '0.6rem' }}>
              <button type="button" className="botao-secundario" onClick={carregarTransacoes}>
                Tentar novamente
              </button>
            </div>
          </div>
        ) : transacoesFiltradas.length === 0 ? (
          <div style={{ padding: '1.75rem', textAlign: 'center', color: '#94a3b8', fontSize: '0.85rem' }}>
            Nenhum lançamento encontrado neste período.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            {transacoesFiltradas.map((tr) => (
              <div
                key={tr.id}
                style={{
                  background: 'var(--fundo-secundario)',
                  border: '1px solid var(--borda)',
                  borderRadius: '8px',
                  padding: '0.75rem 0.85rem',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '0.75rem',
                  flexWrap: 'wrap'
                }}
              >
                <div style={{ flex: 1, minWidth: '180px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: 600, color: 'var(--texto-principal)', fontSize: '0.9rem' }}>{tr.descricao}</span>
                    <span
                      className={`badge ${tr.status === 'Pendente' ? 'badge-aviso' : 'badge-sucesso'}`}
                      style={{ fontSize: '0.64rem' }}
                    >
                      {tr.status}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--texto-mutado)', marginTop: '0.2rem' }}>
                    <span className="fonte-mono">{tr.data}</span> • {tr.metodo}
                    {tr.alunoNome ? ` • ${tr.alunoNome}` : ''}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                  <span
                    className="fonte-mono"
                    style={{
                      fontWeight: 800,
                      fontSize: '0.95rem',
                      color: tr.tipo === 'receita' ? '#10b981' : '#f87171',
                      marginRight: '0.35rem'
                    }}
                  >
                    {tr.tipo === 'receita' ? '+' : '-'} {formatarMoedaBr(tr.valor)}
                  </span>

                  <button
                    type="button"
                    className="botao-secundario"
                    onClick={() => alternarStatus(tr)}
                    style={{ padding: '0.3rem 0.55rem', fontSize: '0.74rem' }}
                    title={tr.status === 'Pendente' ? 'Marcar como recebido/pago' : 'Voltar para pendente'}
                  >
                    <IconeCheck tamanho={13} />
                    <span>{tr.status === 'Pendente' ? 'Quitar' : 'Pendente'}</span>
                  </button>

                  {tr.tipo === 'receita' && (
                    <button
                      type="button"
                      className="botao-secundario"
                      onClick={() => emitirReciboPdf(tr)}
                      style={{ padding: '0.3rem 0.55rem', fontSize: '0.74rem' }}
                      title="Emitir Recibo em PDF"
                    >
                      <IconePdf tamanho={13} />
                      <span>Recibo</span>
                    </button>
                  )}

                  <BotaoSegurarExcluir
                    aoConfirmar={() => excluirLancamento(tr.id)}
                    rotulo="Excluir"
                    tamanhoIcone={13}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal Novo Lançamento */}
      {modalAberto && (
        <div className="overlay-modal" onClick={() => setModalAberto(false)}>
          <div className="conteudo-modal" style={{ maxWidth: '480px' }} onClick={(e) => e.stopPropagation()}>
            <div className="cabecalho-modal">
              <h3 className="titulo-modal">Novo Lançamento Financeiro</h3>
              <button
                type="button"
                onClick={() => setModalAberto(false)}
                style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: '4px' }}
              >
                <IconeFechar tamanho={20} />
              </button>
            </div>

            {erroFormulario && (
              <div
                style={{
                  background: 'rgba(239, 68, 68, 0.14)',
                  border: '1px solid rgba(239, 68, 68, 0.4)',
                  color: '#fca5a5',
                  padding: '0.55rem 0.75rem',
                  borderRadius: '8px',
                  fontSize: '0.8rem',
                  marginBottom: '0.85rem'
                }}
              >
                {erroFormulario}
              </div>
            )}

            <form onSubmit={salvarLancamento} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => {
                    setTipo('receita');
                    setStatus('Recebido');
                  }}
                  className={tipo === 'receita' ? 'botao-primario' : 'botao-secundario'}
                  style={{ justifyContent: 'center' }}
                >
                  Receita / Mensalidade
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTipo('despesa');
                    setStatus('Pago');
                  }}
                  className={tipo === 'despesa' ? 'botao-primario' : 'botao-secundario'}
                  style={{ justifyContent: 'center' }}
                >
                  Despesa
                </button>
              </div>

              {tipo === 'receita' && alunos.length > 0 && (
                <div className="grupo-campo">
                  <label className="rotulo-campo">Aluno (opcional)</label>
                  <select
                    className="campo-texto"
                    value={alunoId}
                    onChange={(e) => {
                      const idSel = e.target.value;
                      setAlunoId(idSel);
                      const al = alunos.find((a) => a.id === idSel);
                      if (al && !descricao.trim()) {
                        setDescricao(`Mensalidade — ${al.nome}`);
                      }
                    }}
                  >
                    <option value="">Sem vínculo com aluno</option>
                    {alunos.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.nome}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grupo-campo">
                <label className="rotulo-campo">Descrição</label>
                <input
                  type="text"
                  className="campo-texto"
                  maxLength={255}
                  placeholder={tipo === 'receita' ? 'Ex: Mensalidade Dezembro' : 'Ex: Aluguel / Equipamentos'}
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div className="grupo-campo">
                  <label className="rotulo-campo">Valor (R$)</label>
                  <input
                    type="text"
                    inputMode="decimal"
                    className="campo-texto fonte-mono"
                    placeholder="180,00"
                    value={valorTexto}
                    onChange={(e) => setValorTexto(e.target.value)}
                    required
                  />
                </div>
                <div className="grupo-campo">
                  <label className="rotulo-campo">Data (DD/MM/AAAA)</label>
                  <input
                    type="text"
                    className="campo-texto fonte-mono"
                    placeholder="26/12/2026"
                    value={dataTexto}
                    onChange={(e) => setDataTexto(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div className="grupo-campo">
                  <label className="rotulo-campo">Forma de Pagamento</label>
                  <select className="campo-texto" value={metodo} onChange={(e) => setMetodo(e.target.value)}>
                    <option value="Pix">Pix</option>
                    <option value="Cartão de Crédito">Cartão de Crédito</option>
                    <option value="Cartão de Débito">Cartão de Débito</option>
                    <option value="Dinheiro">Dinheiro</option>
                    <option value="Transferência">Transferência</option>
                  </select>
                </div>
                <div className="grupo-campo">
                  <label className="rotulo-campo">Status</label>
                  <select
                    className="campo-texto"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as StatusTransacao)}
                  >
                    <option value={tipo === 'receita' ? 'Recebido' : 'Pago'}>
                      {tipo === 'receita' ? 'Recebido' : 'Pago'}
                    </option>
                    <option value="Pendente">Pendente</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', marginTop: '0.4rem' }}>
                <button type="button" className="botao-secundario" onClick={() => setModalAberto(false)}>
                  Cancelar
                </button>
                <button type="submit" className="botao-primario" disabled={salvando}>
                  {salvando ? 'Salvando...' : 'Salvar Lançamento'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
