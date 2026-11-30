// periodo.js
import { atualizarGrafico } from './charts.js';

export function togglePeriodoMenu() {
  document.getElementById('periodoMenu').classList.toggle('hidden');
}

// Variável global para controlar o modo
let apenasPeriodoAtivo = false;
let periodoAtual = 'mes'; // Guardar período atual

// Função para alternar modo de visualização
export function toggleModoVisualizacao() {
  const checkbox = document.getElementById('toggleApenasPeriodo');
  const label = document.getElementById('modoLabel');
  
  if (!checkbox || !label) return;
  
  apenasPeriodoAtivo = checkbox.checked;
  
  // Atualizar label
  if (apenasPeriodoAtivo) {
    label.textContent = 'Apenas Período';
  } else {
    label.textContent = 'Total Acumulado';
  }
  
  // Atualizar gráfico com o modo atual
  atualizarGrafico(periodoAtual, null, null, apenasPeriodoAtivo);
}

// Atualizar função selecionarPeriodo para usar o modo
export function selecionarPeriodo(valor, label) {
  periodoAtual = valor; // Guardar período selecionado
  document.getElementById('periodoLabel').textContent = label;
  document.getElementById('periodoMenu').classList.add('hidden');
  
  // Usar modo atual
  const checkbox = document.getElementById('toggleApenasPeriodo');
  const modoAtivo = checkbox ? checkbox.checked : false;
  
  atualizarGrafico(valor, null, null, modoAtivo);
}

// Funções do modal personalizado (básicas por enquanto)
export function abrirPeriodoCustom() {
  document.getElementById('modalPeriodo').classList.remove('hidden');
}

export function fecharModalPeriodo() {
  document.getElementById('modalPeriodo').classList.add('hidden');
}

export function aplicarPeriodoCustom() {
  const inicioStr = document.getElementById('periodoInicio').value;
  const fimStr = document.getElementById('periodoFim').value;

  if (!inicioStr || !fimStr) {
    alert('Selecione data inicial e final');
    return;
  }

  const inicio = new Date(inicioStr + 'T00:00:00');
  const fim = new Date(fimStr + 'T23:59:59');

  fecharModalPeriodo();
  document.getElementById('periodoLabel').textContent = 'Personalizado';
  
  periodoAtual = 'custom'; // Guardar período
  
  // Usar modo atual
  const checkbox = document.getElementById('toggleApenasPeriodo');
  const modoAtivo = checkbox ? checkbox.checked : false;
  
  atualizarGrafico('custom', inicio, fim, modoAtivo);
}