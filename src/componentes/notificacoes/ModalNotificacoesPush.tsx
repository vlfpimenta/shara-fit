import React, { useEffect, useState } from 'react';
import { IconeFechar } from '../icones';
import {
  ativarNotificacoesPush,
  desativarNotificacoesPush,
  pushSuportadoNoNavegador,
  sincronizarLembretesTreino,
  testarNotificacaoPush,
  verificarPushAtivo
} from '../../servicos/notificacoesPush';
import { UsuarioAluno, UsuarioSessao } from '../../tipos';

interface PropriedadesModalNotificacoesPush {
  usuario: UsuarioSessao;
  aoFechar: () => void;
}

export const ModalNotificacoesPush: React.FC<PropriedadesModalNotificacoesPush> = ({ usuario, aoFechar }) => {
  const suportado = pushSuportadoNoNavegador();
  const [ativo, setAtivo] = useState<boolean>(false);
  const [carregando, setCarregando] = useState<boolean>(true);
  const [mensagem, setMensagem] = useState<{ tipo: 'sucesso' | 'erro' | 'info'; texto: string } | null>(null);

  useEffect(() => {
    let montado = true;
    verificarPushAtivo()
      .then((estado) => {
        if (montado) setAtivo(estado);
      })
      .finally(() => {
        if (montado) setCarregando(false);
      });
    return () => {
      montado = false;
    };
  }, []);

  const alternarPush = async () => {
    setCarregando(true);
    setMensagem(null);
    try {
      if (ativo) {
        await desativarNotificacoesPush();
        setAtivo(false);
        setMensagem({ tipo: 'info', texto: 'Notificações desativadas neste aparelho.' });
      } else {
        await ativarNotificacoesPush();
        setAtivo(true);
        if (usuario.papel === 'aluno') {
          const aluno = usuario as UsuarioAluno;
          await sincronizarLembretesTreino(
            aluno.anamnese?.disponibilidadeTreino || [],
            aluno.anamnese?.horarioPreferencial
          );
        }
        setMensagem({ tipo: 'sucesso', texto: 'Notificações ativadas com sucesso!' });
      }
    } catch (erro) {
      const texto = erro instanceof Error ? erro.message : 'Não foi possível alterar as notificações.';
      setMensagem({ tipo: 'erro', texto });
    } finally {
      setCarregando(false);
    }
  };

  const enviarTeste = async () => {
    setCarregando(true);
    setMensagem(null);
    try {
      const enviados = await testarNotificacaoPush();
      if (enviados > 0) {
        setMensagem({ tipo: 'sucesso', texto: 'Notificação de teste enviada para este aparelho.' });
      } else {
        setMensagem({ tipo: 'info', texto: 'Nenhum aparelho ativo encontrado. Reative as notificações.' });
      }
    } catch (erro) {
      const texto = erro instanceof Error ? erro.message : 'Falha ao enviar notificação de teste.';
      setMensagem({ tipo: 'erro', texto });
    } finally {
      setCarregando(false);
    }
  };

  return (
    <div className="overlay-modal" onClick={aoFechar}>
      <div className="conteudo-modal" style={{ maxWidth: '460px' }} onClick={(e) => e.stopPropagation()}>
        <div className="cabecalho-modal">
          <div>
            <span className="badge badge-ciano">Alertas & Lembretes</span>
            <h3 className="titulo-modal" style={{ marginTop: '0.25rem' }}>Notificações Push</h3>
          </div>
          <button
            type="button"
            onClick={aoFechar}
            style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: '4px' }}
          >
            <IconeFechar tamanho={20} />
          </button>
        </div>

        <p style={{ fontSize: '0.84rem', color: '#cbd5e1', lineHeight: 1.55, marginBottom: '1rem' }}>
          {usuario.papel === 'professor'
            ? 'Receba avisos instantâneos neste aparelho quando novos alunos concluírem a anamnese ou precisarem de atenção.'
            : 'Receba lembretes antes dos seus dias de treino e avisos sempre que a professora Sara atualizar sua ficha.'}
        </p>

        {!suportado && (
          <div
            style={{
              background: 'rgba(245, 158, 11, 0.14)',
              border: '1px solid rgba(245, 158, 11, 0.35)',
              color: '#fde68a',
              padding: '0.75rem',
              borderRadius: '10px',
              fontSize: '0.8rem',
              marginBottom: '1rem'
            }}
          >
            Este navegador não suporta notificações Push. No iPhone, toque em <strong>Compartilhar → Adicionar à Tela de Início</strong> e abra o app pelo ícone instalado.
          </div>
        )}

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            background: '#0e1224',
            border: '1px solid #28325c',
            borderRadius: '12px',
            padding: '0.85rem 1rem',
            marginBottom: '1rem'
          }}
        >
          <div>
            <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#ffffff' }}>
              Status neste aparelho
            </div>
            <div style={{ fontSize: '0.76rem', color: ativo ? '#6ee7b7' : '#94a3b8' }}>
              {carregando ? 'Verificando...' : ativo ? 'Ativo (vlfp-hub)' : 'Desativado'}
            </div>
          </div>

          <button
            type="button"
            className={ativo ? 'botao-secundario' : 'botao-primario'}
            disabled={!suportado || carregando}
            onClick={alternarPush}
            style={{ padding: '0.45rem 0.9rem', fontSize: '0.8rem' }}
          >
            {ativo ? 'Desativar' : 'Ativar'}
          </button>
        </div>

        {mensagem && (
          <div
            style={{
              padding: '0.65rem 0.85rem',
              borderRadius: '8px',
              fontSize: '0.8rem',
              marginBottom: '1rem',
              background:
                mensagem.tipo === 'sucesso'
                  ? 'rgba(16, 185, 129, 0.14)'
                  : mensagem.tipo === 'erro'
                  ? 'rgba(239, 68, 68, 0.14)'
                  : 'rgba(56, 189, 248, 0.14)',
              border:
                mensagem.tipo === 'sucesso'
                  ? '1px solid rgba(16, 185, 129, 0.4)'
                  : mensagem.tipo === 'erro'
                  ? '1px solid rgba(239, 68, 68, 0.4)'
                  : '1px solid rgba(56, 189, 248, 0.4)',
              color:
                mensagem.tipo === 'sucesso'
                  ? '#6ee7b7'
                  : mensagem.tipo === 'erro'
                  ? '#fca5a5'
                  : '#bae6fd'
            }}
          >
            {mensagem.texto}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
          {ativo && (
            <button
              type="button"
              className="botao-secundario"
              disabled={carregando}
              onClick={enviarTeste}
              style={{ fontSize: '0.82rem' }}
            >
              🔔 Enviar Teste
            </button>
          )}
          <button type="button" className="botao-primario" onClick={aoFechar} style={{ fontSize: '0.82rem' }}>
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
