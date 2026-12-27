import React, { useEffect, useRef, useState } from 'react';
import { IconeLixeira } from '../icones';

interface PropriedadesBotaoSegurarExcluir {
  aoConfirmar: () => void;
  duracaoMs?: number;
  rotulo?: string;
  rotuloCarregando?: string;
  carregando?: boolean;
  desabilitado?: boolean;
  titulo?: string;
  ariaLabel?: string;
  tamanhoIcone?: number;
}

/**
 * Botão de exclusão que exige manter pressionado por 3s (padrão) para confirmar.
 * Compatível com toque iOS/Android (bloqueia callout e seleção) e mouse.
 */
export const BotaoSegurarExcluir: React.FC<PropriedadesBotaoSegurarExcluir> = ({
  aoConfirmar,
  duracaoMs = 3000,
  rotulo = 'Segure 3s para Excluir',
  rotuloCarregando = 'Excluindo...',
  carregando = false,
  desabilitado = false,
  titulo = 'Mantenha pressionado para confirmar a exclusão',
  ariaLabel = 'Segure para excluir',
  tamanhoIcone = 15
}) => {
  const segundosTotais = Math.max(1, Math.ceil(duracaoMs / 1000));
  const [segurando, setSegurando] = useState(false);
  const [segundosRestantes, setSegundosRestantes] = useState(segundosTotais);
  const timerConfirmarRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const intervaloRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const cancelar = () => {
    setSegurando(false);
    setSegundosRestantes(segundosTotais);
    if (timerConfirmarRef.current) {
      clearTimeout(timerConfirmarRef.current);
      timerConfirmarRef.current = null;
    }
    if (intervaloRef.current) {
      clearInterval(intervaloRef.current);
      intervaloRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      if (timerConfirmarRef.current) clearTimeout(timerConfirmarRef.current);
      if (intervaloRef.current) clearInterval(intervaloRef.current);
    };
  }, []);

  const iniciar = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (desabilitado || carregando) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    cancelar();
    setSegurando(true);
    setSegundosRestantes(segundosTotais);

    const inicio = Date.now();
    intervaloRef.current = setInterval(() => {
      const decorrido = Date.now() - inicio;
      const restante = Math.max(1, Math.ceil((duracaoMs - decorrido) / 1000));
      setSegundosRestantes(restante);
    }, 150);

    timerConfirmarRef.current = setTimeout(() => {
      cancelar();
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(40);
      }
      aoConfirmar();
    }, duracaoMs);
  };

  return (
    <button
      type="button"
      disabled={desabilitado || carregando}
      className={`btn-segurar-excluir ${segurando ? 'segurando' : ''}`}
      style={{ '--duracao-segurar': `${duracaoMs}ms` } as React.CSSProperties}
      title={titulo}
      aria-label={ariaLabel}
      onPointerDown={iniciar}
      onPointerUp={cancelar}
      onPointerLeave={cancelar}
      onPointerCancel={cancelar}
      onContextMenu={(e) => e.preventDefault()}
    >
      <span className="btn-segurar-progresso" aria-hidden="true" />
      <span className="btn-segurar-conteudo">
        <IconeLixeira tamanho={tamanhoIcone} />
        {carregando ? (
          <span>{rotuloCarregando}</span>
        ) : segurando ? (
          <span className="fonte-mono btn-segurar-contagem">Segure... {segundosRestantes}s</span>
        ) : (
          <span>{rotulo}</span>
        )}
      </span>
    </button>
  );
};
