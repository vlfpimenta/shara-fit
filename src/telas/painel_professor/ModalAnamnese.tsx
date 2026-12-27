import React from 'react';
import { IconeEditar, IconeFechar } from '../../componentes/icones';
import { UsuarioAluno } from '../../tipos';

interface PropriedadesModalAnamnese {
  aluno: UsuarioAluno;
  aoFechar: () => void;
  aoPrescrever: (aluno: UsuarioAluno) => void;
}

export const ModalAnamnese: React.FC<PropriedadesModalAnamnese> = ({ aluno, aoFechar, aoPrescrever }) => {
  return (
    <div className="overlay-modal" onClick={aoFechar}>
      <div className="conteudo-modal" style={{ maxWidth: '680px' }} onClick={(e) => e.stopPropagation()}>
        <div className="cabecalho-modal">
          <div>
            <span className="badge badge-primaria">Anamnese Preenchida</span>
            <h3 className="titulo-modal" style={{ marginTop: '0.3rem' }}>
              {aluno.nome}
            </h3>
          </div>
          <button
            onClick={aoFechar}
            style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
          >
            <IconeFechar tamanho={20} />
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem', fontSize: '0.9rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', background: '#0e1224', padding: '1rem', borderRadius: '12px' }}>
            <div>
              <span style={{ color: '#64748b', fontSize: '0.75rem' }}>E-mail:</span>
              <p style={{ fontWeight: 600 }}>{aluno.email}</p>
            </div>
            <div>
              <span style={{ color: '#64748b', fontSize: '0.75rem' }}>WhatsApp / Contato:</span>
              <p style={{ fontWeight: 600, color: '#38bdf8' }}>{aluno.anamnese.contato}</p>
            </div>
            <div>
              <span style={{ color: '#64748b', fontSize: '0.75rem' }}>Idade:</span>
              <p style={{ fontWeight: 600 }}>{aluno.anamnese.idade} anos</p>
            </div>
            <div>
              <span style={{ color: '#64748b', fontSize: '0.75rem' }}>Peso e Altura:</span>
              <p style={{ fontWeight: 600 }}>
                {aluno.anamnese.peso} kg • {aluno.anamnese.altura} cm
              </p>
            </div>
          </div>

          <div>
            <strong style={{ color: '#ff2e7e' }}>Relação com atividade física:</strong>
            <p style={{ color: '#cbd5e1', marginTop: '0.2rem' }}>
              {aluno.anamnese.relacaoAtividade}
            </p>
          </div>

          <div>
            <strong style={{ color: '#ff2e7e' }}>Objetivo Principal:</strong>
            <p style={{ color: '#ffffff', fontWeight: 600, marginTop: '0.2rem' }}>
              {aluno.anamnese.objetivoPrincipal}
              {aluno.anamnese.outroObjetivo && ` - ${aluno.anamnese.outroObjetivo}`}
            </p>
          </div>

          <div>
            <strong style={{ color: '#ff2e7e' }}>Nível de conhecimento sobre treinamento (0 a 10):</strong>
            <p style={{ color: '#cbd5e1', marginTop: '0.2rem' }}>
              Nota: <strong>{aluno.anamnese.nivelConhecimentoTreino} / 10</strong>
              {aluno.anamnese.historicoTreino && ` — "${aluno.anamnese.historicoTreino}"`}
            </p>
          </div>

          <div>
            <strong style={{ color: '#ff2e7e' }}>Local de treino:</strong>
            <p style={{ color: '#cbd5e1', marginTop: '0.2rem' }}>{aluno.anamnese.localTreino}</p>
          </div>

          <div style={{ background: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.25)', padding: '1rem', borderRadius: '10px' }}>
            <strong style={{ color: '#f87171' }}>Atenção Médica e Lesões:</strong>
            <ul style={{ marginTop: '0.5rem', paddingLeft: '1.2rem', color: '#fca5a5' }}>
              <li>
                Restrição médica: <strong>{aluno.anamnese.possuiRestricaoMedica}</strong>
                {aluno.anamnese.descricaoRestricaoMedica && ` - ${aluno.anamnese.descricaoRestricaoMedica}`}
              </li>
              <li>
                Lesão / Dor Crônica: <strong>{aluno.anamnese.possuiLesaoDorCronica}</strong>
                {aluno.anamnese.descricaoLesaoDorCronica && ` - ${aluno.anamnese.descricaoLesaoDorCronica}`}
              </li>
              <li>
                Doenças relatadas: {aluno.anamnese.possuiDoenca.join(', ') || 'Nenhuma'}
                {aluno.anamnese.outraDoenca && ` (${aluno.anamnese.outraDoenca})`}
              </li>
            </ul>
          </div>

          <div>
            <strong style={{ color: '#38bdf8' }}>Disponibilidade semanal:</strong>
            <p style={{ color: '#cbd5e1', marginTop: '0.2rem' }}>
              {aluno.anamnese.disponibilidadeTreino.join(', ')}
              {aluno.anamnese.horarioPreferencial && ` • Horário: ${aluno.anamnese.horarioPreferencial}`}
            </p>
          </div>

          {aluno.anamnese.informacoesRelevantes && (
            <div>
              <strong style={{ color: '#64748b' }}>Informações adicionais do aluno:</strong>
              <p style={{ color: '#cbd5e1', fontStyle: 'italic', marginTop: '0.2rem' }}>
                "{aluno.anamnese.informacoesRelevantes}"
              </p>
            </div>
          )}
        </div>

        <div style={{ marginTop: '1.8rem', display: 'flex', justifyContent: 'flex-end', gap: '0.8rem' }}>
          <button className="botao-secundario" onClick={aoFechar}>
            Fechar
          </button>
          <button
            className="botao-primario"
            onClick={() => {
              aoFechar();
              aoPrescrever(aluno);
            }}
          >
            <IconeEditar tamanho={16} />
            <span>Prescrever Ficha para {aluno.nome.split(' ')[0]}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
