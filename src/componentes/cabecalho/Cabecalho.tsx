import React from 'react';
import { IconeHaltere, IconeOlho, IconeSair, IconeUsuario } from '../icones';
import { RelogioCabecalho } from './RelogioCabecalho';
import { StatusSalvamento } from '../../servicos/armazenamento';
import { UsuarioAluno, UsuarioSessao } from '../../tipos';

interface PropriedadesCabecalho {
  usuario: UsuarioSessao | null;
  alunoSimulado: UsuarioAluno | null;
  aoAbrirLoginAluno: () => void;
  aoEncerrarSessao: () => void;
  aoSairModoSimulacao: () => void;
  aoNavegarInicio: () => void;
  aoAbrirConfigVps?: () => void;
  aoAbrirNotificacoes?: () => void;
  aoSincronizar?: () => void;
  sincronizando?: boolean;
  statusSalvamento?: StatusSalvamento;
  tema?: 'escuro' | 'claro';
  aoAlternarTema?: () => void;
}

export const Cabecalho: React.FC<PropriedadesCabecalho> = ({
  usuario,
  alunoSimulado,
  aoAbrirLoginAluno,
  aoEncerrarSessao,
  aoSairModoSimulacao,
  aoNavegarInicio,
  aoAbrirConfigVps,
  aoAbrirNotificacoes,
  aoSincronizar,
  sincronizando = false,
  statusSalvamento = 'ocioso',
  tema = 'escuro',
  aoAlternarTema
}) => {
  const [menuProfAberto, setMenuProfAberto] = React.useState<boolean>(false);

  return (
    <>
      {/* Alerta de Modo Aluno Ativo (Quando a Professora está visualizando como aluno) */}
      {alunoSimulado && (
        <div className="barra-modo-aluno-alerta">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <IconeOlho tamanho={18} cor="#ffffff" />
            <span>
              <strong>Modo Aluno Ativo:</strong> Visualizando como <u>{alunoSimulado.nome}</u>
            </span>
          </div>
          <button className="botao-sair-modo-aluno" onClick={aoSairModoSimulacao}>
            Voltar ao Painel da Sara
          </button>
        </div>
      )}

      <header className="cabecalho-principal">
        {/* Logotipo e Nome Shara.ef */}
        <div className="marca-container" onClick={aoNavegarInicio} title="Ir para o Início">
          <div className="marca-icone-svg">
            <IconeHaltere tamanho={17} cor="#ffffff" />
          </div>
          <div>
            <div className="marca-texto">
              Shara<span className="marca-ponto">.</span>ef
            </div>
            <div className="marca-subtitulo">Treinamento Personalizado</div>
          </div>
        </div>

        {/* Ações à Direita */}
        <div className="acoes-cabecalho">
          {usuario && <RelogioCabecalho />}

          {usuario && statusSalvamento !== 'ocioso' && (
            <div
              className={`indicador-salvamento ${statusSalvamento}`}
              role="status"
              aria-live="polite"
              title={
                statusSalvamento === 'salvando'
                  ? 'Salvando alterações no servidor...'
                  : statusSalvamento === 'salvo'
                  ? 'Todas as alterações estão salvas'
                  : 'Erro ao salvar. Verifique sua conexão.'
              }
            >
              <span className="indicador-salvamento-ponto" aria-hidden="true" />
              <span className="indicador-salvamento-texto">
                {statusSalvamento === 'salvando'
                  ? 'Salvando...'
                  : statusSalvamento === 'salvo'
                  ? 'Salvo'
                  : 'Erro ao salvar'}
              </span>
            </div>
          )}

          {usuario ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              {usuario.papel === 'professor' ? (
                /* Chip clicável da Professora com Menu Suspenso */
                <div style={{ position: 'relative' }}>
                  <div
                    onClick={() => setMenuProfAberto(!menuProfAberto)}
                    role="button"
                    tabIndex={0}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      background: menuProfAberto ? 'rgba(79, 70, 229, 0.16)' : 'var(--fundo-secundario)',
                      padding: '0.28rem 0.65rem',
                      borderRadius: '9999px',
                      border: menuProfAberto ? '1px solid var(--primaria)' : '1px solid var(--borda)',
                      fontSize: '0.78rem',
                      color: 'var(--texto-principal)',
                      cursor: 'pointer',
                      userSelect: 'none',
                      transition: 'all 0.2s ease'
                    }}
                    title="Menu de Opções da Professora"
                  >
                    <IconeUsuario tamanho={14} cor="var(--primaria)" />
                    <span style={{ fontWeight: 600 }}>{usuario.nome.split(' ')[0]}</span>
                    <span style={{ fontSize: '0.6rem', color: 'var(--texto-mutado)', marginLeft: '0.1rem' }}>
                      {menuProfAberto ? '▲' : '▼'}
                    </span>
                  </div>

                  {/* Menu Dropdown */}
                  {menuProfAberto && (
                    <>
                      <div
                        style={{ position: 'fixed', inset: 0, zIndex: 998 }}
                        onClick={() => setMenuProfAberto(false)}
                      />
                      <div
                        style={{
                          position: 'absolute',
                          top: 'calc(100% + 8px)',
                          right: 0,
                          background: 'var(--fundo-cartao)',
                          border: '1px solid var(--borda)',
                          borderRadius: '10px',
                          boxShadow: 'var(--sombra-md)',
                          padding: '0.4rem',
                          minWidth: '220px',
                          zIndex: 999,
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '0.2rem'
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setMenuProfAberto(false);
                            if (aoSincronizar) aoSincronizar();
                          }}
                          disabled={sincronizando}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.6rem',
                            padding: '0.55rem 0.75rem',
                            background: 'none',
                            border: 'none',
                            borderRadius: '6px',
                            color: 'var(--texto-principal)',
                            fontSize: '0.8rem',
                            fontWeight: 500,
                            cursor: 'pointer',
                            textAlign: 'left',
                            transition: 'background 0.15s ease'
                          }}
                          onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--fundo-hover)')}
                          onMouseLeave={(e) => (e.currentTarget.style.background = 'none')}
                        >
                          <span style={{ display: 'inline-block', animation: sincronizando ? 'spin 1s infinite linear' : 'none' }}>
                            🔄
                          </span>
                          <span>{sincronizando ? 'Sincronizando...' : 'Sincronizar Alunos'}</span>
                        </button>

                        {aoAlternarTema && (
                          <button
                            type="button"
                            onClick={() => {
                              setMenuProfAberto(false);
                              aoAlternarTema();
                            }}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.6rem',
                              padding: '0.55rem 0.75rem',
                              background: 'none',
                              border: 'none',
                              borderRadius: '6px',
                              color: 'var(--texto-principal)',
                              fontSize: '0.8rem',
                              fontWeight: 500,
                              cursor: 'pointer',
                              textAlign: 'left',
                              transition: 'background 0.15s ease'
                            }}
                            onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--fundo-hover)')}
                            onMouseLeave={(e) => (e.currentTarget.style.background = 'none')}
                          >
                            <span>{tema === 'escuro' ? '☀️' : '🌙'}</span>
                            <span>{tema === 'escuro' ? 'Mudar para Tema Claro' : 'Mudar para Tema Escuro'}</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            setMenuProfAberto(false);
                            if (aoAbrirNotificacoes) aoAbrirNotificacoes();
                          }}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.6rem',
                            padding: '0.55rem 0.75rem',
                            background: 'none',
                            border: 'none',
                            borderRadius: '6px',
                            color: 'var(--texto-principal)',
                            fontSize: '0.8rem',
                            fontWeight: 500,
                            cursor: 'pointer',
                            textAlign: 'left',
                            transition: 'background 0.15s ease'
                          }}
                          onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--fundo-hover)')}
                          onMouseLeave={(e) => (e.currentTarget.style.background = 'none')}
                        >
                          <span>🔔</span>
                          <span>Notificações Push</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setMenuProfAberto(false);
                            if (aoAbrirConfigVps) aoAbrirConfigVps();
                          }}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.6rem',
                            padding: '0.55rem 0.75rem',
                            background: 'none',
                            border: 'none',
                            borderRadius: '6px',
                            color: 'var(--texto-principal)',
                            fontSize: '0.8rem',
                            fontWeight: 500,
                            cursor: 'pointer',
                            textAlign: 'left',
                            transition: 'background 0.15s ease'
                          }}
                          onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--fundo-hover)')}
                          onMouseLeave={(e) => (e.currentTarget.style.background = 'none')}
                        >
                          <span>⚙️</span>
                          <span>Configurações de Conexão</span>
                        </button>

                        <div style={{ height: '1px', background: 'var(--borda)', margin: '0.2rem 0' }} />

                        <button
                          type="button"
                          onClick={() => {
                            setMenuProfAberto(false);
                            aoEncerrarSessao();
                          }}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.6rem',
                            padding: '0.55rem 0.75rem',
                            background: 'none',
                            border: 'none',
                            borderRadius: '6px',
                            color: 'var(--perigo)',
                            fontSize: '0.8rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                            textAlign: 'left',
                            transition: 'background 0.15s ease'
                          }}
                          onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--perigo-bg)')}
                          onMouseLeave={(e) => (e.currentTarget.style.background = 'none')}
                        >
                          <IconeSair tamanho={14} cor="var(--perigo)" />
                          <span>Sair da Conta</span>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ) : (
                /* Chip estático para aluno */
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    background: 'var(--fundo-secundario)',
                    padding: '0.28rem 0.65rem',
                    borderRadius: '9999px',
                    border: '1px solid var(--borda)',
                    fontSize: '0.78rem',
                    color: 'var(--texto-principal)'
                  }}
                >
                  <IconeUsuario tamanho={14} cor="var(--primaria)" />
                  <span style={{ fontWeight: 600 }}>{usuario.nome.split(' ')[0]}</span>
                </div>
              )}

              {usuario.papel !== 'professor' && (
                <>
                  {aoAbrirNotificacoes && (
                    <button
                      type="button"
                      className="botao-secundario"
                      onClick={aoAbrirNotificacoes}
                      title="Lembretes de treino (Notificações Push)"
                      style={{ padding: '0.28rem 0.5rem', fontSize: '0.78rem', borderRadius: '9999px' }}
                    >
                      🔔
                    </button>
                  )}
                  <button className="botao-sair" onClick={aoEncerrarSessao} title="Sair da Conta">
                    <IconeSair tamanho={14} />
                    <span>Sair</span>
                  </button>
                </>
              )}
            </div>
          ) : (
            <div style={{ display: 'flex', gap: '0.4rem' }}>
              <button
                className="botao-secundario"
                onClick={aoAbrirLoginAluno}
                style={{ padding: '0.32rem 0.65rem', fontSize: '0.78rem', borderRadius: '9999px' }}
              >
                <IconeUsuario tamanho={14} />
                <span>Acesso Aluno</span>
              </button>
            </div>
          )}
        </div>
      </header>
    </>
  );
};
