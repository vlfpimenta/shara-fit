import React, { useEffect, useState } from 'react';
import { BIBLIOTECA_EXERCICIOS } from '../../dados/iniciais';
import { TEMPLATES_FICHA, TemplateFicha } from '../../dados/templatesFicha';
import {
  IconeCheck,
  IconeFechar,
  IconeLixeira,
  IconeMais
} from '../../componentes/icones';
import { ServicoArmazenamento } from '../../servicos/armazenamento';
import { DivisaoTreino, ExercicioBiblioteca, ExercicioTreino, UsuarioAluno } from '../../tipos';

interface PropriedadesConstrutorFicha {
  aluno: UsuarioAluno;
  aoFechar: () => void;
  aoSalvar: () => void;
}

interface RascunhoFicha {
  tituloFicha: string;
  observacoesFicha: string;
  divisoesEmEdicao: DivisaoTreino[];
}

const DIAS_SEMANA_ORDEM = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];

function chaveRascunhoFicha(alunoId: string): string {
  return `shara_rascunho_ficha_${alunoId}`;
}

function lerRascunhoFicha(alunoId: string): RascunhoFicha | null {
  try {
    const bruto = sessionStorage.getItem(chaveRascunhoFicha(alunoId));
    if (!bruto) return null;
    const dados = JSON.parse(bruto) as Partial<RascunhoFicha>;
    if (!dados || typeof dados.tituloFicha !== 'string' || !Array.isArray(dados.divisoesEmEdicao)) {
      return null;
    }
    return {
      tituloFicha: dados.tituloFicha,
      observacoesFicha: typeof dados.observacoesFicha === 'string' ? dados.observacoesFicha : '',
      divisoesEmEdicao: dados.divisoesEmEdicao
    };
  } catch {
    return null;
  }
}

function criarDivisoesIniciais(aluno: UsuarioAluno): DivisaoTreino[] {
  if (aluno.fichaAtiva) return JSON.parse(JSON.stringify(aluno.fichaAtiva.divisoes));
  const disponiveis = (aluno.anamnese.disponibilidadeTreino || []).filter((d) => DIAS_SEMANA_ORDEM.includes(d));
  return [
    {
      id: 'div-' + Date.now() + '-a',
      identificador: 'Treino A',
      titulo: 'Membros Inferiores',
      frequenciaSugerida: disponiveis[0] || '',
      exercicios: []
    },
    {
      id: 'div-' + Date.now() + '-b',
      identificador: 'Treino B',
      titulo: 'Membros Superiores & Core',
      frequenciaSugerida: disponiveis[1] || '',
      exercicios: []
    }
  ];
}

export const ConstrutorFicha: React.FC<PropriedadesConstrutorFicha> = ({ aluno, aoFechar, aoSalvar }) => {
  const [rascunhoInicial] = useState<RascunhoFicha | null>(() => lerRascunhoFicha(aluno.id));
  const [rascunhoRecuperado, setRascunhoRecuperado] = useState<boolean>(() => Boolean(rascunhoInicial));

  // Inicializar estado baseado no rascunho de sessão, na ficha existente ou em uma nova
  const [tituloFicha, setTituloFicha] = useState<string>(() => {
    if (rascunhoInicial) return rascunhoInicial.tituloFicha;
    if (aluno.fichaAtiva) return aluno.fichaAtiva.titulo;
    return `Fase 1 - ${aluno.anamnese.objetivoPrincipal.split(' ')[0]}`;
  });

  const [observacoesFicha, setObservacoesFicha] = useState<string>(() => {
    if (rascunhoInicial) return rascunhoInicial.observacoesFicha;
    if (aluno.fichaAtiva) return aluno.fichaAtiva.observacoesGerais || '';
    return 'Executar com cadência controlada e respeitar os intervalos.';
  });

  const [divisoesEmEdicao, setDivisoesEmEdicao] = useState<DivisaoTreino[]>(() => {
    if (rascunhoInicial) return rascunhoInicial.divisoesEmEdicao;
    return criarDivisoesIniciais(aluno);
  });

  // Persistir rascunho automático em sessionStorage (apenas durante a sessão da aba)
  useEffect(() => {
    try {
      sessionStorage.setItem(
        chaveRascunhoFicha(aluno.id),
        JSON.stringify({ tituloFicha, observacoesFicha, divisoesEmEdicao })
      );
    } catch {
      // Ignora indisponibilidade de sessionStorage
    }
  }, [aluno.id, tituloFicha, observacoesFicha, divisoesEmEdicao]);

  const descartarRascunho = () => {
    try {
      sessionStorage.removeItem(chaveRascunhoFicha(aluno.id));
    } catch {}
    setTituloFicha(aluno.fichaAtiva ? aluno.fichaAtiva.titulo : `Fase 1 - ${aluno.anamnese.objetivoPrincipal.split(' ')[0]}`);
    setObservacoesFicha(aluno.fichaAtiva ? aluno.fichaAtiva.observacoesGerais || '' : 'Executar com cadência controlada e respeitar os intervalos.');
    setDivisoesEmEdicao(criarDivisoesIniciais(aluno));
    setDivisaoAbertaIndex(0);
    setRascunhoRecuperado(false);
  };

  const aplicarTemplate = (template: TemplateFicha) => {
    const possuiExercicios = divisoesEmEdicao.some((d) => d.exercicios.length > 0);
    if (possuiExercicios && !window.confirm(`Aplicar o modelo "${template.nome}" e substituir as divisões atuais?`)) {
      return;
    }
    const diasAluno = (aluno.anamnese?.disponibilidadeTreino || []).filter((d) => DIAS_SEMANA_ORDEM.includes(d));
    setTituloFicha(template.tituloPadrao);
    setObservacoesFicha(template.observacoesPadrao);
    setDivisoesEmEdicao(template.gerarDivisoes(diasAluno));
    setDivisaoAbertaIndex(0);
  };

  const [divisaoAbertaIndex, setDivisaoAbertaIndex] = useState<number>(0);
  const [modalBibliotecaAberta, setModalBibliotecaAberta] = useState<boolean>(false);
  const [filtroGrupamento, setFiltroGrupamento] = useState<string>('Todos');
  const [buscaExercicio, setBuscaExercicio] = useState<string>('');
  const [salvandoFicha, setSalvandoFicha] = useState<boolean>(false);

  // Estados para inclusão de exercício personalizado
  const [modoExercicioPersonalizado, setModoExercicioPersonalizado] = useState<boolean>(false);
  const [nomePersonalizado, setNomePersonalizado] = useState<string>('');
  const [grupamentoPersonalizado, setGrupamentoPersonalizado] = useState<string>('Geral');
  const [equipamentoPersonalizado, setEquipamentoPersonalizado] = useState<string>('Livre');
  const [instrucoesPersonalizado, setInstrucoesPersonalizado] = useState<string>('');

  // Salvar ficha na VPS
  const salvarFicha = async () => {
    if (!tituloFicha.trim()) {
      alert('Por favor, informe o título da ficha.');
      return;
    }
    setSalvandoFicha(true);
    try {
      await ServicoArmazenamento.salvarFichaAluno(aluno.id, divisoesEmEdicao, tituloFicha, observacoesFicha);
      try {
        sessionStorage.removeItem(chaveRascunhoFicha(aluno.id));
      } catch {}
      aoSalvar();
      aoFechar();
    } catch {
      alert('Ocorreu um erro ao salvar a ficha no servidor. Verifique sua conexão com a internet.');
    } finally {
      setSalvandoFicha(false);
    }
  };

  // Adicionar exercício selecionado da biblioteca para a divisão atual
  const adicionarExercicioParaDivisao = (exBib: ExercicioBiblioteca) => {
    const novasDivisoes = [...divisoesEmEdicao];
    const divAtual = novasDivisoes[divisaoAbertaIndex];
    if (!divAtual) return;

    const novoItem: ExercicioTreino = {
      id: 'ex-item-' + Date.now() + Math.random().toString(36).substr(2, 4),
      nome: exBib.nome,
      grupamento: exBib.grupamento,
      series: 3,
      repeticoes: '10 a 12',
      cargaKg: '',
      intervaloSegundos: 60,
      observacoes: exBib.instrucoes || ''
    };

    divAtual.exercicios.push(novoItem);
    setDivisoesEmEdicao(novasDivisoes);
    setModalBibliotecaAberta(false);
  };

  // Adicionar exercício personalizado customizado pela professora
  const adicionarExercicioPersonalizado = () => {
    if (!nomePersonalizado.trim()) {
      alert('Por favor, informe o nome do exercício.');
      return;
    }

    const novasDivisoes = [...divisoesEmEdicao];
    const divAtual = novasDivisoes[divisaoAbertaIndex];
    if (!divAtual) return;

    const novoItem: ExercicioTreino = {
      id: 'ex-item-custom-' + Date.now() + Math.random().toString(36).substr(2, 4),
      nome: nomePersonalizado.trim(),
      grupamento: grupamentoPersonalizado.trim() || 'Personalizado',
      series: 3,
      repeticoes: '10 a 12',
      cargaKg: '',
      intervaloSegundos: 60,
      observacoes: instrucoesPersonalizado.trim() || (equipamentoPersonalizado.trim() ? `Equipamento: ${equipamentoPersonalizado.trim()}` : '')
    };

    divAtual.exercicios.push(novoItem);
    setDivisoesEmEdicao(novasDivisoes);

    // Limpar campos e fechar formulário personalizado
    setNomePersonalizado('');
    setInstrucoesPersonalizado('');
    setModoExercicioPersonalizado(false);
    setModalBibliotecaAberta(false);
  };

  // Remover exercício da divisão
  const removerExercicio = (divIndex: number, exIndex: number) => {
    const novas = [...divisoesEmEdicao];
    novas[divIndex].exercicios.splice(exIndex, 1);
    setDivisoesEmEdicao(novas);
  };

  // Remover divisão de treino
  const removerDivisao = (divIndex: number) => {
    if (divisoesEmEdicao.length <= 1) {
      alert('A ficha deve possuir pelo menos uma divisão de treino.');
      return;
    }
    const divAlvo = divisoesEmEdicao[divIndex];
    if (window.confirm(`Deseja realmente remover o ${divAlvo.identificador}?`)) {
      const novas = divisoesEmEdicao.filter((_, idx) => idx !== divIndex);
      setDivisoesEmEdicao(novas);
      setDivisaoAbertaIndex(0);
    }
  };

  // Alternar dia da semana na frequência sugerida da divisão atual
  const alternarDiaFrequencia = (dia: string) => {
    const divAtual = divisoesEmEdicao[divisaoAbertaIndex];
    if (!divAtual) return;

    const frequenciaAtual = divAtual.frequenciaSugerida || '';
    const diasAtuais = DIAS_SEMANA_ORDEM.filter((d) => frequenciaAtual.includes(d));

    let novosDias: string[];
    if (diasAtuais.includes(dia)) {
      novosDias = diasAtuais.filter((d) => d !== dia);
    } else {
      novosDias = DIAS_SEMANA_ORDEM.filter((d) => diasAtuais.includes(d) || d === dia);
    }

    let textoFinal = '';
    if (novosDias.length === 1) {
      textoFinal = novosDias[0];
    } else if (novosDias.length === 2) {
      textoFinal = `${novosDias[0]} e ${novosDias[1]}`;
    } else if (novosDias.length > 2) {
      textoFinal = `${novosDias.slice(0, -1).join(', ')} e ${novosDias[novosDias.length - 1]}`;
    }

    const novas = [...divisoesEmEdicao];
    novas[divisaoAbertaIndex].frequenciaSugerida = textoFinal;
    setDivisoesEmEdicao(novas);
  };

  // Adicionar nova divisão
  const adicionarNovaDivisao = () => {
    const letras = ['A', 'B', 'C', 'D', 'E', 'F'];
    const proximaLetra = letras[divisoesEmEdicao.length] || 'X';
    const nova: DivisaoTreino = {
      id: 'div-' + Date.now(),
      identificador: `Treino ${proximaLetra}`,
      titulo: 'Novo Grupamento',
      exercicios: []
    };
    setDivisoesEmEdicao([...divisoesEmEdicao, nova]);
    setDivisaoAbertaIndex(divisoesEmEdicao.length);
  };

  // Exercícios da biblioteca filtrados
  const exerciciosBibliotecaFiltrados = BIBLIOTECA_EXERCICIOS.filter((ex) => {
    const bateFiltro = filtroGrupamento === 'Todos' || ex.grupamento === filtroGrupamento;
    const bateBusca = ex.nome.toLowerCase().includes(buscaExercicio.toLowerCase()) || ex.grupamento.toLowerCase().includes(buscaExercicio.toLowerCase());
    return bateFiltro && bateBusca;
  });

  // Dias disponíveis para checkboxes de frequência
  const disponiveisAluno = aluno.anamnese?.disponibilidadeTreino || [];
  const diasParaExibir = disponiveisAluno.length > 0
    ? DIAS_SEMANA_ORDEM.filter((d) => disponiveisAluno.includes(d))
    : DIAS_SEMANA_ORDEM;

  return (
    <>
      <div className="overlay-modal" onClick={aoFechar}>
        <div className="conteudo-modal" style={{ maxWidth: '820px' }} onClick={(e) => e.stopPropagation()}>
          <div className="cabecalho-modal">
            <div>
              <span className="badge badge-primaria">Prescrição de Treino</span>
              <h3 className="titulo-modal" style={{ marginTop: '0.3rem' }}>
                Montar Treino: {aluno.nome}
              </h3>
            </div>
            <button
              onClick={aoFechar}
              style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
            >
              <IconeFechar tamanho={20} />
            </button>
          </div>

          {rascunhoRecuperado && (
            <div
              style={{
                background: 'rgba(56, 189, 248, 0.12)',
                border: '1px solid rgba(56, 189, 248, 0.35)',
                color: '#bae6fd',
                padding: '0.5rem 0.75rem',
                borderRadius: '8px',
                fontSize: '0.78rem',
                marginBottom: '0.9rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '0.5rem',
                flexWrap: 'wrap'
              }}
            >
              <span>Rascunho não salvo recuperado automaticamente.</span>
              <button
                type="button"
                onClick={descartarRascunho}
                style={{
                  background: 'none',
                  border: '1px solid rgba(56, 189, 248, 0.45)',
                  color: '#7dd3fc',
                  borderRadius: '6px',
                  padding: '0.2rem 0.55rem',
                  fontSize: '0.72rem',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                Descartar rascunho
              </button>
            </div>
          )}

          {/* Templates de Ficha em 1 Toque */}
          <div style={{ marginBottom: '1rem' }}>
            <div style={{ fontSize: '0.74rem', color: '#94a3b8', fontWeight: 600, marginBottom: '0.4rem' }}>
              Modelos rápidos (1 toque)
            </div>
            <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
              {TEMPLATES_FICHA.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => aplicarTemplate(tpl)}
                  title={tpl.resumo}
                  style={{
                    background: 'rgba(28, 35, 68, 0.75)',
                    border: '1px solid #28325c',
                    color: '#e2e8f0',
                    borderRadius: '8px',
                    padding: '0.35rem 0.65rem',
                    fontSize: '0.76rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem'
                  }}
                >
                  <span>⚡ {tpl.nome}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Cabeçalho da Ficha */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.2rem' }}>
            <div className="grupo-campo">
              <label className="rotulo-campo">Título da Ficha / Fase</label>
              <input
                type="text"
                className="campo-texto"
                value={tituloFicha}
                placeholder="Ex: Fase 1 - Adaptação & Glúteos"
                onChange={(e) => setTituloFicha(e.target.value)}
              />
            </div>

            <div className="grupo-campo">
              <label className="rotulo-campo">Orientações Gerais da Sara</label>
              <input
                type="text"
                className="campo-texto"
                value={observacoesFicha}
                placeholder="Ex: Respeitar 60s de intervalo e beber 2L de água."
                onChange={(e) => setObservacoesFicha(e.target.value)}
              />
            </div>
          </div>

          {/* Abas das Divisões de Treino com exclusão */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', overflowX: 'auto', paddingBottom: '0.3rem' }}>
            {divisoesEmEdicao.map((div, idx) => (
              <div
                key={div.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  background: divisaoAbertaIndex === idx ? 'rgba(255, 46, 126, 0.15)' : '#0e1224',
                  border: divisaoAbertaIndex === idx ? '1px solid #ff2e7e' : '1px solid #28325c',
                  borderRadius: '10px',
                  padding: '0.15rem 0.35rem',
                  gap: '0.2rem'
                }}
              >
                <button
                  onClick={() => setDivisaoAbertaIndex(idx)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: divisaoAbertaIndex === idx ? '#ffffff' : '#94a3b8',
                    cursor: 'pointer',
                    fontWeight: 700,
                    fontSize: '0.85rem',
                    padding: '0.45rem 0.6rem'
                  }}
                >
                  {div.identificador} ({div.exercicios.length})
                </button>
                {divisoesEmEdicao.length > 1 && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      removerDivisao(idx);
                    }}
                    title={`Excluir ${div.identificador}`}
                    style={{
                      background: 'rgba(239, 68, 68, 0.15)',
                      border: '1px solid rgba(239, 68, 68, 0.3)',
                      color: '#f87171',
                      cursor: 'pointer',
                      padding: '3px 5px',
                      borderRadius: '6px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    <IconeLixeira tamanho={12} cor="#f87171" />
                  </button>
                )}
              </div>
            ))}

            <button
              onClick={adicionarNovaDivisao}
              style={{
                padding: '0.55rem 0.8rem',
                borderRadius: '10px',
                border: '1px dashed #38bdf8',
                background: 'rgba(56, 189, 248, 0.1)',
                color: '#38bdf8',
                cursor: 'pointer',
                fontWeight: 600,
                fontSize: '0.82rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.3rem'
              }}
            >
              <IconeMais tamanho={16} />
              <span>Nova Divisão</span>
            </button>
          </div>

          {/* Configuração da Divisão Selecionada */}
          {divisoesEmEdicao[divisaoAbertaIndex] && (
            <div style={{ background: '#0e1224', padding: '1.2rem', borderRadius: '14px', border: '1px solid #28325c' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', marginBottom: '1.2rem' }}>
                <div className="grupo-campo">
                  <label className="rotulo-campo">Nome da Divisão</label>
                  <input
                    type="text"
                    className="campo-texto"
                    placeholder="Ex: Membros Inferiores & Glúteos"
                    value={divisoesEmEdicao[divisaoAbertaIndex].titulo}
                    onChange={(e) => {
                      const novas = [...divisoesEmEdicao];
                      novas[divisaoAbertaIndex].titulo = e.target.value;
                      setDivisoesEmEdicao(novas);
                    }}
                  />
                </div>

                <div className="grupo-campo">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem', flexWrap: 'wrap', gap: '0.4rem' }}>
                    <label className="rotulo-campo" style={{ marginBottom: 0 }}>
                      Frequência Sugerida (Dias disponíveis do aluno)
                    </label>
                    {divisoesEmEdicao[divisaoAbertaIndex].frequenciaSugerida ? (
                      <span style={{ fontSize: '0.78rem', color: '#38bdf8', fontWeight: 600 }}>
                        Definido: <strong>{divisoesEmEdicao[divisaoAbertaIndex].frequenciaSugerida}</strong>
                      </span>
                    ) : (
                      <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                        Nenhum dia marcado
                      </span>
                    )}
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: '0.5rem',
                      background: '#090c17',
                      padding: '0.65rem 0.8rem',
                      borderRadius: '10px',
                      border: '1px solid #28325c'
                    }}
                  >
                    {diasParaExibir.length === 0 ? (
                      <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                        O aluno não informou dias disponíveis na anamnese.
                      </span>
                    ) : (
                      diasParaExibir.map((dia) => {
                        const frequenciaAtual = divisoesEmEdicao[divisaoAbertaIndex]?.frequenciaSugerida || '';
                        const estaMarcado = frequenciaAtual.includes(dia);

                        return (
                          <label
                            key={dia}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.45rem',
                              padding: '0.45rem 0.85rem',
                              borderRadius: '8px',
                              border: estaMarcado ? '1px solid #38bdf8' : '1px solid #1e264a',
                              background: estaMarcado ? 'rgba(56, 189, 248, 0.18)' : '#11162d',
                              color: estaMarcado ? '#ffffff' : '#94a3b8',
                              fontWeight: estaMarcado ? 700 : 500,
                              fontSize: '0.82rem',
                              cursor: 'pointer',
                              transition: 'all 0.15s ease',
                              userSelect: 'none'
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={estaMarcado}
                              onChange={() => alternarDiaFrequencia(dia)}
                              style={{
                                width: '16px',
                                height: '16px',
                                accentColor: '#38bdf8',
                                cursor: 'pointer'
                              }}
                            />
                            <span>{dia}</span>
                          </label>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>

              {/* Lista de Exercícios na Divisão */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.8rem' }}>
                <h4 style={{ color: '#ffffff', fontSize: '0.95rem' }}>
                  Exercícios do {divisoesEmEdicao[divisaoAbertaIndex].identificador}
                </h4>
                <button
                  className="botao-primario"
                  onClick={() => setModalBibliotecaAberta(true)}
                  style={{ padding: '0.4rem 0.8rem', fontSize: '0.82rem' }}
                >
                  <IconeMais tamanho={16} />
                  <span>Adicionar Exercício da Biblioteca</span>
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                {divisoesEmEdicao[divisaoAbertaIndex].exercicios.length === 0 ? (
                  <div style={{ padding: '1.5rem', textAlign: 'center', color: '#64748b', border: '1px dashed #28325c', borderRadius: '10px' }}>
                    Nenhum exercício adicionado a esta divisão ainda. Clique no botão acima para escolher da biblioteca.
                  </div>
                ) : (
                  divisoesEmEdicao[divisaoAbertaIndex].exercicios.map((itemEx, idxEx) => (
                    <div
                      key={itemEx.id}
                      style={{
                        background: '#141930',
                        border: '1px solid #28325c',
                        borderRadius: '10px',
                        padding: '0.8rem 1rem',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.6rem'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span style={{ fontWeight: 800, color: '#ff2e7e' }}>#{idxEx + 1}</span>
                          <span style={{ fontWeight: 700, color: '#ffffff' }}>{itemEx.nome}</span>
                          <span className="badge badge-ciano">{itemEx.grupamento}</span>
                        </div>
                        <button
                          onClick={() => removerExercicio(divisaoAbertaIndex, idxEx)}
                          style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '4px' }}
                          title="Remover este exercício"
                        >
                          <IconeLixeira tamanho={18} />
                        </button>
                      </div>

                      {/* Parâmetros do Exercício */}
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '0.6rem' }}>
                        <div>
                          <label style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Séries</label>
                          <input
                            type="number"
                            min="1"
                            max="10"
                            className="campo-texto"
                            style={{ padding: '0.4rem 0.6rem', fontSize: '0.85rem' }}
                            value={itemEx.series}
                            onChange={(e) => {
                              const novas = [...divisoesEmEdicao];
                              novas[divisaoAbertaIndex].exercicios[idxEx].series = parseInt(e.target.value) || 1;
                              setDivisoesEmEdicao(novas);
                            }}
                          />
                        </div>

                        <div>
                          <label style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Repetições</label>
                          <input
                            type="text"
                            className="campo-texto"
                            style={{ padding: '0.4rem 0.6rem', fontSize: '0.85rem' }}
                            value={itemEx.repeticoes}
                            placeholder="Ex: 10 a 12"
                            onChange={(e) => {
                              const novas = [...divisoesEmEdicao];
                              novas[divisaoAbertaIndex].exercicios[idxEx].repeticoes = e.target.value;
                              setDivisoesEmEdicao(novas);
                            }}
                          />
                        </div>

                        <div>
                          <label style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Carga Sugerida (kg)</label>
                          <input
                            type="text"
                            className="campo-texto"
                            style={{ padding: '0.4rem 0.6rem', fontSize: '0.85rem' }}
                            value={itemEx.cargaKg || ''}
                            placeholder="Ex: 25"
                            onChange={(e) => {
                              const novas = [...divisoesEmEdicao];
                              novas[divisaoAbertaIndex].exercicios[idxEx].cargaKg = e.target.value;
                              setDivisoesEmEdicao(novas);
                            }}
                          />
                        </div>

                        <div>
                          <label style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Descanso (segundos)</label>
                          <input
                            type="number"
                            step="5"
                            className="campo-texto"
                            style={{ padding: '0.4rem 0.6rem', fontSize: '0.85rem' }}
                            value={itemEx.intervaloSegundos}
                            onChange={(e) => {
                              const novas = [...divisoesEmEdicao];
                              novas[divisaoAbertaIndex].exercicios[idxEx].intervaloSegundos = parseInt(e.target.value) || 60;
                              setDivisoesEmEdicao(novas);
                            }}
                          />
                        </div>
                      </div>

                      <div>
                        <input
                          type="text"
                          className="campo-texto"
                          style={{ padding: '0.4rem 0.6rem', fontSize: '0.82rem' }}
                          placeholder="Observação da Sara (Ex: Cadência 3010, pausa no pico...)"
                          value={itemEx.observacoes || ''}
                          onChange={(e) => {
                            const novas = [...divisoesEmEdicao];
                            novas[divisaoAbertaIndex].exercicios[idxEx].observacoes = e.target.value;
                            setDivisoesEmEdicao(novas);
                          }}
                        />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Ações Finais */}
          <div style={{ marginTop: '1.8rem', display: 'flex', justifyContent: 'flex-end', gap: '0.8rem' }}>
            <button
              className="botao-secundario"
              disabled={salvandoFicha}
              onClick={aoFechar}
            >
              Cancelar
            </button>
            <button
              className="botao-primario"
              disabled={salvandoFicha}
              onClick={salvarFicha}
            >
              <IconeCheck tamanho={18} />
              <span>{salvandoFicha ? 'Salvando...' : 'Salvar'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Modal Selecionador da Biblioteca de Exercícios */}
      {modalBibliotecaAberta && (
        <div className="overlay-modal" onClick={() => setModalBibliotecaAberta(false)}>
          <div className="conteudo-modal" style={{ maxWidth: '640px' }} onClick={(e) => e.stopPropagation()}>
            <div className="cabecalho-modal">
              <div>
                <span className="badge badge-ciano">Biblioteca Shara-EF</span>
                <h3 className="titulo-modal" style={{ marginTop: '0.2rem' }}>
                  {modoExercicioPersonalizado ? 'Criar Exercício Personalizado' : 'Selecionar Exercício'}
                </h3>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setModoExercicioPersonalizado(!modoExercicioPersonalizado)}
                  style={{
                    background: modoExercicioPersonalizado ? 'rgba(56, 189, 248, 0.15)' : 'rgba(255, 46, 126, 0.15)',
                    border: modoExercicioPersonalizado ? '1px solid #38bdf8' : '1px solid #ff2e7e',
                    color: modoExercicioPersonalizado ? '#38bdf8' : '#ff2e7e',
                    padding: '0.35rem 0.7rem',
                    borderRadius: '8px',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.3rem'
                  }}
                >
                  <IconeMais tamanho={14} />
                  <span>{modoExercicioPersonalizado ? 'Ver Biblioteca' : '+ Personalizado'}</span>
                </button>
                <button
                  onClick={() => {
                    setModalBibliotecaAberta(false);
                    setModoExercicioPersonalizado(false);
                  }}
                  style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
                >
                  <IconeFechar tamanho={20} />
                </button>
              </div>
            </div>

            {modoExercicioPersonalizado ? (
              /* Formulário de Exercício Personalizado */
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                <div className="grupo-campo">
                  <label className="rotulo-campo">Nome do Exercício <span className="obrigatorio">*</span></label>
                  <input
                    type="text"
                    className="campo-texto"
                    placeholder="Ex: Agachamento búlgaro com halteres, Elevação pélvica unilateral..."
                    value={nomePersonalizado}
                    onChange={(e) => setNomePersonalizado(e.target.value)}
                    autoFocus
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div className="grupo-campo">
                    <label className="rotulo-campo">Grupamento Muscular</label>
                    <select
                      className="campo-select"
                      value={grupamentoPersonalizado}
                      onChange={(e) => setGrupamentoPersonalizado(e.target.value)}
                    >
                      {['Quadríceps', 'Glúteos', 'Posteriores', 'Costas', 'Peitoral', 'Ombros', 'Bíceps', 'Tríceps', 'Abdômen', 'Cárdio', 'Geral'].map((grp) => (
                        <option key={grp} value={grp}>{grp}</option>
                      ))}
                    </select>
                  </div>
                  <div className="grupo-campo">
                    <label className="rotulo-campo">Equipamento / Material</label>
                    <input
                      type="text"
                      className="campo-texto"
                      placeholder="Ex: Halteres, Máquina, Barra..."
                      value={equipamentoPersonalizado}
                      onChange={(e) => setEquipamentoPersonalizado(e.target.value)}
                    />
                  </div>
                </div>

                <div className="grupo-campo">
                  <label className="rotulo-campo">Instruções ou Observações da Professora</label>
                  <input
                    type="text"
                    className="campo-texto"
                    placeholder="Ex: Cadência 3010, pico de contração de 2s..."
                    value={instrucoesPersonalizado}
                    onChange={(e) => setInstrucoesPersonalizado(e.target.value)}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '0.5rem' }}>
                  <button
                    type="button"
                    className="botao-secundario"
                    onClick={() => setModoExercicioPersonalizado(false)}
                  >
                    Voltar
                  </button>
                  <button
                    type="button"
                    className="botao-primario"
                    onClick={adicionarExercicioPersonalizado}
                  >
                    <IconeMais tamanho={16} />
                    <span>Adicionar à Divisão</span>
                  </button>
                </div>
              </div>
            ) : (
              /* Visualizador e Pesquisa da Biblioteca */
              <>

            {/* Filtros por Grupamento Muscular */}
            <div style={{ display: 'flex', gap: '0.4rem', overflowX: 'auto', paddingBottom: '0.6rem', marginBottom: '0.8rem' }}>
              {['Todos', 'Quadríceps', 'Glúteos', 'Posteriores', 'Costas', 'Peitoral', 'Ombros', 'Bíceps', 'Tríceps', 'Abdômen', 'Cárdio'].map((grp) => (
                <button
                  key={grp}
                  onClick={() => setFiltroGrupamento(grp)}
                  style={{
                    padding: '0.4rem 0.8rem',
                    borderRadius: '8px',
                    border: filtroGrupamento === grp ? '1px solid #ff2e7e' : '1px solid #28325c',
                    background: filtroGrupamento === grp ? 'rgba(255, 46, 126, 0.2)' : '#0c0f1d',
                    color: filtroGrupamento === grp ? '#ff2e7e' : '#94a3b8',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {grp}
                </button>
              ))}
            </div>

            <input
              type="text"
              className="campo-texto"
              placeholder="Pesquisar por nome do exercício..."
              value={buscaExercicio}
              onChange={(e) => setBuscaExercicio(e.target.value)}
              style={{ marginBottom: '1rem' }}
            />

            <div style={{ maxHeight: '380px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              {exerciciosBibliotecaFiltrados.map((ex) => (
                <div
                  key={ex.id}
                  onClick={() => adicionarExercicioParaDivisao(ex)}
                  style={{
                    background: '#0e1224',
                    border: '1px solid #28325c',
                    padding: '0.8rem 1rem',
                    borderRadius: '10px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease'
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.borderColor = '#ff2e7e')}
                  onMouseLeave={(e) => (e.currentTarget.style.borderColor = '#28325c')}
                >
                  <div>
                    <div style={{ fontWeight: 700, color: '#ffffff', fontSize: '0.95rem' }}>{ex.nome}</div>
                    <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                      {ex.equipamento} • {ex.instrucoes}
                    </div>
                  </div>
                  <span className="badge badge-primaria">
                    <IconeMais tamanho={14} /> Adicionar
                  </span>
                </div>
              ))}
            </div>
            </>
            )}
          </div>
        </div>
      )}
    </>
  );
};
