// Inicialização do VLibras
new window.VLibras.Widget('https://vlibras.gov.br/app');

// Exemplo: ação no botão
document.getElementById("teste").addEventListener("click", () => {
  alert("O VLibras já está rodando no seu site!");
});
