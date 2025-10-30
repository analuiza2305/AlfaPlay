// =====================
// Utilidades & Funções Anteriores
// =====================
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

// Inicializa o tema ao carregar a página
(function initTheme() {
  const saved = localStorage.getItem('mm_theme');
  if (saved === 'dark') {
    document.body.classList.add('dark');
  } else {
    document.body.classList.remove('dark');
  }
})();

// Espera o DOM carregar para adicionar os eventos
document.addEventListener('DOMContentLoaded', function () {

  // Lógica do botão de tema
  const themeBtn = $('#themeBtn');
  if (themeBtn) {
    const isDark = document.body.classList.contains('dark');
    themeBtn.setAttribute('aria-pressed', isDark);
    themeBtn.addEventListener('click', function () {
      const currentlyDark = document.body.classList.toggle('dark');
      themeBtn.setAttribute('aria-pressed', currentlyDark);
      localStorage.setItem('mm_theme', currentlyDark ? 'dark' : 'light');
    });
  }

 // Lógica do menu lateral (Drawer)
const drawer = $('#drawer');
const menuBtn = $('#menuBtn');
const closeDrawerBtn = $('#closeDrawer');

if (drawer && menuBtn && closeDrawerBtn) {
  menuBtn.addEventListener('click', () => {
    drawer.classList.add('open'); // adiciona a classe
    menuBtn.setAttribute('aria-expanded', 'true');
  });

  const closeDrawer = () => {
    drawer.classList.remove('open'); // remove a classe
    menuBtn.setAttribute('aria-expanded', 'false');
  };

  closeDrawerBtn.addEventListener('click', closeDrawer);
  $$('#drawer a').forEach(a => a.addEventListener('click', closeDrawer));
}

  // =============================================================
  // LÓGICA ATUALIZADA DO GERADOR DE HISTÓRIAS (Página configurar.html)
  // =============================================================
  const storyForm = $('#storyForm');
  if (storyForm) {
    const generateBtn = $('#generateBtn');
    const loadingDiv = $('#loading');
    const storybookDiv = $('#storybook');
    const quizDiv = $('#quiz');
    const formError = $('#formError');
    const initialStateDiv = $('#initialState');
    const coverPage = $('#coverPage');
    const coverTitleEl = $('#coverTitle');
    const pageEl = $('#pageContent');
    const prevPageBtn = $('#prevPage');
    const nextPageBtn = $('#nextPage');
    const pageIndicator = $('#pageIndicator');
    const submitQuizBtn = $('#submitQuiz');

    let storyData = null;
    let currentPageIndex = -1;

    storyForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const language = $('#language').value;
      const age = $('#age').value;
      const character = $('#character').value;
      const purpose = $('#purpose').value;
      const setting = $('#setting').value;

      if (!age || !character || !purpose || !setting || !language) {
        formError.style.display = 'block';
        return;
      }

      formError.style.display = 'none';
      generateBtn.disabled = true;
      generateBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Gerando...';
      initialStateDiv.classList.add('hidden');
      storybookDiv.classList.add('hidden');
      quizDiv.classList.add('hidden');
      loadingDiv.classList.remove('hidden');

      try {
        const response = await fetch('https://alfaplaybackend.onrender.com/generate-story', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ language, age, character, purpose, setting }),
        });

        if (!response.ok) throw new Error('Falha ao gerar a história.');

        storyData = await response.json();
        currentPageIndex = -1;
        displayStoryPage();
      } catch (error) {
        console.error(error);
        alert('Ocorreu um erro ao criar a história. Verifique se o servidor backend está rodando e tente novamente.');
        initialStateDiv.classList.remove('hidden');
      } finally {
        generateBtn.disabled = false;
        generateBtn.innerHTML = '<i class="fa-solid fa-book-open"></i> Gerar história';
        loadingDiv.classList.add('hidden');
      }
    });

    function displayStoryPage() {
      if (!storyData) return;
      storybookDiv.classList.remove('hidden');
      quizDiv.classList.add('hidden');
      pageEl.classList.remove('visible');

      setTimeout(() => {
        if (currentPageIndex === -1) {
          coverPage.classList.remove('hidden');
          pageEl.classList.add('hidden');
          coverTitleEl.textContent = storyData.story.title;
          prevPageBtn.style.visibility = 'hidden';
          nextPageBtn.textContent = 'Começar a Ler';
          pageIndicator.textContent = '';
        } else {
          coverPage.classList.add('hidden');
          pageEl.classList.remove('hidden');
          const paragraphs = storyData.story.paragraphs;
          const images = storyData.story.images;
          pageEl.innerHTML = `<img src="${images[currentPageIndex]}" alt="Ilustração da história"><p>${paragraphs[currentPageIndex]}</p>`;
          prevPageBtn.style.visibility = 'visible';
          nextPageBtn.textContent = (currentPageIndex + 1) >= paragraphs.length ? 'Ir para o Quiz' : 'Próxima >';
          pageIndicator.textContent = `Página ${currentPageIndex + 1} de ${paragraphs.length}`;
        }

        pageEl.classList.add('visible');
      }, 100);
    }

    nextPageBtn.addEventListener('click', () => {
      const totalParagraphs = storyData.story.paragraphs.length;
      if ((currentPageIndex + 1) < totalParagraphs) {
        currentPageIndex++;
        displayStoryPage();
      } else {
        displayQuiz();
      }
    });

    prevPageBtn.addEventListener('click', () => {
      if (currentPageIndex >= 0) {
        currentPageIndex--;
        displayStoryPage();
      }
    });

    function displayQuiz() {
      storybookDiv.classList.add('hidden');
      quizDiv.classList.remove('hidden');

      const quizContent = $('#quizContent');
      quizContent.innerHTML = '';
      $('#quizResult').innerHTML = '';
      $('#quizResult').classList.add('hidden');
      submitQuizBtn.style.display = 'block';

      storyData.quiz.forEach((q, index) => {
        const questionEl = document.createElement('div');
        questionEl.className = 'quiz-question';
        let optionsHtml = '<div class="quiz-options">';

        for (const key in q.options) {
          optionsHtml += `
            <div>
              <input type="radio" id="q${index}_${key}" name="question-${index}" value="${key}">
              <label for="q${index}_${key}">${q.options[key]}</label>
            </div>`;
        }

        optionsHtml += '</div>';
        questionEl.innerHTML = `<p><strong>${index + 1}. ${q.question}</strong></p>${optionsHtml}`;
        quizContent.appendChild(questionEl);
      });
    }

    function salvarHistoria(titulo, conteudo, desempenho) {
      const historias = JSON.parse(localStorage.getItem("historico")) || [];
      const novaHistoria = {
        titulo,
        conteudo,
        desempenho,
        data: new Date().toLocaleString()
      };
      historias.push(novaHistoria);
      localStorage.setItem("historico", JSON.stringify(historias));
      console.log("História salva no localStorage:", novaHistoria);
      alert("História concluída e salva no histórico!");
    }

    submitQuizBtn.addEventListener('click', () => {
      let score = 0;
      const questions = storyData.quiz;

      questions.forEach((q, index) => {
        const selected = document.querySelector(`input[name="question-${index}"]:checked`);
        if (selected && selected.value === q.answer) {
          score++;
        }
      });

      const resultEl = $('#quizResult');
      const totalQuestions = questions.length;
      const desempenhoTexto = `${score} de ${totalQuestions}`;
      resultEl.innerHTML = `<h4>Você acertou ${desempenhoTexto}!</h4>`;
      resultEl.classList.remove('hidden');
      submitQuizBtn.style.display = 'none';

      const titulo = storyData.story.title;
      const conteudo = storyData.story.paragraphs.join('\n\n');
      salvarHistoria(titulo, conteudo, desempenhoTexto);
    });
  }
  // =============================================================
  // LÓGICA PARA CARREGAR O HISTÓRICO (Página responsavel.html)
  // =============================================================
  const listaHistorico = $('#listaHistorico');
  if (listaHistorico) {
    function carregarHistorico() {
      listaHistorico.innerHTML = "";
      const historias = JSON.parse(localStorage.getItem("historico")) || [];
      if (historias.length === 0) {
        listaHistorico.innerHTML = "<p>Nenhuma história salva ainda. Crie uma história para ela aparecer aqui.</p>";
        return;
      }

      historias.forEach(h => {
        const li = document.createElement("li");
        li.style.marginBottom = "24px";
        li.innerHTML = `
          <div class="history-item">
            <strong>${h.titulo}</strong>
            <span class="history-date">${h.data}</span>
            <p class="history-content">${h.conteudo.substring(0, 150)}...</p>
            <p class="history-score">Desempenho: <strong>${h.desempenho}</strong></p>
          </div>
        `;
        listaHistorico.appendChild(li);
      });
    }

    carregarHistorico();

    const limparHistoricoBtn = $('#limparHistoricoBtn');
    if (limparHistoricoBtn) {
      limparHistoricoBtn.addEventListener('click', () => {
        localStorage.removeItem("historico");
        carregarHistorico();
        alert("Histórico de leitura limpo!");
      });
    }
  }

  // =============================================================
  // LÓGICA DE ADICIONAR FILHO (Página responsavel.html)
  // =============================================================
  const perfilContainer = $('#perfil');
  const addFilhoBtn = $('#addFilhoBtn');
  const modal = $('#modal');
  const filhoForm = $('#filhoForm');
  const editIndexInput = $('#editIndex');
  const nomeInput = $('#nome');
  const idadeInput = $('#idade');
  const preferenciasInput = $('#preferencias');
  const fotoInput = $('#foto');
  const modalTitle = $('#modalTitle');

  if (perfilContainer && addFilhoBtn && modal && filhoForm) {
    // Abrir modal
    addFilhoBtn.addEventListener('click', () => {
      modal.classList.remove('hidden');
      modalTitle.textContent = "Adicionar Filho";
      filhoForm.reset();
      editIndexInput.value = "";
    });

    // Fechar modal
    window.fecharModal = function () {
      modal.classList.add('hidden');
    };

    // Carregar lista de filhos
    function carregarFilhos() {
      perfilContainer.innerHTML = "";
      const filhos = JSON.parse(localStorage.getItem("filhos")) || [];

      if (filhos.length === 0) {
        perfilContainer.innerHTML = "<p>Nenhum filho cadastrado ainda.</p>";
        return;
      }

      filhos.forEach((f, index) => {
        const card = document.createElement("div");
        card.className = "card filho-card";
        card.innerHTML = `
          <img src="${f.foto || '../src/perfil (1).png'}" alt="${f.nome}" style="width:80px;height:80px;border-radius:50%;object-fit:cover;">
          <h4>${f.nome}</h4>
          <p>Idade: ${f.idade}</p>
          <p>Preferências: ${f.preferencias || '—'}</p>
          <button class="btn ghost" data-edit="${index}"><i class="fa-solid fa-pen"></i> Editar</button>
          <button class="btn ghost" data-delete="${index}"><i class="fa-solid fa-trash"></i> Excluir</button>
        `;
        perfilContainer.appendChild(card);
      });

      // Eventos de editar
      $$("[data-edit]").forEach(btn => {
        btn.addEventListener("click", (e) => {
          const i = e.target.closest("button").dataset.edit;
          editarFilho(i);
        });
      });

      // Eventos de excluir
      $$("[data-delete]").forEach(btn => {
        btn.addEventListener("click", (e) => {
          const i = e.target.closest("button").dataset.delete;
          excluirFilho(i);
        });
      });
    }

    // Salvar filho
    filhoForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const filhos = JSON.parse(localStorage.getItem("filhos")) || [];
      let fotoURL = "";
      if (fotoInput.files[0]) {
        fotoURL = URL.createObjectURL(fotoInput.files[0]);
      }
      const novoFilho = {
        nome: nomeInput.value,
        idade: idadeInput.value,
        preferencias: preferenciasInput.value,
        foto: fotoURL
      };
      const editIndex = editIndexInput.value;
      if (editIndex !== "") {
        filhos[editIndex] = novoFilho;
      } else {
        filhos.push(novoFilho);
      }
      localStorage.setItem("filhos", JSON.stringify(filhos));
      carregarFilhos();
      fecharModal();
    });

    function editarFilho(index) {
      const filhos = JSON.parse(localStorage.getItem("filhos")) || [];
      const f = filhos[index];
      modal.classList.remove("hidden");
      modalTitle.textContent = "Editar Filho";
      nomeInput.value = f.nome;
      idadeInput.value = f.idade;
      preferenciasInput.value = f.preferencias;
      editIndexInput.value = index;
    }

    function excluirFilho(index) {
      const filhos = JSON.parse(localStorage.getItem("filhos")) || [];
      filhos.splice(index, 1);
      localStorage.setItem("filhos", JSON.stringify(filhos));
      carregarFilhos();
    }

    carregarFilhos();
  }
});

