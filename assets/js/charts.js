// charts.js - VERSÃO MELHORADA
import { obterRegistros } from './dados.js';

// Inicializa gráficos vazios
const ctx = document.getElementById('grafico')?.getContext('2d');
const ctxCat = document.getElementById('graficoCategoria')?.getContext('2d');

export let graficoPrincipal;
export let graficoCategoria;

// Gráfico de período:
if (ctx) {
  graficoPrincipal = new Chart(ctx, {
    type: 'line',
    data: {
      labels: [],
      datasets: [
        {
          label: 'Receitas',
          data: [],
          borderColor: '#4CAF50',
          backgroundColor: 'rgba(76, 175, 80, 0.15)',
          fill: true,
          tension: 0.1
        },
        {
          label: 'Despesas',
          data: [],
          borderColor: '#F44336',
          backgroundColor: 'rgba(244, 67, 54, 0.15)',
          fill: true,
          tension: 0.3
        },
        {
          label: 'Saldo',
          data: [],
          borderColor: '#2196F3',
          tension: 0.3,
          borderWidth: 3
        }
      ]
    },
    options: {
      responsive: true,
      plugins: { 
        legend: { position: 'top' },
        tooltip: {
          mode: 'index',
          intersect: false,
          callbacks: {
            label: function(context) {
              let label = context.dataset.label || '';
              if (label) {
                label += ': ';
              }
              if (context.parsed.y !== null) {
                label += 'R$ ' + context.parsed.y.toFixed(2).replace('.', ',');
              }
              return label;
            }
          }
        }
      },
      scales: {
        x: {
          grid: { display: false }
        },
        y: {
          beginAtZero: true,
          grid: { color: 'rgba(0,0,0,0.05)' },
          ticks: {
            callback: function(value) {
              return 'R$ ' + value.toFixed(0);
            }
          }
        }
      },
      interaction: {
        mode: 'nearest',
        axis: 'x',
        intersect: false
      }
    }
  });
}

// Gráfico por categoria de lançamentos:
if (ctxCat) {
  graficoCategoria = new Chart(ctxCat, {
    type: 'doughnut',
    data: {  
      labels: [],
      datasets: [{
        data: [],
        backgroundColor: [
          '#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0',
          '#9966FF', '#FF9F40', '#C9CBCF', '#4C5C68'
        ],
      }]
    },
    options: {
      responsive: true,
      plugins: { 
        legend: { position: 'right'},
        tooltip: {
          mode: 'index',
          intersect: true,
          callbacks: {
            label: function(context) {
              let label = context.label || '';
              if (label) {
                label += ': ';
              }
              const value = context.parsed || 0;
              label += 'R$ ' + value.toFixed(2).replace('.', ',');
              
              // Calcula percentual
              const total = context.dataset.data.reduce((a, b) => a + b, 0);
              const percentual = ((value / total) * 100).toFixed(1);
              label += ` (${percentual}%)`;
              
              return label;
            }
          }
        },        
      },
    }
  });
}

/**
 * Agrupa despesas por categoria
 */
function agruparPorCategoria(registros) {
  const categorias = {};
  
  registros
    .filter(r => r.tipo === 'gasto')
    .forEach(r => {
      const cat = r.categoria || 'Outros';
      categorias[cat] = (categorias[cat] || 0) + r.valor;
    });

  return {
    labels: Object.keys(categorias),
    data: Object.values(categorias)
  };
}

/**
 * ✅ FUNÇÃO PRINCIPAL MELHORADA
 * Atualiza os gráficos com cálculos corretos
 * @param {string} periodo - 'mes', '3meses', 'ano', 'custom'
 * @param {Date} dataInicioCustom - Data inicial para período customizado
 * @param {Date} dataFimCustom - Data final para período customizado
 * @param {boolean} apenasperiodo - Se true, mostra apenas movimentações do período. Se false (padrão), mostra saldo acumulado
 */
export function atualizarGrafico(periodo, dataInicioCustom = null, dataFimCustom = null, apenasperiodo = false) {
  const todosRegistros = obterRegistros();
  if (todosRegistros.length === 0) return;

  const agora = new Date();
  let inicio, fim;

  // Definir período de VISUALIZAÇÃO
  if (periodo === 'mes') {
    inicio = new Date(agora.getFullYear(), agora.getMonth(), 1);
    fim = new Date(agora.getFullYear(), agora.getMonth() + 1, 0);
  } else if (periodo === '3meses') {
    inicio = new Date(agora.getFullYear(), agora.getMonth() - 2, 1);
    fim = new Date(agora.getFullYear(), agora.getMonth() + 1, 0);
  } else if (periodo === 'ano') {
    inicio = new Date(agora.getFullYear(), 0, 1);
    fim = new Date(agora.getFullYear(), 11, 31);
  } else if (periodo === 'custom' && dataInicioCustom && dataFimCustom) {
    inicio = dataInicioCustom;
    fim = dataFimCustom;
  } else {
    return;
  }

  // Ajustar fim para incluir todo o último dia
  fim.setHours(23, 59, 59, 999);

  // 📊 PARTE 1: Calcular SALDO INICIAL (antes do período)
  const registrosAntes = todosRegistros.filter(r => r.data < inicio);
  
  const receitasAntes = registrosAntes
    .filter(r => r.tipo === 'ganho')
    .reduce((sum, r) => sum + r.valor, 0);
    
  const despesasAntes = registrosAntes
    .filter(r => r.tipo === 'gasto')
    .reduce((sum, r) => sum + r.valor, 0);
    
  const saldoInicial = receitasAntes - despesasAntes;

  // 📊 PARTE 2: Filtrar registros DO PERÍODO
  const registrosDoPeriodo = todosRegistros.filter(r => 
    r.data >= inicio && r.data <= fim
  ).sort((a, b) => a.data - b.data);

  // 📊 PARTE 3: Determinar resolução (horas/dias/meses/anos)
  const duracaoDias = Math.ceil((fim - inicio) / (1000 * 60 * 60 * 24));
  let intervalos = [];
  let labels = [];

  if (duracaoDias <= 1) {
    // MODO HORAS (até 24h)
    intervalos = gerarIntervalosHoras(inicio, fim);
    labels = intervalos.map(i => i.label);
  } else if (duracaoDias <= 90) {
    // MODO DIAS (até 3 meses)
    intervalos = gerarDias(inicio, fim);
    labels = intervalos.map(i => i.label);
  } else if (duracaoDias <= 730) {
    // MODO MESES (até 2 anos)
    intervalos = gerarMeses(inicio, fim);
    labels = intervalos.map(i => i.label);
  } else {
    // MODO ANOS
    intervalos = gerarAnos(inicio, fim);
    labels = intervalos.map(i => i.label);
  }

  // 📊 PARTE 4: Calcular valores para cada intervalo
  const receitasData = [];
  const despesasData = [];
  const saldoData = [];

  let saldoAcumulado = apenasperiodo ? 0 : saldoInicial; // Se "apenas período", começa do zero
  let receitasAcumuladas = 0;
  let despesasAcumuladas = 0;
  let indicePeriodo = 0;

  intervalos.forEach((intervalo) => {
    let receitasIntervalo = 0;
    let despesasIntervalo = 0;

    // Somar todas as movimentações deste intervalo
    while (
      indicePeriodo < registrosDoPeriodo.length &&
      registrosDoPeriodo[indicePeriodo].data >= intervalo.inicio &&
      registrosDoPeriodo[indicePeriodo].data < intervalo.fim
    ) {
      const reg = registrosDoPeriodo[indicePeriodo];
      
      if (reg.tipo === 'ganho') {
        receitasIntervalo += reg.valor;
      } else if (reg.tipo === 'gasto') {
        despesasIntervalo += reg.valor;
      }
      
      indicePeriodo++;
    }

    // Acumular valores
    receitasAcumuladas += receitasIntervalo;
    despesasAcumuladas += despesasIntervalo;
    saldoAcumulado += (receitasIntervalo - despesasIntervalo);

    // Guardar valores acumulados
    receitasData.push(receitasAcumuladas);
    despesasData.push(despesasAcumuladas);
    saldoData.push(saldoAcumulado);
  });

  // 📊 PARTE 5: Atualizar gráfico de linhas
  if (graficoPrincipal) {
    graficoPrincipal.data.labels = labels;
    graficoPrincipal.data.datasets[0].data = receitasData;
    graficoPrincipal.data.datasets[1].data = despesasData;
    graficoPrincipal.data.datasets[2].data = saldoData;
    graficoPrincipal.update();
  }

  // 📊 PARTE 6: Atualizar cards de resumo
  const receitasTotal = receitasAcumuladas;
  const despesasTotal = despesasAcumuladas;
  const saldoPeriodo = receitasTotal - despesasTotal;
  
  // Se modo "apenas período", mostra saldo do período
  // Se modo "acumulado" (padrão), mostra saldo total real
  const saldoParaExibir = apenasperiodo ? saldoPeriodo : (saldoInicial + saldoPeriodo);

  atualizarCardsResumo(receitasTotal, despesasTotal, saldoParaExibir, apenasperiodo, saldoInicial);

  // 📊 PARTE 7: Atualizar gráfico de categoria (APENAS DO PERÍODO)
  const { labels: catLabels, data: dadosCategoria } = agruparPorCategoria(registrosDoPeriodo);
  
  if (graficoCategoria) {
    graficoCategoria.data.labels = catLabels;
    graficoCategoria.data.datasets[0].data = dadosCategoria;
    graficoCategoria.update();
  }
}

/**
 * Atualiza os cards de resumo com formatação brasileira
 */
function atualizarCardsResumo(receitas, despesas, saldo, apenasperiodo = false, saldoInicial = 0) {
  const ganhosEl = document.querySelector('.ganhos');
  const gastosEl = document.querySelector('.gastos');
  const saldoEl = document.querySelector('.saldo');

  if (ganhosEl) ganhosEl.textContent = formatarMoeda(receitas);
  if (gastosEl) gastosEl.textContent = formatarMoeda(despesas);
  if (saldoEl) {
    saldoEl.textContent = formatarMoeda(saldo);
    // Adiciona classe visual para saldo negativo
    saldoEl.style.color = saldo < 0 ? '#C62828' : '#0F172A';
  }
  
  // Opcional: Adicionar tooltip com informação adicional no modo acumulado
  if (!apenasperiodo && saldoEl) {
    const saldoPeriodo = receitas - despesas;
    saldoEl.title = `Saldo inicial: ${formatarMoeda(saldoInicial)}\nMovimentação: ${formatarMoeda(saldoPeriodo)}\nSaldo atual: ${formatarMoeda(saldo)}`;
  }
}

/**
 * Formata valor para moeda brasileira
 */
function formatarMoeda(valor) {
  return 'R$ ' + valor.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/**
 * Atualiza resumo GERAL (todos os registros)
 */
export function atualizarResumo() {
  const registros = obterRegistros();

  const receitas = registros
    .filter(r => r.tipo === 'ganho')
    .reduce((sum, r) => sum + r.valor, 0);

  const despesas = registros
    .filter(r => r.tipo === 'gasto')
    .reduce((sum, r) => sum + r.valor, 0);

  const saldo = receitas - despesas;

  atualizarCardsResumo(receitas, despesas, saldo);
}

/**
 * Gera intervalos de horas
 */
function gerarIntervalosHoras(inicio, fim) {
  const intervalos = [];
  const horaInicio = new Date(inicio);
  
  for (let h = 0; h <= 24; h++) {
    const horaAtual = new Date(horaInicio);
    horaAtual.setHours(horaInicio.getHours() + h, 0, 0, 0);
    
    const proximaHora = new Date(horaAtual);
    proximaHora.setHours(horaAtual.getHours() + 1);
    
    if (horaAtual > fim) break;
    
    intervalos.push({
      inicio: horaAtual,
      fim: proximaHora > fim ? fim : proximaHora,
      label: horaAtual.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
    });
  }
  
  return intervalos;
}

/**
 * Gera array de dias entre inicio e fim
 */
function gerarDias(inicio, fim) {
  const dias = [];
  const current = new Date(inicio);
  current.setHours(0, 0, 0, 0);

  while (current <= fim) {
    const proximoDia = new Date(current);
    proximoDia.setDate(current.getDate() + 1);
    
    dias.push({
      inicio: new Date(current),
      fim: proximoDia,
      label: current.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
    });
    
    current.setDate(current.getDate() + 1);
  }
  
  return dias;
}

/**
 * Gera array de meses entre inicio e fim
 */
function gerarMeses(inicio, fim) {
  const meses = [];
  let current = new Date(inicio.getFullYear(), inicio.getMonth(), 1);

  while (current <= fim) {
    const ano = current.getFullYear();
    const mes = current.getMonth();
    const proximoMes = new Date(ano, mes + 1, 1);
    
    meses.push({
      inicio: new Date(ano, mes, 1),
      fim: proximoMes,
      label: current.toLocaleString('pt-BR', { month: 'short', year: 'numeric' })
    });

    current.setMonth(current.getMonth() + 1);
  }
  
  return meses;
}

/**
 * Gera array de anos entre inicio e fim
 */
function gerarAnos(inicio, fim) {
  const anos = [];
  let anoAtual = inicio.getFullYear();
  const anoFim = fim.getFullYear();

  while (anoAtual <= anoFim) {
    const proximoAno = new Date(anoAtual + 1, 0, 1);
    
    anos.push({
      inicio: new Date(anoAtual, 0, 1),
      fim: proximoAno,
      label: anoAtual.toString()
    });
    
    anoAtual++;
  }
  
  return anos;
}