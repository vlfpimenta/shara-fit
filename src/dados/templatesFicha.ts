import { BIBLIOTECA_EXERCICIOS } from './iniciais';
import { DivisaoTreino, ExercicioTreino } from '../tipos';

export interface TemplateFicha {
  id: string;
  nome: string;
  resumo: string;
  tituloPadrao: string;
  observacoesPadrao: string;
  gerarDivisoes: (diasDisponiveis: string[]) => DivisaoTreino[];
}

interface SpecExercicio {
  idBiblioteca: string;
  series: number;
  repeticoes: string;
  intervaloSegundos: number;
}

function criarExercicios(specs: SpecExercicio[]): ExercicioTreino[] {
  const agora = Date.now();
  return specs
    .map((spec, idx) => {
      const ref = BIBLIOTECA_EXERCICIOS.find((e) => e.id === spec.idBiblioteca);
      if (!ref) return null;
      return {
        id: `ex-tpl-${agora}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        nome: ref.nome,
        grupamento: ref.grupamento,
        series: spec.series,
        repeticoes: spec.repeticoes,
        cargaKg: '',
        intervaloSegundos: spec.intervaloSegundos,
        observacoes: ref.instrucoes || ''
      } as ExercicioTreino;
    })
    .filter((item): item is ExercicioTreino => item !== null);
}

function formatarDias(dias: string[]): string {
  if (dias.length === 0) return '';
  if (dias.length === 1) return dias[0];
  if (dias.length === 2) return `${dias[0]} e ${dias[1]}`;
  return `${dias.slice(0, -1).join(', ')} e ${dias[dias.length - 1]}`;
}

export const TEMPLATES_FICHA: TemplateFicha[] = [
  {
    id: 'full-body',
    nome: 'Full Body / Adaptação',
    resumo: '1 divisão • Corpo inteiro',
    tituloPadrao: 'Fase 1 - Adaptação Full Body',
    observacoesPadrao: 'Foco na técnica e controle respiratório. Carga moderada nas primeiras 2 semanas.',
    gerarDivisoes: (dias) => [
      {
        id: `div-tpl-${Date.now()}-a`,
        identificador: 'Treino A',
        titulo: 'Corpo Inteiro (Adaptação)',
        frequenciaSugerida: formatarDias(dias.slice(0, 3)),
        exercicios: criarExercicios([
          { idBiblioteca: 'ex-2', series: 3, repeticoes: '12 a 15', intervaloSegundos: 60 },
          { idBiblioteca: 'ex-8', series: 3, repeticoes: '12 a 15', intervaloSegundos: 60 },
          { idBiblioteca: 'ex-10', series: 3, repeticoes: '12 a 15', intervaloSegundos: 60 },
          { idBiblioteca: 'ex-13', series: 3, repeticoes: '12 a 15', intervaloSegundos: 60 },
          { idBiblioteca: 'ex-14', series: 3, repeticoes: '12 a 15', intervaloSegundos: 45 },
          { idBiblioteca: 'ex-18', series: 3, repeticoes: '30s', intervaloSegundos: 45 }
        ])
      }
    ]
  },
  {
    id: 'ab-padrao',
    nome: 'AB (Inferior + Superior)',
    resumo: '2 divisões • Equilibrado',
    tituloPadrao: 'Fase 1 - Divisão AB',
    observacoesPadrao: 'Alternar Treino A e Treino B ao longo da semana. Cadência controlada.',
    gerarDivisoes: (dias) => [
      {
        id: `div-tpl-${Date.now()}-a`,
        identificador: 'Treino A',
        titulo: 'Membros Inferiores & Glúteos',
        frequenciaSugerida: formatarDias(dias.filter((_, i) => i % 2 === 0)),
        exercicios: criarExercicios([
          { idBiblioteca: 'ex-1', series: 4, repeticoes: '10 a 12', intervaloSegundos: 75 },
          { idBiblioteca: 'ex-2', series: 3, repeticoes: '12', intervaloSegundos: 60 },
          { idBiblioteca: 'ex-5', series: 4, repeticoes: '10 a 12', intervaloSegundos: 60 },
          { idBiblioteca: 'ex-8', series: 3, repeticoes: '12', intervaloSegundos: 60 },
          { idBiblioteca: 'ex-7', series: 3, repeticoes: '15', intervaloSegundos: 45 }
        ])
      },
      {
        id: `div-tpl-${Date.now()}-b`,
        identificador: 'Treino B',
        titulo: 'Membros Superiores & Core',
        frequenciaSugerida: formatarDias(dias.filter((_, i) => i % 2 === 1)),
        exercicios: criarExercicios([
          { idBiblioteca: 'ex-10', series: 3, repeticoes: '10 a 12', intervaloSegundos: 60 },
          { idBiblioteca: 'ex-12', series: 3, repeticoes: '12', intervaloSegundos: 60 },
          { idBiblioteca: 'ex-13', series: 3, repeticoes: '10 a 12', intervaloSegundos: 60 },
          { idBiblioteca: 'ex-15', series: 3, repeticoes: '12', intervaloSegundos: 60 },
          { idBiblioteca: 'ex-16', series: 3, repeticoes: '12', intervaloSegundos: 45 },
          { idBiblioteca: 'ex-17', series: 3, repeticoes: '12', intervaloSegundos: 45 },
          { idBiblioteca: 'ex-18', series: 3, repeticoes: '40s', intervaloSegundos: 45 }
        ])
      }
    ]
  },
  {
    id: 'abc-gluteos',
    nome: 'ABC (Foco Glúteos)',
    resumo: '3 divisões • 2x Inferiores',
    tituloPadrao: 'Fase 1 - ABC Foco Inferiores & Glúteos',
    observacoesPadrao: 'Priorizar amplitude total e pico de contração de 2s nos exercícios de glúteo.',
    gerarDivisoes: (dias) => [
      {
        id: `div-tpl-${Date.now()}-a`,
        identificador: 'Treino A',
        titulo: 'Quadríceps & Glúteos',
        frequenciaSugerida: formatarDias(dias.filter((_, i) => i % 3 === 0)),
        exercicios: criarExercicios([
          { idBiblioteca: 'ex-1', series: 4, repeticoes: '8 a 10', intervaloSegundos: 90 },
          { idBiblioteca: 'ex-2', series: 4, repeticoes: '10 a 12', intervaloSegundos: 75 },
          { idBiblioteca: 'ex-4', series: 3, repeticoes: '10 cada', intervaloSegundos: 60 },
          { idBiblioteca: 'ex-3', series: 3, repeticoes: '12 a 15', intervaloSegundos: 60 },
          { idBiblioteca: 'ex-7', series: 3, repeticoes: '15', intervaloSegundos: 45 }
        ])
      },
      {
        id: `div-tpl-${Date.now()}-b`,
        identificador: 'Treino B',
        titulo: 'Superiores & Abdômen',
        frequenciaSugerida: formatarDias(dias.filter((_, i) => i % 3 === 1)),
        exercicios: criarExercicios([
          { idBiblioteca: 'ex-10', series: 3, repeticoes: '10 a 12', intervaloSegundos: 60 },
          { idBiblioteca: 'ex-11', series: 3, repeticoes: '10 a 12', intervaloSegundos: 60 },
          { idBiblioteca: 'ex-13', series: 3, repeticoes: '12', intervaloSegundos: 60 },
          { idBiblioteca: 'ex-14', series: 3, repeticoes: '12 a 15', intervaloSegundos: 45 },
          { idBiblioteca: 'ex-17', series: 3, repeticoes: '12', intervaloSegundos: 45 },
          { idBiblioteca: 'ex-19', series: 3, repeticoes: '15 a 20', intervaloSegundos: 45 }
        ])
      },
      {
        id: `div-tpl-${Date.now()}-c`,
        identificador: 'Treino C',
        titulo: 'Posteriores & Glúteos',
        frequenciaSugerida: formatarDias(dias.filter((_, i) => i % 3 === 2)),
        exercicios: criarExercicios([
          { idBiblioteca: 'ex-5', series: 4, repeticoes: '10 a 12', intervaloSegundos: 75 },
          { idBiblioteca: 'ex-9', series: 4, repeticoes: '10 a 12', intervaloSegundos: 75 },
          { idBiblioteca: 'ex-8', series: 3, repeticoes: '12', intervaloSegundos: 60 },
          { idBiblioteca: 'ex-6', series: 3, repeticoes: '12 cada', intervaloSegundos: 45 },
          { idBiblioteca: 'ex-18', series: 3, repeticoes: '45s', intervaloSegundos: 45 }
        ])
      }
    ]
  },
  {
    id: 'metabolico-hiit',
    nome: 'Metabólico / HIIT',
    resumo: '2 divisões • Descanso curto',
    tituloPadrao: 'Fase 1 - Condicionamento & Emagrecimento',
    observacoesPadrao: 'Manter ritmo dinâmico com intervalos curtos (45s) e finalizar com HIIT.',
    gerarDivisoes: (dias) => [
      {
        id: `div-tpl-${Date.now()}-a`,
        identificador: 'Treino A',
        titulo: 'Inferiores + HIIT',
        frequenciaSugerida: formatarDias(dias.filter((_, i) => i % 2 === 0)),
        exercicios: criarExercicios([
          { idBiblioteca: 'ex-2', series: 3, repeticoes: '15', intervaloSegundos: 45 },
          { idBiblioteca: 'ex-4', series: 3, repeticoes: '12 cada', intervaloSegundos: 45 },
          { idBiblioteca: 'ex-5', series: 3, repeticoes: '15', intervaloSegundos: 45 },
          { idBiblioteca: 'ex-8', series: 3, repeticoes: '15', intervaloSegundos: 45 },
          { idBiblioteca: 'ex-20', series: 1, repeticoes: '15 min', intervaloSegundos: 30 }
        ])
      },
      {
        id: `div-tpl-${Date.now()}-b`,
        identificador: 'Treino B',
        titulo: 'Superiores + Core + HIIT',
        frequenciaSugerida: formatarDias(dias.filter((_, i) => i % 2 === 1)),
        exercicios: criarExercicios([
          { idBiblioteca: 'ex-10', series: 3, repeticoes: '15', intervaloSegundos: 45 },
          { idBiblioteca: 'ex-13', series: 3, repeticoes: '15', intervaloSegundos: 45 },
          { idBiblioteca: 'ex-12', series: 3, repeticoes: '15', intervaloSegundos: 45 },
          { idBiblioteca: 'ex-14', series: 3, repeticoes: '15', intervaloSegundos: 45 },
          { idBiblioteca: 'ex-18', series: 3, repeticoes: '40s', intervaloSegundos: 30 },
          { idBiblioteca: 'ex-20', series: 1, repeticoes: '15 min', intervaloSegundos: 30 }
        ])
      }
    ]
  }
];
