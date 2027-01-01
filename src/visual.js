// Aparência do craque que viaja no link do desafio: só o que se vê, sem nada do progresso.
import { store } from './store.js';

const FORA = ['ball', 'trail', 'grass', 'rede', 'gol', 'stadium', 'time', 'weather', 'celeb', 'celeb2', 'celeb3', 'defesa', 'keeper', 'foot'];
export const meuVisual = () => Object.fromEntries(Object.entries(store.s.equip).filter(([k]) => !FORA.includes(k)));
// o que chega de fora passa pela mesma peneira do progresso da nuvem: valor desconhecido vira o padrão
export const doAmigo = (v) => (v && typeof v === 'object' ? store.limpo({ equip: v }).equip : null);
