import React, { useState } from 'react';
import { IconeEditar, IconeFechar } from '../../componentes/icones';
import { ServicoArmazenamento } from '../../servicos/armazenamento';
import { UsuarioAluno } from '../../tipos';

interface PropriedadesModalEditarAluno {
  aluno: UsuarioAluno;
  aoFechar: () => void;
  aoSalvar: () => void;
}

export const ModalEditarAluno: React.FC<PropriedadesModalEditarAluno> = ({ aluno, aoFechar, aoSalvar }) => {
  const [nomeEdicao, setNomeEdicao] = useState<string>(aluno.nome);
  const [emailEdicao, setEmailEdicao] = useState<string>(aluno.email);
  const [contatoEdicao, setContatoEdicao] = useState<string>(aluno.anamnese.contato || '');
  const [idadeEdicao, setIdadeEdicao] = useState<string>(aluno.anamnese.idade || '');
  const [pesoEdicao, setPesoEdicao] = useState<string>(aluno.anamnese.peso || '');
  const [alturaEdicao, setAlturaEdicao] = useState<string>(aluno.anamnese.altura || '');
  const [objetivoEdicao, setObjetivoEdicao] = useState<string>(aluno.anamnese.objetivoPrincipal || '');
  const [statusEdicao, setStatusEdicao] = useState<'ativo' | 'inativo' | 'aguardando_ficha'>(aluno.status);
  const [salvandoEdicao, setSalvandoEdicao] = useState<boolean>(false);

  const salvarAlteracoes = async (e: React.FormEvent) => {
    e.preventDefault();
    setSalvandoEdicao(true);
    await ServicoArmazenamento.atualizarDadosAluno(aluno.id, {
      nome: nomeEdicao,
      email: emailEdicao,
      contato: contatoEdicao,
      idade: idadeEdicao,
      peso: pesoEdicao,
      altura: alturaEdicao,
      objetivoPrincipal: objetivoEdicao,
      status: statusEdicao
    });
    setSalvandoEdicao(false);
    aoSalvar();
    aoFechar();
  };

  return (
    <div className="overlay-modal" onClick={aoFechar}>
      <div className="conteudo-modal" style={{ maxWidth: '580px' }} onClick={(e) => e.stopPropagation()}>
        <div className="cabecalho-modal">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                background: '#ff2e7e',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <IconeEditar tamanho={18} cor="#fff" />
            </div>
            <h3 className="titulo-modal">Editar Aluno</h3>
          </div>
          <button
            onClick={aoFechar}
            style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: '4px' }}
          >
            <IconeFechar tamanho={20} />
          </button>
        </div>

        <form onSubmit={salvarAlteracoes} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="grupo-campo">
            <label className="rotulo-campo">Nome Completo</label>
            <input
              type="text"
              className="campo-texto"
              required
              value={nomeEdicao}
              onChange={(e) => setNomeEdicao(e.target.value)}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
            <div className="grupo-campo">
              <label className="rotulo-campo">E-mail de Acesso</label>
              <input
                type="email"
                className="campo-texto"
                required
                value={emailEdicao}
                onChange={(e) => setEmailEdicao(e.target.value)}
              />
            </div>

            <div className="grupo-campo">
              <label className="rotulo-campo">Contato / WhatsApp</label>
              <input
                type="tel"
                inputMode="tel"
                className="campo-texto"
                value={contatoEdicao}
                onChange={(e) => setContatoEdicao(e.target.value)}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.8rem' }}>
            <div className="grupo-campo">
              <label className="rotulo-campo">Idade (anos)</label>
              <input
                type="text"
                className="campo-texto"
                value={idadeEdicao}
                onChange={(e) => setIdadeEdicao(e.target.value)}
              />
            </div>

            <div className="grupo-campo">
              <label className="rotulo-campo">Peso (kg)</label>
              <input
                type="text"
                className="campo-texto"
                value={pesoEdicao}
                onChange={(e) => setPesoEdicao(e.target.value)}
              />
            </div>

            <div className="grupo-campo">
              <label className="rotulo-campo">Altura (cm)</label>
              <input
                type="text"
                className="campo-texto"
                value={alturaEdicao}
                onChange={(e) => setAlturaEdicao(e.target.value)}
              />
            </div>
          </div>

          <div className="grupo-campo">
            <label className="rotulo-campo">Objetivo Principal</label>
            <input
              type="text"
              className="campo-texto"
              value={objetivoEdicao}
              onChange={(e) => setObjetivoEdicao(e.target.value)}
            />
          </div>

          <div className="grupo-campo">
            <label className="rotulo-campo">Status do Acesso</label>
            <select
              className="campo-texto"
              value={statusEdicao}
              onChange={(e) => setStatusEdicao(e.target.value as 'ativo' | 'inativo' | 'aguardando_ficha')}
              style={{ cursor: 'pointer' }}
            >
              <option value="ativo">Treino Ativo (Acesso Liberado)</option>
              <option value="aguardando_ficha">Aguardando Prescrição</option>
              <option value="inativo">Acesso Desativado (Bloquear Login)</option>
            </select>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.8rem', marginTop: '0.5rem' }}>
            <button
              type="button"
              className="botao-secundario"
              onClick={aoFechar}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="botao-primario"
              disabled={salvandoEdicao}
            >
              {salvandoEdicao ? 'Salvando...' : 'Salvar Alterações'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
