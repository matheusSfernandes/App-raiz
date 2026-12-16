// O Supabase não lança erro quando recusa uma gravação: devolve { error }. Nos formulários, use must()
// para a recusa virar erro e o formulário continuar aberto com o que a pessoa digitou.
export async function must(request) {
  const res = await request;
  if (res.error) throw res.error;
  return res;
}
export const SAVE_FAILED = 'Não consegui salvar. O que você digitou continua aqui; tente de novo.';
// Ações de um toque (marcar, apagar, mudar a data) passam por attempt(), do AppDataContext:
// se a gravação falhar, a pessoa é avisada, a tela continua como estava e o retorno é null.
export const ACTION_FAILED = 'Não consegui salvar. Tente de novo.';
export const DELETE_FAILED = 'Não consegui apagar. Tente de novo.';
export const MOVE_FAILED = 'Não consegui mudar a data. Tente de novo.';
