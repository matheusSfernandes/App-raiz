// Aparece quando o arquivo de uma tela não pôde ser baixado
export default function ViewError() {
  return (
    <div className="empty" role="alert">
      <p>Não consegui abrir esta tela. Confira a internet e tente de novo.</p>
      <button type="button" className="btn ghost" style={{ width: 'auto', marginTop: 12 }} onClick={() => location.reload()}>Tentar de novo</button>
    </div>
  );
}
