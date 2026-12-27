import React, { useState } from 'react';
import { BotaoSegurarExcluir } from '../../componentes/comum/BotaoSegurarExcluir';
import { IconeFechar, IconeLixeira } from '../../componentes/icones';
import { ServicoArmazenamento } from '../../servicos/armazenamento';
import { UsuarioAluno } from '../../tipos';

interface PropriedadesModalExcluirAluno {
  aluno: UsuarioAluno;
  aoFechar: () => void;
  aoExcluir: () => void;
}

export const ModalExcluirAluno: React.FC<PropriedadesModalExcluirAluno> = ({ aluno, aoFechar, aoExcluir }) => {
  const [excluindoAluno, setExcluindoAluno] = useState<boolean>(false);

  const confirmarExclusao = async () => {
    setExcluindoAluno(true);
    await ServicoArmazenamento.excluirAluno(aluno.id);
    setExcluindoAluno(false);
    aoExcluir();
    aoFechar();
  };

  return (
    <div className="overlay-modal" onClick={aoFechar}>
      <div className="conteudo-modal" style={{ maxWidth: '480px' }} onClick={(e) => e.stopPropagation()}>
        <div className="cabecalho-modal">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                background: 'rgba(239, 68, 68, 0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <IconeLixeira tamanho={18} cor="#ef4444" />
            </div>
            <h3 className="titulo-modal" style={{ color: '#fca5a5' }}>Confirmar Exclusão</h3>
          </div>
          <button
            onClick={aoFechar}
            style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: '4px' }}
          >
            <IconeFechar tamanho={20} />
          </button>
        </div>

        <div style={{ marginBottom: '1.5rem', color: '#cbd5e1', fontSize: '0.9rem', lineHeight: 1.6 }}>
          <p style={{ marginBottom: '0.8rem' }}>
            Tem certeza que deseja excluir o(a) aluno(a) <strong>{aluno.nome}</strong> (<code>{aluno.email}</code>)?
          </p>
          <div
            style={{
              background: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              padding: '0.8rem',
              borderRadius: '8px',
              fontSize: '0.82rem',
              color: '#fca5a5'
            }}
          >
            ⚠️ Todos os dados cadastrais, respostas de anamnese e histórico de treinos prescritos serão removidos permanentemente.
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.8rem' }}>
          <button
            type="button"
            className="botao-secundario"
            disabled={excluindoAluno}
            onClick={aoFechar}
          >
            Cancelar
          </button>
          <BotaoSegurarExcluir
            aoConfirmar={confirmarExclusao}
            carregando={excluindoAluno}
            rotulo="Segure 3s para Excluir"
            rotuloCarregando="Excluindo..."
          />
        </div>
      </div>
    </div>
  );
};
