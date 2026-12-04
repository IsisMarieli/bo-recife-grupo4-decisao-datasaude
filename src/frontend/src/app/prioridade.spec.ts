import { corPrioridade, rotuloPrioridade } from './prioridade';

describe('corPrioridade', () => {
  it('retorna a cor vermelha para "alta"', () => {
    expect(corPrioridade('alta')).toBe('#B00020');
  });

  it('retorna a cor amarela para "media"', () => {
    expect(corPrioridade('media')).toBe('#9A6400');
  });

  it('retorna a cor verde para "baixa"', () => {
    expect(corPrioridade('baixa')).toBe('#1A7A38');
  });

  it('retorna a cor neutra de "sem dados" para nivel nulo', () => {
    expect(corPrioridade(null)).toBe('#CBD5E1');
  });

  it('retorna a cor neutra de "sem dados" para nivel indefinido', () => {
    expect(corPrioridade(undefined)).toBe('#CBD5E1');
  });

  it('retorna a cor neutra de "sem dados" para um nivel desconhecido (nao inventa cor)', () => {
    expect(corPrioridade('inexistente')).toBe('#CBD5E1');
  });
});

describe('rotuloPrioridade', () => {
  it('traduz os tres niveis conhecidos', () => {
    expect(rotuloPrioridade('alta')).toBe('Alta');
    expect(rotuloPrioridade('media')).toBe('Média');
    expect(rotuloPrioridade('baixa')).toBe('Baixa');
  });

  it('retorna "Sem dados" para nivel nulo, indefinido ou desconhecido', () => {
    expect(rotuloPrioridade(null)).toBe('Sem dados');
    expect(rotuloPrioridade(undefined)).toBe('Sem dados');
    expect(rotuloPrioridade('x')).toBe('Sem dados');
  });
});
