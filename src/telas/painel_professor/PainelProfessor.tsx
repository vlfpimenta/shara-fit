import React, { useEffect, useState } from 'react';
import {
  IconeBloquear,
  IconeDesbloquear,
  IconeEditar,
  IconeInformacao,
  IconeLixeira,
  IconeOlho,
  IconeWhatsApp
} from '../../componentes/icones';
import { BotaoInstalarApp } from '../../componentes/pwa/BotaoInstalarApp';
import { ServicoArmazenamento } from '../../servicos/armazenamento';
import { UsuarioAluno } from '../../tipos';
import { montarLinkWhatsApp } from '../../utils/whatsapp';
import { ConstrutorFicha } from './ConstrutorFicha';
import { AbaFinanceiro } from './AbaFinanceiro';
import { ModalAnamnese } from './ModalAnamnese';
import { ModalEditarAluno } from './ModalEditarAluno';
import { ModalExcluirAluno } from './ModalExcluirAluno';

interface PropriedadesPainelProfessor {
  aoAtivarModoAluno: (alunoId: string) => void;
}

export const PainelProfessor: React.FC<PropriedadesPainelProfessor> = ({ aoAtivarModoAluno }) => {
  const [alunos, setAlunos] = useState<UsuarioAluno[]>(() => ServicoArmazenamento.obterAlunos());
  const [abaAtiva, setAbaAtiva] = useState<'alunos' | 'financeiro'>('alunos');
  const [buscaAluno, setBuscaAluno] = useState<string>('');
  const [alunoSelecionadoAnamnese, setAlunoSelecionadoAnamnese] = useState<UsuarioAluno | null>(null);
  const [alunoParaPrescrever, setAlunoParaPrescrever] = useState<UsuarioAluno | null>(null);
  const [alunoParaEditar, setAlunoParaEditar] = useState<UsuarioAluno | null>(null);
  const [alunoParaExcluir, setAlunoParaExcluir] = useState<UsuarioAluno | null>(null);

  // Sincronização reativa com a VPS via evento global (sem chamada duplicada)
  useEffect(() => {
    const recarregar = () => {
      setAlunos(ServicoArmazenamento.obterAlunos());
    };
    window.addEventListener('shara:atualizar_alunos', recarregar);
    return () => {
      window.removeEventListener('shara:atualizar_alunos', recarregar);
    };
  }, []);

  const recarregarAlunos = () => {
    setAlunos(ServicoArmazenamento.obterAlunos());
  };

  const alternarStatusAluno = async (aluno: UsuarioAluno) => {
    const novoStatus: 'ativo' | 'inativo' = aluno.status === 'inativo' ? 'ativo' : 'inativo';
    await ServicoArmazenamento.alternarStatusAluno(aluno.id, novoStatus);
    recarregarAlunos();
  };

  // Filtragem de alunos
  const alunosFiltrados = alunos.filter(
    (a) =>
      a.nome.toLowerCase().includes(buscaAluno.toLowerCase()) ||
      a.email.toLowerCase().includes(buscaAluno.toLowerCase()) ||
      a.anamnese.objetivoPrincipal.toLowerCase().includes(buscaAluno.toLowerCase())
  );

  // Estilo padronizado para botões de ícone tooltip
  const estiloBotaoAcaoIcone: React.CSSProperties = {
    width: '32px',
    height: '32px',
    minWidth: '32px',
    maxWidth: '32px',
    padding: 0,
    borderRadius: '8px',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    boxSizing: 'border-box'
  };

  // Indicador de status com luz e badge textual quando desativado
  const renderizarIndicadorStatus = (status: 'ativo' | 'inativo' | 'aguardando_ficha') => {
    const cor = status === 'ativo' ? '#10b981' : status === 'aguardando_ficha' ? '#f59e0b' : '#ef4444';
    const texto =
      status === 'ativo'
        ? 'Status: Treino Ativo (Acesso Liberado)'
        : status === 'aguardando_ficha'
        ? 'Status: Aguardando Prescrição de Treino'
        : 'Status: Acesso Desativado / Bloqueado';
    return (
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
        <span
          title={texto}
          style={{
            width: '10px',
            height: '10px',
            minWidth: '10px',
            borderRadius: '50%',
            backgroundColor: cor,
            boxShadow: `0 0 8px ${cor}`,
            display: 'inline-block',
            cursor: 'help',
            flexShrink: 0
          }}
        />
        {status === 'inativo' && (
          <span className="badge badge-perigo" style={{ fontSize: '0.62rem', padding: '0.1rem 0.4rem' }}>
            🔒 Bloqueado
          </span>
        )}
      </div>
    );
  };

  // Conjunto padronizado de botões de ícone com tooltip
  const renderizarBotoesAcaoIcones = (aluno: UsuarioAluno) => {
    const primeiroNome = aluno.nome.trim().split(' ')[0] || aluno.nome;
    const linkWhatsApp = montarLinkWhatsApp(
      aluno.anamnese.contato,
      `Olá ${primeiroNome}! Tudo bem? Aqui é a Sara do Shara-EF.`
    );

    return (
      <div style={{ display: 'inline-flex', gap: '0.35rem', alignItems: 'center' }}>
        {linkWhatsApp && (
          <a
            href={linkWhatsApp}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              ...estiloBotaoAcaoIcone,
              background: 'rgba(37, 211, 102, 0.14)',
              border: '1px solid rgba(37, 211, 102, 0.4)',
              color: '#4ade80',
              textDecoration: 'none'
            }}
            title={`Abrir WhatsApp de ${aluno.nome}`}
            aria-label={`Abrir WhatsApp de ${aluno.nome}`}
          >
            <IconeWhatsApp tamanho={15} />
          </a>
        )}
        <button
          onClick={() => aoAtivarModoAluno(aluno.id)}
          style={{ ...estiloBotaoAcaoIcone, background: 'rgba(139, 0, 255, 0.15)', border: '1px solid rgba(139, 0, 255, 0.4)', color: '#c084fc' }}
          title="Modo Aluno: simular visualização idêntica à do celular"
        >
          <IconeOlho tamanho={15} />
        </button>
        <button
          onClick={() => setAlunoParaEditar(aluno)}
          style={{ ...estiloBotaoAcaoIcone, background: 'rgba(56, 189, 248, 0.12)', border: '1px solid rgba(56, 189, 248, 0.35)', color: '#38bdf8' }}
          title="Editar dados cadastrais do aluno"
        >
          <IconeEditar tamanho={15} />
        </button>
        <button
          onClick={() => alternarStatusAluno(aluno)}
          style={{
            ...estiloBotaoAcaoIcone,
            background: aluno.status === 'inativo' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(245, 158, 11, 0.15)',
            border: aluno.status === 'inativo' ? '1px solid rgba(16, 185, 129, 0.4)' : '1px solid rgba(245, 158, 11, 0.4)',
            color: aluno.status === 'inativo' ? '#6ee7b7' : '#fcd34d'
          }}
          title={aluno.status === 'inativo' ? 'Reativar acesso do aluno' : 'Desativar acesso temporariamente'}
        >
          {aluno.status === 'inativo' ? <IconeDesbloquear tamanho={15} /> : <IconeBloquear tamanho={15} />}
        </button>
        <button
          onClick={() => setAlunoParaExcluir(aluno)}
          style={{ ...estiloBotaoAcaoIcone, background: 'rgba(239, 68, 68, 0.12)', border: '1px solid rgba(239, 68, 68, 0.35)', color: '#fca5a5' }}
          title="Excluir aluno definitivamente"
        >
          <IconeLixeira tamanho={15} />
        </button>
      </div>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', paddingBottom: '3.5rem' }}>
      {/* Cabeçalho do Painel */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.15rem' }}>
            <span className="badge badge-primaria">Área Administrativa</span>
            <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Professora Sara</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.2rem', flexWrap: 'wrap' }}>
            <h1 style={{ fontSize: '1.2rem', color: 'var(--texto-principal)', fontWeight: 700 }}>Painel de Gestão dos Alunos</h1>
            <BotaoInstalarApp
              variante="secundario"
              texto="📱 Instalar App"
              estilo={{ padding: '0.25rem 0.6rem', fontSize: '0.75rem', borderRadius: '7px' }}
            />
          </div>
        </div>

        {/* Resumo Rápido */}
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <div className="cartao" style={{ padding: '0.45rem 0.75rem', textAlign: 'center' }}>
            <div className="fonte-mono" style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--primaria)' }}>{alunos.length}</div>
            <div style={{ fontSize: '0.68rem', color: 'var(--texto-mutado)' }}>Total de Alunos</div>
          </div>
          <div className="cartao" style={{ padding: '0.45rem 0.75rem', textAlign: 'center' }}>
            <div className="fonte-mono" style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--sucesso)' }}>
              {alunos.filter((a) => a.status === 'ativo').length}
            </div>
            <div style={{ fontSize: '0.68rem', color: 'var(--texto-mutado)' }}>Treinos Ativos</div>
          </div>
          <div className="cartao" style={{ padding: '0.45rem 0.75rem', textAlign: 'center' }}>
            <div className="fonte-mono" style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--aviso)' }}>
              {alunos.filter((a) => a.status === 'aguardando_ficha').length}
            </div>
            <div style={{ fontSize: '0.68rem', color: 'var(--texto-mutado)' }}>Aguardando Ficha</div>
          </div>
          <div className="cartao" style={{ padding: '0.45rem 0.75rem', textAlign: 'center' }}>
            <div className="fonte-mono" style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--perigo)' }}>
              {alunos.filter((a) => a.status === 'inativo').length}
            </div>
            <div style={{ fontSize: '0.68rem', color: 'var(--texto-mutado)' }}>Acesso Desativado</div>
          </div>
        </div>
      </div>

      {/* Navegação por Abas (Alunos / Financeiro) */}
      <div style={{ display: 'flex', gap: '0.5rem', borderBottom: '1px solid var(--borda)', paddingBottom: '0.55rem' }}>
        <button
          type="button"
          onClick={() => setAbaAtiva('alunos')}
          className={abaAtiva === 'alunos' ? 'botao-primario' : 'botao-secundario'}
          style={{ padding: '0.45rem 0.95rem', fontSize: '0.82rem' }}
        >
          👥 Alunos ({alunos.length})
        </button>
        <button
          type="button"
          onClick={() => setAbaAtiva('financeiro')}
          className={abaAtiva === 'financeiro' ? 'botao-primario' : 'botao-secundario'}
          style={{ padding: '0.45rem 0.95rem', fontSize: '0.82rem' }}
        >
          💰 Financeiro
        </button>
      </div>

      {abaAtiva === 'financeiro' ? (
        <AbaFinanceiro alunos={alunos} />
      ) : (
        <>
          {/* Barra de Busca */}
      <div style={{ display: 'flex', gap: '0.75rem' }}>
        <input
          type="text"
          className="campo-texto"
          placeholder="Buscar aluno por nome, e-mail ou objetivo..."
          value={buscaAluno}
          onChange={(e) => setBuscaAluno(e.target.value)}
        />
      </div>

      {/* Tabela / Lista de Alunos Responsiva */}
      <div className="cartao" style={{ padding: '0', overflow: 'hidden' }}>
        <div style={{ padding: '0.75rem 1rem', borderBottom: '1px solid var(--borda)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ fontSize: '0.95rem', color: 'var(--texto-principal)', fontWeight: 700 }}>Lista de Alunos ({alunosFiltrados.length})</h3>
          <span style={{ fontSize: '0.75rem', color: 'var(--texto-mutado)' }}>Gestão completa de acessos e fichas</span>
        </div>

        {/* Tabela Desktop */}
        <div className="tabela-desktop-alunos">
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.82rem' }}>
            <thead>
              <tr style={{ background: 'var(--fundo-secundario)', color: 'var(--texto-mutado)', borderBottom: '1px solid var(--borda)' }}>
                <th style={{ padding: '0.65rem 0.85rem' }}>Aluno</th>
                <th style={{ padding: '0.65rem 0.85rem' }}>Objetivo & Contato</th>
                <th style={{ padding: '0.65rem 0.85rem' }}>Ações Rápidas</th>
                <th style={{ padding: '0.65rem 0.85rem', textAlign: 'right' }}>Prescrição & Ficha</th>
              </tr>
            </thead>
            <tbody>
              {alunosFiltrados.length === 0 ? (
                <tr>
                  <td colSpan={4} style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8' }}>
                    Nenhum aluno encontrado com o filtro atual.
                  </td>
                </tr>
              ) : (
                alunosFiltrados.map((aluno) => {
                  const estaBloqueado = aluno.status === 'inativo';
                  return (
                    <tr
                      key={aluno.id}
                      style={{
                        borderBottom: '1px solid var(--borda)',
                        background: estaBloqueado ? 'var(--perigo-bg)' : 'transparent',
                        opacity: estaBloqueado ? 0.8 : 1,
                        transition: 'background 0.2s ease'
                      }}
                    >
                      <td style={{ padding: '0.65rem 0.85rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                          {renderizarIndicadorStatus(aluno.status)}
                          <span style={{ fontWeight: 600, color: estaBloqueado ? 'var(--perigo)' : 'var(--texto-principal)', fontSize: '0.9rem' }}>{aluno.nome}</span>
                        </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--texto-mutado)', marginTop: '0.15rem' }}>{aluno.email}</div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--texto-claro)' }}>Cadastrado em {aluno.dataCadastro}</div>
                    </td>

                    <td style={{ padding: '0.65rem 0.85rem' }}>
                      <span className="tag-objetivo" style={{ marginBottom: '0.25rem' }}>
                        {aluno.anamnese.objetivoPrincipal}
                      </span>
                      <div className="fonte-mono" style={{ fontSize: '0.76rem', color: 'var(--texto-principal)' }}>
                        {aluno.anamnese.contato}
                      </div>
                      <div className="fonte-mono" style={{ fontSize: '0.72rem', color: 'var(--texto-mutado)' }}>
                        {aluno.anamnese.peso}kg • {aluno.anamnese.altura}cm
                      </div>
                    </td>

                    <td style={{ padding: '0.65rem 0.85rem' }}>
                      {renderizarBotoesAcaoIcones(aluno)}
                    </td>

                    <td style={{ padding: '0.65rem 0.85rem', textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '0.45rem', alignItems: 'center', justifyContent: 'flex-end' }}>
                        <button
                          className="botao-primario"
                          onClick={() => setAlunoParaPrescrever(aluno)}
                          style={{ padding: '0.35rem 0.75rem', fontSize: '0.78rem' }}
                          title="Montar ou alterar ficha de treinos"
                        >
                          <IconeEditar tamanho={13} />
                          <span>Editar Treino</span>
                        </button>
                        <button
                          className="botao-secundario"
                          onClick={() => setAlunoSelecionadoAnamnese(aluno)}
                          style={{ padding: '0.35rem 0.75rem', fontSize: '0.78rem' }}
                          title="Ver respostas completas da anamnese"
                        >
                          <IconeInformacao tamanho={13} />
                          <span>Anamnese</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
              )}
            </tbody>
          </table>
        </div>

        {/* Cards Mobile */}
        <div className="lista-cards-mobile-alunos">
          {alunosFiltrados.length === 0 ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8' }}>
              Nenhum aluno encontrado com o filtro atual.
            </div>
          ) : (
            alunosFiltrados.map((aluno) => {
              const estaBloqueado = aluno.status === 'inativo';
              return (
              <div
                key={aluno.id}
                className="card-aluno-mobile"
                style={{
                  border: estaBloqueado ? '1px solid rgba(239, 68, 68, 0.4)' : undefined,
                  background: estaBloqueado ? '#181427' : undefined,
                  opacity: estaBloqueado ? 0.85 : 1
                }}
              >
                <div className="card-aluno-mobile-cabecalho" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
                  <div style={{ flex: 1, minWidth: 0, marginRight: '0.4rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                      {renderizarIndicadorStatus(aluno.status)}
                      <div className="card-aluno-mobile-nome" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', color: estaBloqueado ? '#fca5a5' : '#ffffff' }}>
                        {aluno.nome}
                      </div>
                    </div>
                    <div className="card-aluno-mobile-subtitulo">{aluno.email}</div>
                  </div>
                  <div>
                    {renderizarBotoesAcaoIcones(aluno)}
                  </div>
                </div>

                <div className="card-aluno-mobile-metadados">
                  <div>
                    <span className="tag-objetivo">{aluno.anamnese.objetivoPrincipal}</span>
                  </div>
                  <div className="card-aluno-mobile-metricas">
                    {aluno.anamnese.contato && <span>📞 {aluno.anamnese.contato}</span>}
                    <span>⚖️ {aluno.anamnese.peso}kg • {aluno.anamnese.altura}cm</span>
                    {aluno.anamnese.idade && <span>🎂 {aluno.anamnese.idade} anos</span>}
                  </div>
                  <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                    Cadastrado em {aluno.dataCadastro}
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginTop: '0.75rem', borderTop: '1px solid #1c2344', paddingTop: '0.65rem' }}>
                  <button
                    className="botao-primario"
                    onClick={() => setAlunoParaPrescrever(aluno)}
                    style={{ padding: '0.45rem 0.6rem', fontSize: '0.8rem', justifyContent: 'center' }}
                  >
                    <IconeEditar tamanho={14} />
                    <span>Editar Treino</span>
                  </button>
                  <button
                    className="botao-secundario"
                    onClick={() => setAlunoSelecionadoAnamnese(aluno)}
                    style={{ padding: '0.45rem 0.6rem', fontSize: '0.8rem', justifyContent: 'center' }}
                  >
                    <IconeInformacao tamanho={14} />
                    <span>Anamnese</span>
                  </button>
                </div>
              </div>
            );
          })
          )}
        </div>
      </div>
        </>
      )}

      {/* Modais Extraídos */}
      {alunoSelecionadoAnamnese && (
        <ModalAnamnese
          aluno={alunoSelecionadoAnamnese}
          aoFechar={() => setAlunoSelecionadoAnamnese(null)}
          aoPrescrever={(a) => setAlunoParaPrescrever(a)}
        />
      )}

      {alunoParaPrescrever && (
        <ConstrutorFicha
          aluno={alunoParaPrescrever}
          aoFechar={() => setAlunoParaPrescrever(null)}
          aoSalvar={recarregarAlunos}
        />
      )}

      {alunoParaEditar && (
        <ModalEditarAluno
          aluno={alunoParaEditar}
          aoFechar={() => setAlunoParaEditar(null)}
          aoSalvar={recarregarAlunos}
        />
      )}

      {alunoParaExcluir && (
        <ModalExcluirAluno
          aluno={alunoParaExcluir}
          aoFechar={() => setAlunoParaExcluir(null)}
          aoExcluir={recarregarAlunos}
        />
      )}
    </div>
  );
};
