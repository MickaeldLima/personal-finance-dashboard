// main.js o arquivo pricipal que vai estar no HTML, nele faço todas as importações e carrego os dados.

import { atualizarGrafico, atualizarResumo } from './charts.js';
import { novoRegistro, editarRegistros, registroEditandoId, resetarEditar, toggleFab, fecharModal, fecharModalEditarLista, atualizarTooltips } from './ControleUI.js';
import { togglePeriodoMenu, selecionarPeriodo, abrirPeriodoCustom, fecharModalPeriodo, aplicarPeriodoCustom, toggleModoVisualizacao } from './periodo.js';
import { definirRegistros, carregarRegistrosDoSheets, salvarRegistroNoSheets } from './dados.js'; // ✅ novo

// Tornar funções globais
window.toggleFab = toggleFab;
window.novoRegistro = novoRegistro;
window.editarRegistros = editarRegistros;
window.fecharModal = fecharModal;
window.fecharModalEditarLista = fecharModalEditarLista;
window.togglePeriodoMenu = togglePeriodoMenu;
window.selecionarPeriodo = selecionarPeriodo;
window.abrirPeriodoCustom = abrirPeriodoCustom;
window.fecharModalPeriodo = fecharModalPeriodo;
window.aplicarPeriodoCustom = aplicarPeriodoCustom;
window.toggleModoVisualizacao = toggleModoVisualizacao;

// Carregar dados ao iniciar
document.addEventListener('DOMContentLoaded', async () => {
  const registros = await carregarRegistrosDoSheets();
  definirRegistros(registros); // ✅ define no módulo central
  console.log('✅ Registros recebidos do Google Sheets:', registros);
  atualizarGrafico('mes');
  atualizarResumo();
  atualizarTooltips();
  document.getElementById('periodoLabel').textContent = 'Mês atual';

  const toggleCheckbox = document.getElementById('toggleApenasPeriodo');
  if (toggleCheckbox) {
    toggleCheckbox.addEventListener('change', toggleModoVisualizacao);
  }
});

// Alternar abas
document.querySelectorAll('.aba').forEach(botao => {
  botao.addEventListener('click', () => {
    const abaSelecionada = botao.dataset.aba;

    // botão ativo
    document.querySelectorAll('.aba').forEach(b => b.classList.remove('ativa'));
    botao.classList.add('ativa');

    // conteúdo ativo
    document.querySelectorAll('.conteudo-aba').forEach(sec => {
      sec.classList.add('hidden');
      sec.classList.remove('ativa');
    });

    const secaoAtiva = document.getElementById(abaSelecionada);
    if (secaoAtiva) {
      secaoAtiva.classList.remove('hidden');
      secaoAtiva.classList.add('ativa');
    }
  });
});


// Salvar novo registro
document.getElementById('formRegistro').addEventListener('submit', async function (e) {
  e.preventDefault();

  const dataLancamento = document.getElementById('data').value;
  if (!dataLancamento) {
    alert('Por favor, preencha a data do lançamento.');
    return;
  }

  const registro = {
    id: registroEditandoId || null,
    tipo: document.getElementById('tipo').value,
    valor: parseFloat(document.getElementById('valor').value),
    data_lancamento: dataLancamento,
    data_efetiva: document.getElementById('dataEfetiva').value || dataLancamento,
    categoria: document.getElementById('categoria').value,
    forma_pagamento: document.getElementById('pagamento').value,
    metodo: document.getElementById('metodo').value,
    descricao: document.getElementById('descricao').value
  };

  // Validação adicional
  if (!registro.tipo || isNaN(registro.valor) || registro.valor <= 0) {
    alert('Preencha todos os campos obrigatórios corretamente.');
    return;
  }

  const sucesso = await salvarRegistroNoSheets(registro, registroEditandoId);
  if (sucesso) {
    resetarEditar();

    const registrosAtualizados = await carregarRegistrosDoSheets();
    definirRegistros(registrosAtualizados);
    atualizarGrafico('mes');
    fecharModal();
    this.reset();
  }
});