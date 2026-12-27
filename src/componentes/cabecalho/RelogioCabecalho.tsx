import React, { useEffect, useState } from 'react';

function obterAgoraFormatado() {
  const agora = new Date();
  return {
    horaCompleta: agora.toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    }),
    data: agora.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    })
  };
}

export const RelogioCabecalho: React.FC = () => {
  const [agora, setAgora] = useState(() => obterAgoraFormatado());

  useEffect(() => {
    const temporizador = setInterval(() => {
      setAgora(obterAgoraFormatado());
    }, 1000);
    return () => clearInterval(temporizador);
  }, []);

  return (
    <div className="relogio-cabecalho" aria-label="Data e hora atuais">
      <span className="relogio-hora fonte-mono">{agora.horaCompleta}</span>
      <span className="relogio-data fonte-mono">{agora.data}</span>
    </div>
  );
};
