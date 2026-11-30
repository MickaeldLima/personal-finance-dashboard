// ControleUI.js

import { obterRegistros } from './dados.js';

export let registroEditandoId = null;

/* =============| Sessão Modal |============= */
export function fecharModal() {
  document.getElementById('modalRegistro').classList.add('hidden');
}

export function fecharModalEditarLista() {
  document.getElementById('modalEditarLista').classList.add('hidden');
}

export function toggleFab() {
  document.getElementById('fabMenu').classList.toggle('hidden');
}


// 🔹 Reseta o estado de edição da UI
export function resetarEditar() {
  registroEditandoId = null;
}

// Função auxiliar: verifica se data é válida
function dataValida(d) {
  return d instanceof Date && !isNaN(d.getTime());
}

// Função auxiliar: formata Date para input type="date"
function formatDateParaInput(data) {
  if (!dataValida(data)) return '';
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const dia = String(data.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

// Função auxiliar: formata Date para exibição (DD/MM/AAAA)
function formatarDataExibicao(data) {
  if (!dataValida(data)) return 'Data inválida';
  const dia = String(data.getDate()).padStart(2, '0');
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const ano = data.getFullYear();
  return `${dia}/${mes}/${ano}`;
}

export function novoRegistro() {
  document.getElementById('modalRegistro').classList.remove('hidden');
  resetarEditar(); // garantir que não esteja editando
}

export function editarRegistros() {
  const lista = document.getElementById('listaEdicao');
  lista.innerHTML = '';

  const registros = obterRegistros();

  registros.forEach((r, index) => {
    const item = document.createElement('div');
    item.className = 'item-edicao';
    item.onclick = () => editarRegistro(index);

    const dataFormatada = formatarDataExibicao(r.data);

    item.innerHTML = `
      <div class="info">
        <span class="valor">R$ ${r.valor.toFixed(2).replace('.', ',')}</span>
        <span class="categoria">${r.categoria} • ${dataFormatada}</span>
      </div>
      <span class="material-symbols-outlined">edit</span>
    `;

    lista.appendChild(item);
  });

  document.getElementById('modalEditarLista').classList.remove('hidden');
}

export function editarRegistro(index) {
  const registros = obterRegistros();
  const r = registros[index];

  // 👉 Agora salvamos o ID real do registro
  registroEditandoId = r.id;

  document.getElementById('valor').value = r.valor || '';
  document.getElementById('tipo').value = r.tipo || '';
  document.getElementById('data').value = formatDateParaInput(r.data);
  document.getElementById('categoria').value = r.categoria || '';
  document.getElementById('descricao').value = r.descricao || '';

  if (document.getElementById('pagamento') && r.forma_pagamento) {
    document.getElementById('pagamento').value = r.forma_pagamento;
  }

  if (document.getElementById('metodo') && r.metodo) {
    document.getElementById('metodo').value = r.metodo;
  }

  document.getElementById('modalEditarLista').classList.add('hidden');
  document.getElementById('modalRegistro').classList.remove('hidden');
}

export function atualizarTooltips() {
  console.log('🟢 atualizarTooltips executada');
  const registros = obterRegistros();
  console.log('📦 registros:', registros);
  document.querySelectorAll('.card[data-tipo]').forEach(card => {
    const tipo = card.dataset.tipo;
    const tooltip = card.querySelector('.tooltip-detalhe');
    const btn = card.querySelector('.detalhe-btn');

    if (!tooltip || !btn) return;

    const formas = {};

    registros
      .filter(r => r.tipo === tipo)
      .forEach(r => {
        const forma = r.forma_pagamento || 'Outros';
        formas[forma] = (formas[forma] || 0) + r.valor;
      });

    tooltip.innerHTML = Object.keys(formas).length
      ? Object.entries(formas).map(([forma, valor]) => `
          <div class="linha-tooltip">
            <span>${forma}</span>
            <span>R$ ${valor.toFixed(2).replace('.', ',')}</span>
          </div>
        `).join('')
      : '<em>Sem dados</em>';

    if (!btn.dataset.bind) {
      btn.addEventListener('mouseenter', () => tooltip.classList.remove('hidden'));
      btn.addEventListener('mouseleave', () => tooltip.classList.add('hidden'));
      btn.dataset.bind = 'true';
    }
  });
}