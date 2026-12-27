import React, { useCallback, useEffect, useState } from 'react';
import { Cabecalho } from './componentes/cabecalho/Cabecalho';
import { ModalPrivacidade } from './componentes/modal_privacidade/ModalPrivacidade';
import { ModalConfigVps } from './componentes/modal_vps/ModalConfigVps';
import { ModalNotificacoesPush } from './componentes/notificacoes/ModalNotificacoesPush';
import { ServicoArmazenamento, StatusSalvamento } from './servicos/armazenamento';
import { TelaApresentacao } from './telas/apresentacao/TelaApresentacao';
import { ModalLogin } from './telas/login/ModalLogin';
import { ModalLoginProfessor } from './telas/login/ModalLoginProfessor';
import { TelaNovoAluno } from './telas/novo_aluno/TelaNovoAluno';
import { PainelAluno } from './telas/painel_aluno/PainelAluno';
import { PainelProfessor } from './telas/painel_professor/PainelProfessor';
import { UsuarioAluno, UsuarioSessao } from './tipos';

export const App: React.FC = () => {
  const [usuario, setUsuario] = useState<UsuarioSessao | null>(null);
  const [alunoSimulado, setAlunoSimulado] = useState<UsuarioAluno | null>(null);
  const [telaAtual, setTelaAtual] = useState<'apresentacao' | 'novo_aluno' | 'painel'>('apresentacao');
  const [modalLoginAlunoAberto, setModalLoginAlunoAberto] = useState<boolean>(false);
  const [modalLoginProfessorAberto, setModalLoginProfessorAberto] = useState<boolean>(false);
  const [modalPrivacidadeAberto, setModalPrivacidadeAberto] = useState<boolean>(false);
  const [modalConfigVpsAberto, setModalConfigVpsAberto] = useState<boolean>(false);
  const [modalNotificacoesAberto, setModalNotificacoesAberto] = useState<boolean>(false);
  const [sincronizandoAlunos, setSincronizandoAlunos] = useState<boolean>(false);
  const [statusSalvamento, setStatusSalvamento] = useState<StatusSalvamento>('ocioso');
  const [estaOnline, setEstaOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [tema, setTema] = useState<'escuro' | 'claro'>(() => {
    try {
      return localStorage.getItem('shara_ef_tema_v1') === 'claro' ? 'claro' : 'escuro';
    } catch {
      return 'escuro';
    }
  });
  const [toquesLogo, setToquesLogo] = useState<number>(0);

  // Sincronizar data-theme e cor da barra do sistema (padrão PsicoFlow)
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', tema);
    try {
      localStorage.setItem('shara_ef_tema_v1', tema);
    } catch {}
    const metaTema = document.querySelector('meta[name="theme-color"]');
    if (metaTema) {
      metaTema.setAttribute('content', tema === 'claro' ? '#ffffff' : '#0c0c0e');
    }
  }, [tema]);

  const alternarTema = () => setTema((prev) => (prev === 'escuro' ? 'claro' : 'escuro'));
  const temporizadorToquesRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  // Inicializar estado a partir do armazenamento local e sincronizar com a VPS
  useEffect(() => {
    ServicoArmazenamento.inicializar();
    const sessaoSalva = ServicoArmazenamento.obterSessao();
    if (sessaoSalva) {
      setUsuario(sessaoSalva);
      setTelaAtual('painel');

      if (sessaoSalva.papel === 'professor') {
        const simulado = ServicoArmazenamento.obterAlunoSimulado();
        if (simulado) setAlunoSimulado(simulado);
      }
    }

    // Configurar estado raiz no histórico se ainda não existir
    if (!window.history.state) {
      window.history.replaceState({ tela: sessaoSalva ? 'painel' : 'apresentacao' }, '');
    }

    // Sincronizar dados com a VPS em segundo plano logo na abertura
    (async () => {
      try {
        await ServicoArmazenamento.verificarStatusProfessora();
        await ServicoArmazenamento.sincronizarAlunosRemoto();
      } catch (e) {
        console.warn('Sincronização em background falhou:', e);
      }
    })();

    const tratarAtualizacaoGlobal = () => {
      const sessaoAtual = ServicoArmazenamento.obterSessao();
      if (!sessaoAtual) {
        setUsuario(null);
        setAlunoSimulado(null);
        return;
      }
      if (sessaoAtual.papel === 'aluno') {
        const alunoRecarregado = ServicoArmazenamento.obterAlunoPorId(sessaoAtual.id);
        if (alunoRecarregado) {
          setUsuario(alunoRecarregado);
        }
      } else if (sessaoAtual.papel === 'professor') {
        const simuladoRecarregado = ServicoArmazenamento.obterAlunoSimulado();
        if (simuladoRecarregado) {
          setAlunoSimulado(simuladoRecarregado);
        }
      }
    };

    const tratarStatusSalvamento = (evento: Event) => {
      const detalhe = (evento as CustomEvent<{ status?: StatusSalvamento }>).detail;
      if (detalhe?.status) {
        setStatusSalvamento(detalhe.status);
      }
    };

    const marcarOnline = () => setEstaOnline(true);
    const marcarOffline = () => setEstaOnline(false);

    window.addEventListener('shara:atualizar_alunos', tratarAtualizacaoGlobal);
    window.addEventListener('shara:status_salvamento', tratarStatusSalvamento);
    window.addEventListener('online', marcarOnline);
    window.addEventListener('offline', marcarOffline);
    return () => {
      window.removeEventListener('shara:atualizar_alunos', tratarAtualizacaoGlobal);
      window.removeEventListener('shara:status_salvamento', tratarStatusSalvamento);
      window.removeEventListener('online', marcarOnline);
      window.removeEventListener('offline', marcarOffline);
    };
  }, []);

  // Interceptador global do botão "Voltar" (Hardware Android / Navegador)
  useEffect(() => {
    const tratarPopState = (evento: PopStateEvent) => {
      const estado = evento.state;

      // 1. Fechar modais abertos antes de navegar
      if (modalPrivacidadeAberto) {
        setModalPrivacidadeAberto(false);
        return;
      }

      if (modalLoginProfessorAberto) {
        setModalLoginProfessorAberto(false);
        return;
      }

      if (modalLoginAlunoAberto) {
        setModalLoginAlunoAberto(false);
        return;
      }

      // 2. Desativar modo simulado se estiver ativo
      if (alunoSimulado) {
        ServicoArmazenamento.desativarModoSimulacao();
        setAlunoSimulado(null);
        return;
      }

      // 3. Gerenciamento de tela novo_aluno (etapas são geridas pelo próprio componente)
      if (telaAtual === 'novo_aluno') {
        if (!estado || estado.tela !== 'novo_aluno') {
          setTelaAtual('apresentacao');
        }
        return;
      }

      // 4. Se houver tela especificada no estado do histórico
      if (estado && estado.tela) {
        setTelaAtual(estado.tela);
      }
    };

    window.addEventListener('popstate', tratarPopState);
    return () => {
      window.removeEventListener('popstate', tratarPopState);
    };
  }, [
    modalPrivacidadeAberto,
    modalLoginProfessorAberto,
    modalLoginAlunoAberto,
    alunoSimulado,
    telaAtual
  ]);

  // Handlers com integração ao histórico de navegação
  const abrirLoginProfessora = () => {
    window.history.pushState({ modal: 'login_professor' }, '');
    setModalLoginProfessorAberto(true);
  };

  const tratarToqueLogo = () => {
    if (temporizadorToquesRef.current) {
      clearTimeout(temporizadorToquesRef.current);
    }

    const novosToques = toquesLogo + 1;
    if (novosToques >= 5) {
      setToquesLogo(0);
      abrirLoginProfessora();
    } else {
      setToquesLogo(novosToques);
      temporizadorToquesRef.current = setTimeout(() => {
        setToquesLogo(0);
      }, 3000);
    }
  };

  const fecharLoginProfessora = () => {
    setModalLoginProfessorAberto(false);
    if (window.history.state?.modal === 'login_professor') {
      window.history.back();
    }
  };

  const abrirLoginAluno = () => {
    window.history.pushState({ modal: 'login_aluno' }, '');
    setModalLoginAlunoAberto(true);
  };

  const fecharLoginAluno = () => {
    setModalLoginAlunoAberto(false);
    if (window.history.state?.modal === 'login_aluno') {
      window.history.back();
    }
  };

  const abrirModalPrivacidade = () => {
    window.history.pushState({ modal: 'privacidade' }, '');
    setModalPrivacidadeAberto(true);
  };

  const fecharModalPrivacidade = () => {
    setModalPrivacidadeAberto(false);
    if (window.history.state?.modal === 'privacidade') {
      window.history.back();
    }
  };

  const iniciarNovoAluno = () => {
    window.history.pushState({ tela: 'novo_aluno', etapa: 1 }, '');
    setTelaAtual('novo_aluno');
  };

  const cancelarNovoAluno = () => {
    setTelaAtual('apresentacao');
    if (window.history.state?.tela === 'novo_aluno') {
      window.history.back();
    }
  };

  const encerrarSessao = () => {
    ServicoArmazenamento.encerrarSessao();
    setUsuario(null);
    setAlunoSimulado(null);
    setTelaAtual('apresentacao');
    window.history.replaceState({ tela: 'apresentacao' }, '');
  };

  const tratarSucessoLogin = (usuarioAutenticado: UsuarioSessao) => {
    setUsuario(usuarioAutenticado);
    setAlunoSimulado(null);
    setTelaAtual('painel');
    window.history.replaceState({ tela: 'painel' }, '');
    window.dispatchEvent(new CustomEvent('shara:atualizar_alunos'));
  };

  const tratarConclusaoNovoAluno = (novoAluno: UsuarioAluno) => {
    // Aluno criado com sucesso, inicia autenticado
    ServicoArmazenamento.definirSessao(novoAluno);
    setUsuario(novoAluno);
    setAlunoSimulado(null);
    setTelaAtual('painel');
    window.history.replaceState({ tela: 'painel' }, '');
  };

  // Modo Aluno Ativado pela Professora Sara
  const ativarModoAluno = (alunoId: string) => {
    const aluno = ServicoArmazenamento.obterAlunoPorId(alunoId);
    if (aluno) {
      ServicoArmazenamento.ativarModoSimulacao(alunoId);
      window.history.pushState({ modo: 'aluno_simulado' }, '');
      setAlunoSimulado(aluno);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const desativarModoAluno = () => {
    ServicoArmazenamento.desativarModoSimulacao();
    setAlunoSimulado(null);
    if (window.history.state?.modo === 'aluno_simulado') {
      window.history.back();
    }
  };

  const executarSincronizacao = async () => {
    setSincronizandoAlunos(true);
    try {
      await ServicoArmazenamento.sincronizarAlunosRemoto();
      window.dispatchEvent(new CustomEvent('shara:atualizar_alunos'));
    } finally {
      setSincronizandoAlunos(false);
    }
  };

  // Handlers memorizados para atualização de aluno sem re-renderizar em cascata
  const tratarAtualizacaoAluno = useCallback((alunoAtualizado: UsuarioAluno) => {
    setUsuario((usuarioAnterior) => {
      if (!usuarioAnterior) return null;
      return alunoAtualizado;
    });
  }, []);

  const tratarAtualizacaoAlunoSimulado = useCallback((simuladoAtualizado: UsuarioAluno) => {
    setAlunoSimulado((simuladoAnterior) => {
      if (!simuladoAnterior) return null;
      return simuladoAtualizado;
    });
  }, []);

  const irParaInicio = () => {
    if (usuario) {
      setTelaAtual('painel');
    } else {
      setTelaAtual('apresentacao');
    }
  };

  return (
    <>
      {/* Cabeçalho Fixo */}
      <Cabecalho
        usuario={usuario}
        alunoSimulado={alunoSimulado}
        aoAbrirLoginAluno={abrirLoginAluno}
        aoEncerrarSessao={encerrarSessao}
        aoSairModoSimulacao={desativarModoAluno}
        aoNavegarInicio={irParaInicio}
        aoAbrirConfigVps={() => setModalConfigVpsAberto(true)}
        aoAbrirNotificacoes={() => setModalNotificacoesAberto(true)}
        aoSincronizar={executarSincronizacao}
        sincronizando={sincronizandoAlunos}
        statusSalvamento={statusSalvamento}
        tema={tema}
        aoAlternarTema={alternarTema}
      />

      {/* Tela Bloqueante Offline (Operação 100% Online / VPS) */}
      {!estaOnline && (
        <div className="tela-offline-bloqueio" role="alertdialog" aria-modal="true" aria-labelledby="titulo-offline">
          <div className="tela-offline-card">
            <div style={{ fontSize: '2.2rem', marginBottom: '0.6rem' }}>📡</div>
            <h2 id="titulo-offline" style={{ fontSize: '1.15rem', fontWeight: 800, color: '#ffffff', marginBottom: '0.45rem' }}>
              Sem conexão com a internet
            </h2>
            <p style={{ fontSize: '0.85rem', color: '#94a3b8', lineHeight: 1.5, marginBottom: '1.15rem' }}>
              O Shara-EF sincroniza treinos e cargas diretamente com o servidor. Reconecte-se para continuar.
            </p>
            <button
              type="button"
              className="botao-primario"
              style={{ width: '100%', justifyContent: 'center' }}
              onClick={() => {
                if (navigator.onLine) {
                  setEstaOnline(true);
                  executarSincronizacao();
                }
              }}
            >
              Verificar conexão
            </button>
          </div>
        </div>
      )}

      {/* Conteúdo Central */}
      <main className="conteudo-principal">
        {usuario ? (
          <>
            {usuario.papel === 'professor' ? (
              alunoSimulado ? (
                <PainelAluno
                  aluno={alunoSimulado}
                  aoAtualizarAluno={tratarAtualizacaoAlunoSimulado}
                />
              ) : (
                <PainelProfessor aoAtivarModoAluno={ativarModoAluno} />
              )
            ) : (
              <PainelAluno
                aluno={usuario as UsuarioAluno}
                aoAtualizarAluno={tratarAtualizacaoAluno}
              />
            )}
          </>
        ) : (
          <>
            {telaAtual === 'novo_aluno' ? (
              <TelaNovoAluno
                aoConcluirCadastro={tratarConclusaoNovoAluno}
                aoCancelar={cancelarNovoAluno}
              />
            ) : (
              <TelaApresentacao
                aoIniciarNovoAluno={iniciarNovoAluno}
                aoAbrirLoginAluno={abrirLoginAluno}
              />
            )}
          </>
        )}
      </main>

      {/* Modal de Login de Aluno */}
      {modalLoginAlunoAberto && (
        <ModalLogin
          aoFechar={fecharLoginAluno}
          aoSucessoLogin={tratarSucessoLogin}
          aoAbrirNovoAluno={() => {
            fecharLoginAluno();
            iniciarNovoAluno();
          }}
        />
      )}

      {/* Modal de Login da Professora Sara (acionado pelo Logo VLFP Info) */}
      {modalLoginProfessorAberto && (
        <ModalLoginProfessor
          aoFechar={fecharLoginProfessora}
          aoSucessoLogin={tratarSucessoLogin}
        />
      )}

      {/* Modal de Privacidade e LGPD */}
      {modalPrivacidadeAberto && (
        <ModalPrivacidade aoFechar={fecharModalPrivacidade} />
      )}

      {/* Modal de Configuração da VPS / Domínio */}
      {modalConfigVpsAberto && (
        <ModalConfigVps
          aberto={modalConfigVpsAberto}
          aoFechar={() => setModalConfigVpsAberto(false)}
        />
      )}

      {/* Modal de Notificações Push (vlfp-hub) */}
      {modalNotificacoesAberto && usuario && (
        <ModalNotificacoesPush
          usuario={usuario}
          aoFechar={() => setModalNotificacoesAberto(false)}
        />
      )}

      {/* Rodapé LGPD e Marca com Logo VLFP Info (exibido apenas na tela inicial deslogada) */}
      {!usuario && (
        <footer className="rodape-aplicativo">
          <div
            className="rodape-links"
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '0.45rem'
            }}
          >
            {/* Logo VLFP Info com 50px de altura e gatilho de login para a professora (5 toques) */}
            <div
              onClick={tratarToqueLogo}
              role="button"
              tabIndex={0}
              title="VLFP Info"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.65rem',
                cursor: 'pointer',
                padding: '0.35rem 0.85rem',
                borderRadius: '10px',
                background: 'rgba(255, 255, 255, 0.03)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                transition: 'all 0.2s ease',
                userSelect: 'none'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)';
                e.currentTarget.style.borderColor = 'rgba(255, 46, 126, 0.4)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.03)';
                e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.08)';
              }}
            >
              <img
                src="/logo-vlfp.png"
                alt="Logo VLFP Info"
                style={{ height: '50px', width: 'auto', display: 'block', objectFit: 'contain' }}
              />
              <span style={{ color: '#cbd5e1', fontSize: '0.85rem', fontWeight: 600 }}>
                Desenvolvido por VLFP Info
              </span>
            </div>
          </div>

          {/* Texto Copyright 2026 Shara-EF */}
          <p style={{ marginTop: '0.55rem', color: '#94a3b8', fontSize: '0.82rem' }}>
            © {new Date().getFullYear()} Shara-EF. Todos os direitos reservados.
          </p>

          {/* Link de Política e Privacidade no final da lista, abaixo de 2026 Shara-EF, em cinza */}
          <div style={{ marginTop: '0.35rem' }}>
            <button
              type="button"
              onClick={abrirModalPrivacidade}
              style={{
                background: 'none',
                border: 'none',
                color: '#94a3b8',
                cursor: 'pointer',
                fontSize: '0.78rem',
                textDecoration: 'underline',
                transition: 'color 0.2s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = '#cbd5e1';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = '#94a3b8';
              }}
            >
              Política de Privacidade & LGPD
            </button>
          </div>
        </footer>
      )}
    </>
  );
};
