# Etapa 7 · LGPD: política, termos e excluir conta (01/12/2026)

Antes: o app não tinha política de privacidade, termos de uso nem forma de apagar a conta.

Depois:
- Páginas públicas `public/privacidade.html` e `public/termos.html` (abrem sem entrar). Responsável e contato: Matheus Silva Fernandes, matheusnoem@gmail.com. Links no login e em Perfil > Seus dados.
- Perfil > Seus dados > Excluir conta: painel com aviso, "Baixar backup antes" e confirmação digitando EXCLUIR. Função `delete_my_account` (sql/2026-12-01-excluir-conta.sql), testada no banco com conta temporária.

Imagens: `1-excluir-conta-antes-do-ajuste.jpg` (link do backup colado no texto) e `2-excluir-conta-depois.jpg` (versão publicada, botão liberado após digitar a palavra; nada foi excluído).

Pendente: revisão dos textos por advogado antes de vender.
