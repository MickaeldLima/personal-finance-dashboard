//dados.js

// Link da API do Sheets (mini banco de dados)
const SHEETS_API_URL = 'https://script.google.com/macros/s/AKfycbyOILar7agTT2uwsT5FKZEN3F4Ck0cjUotAa1bW0a4c2xMdRpLoARX1S3cJWqUBhO-2DQ/exec';

// Criando uma variável que retorna um array(uma lista) vazio.
let _registros = [];

// Função para definir (ou redefinir) a lista completa de registros da aplicação.
export function definirRegistros(novosRegistros) {
  _registros = novosRegistros;
}

// Função para puxar os registros
export function obterRegistros() {
  return _registros;
}

/**
 * Converte string de data (DD/MM/YYYY ou YYYY-MM-DD) para objeto Date
 */
function ConverterData(data) {
  // Se já for do tipo "data" então ele retorna sem alteração
  if (data instanceof Date && !isNaN(data.getTime())) return data;

  // Se não for do tipo data ou estiver inválido/vazio, retorna uma nova data do tipo inválido
  if (!data || data === "" || data === "Invalid Date") return new Date(NaN);

  // Se for do tipo "timestamp" (aquele formato cheio de numero que ainda é uma data) ele retorna no tipo data
  if (typeof data === 'number') return new Date(data);

  // Se for do tipo "string" ele formata para o tipo data
  if (typeof data === 'string') {
    if (/^\d{4}-\d{2}-\d{2}/.test(data)) {
      const d = new Date(data);
      return isNaN(d) ? new Date(NaN) : d;
    }

    const partes = data.split('/');
    if (partes.length === 3) {
      const [dia, mes, ano] = partes.map(Number);
      const d = new Date(ano, mes - 1, dia);
      return isNaN(d) ? new Date(NaN) : d;
    }
  }

  // Ultima verificação, verifica se é inválido, caso não retorna a data, só entra se nenhuma das opções anteriores não funcionarem
  const d = new Date(data);
  return isNaN(d) ? new Date(NaN) : d;
}

/**
 * Carrega registros do Google Sheets
 */
export async function carregarRegistrosDoSheets() {
  try {
    const resposta = await fetch(SHEETS_API_URL);
    if (!resposta.ok) throw new Error(`Erro HTTP: ${resposta.status}`);
    
    const dados = await resposta.json();

    return dados
      .filter(r => r.tipo && r.valor !== undefined && (r.data_efetiva || r.data_lancamento))
      .map(r => {
        const dataStr = r.data_efetiva || r.data_lancamento;
        const data = ConverterData(dataStr);
        return {
          id: r.id,
          tipo: r.tipo,
          valor: parseFloat(r.valor),
          data,
          data_lancamento: r.data_lancamento,
          data_efetiva: r.data_efetiva,
          categoria: r.categoria || 'Outros',
          forma_pagamento: r.forma_pagamento,
          metodo: r.metodo,
          descricao: r.descricao || '',
          recorrente: r.recorrente,
          frequencia: r.frequencia,
          grupo_id: r.grupo_id,
          parcela_atual: r.parcela_atual,
          total_parcelas: r.total_parcelas,
          status: r.status || 'ativo',
          criado_em: r.criado_em,
          editado_em: r.editado_em
        };
      })
      .filter(r => !isNaN(r.valor) && r.data instanceof Date && !isNaN(r.data.getTime()));

  } catch (erro) {
    console.error('❌ Falha ao carregar dados do Google Sheets:', erro);
    alert('Erro ao carregar dados. Verifique o console.');
    return [];
  }
}

/**
 * Salva ou edita registro no Google Sheets
 */
export async function salvarRegistroNoSheets(registro) {
  try {
    if (!registro.tipo || !registro.data_lancamento) {
      throw new Error('Campos obrigatórios faltando');
    }

    const valorNum = parseFloat(registro.valor);
    if (isNaN(valorNum) || valorNum <= 0) {
      throw new Error('Valor inválido');
    }

    const url = new URL(SHEETS_API_URL);

    if (registro.id) {
      url.searchParams.append('action', 'edit');
      url.searchParams.append('id', registro.id);
    } else {
      url.searchParams.append('action', 'save');
    }


    url.searchParams.append('tipo', registro.tipo);
    url.searchParams.append('valor', valorNum.toString());
    url.searchParams.append('data_lancamento', registro.data_lancamento);
    url.searchParams.append('data_efetiva', registro.data_efetiva || registro.data_lancamento);
    url.searchParams.append('categoria', registro.categoria || 'Outros');
    url.searchParams.append('forma_pagamento', registro.forma_pagamento || 'pix');
    url.searchParams.append('metodo', registro.metodo || 'avista');
    url.searchParams.append('descricao', registro.descricao || '');

    // Extras
    url.searchParams.append('recorrente', registro.recorrente || '');
    url.searchParams.append('frequencia', registro.frequencia || '');
    url.searchParams.append('grupo_id', registro.grupo_id || '');
    url.searchParams.append('parcela_atual', registro.parcela_atual || '');
    url.searchParams.append('total_parcelas', registro.total_parcelas || '');
    url.searchParams.append('status', registro.status || 'ativo');

    const resposta = await fetch(url);
    const resultado = await resposta.json();

    if (!resultado.success) {
      throw new Error(resultado.error || 'Falha ao salvar');
    }

    return true;
  } catch (erro) {
    console.error('❌ Erro ao salvar:', erro);
    alert(`Erro ao salvar: ${erro.message}`);
    return false;
  }
}

/**
 * Deleta um registro no Google Sheets
 */
export async function deletarRegistroNoSheets(id) {
  try {
    if (!id) {
      throw new Error('ID inválido para exclusão');
    }

    const url = new URL(SHEETS_API_URL);
    url.searchParams.append('action', 'delete');
    url.searchParams.append('id', id);

    const resposta = await fetch(url);
    const resultado = await resposta.json();

    if (!resultado.success) {
      throw new Error(resultado.error || 'Falha ao deletar');
    }

    // 🔄 Remove também do estado local
    _registros = _registros.filter(r => r.id !== id);

    return true;

  } catch (erro) {
    console.error('❌ Erro ao deletar:', erro);
    alert(`Erro ao deletar: ${erro.message}`);
    return false;
  }
}
