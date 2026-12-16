// O Supabase não lança erro quando recusa uma gravação: devolve { error }. Nos formulários, use must()
// para a recusa virar erro e o formulário continuar aberto com o que a pessoa digitou.
export async function must(request) {
  const res = await request;
  if (res.error) throw res.error;
  return res;
}
export const SAVE_FAILED = 'Não consegui salvar. O que você digitou continua aqui; tente de novo.';
