/* ==========================================================================
   MODES/MATRIX.JS: Matrix Arithmetic & Matrix Properties Solver
   ========================================================================== */

export class MatrixMode {
  constructor(calculator) {
    this.calc = calculator;
    
    // Matrix storage (MatA, MatB, MatC, MatD)
    this.matrices = {
      MatA: null,
      MatB: null,
      MatC: null,
      MatD: null
    };
    
    // Active matrix being defined
    this.definingMatrixName = null;
    this.definingRows = 3;
    this.definingCols = 3;
    this.definingData = [];
    this.selectedCellIndex = 0;
    
    this.lastCalculationResult = null;
  }

  activate() {
    this.showMatrixMenu();
  }

  clear() {
    this.calc.tree.reset();
    this.lastCalculationResult = null;
    this.calc.setScreenView('screen-normal');
    this.calc.updateDisplay();
  }

  reset() {
    this.matrices = { MatA: null, MatB: null, MatC: null, MatD: null };
    this.clear();
  }

  handleKey(key) {
    const activeView = this.calc.getActiveViewElement();

    if (activeView === 'screen-matrix') {
      this.handleMatrixDefineKey(key);
      return;
    }

    switch (key) {
      case 'OPTN':
        this.showMatrixMenu();
        break;
      case 'DEL':
        this.calc.tree.delete();
        break;
      case 'LEFT': this.calc.tree.moveLeft(); break;
      case 'RIGHT': this.calc.tree.moveRight(); break;
      case 'UP': this.calc.tree.moveUp(); break;
      case 'DOWN': this.calc.tree.moveDown(); break;
      case 'EQUAL':
        this.evaluate();
        break;
      default:
        // Basic keys for normal calc inside matrix
        const normalAllowed = {
          '0':'0', '1':'1', '2':'2', '3':'3', '4':'4',
          '5':'5', '6':'6', '7':'7', '8':'8', '9':'9',
          'DECIMAL':'.', 'ADD':'+', 'SUB':'-', 'MUL':'*',
          'DIV':'/', 'LPAREN':'(', 'RPAREN':')'
        };
        if (normalAllowed.hasOwnProperty(key)) {
          this.calc.tree.insert(normalAllowed[key]);
        }
        break;
    }
    
    this.calc.updateDisplay();
  }

  showMatrixMenu() {
    this.calc.setScreenView('screen-overlay-list');
    const header = document.getElementById('overlay-list-header');
    const listContainer = document.getElementById('overlay-list-items');
    
    if (header) header.textContent = "MATRIX CALCULATIONS";
    if (listContainer) {
      listContainer.innerHTML = '';
      
      const menu = [
        { label: "1: Define MatA (3x3)", action: () => this.startDefine('MatA', 3, 3) },
        { label: "2: Define MatB (3x3)", action: () => this.startDefine('MatB', 3, 3) },
        { label: "3: Define MatA (2x2)", action: () => this.startDefine('MatA', 2, 2) },
        { label: "4: Define MatB (2x2)", action: () => this.startDefine('MatB', 2, 2) },
        { label: "5: Insert MatA", insert: "MatA" },
        { label: "6: Insert MatB", insert: "MatB" },
        { label: "7: Determinant", insert: "det(" },
        { label: "8: Transpose", insert: "Trn(" },
        { label: "9: Matrix Inversion", insert: "inv(" },
        { label: "0: Matrix Calc Mode", action: () => {
          this.calc.setScreenView('screen-normal');
          this.calc.updateDisplay();
        }}
      ];

      menu.forEach(item => {
        const row = document.createElement('div');
        row.className = 'list-item-row';
        row.innerHTML = `<span>${item.label}</span>`;
        row.onclick = () => {
          if (item.action) {
            item.action();
          } else if (item.insert) {
            this.calc.tree.insert(item.insert);
            this.calc.setScreenView('screen-normal');
            this.calc.updateDisplay();
          }
        };
        listContainer.appendChild(row);
      });
    }
  }

  startDefine(matrixName, rows, cols) {
    this.definingMatrixName = matrixName;
    this.definingRows = rows;
    this.definingCols = cols;
    this.selectedCellIndex = 0;
    
    // Default matrix to zero values
    this.definingData = Array(this.definingRows * this.definingCols).fill(0);
    this.renderMatrixEditor();
  }

  renderMatrixEditor() {
    this.calc.setScreenView('screen-matrix');
    const header = document.getElementById('matrix-header');
    const container = document.getElementById('matrix-ui');
    
    if (header) header.textContent = `Define ${this.definingMatrixName} (${this.definingRows}x${this.definingCols})`;
    if (container) {
      container.innerHTML = '';
      
      const grid = document.createElement('div');
      grid.className = 'matrix-grid-input';
      grid.style.gridTemplateColumns = `repeat(${this.definingCols}, 1fr)`;
      
      for (let i = 0; i < this.definingRows * this.definingCols; i++) {
        const input = document.createElement('input');
        input.type = 'text';
        input.value = this.definingData[i];
        input.dataset.index = i;
        if (i === this.selectedCellIndex) {
          input.classList.add('selected');
        }
        input.onfocus = () => {
          this.selectedCellIndex = i;
          this.highlightActiveCell();
        };
        input.onchange = (e) => {
          this.definingData[i] = parseFloat(e.target.value) || 0;
        };
        grid.appendChild(input);
      }
      
      container.appendChild(grid);
      
      const buttonRow = document.createElement('div');
      buttonRow.style.display = 'flex';
      buttonRow.style.justifyContent = 'space-between';
      buttonRow.style.marginTop = '6px';
      
      const saveBtn = document.createElement('button');
      saveBtn.className = 'menu-item active';
      saveBtn.style.height = '24px';
      saveBtn.style.padding = '0 8px';
      saveBtn.textContent = 'Save [=]';
      saveBtn.onclick = () => this.saveMatrix();
      
      buttonRow.appendChild(saveBtn);
      container.appendChild(buttonRow);
      
      this.highlightActiveCell();
    }
  }

  highlightActiveCell() {
    const container = document.getElementById('matrix-ui');
    if (!container) return;
    const inputs = container.querySelectorAll('input');
    inputs.forEach((input, idx) => {
      if (idx === this.selectedCellIndex) {
        input.classList.add('selected');
        input.focus();
      } else {
        input.classList.remove('selected');
      }
    });
  }

  handleMatrixDefineKey(key) {
    const rows = this.definingRows;
    const cols = this.definingCols;
    const total = rows * cols;
    
    // DEL key deletes last digit of current cell
    if (key === 'DEL') {
      let valStr = this.definingData[this.selectedCellIndex].toString();
      if (valStr.length > 1) {
        valStr = valStr.slice(0, -1);
        if (valStr === '-') valStr = '0';
      } else {
        valStr = '0';
      }
      this.definingData[this.selectedCellIndex] = parseFloat(valStr) || 0;
      this.syncActiveCellValue(valStr);
      return;
    }
    
    if (key === 'AC') {
      this.showMatrixMenu();
      return;
    }

    if (key === 'EQUAL') {
      // Move to next cell
      this.selectedCellIndex = (this.selectedCellIndex + 1) % total;
      this.highlightActiveCell();
      return;
    }

    // Directional keys navigate cells
    if (key === 'LEFT') {
      this.selectedCellIndex = (this.selectedCellIndex - 1 + total) % total;
      this.highlightActiveCell();
      return;
    }
    if (key === 'RIGHT') {
      this.selectedCellIndex = (this.selectedCellIndex + 1) % total;
      this.highlightActiveCell();
      return;
    }
    if (key === 'UP') {
      this.selectedCellIndex = (this.selectedCellIndex - cols + total) % total;
      this.highlightActiveCell();
      return;
    }
    if (key === 'DOWN') {
      this.selectedCellIndex = (this.selectedCellIndex + cols) % total;
      this.highlightActiveCell();
      return;
    }

    // Number entries: key can be a digit, decimal, or negative sign
    let isDigit = /^\d$/.test(key);
    let isDecimal = key === 'DECIMAL' || key === '.';
    let isNegative = key === 'NEG' || key === '-';

    if (isDigit || isDecimal || isNegative) {
      let valStr = this.definingData[this.selectedCellIndex].toString();
      
      if (valStr === '0' && isDigit) {
        valStr = key === '0' ? '0' : key;
      } else if (isDecimal) {
        valStr = valStr.includes('.') ? valStr : valStr + '.';
      } else if (isNegative) {
        valStr = valStr.startsWith('-') ? valStr.substring(1) : '-' + valStr;
      } else {
        valStr = valStr + (isDigit ? key : '');
      }

      this.definingData[this.selectedCellIndex] = parseFloat(valStr) || 0;
      this.syncActiveCellValue(valStr);
    }
  }

  syncActiveCellValue(str) {
    const container = document.getElementById('matrix-ui');
    if (!container) return;
    const input = container.querySelector(`input[data-index="${this.selectedCellIndex}"]`);
    if (input) {
      input.value = str;
    }
  }

  saveMatrix() {
    this.matrices[this.definingMatrixName] = {
      rows: this.definingRows,
      cols: this.definingCols,
      data: [...this.definingData]
    };
    
    const header = document.getElementById('matrix-header');
    if (header) header.textContent = `${this.definingMatrixName} Saved Successfully!`;
    
    setTimeout(() => {
      this.calc.setScreenView('screen-normal');
      this.calc.updateDisplay();
    }, 1000);
  }

  evaluate() {
    const expr = this.calc.tree.toExpressionString();
    
    try {
      this.lastCalculationResult = this.parseMatrixExpression(expr);
      this.updateOutputDisplay();
    } catch (e) {
      const outputEl = document.getElementById('math-output');
      if (outputEl) outputEl.textContent = e.message || "Matrix ERROR";
    }
  }

  // Robust stack-based matrix calculation parser
  parseMatrixExpression(expr) {
    // Tokenize
    const tokens = [];
    let i = 0;
    while (i < expr.length) {
      const char = expr[i];
      if (expr.substring(i).startsWith('MatA')) {
        tokens.push({ type: 'MAT', val: 'MatA' });
        i += 4;
      } else if (expr.substring(i).startsWith('MatB')) {
        tokens.push({ type: 'MAT', val: 'MatB' });
        i += 4;
      } else if (expr.substring(i).startsWith('det(')) {
        tokens.push({ type: 'FUNC', val: 'det' });
        tokens.push({ type: 'LPAREN' });
        i += 4;
      } else if (expr.substring(i).startsWith('Trn(')) {
        tokens.push({ type: 'FUNC', val: 'Trn' });
        tokens.push({ type: 'LPAREN' });
        i += 4;
      } else if (expr.substring(i).startsWith('inv(')) {
        tokens.push({ type: 'FUNC', val: 'inv' });
        tokens.push({ type: 'LPAREN' });
        i += 4;
      } else if (expr.substring(i).startsWith('^(-1)')) {
        tokens.push({ type: 'INV' });
        i += 5;
      } else if (['+', '-', '*'].includes(char)) {
        tokens.push({ type: 'OP', val: char });
        i++;
      } else if (char === '(') {
        tokens.push({ type: 'LPAREN' });
        i++;
      } else if (char === ')') {
        tokens.push({ type: 'RPAREN' });
        i++;
      } else {
        i++; // skip whitespaces or characters
      }
    }

    // Shunting-yard infix to postfix RPN
    const outputQueue = [];
    const operatorStack = [];
    const prec = { '+': 1, '-': 1, '*': 2 };

    tokens.forEach(tok => {
      if (tok.type === 'MAT') {
        outputQueue.push(this.getMatrixOrThrow(tok.val));
      } else if (tok.type === 'INV') {
        outputQueue.push(tok);
      } else if (tok.type === 'FUNC') {
        operatorStack.push(tok);
      } else if (tok.type === 'OP') {
        while (
          operatorStack.length > 0 &&
          operatorStack[operatorStack.length - 1].type === 'OP' &&
          prec[operatorStack[operatorStack.length - 1].val] >= prec[tok.val]
        ) {
          outputQueue.push(operatorStack.pop());
        }
        operatorStack.push(tok);
      } else if (tok.type === 'LPAREN') {
        operatorStack.push(tok);
      } else if (tok.type === 'RPAREN') {
        while (
          operatorStack.length > 0 &&
          operatorStack[operatorStack.length - 1].type !== 'LPAREN'
        ) {
          outputQueue.push(operatorStack.pop());
        }
        if (operatorStack.length > 0) operatorStack.pop(); // Pop LPAREN
        if (
          operatorStack.length > 0 &&
          operatorStack[operatorStack.length - 1].type === 'FUNC'
        ) {
          outputQueue.push(operatorStack.pop());
        }
      }
    });

    while (operatorStack.length > 0) {
      outputQueue.push(operatorStack.pop());
    }

    // RPN Evaluator
    const evalStack = [];
    outputQueue.forEach(item => {
      if (item.rows && item.cols && item.data) {
        // Standard Matrix object
        evalStack.push(item);
      } else if (item.type === 'INV') {
        if (evalStack.length < 1) throw new Error("Syntax ERROR");
        const m = evalStack.pop();
        evalStack.push(this.computeInverse(m));
      } else if (item.type === 'OP') {
        if (evalStack.length < 2) throw new Error("Syntax ERROR");
        const b = evalStack.pop();
        const a = evalStack.pop();
        if (item.val === '+') evalStack.push(this.addMatrices(a, b));
        else if (item.val === '-') evalStack.push(this.subMatrices(a, b));
        else if (item.val === '*') evalStack.push(this.multiplyMatrices(a, b));
      } else if (item.type === 'FUNC') {
        if (evalStack.length < 1) throw new Error("Syntax ERROR");
        const m = evalStack.pop();
        if (item.val === 'det') evalStack.push(this.computeDeterminant(m));
        else if (item.val === 'Trn') evalStack.push(this.computeTranspose(m));
        else if (item.val === 'inv') evalStack.push(this.computeInverse(m));
      }
    });

    if (evalStack.length !== 1) throw new Error("Evaluation ERROR");
    return evalStack[0];
  }

  getMatrixOrThrow(name) {
    if (!this.matrices[name]) {
      throw new Error(`${name} Undefined`);
    }
    return this.matrices[name];
  }

  addMatrices(m1, m2) {
    if (m1.rows !== m2.rows || m1.cols !== m2.cols) throw new Error("Dim ERROR");
    const data = [];
    for (let i = 0; i < m1.data.length; i++) {
      data.push(m1.data[i] + m2.data[i]);
    }
    return { rows: m1.rows, cols: m1.cols, data };
  }

  subMatrices(m1, m2) {
    if (m1.rows !== m2.rows || m1.cols !== m2.cols) throw new Error("Dim ERROR");
    const data = [];
    for (let i = 0; i < m1.data.length; i++) {
      data.push(m1.data[i] - m2.data[i]);
    }
    return { rows: m1.rows, cols: m1.cols, data };
  }

  multiplyMatrices(m1, m2) {
    if (m1.cols !== m2.rows) throw new Error("Dim ERROR");
    const data = Array(m1.rows * m2.cols).fill(0);
    
    for (let r = 0; r < m1.rows; r++) {
      for (let c = 0; c < m2.cols; c++) {
        let sum = 0;
        for (let k = 0; k < m1.cols; k++) {
          sum += m1.data[r * m1.cols + k] * m2.data[k * m2.cols + c];
        }
        data[r * m2.cols + c] = sum;
      }
    }
    return { rows: m1.rows, cols: m2.cols, data };
  }

  computeTranspose(m) {
    const data = Array(m.rows * m.cols).fill(0);
    for (let r = 0; r < m.rows; r++) {
      for (let c = 0; c < m.cols; c++) {
        data[c * m.rows + r] = m.data[r * m.cols + c];
      }
    }
    return { rows: m.cols, cols: m.rows, data };
  }

  computeDeterminant(m) {
    if (m.rows !== m.cols) throw new Error("Dim ERROR");
    if (m.rows === 1) return m.data[0];
    if (m.rows === 2) return m.data[0] * m.data[3] - m.data[1] * m.data[2];
    
    if (m.rows === 3) {
      const d = m.data;
      return d[0] * (d[4]*d[8] - d[5]*d[7]) -
             d[1] * (d[3]*d[8] - d[5]*d[6]) +
             d[2] * (d[3]*d[7] - d[4]*d[6]);
    }
    
    throw new Error("Dim > 3x3 not supported");
  }

  // Stable Cramer / Adjugate inversion logic for 2x2 and 3x3 matrices
  computeInverse(m) {
    if (m.rows !== m.cols) throw new Error("Dim ERROR");
    const det = this.computeDeterminant(m);
    if (Math.abs(det) < 1e-12) throw new Error("Det = 0 (No Inverse)");

    const data = Array(m.rows * m.cols).fill(0);

    if (m.rows === 2) {
      // 2x2 Inversion
      data[0] = m.data[3] / det;
      data[1] = -m.data[1] / det;
      data[2] = -m.data[2] / det;
      data[3] = m.data[0] / det;
    } else if (m.rows === 3) {
      // 3x3 Adjugate Cofactor Inversion
      const d = m.data;
      
      const c11 = d[4]*d[8] - d[5]*d[7];
      const c12 = -(d[3]*d[8] - d[5]*d[6]);
      const c13 = d[3]*d[7] - d[4]*d[6];
      
      const c21 = -(d[1]*d[8] - d[2]*d[7]);
      const c22 = d[0]*d[8] - d[2]*d[6];
      const c23 = -(d[0]*d[7] - d[1]*d[6]);
      
      const c31 = d[1]*d[5] - d[2]*d[4];
      const c32 = -(d[0]*d[5] - d[2]*d[3]);
      const c33 = d[0]*d[4] - d[1]*d[3];
      
      // Transpose of cofactors divided by det
      data[0] = c11 / det;
      data[1] = c21 / det;
      data[2] = c31 / det;
      
      data[3] = c12 / det;
      data[4] = c22 / det;
      data[5] = c32 / det;
      
      data[6] = c13 / det;
      data[7] = c23 / det;
      data[8] = c33 / det;
    }
    
    return { rows: m.rows, cols: m.cols, data };
  }

  updateOutputDisplay() {
    const outputEl = document.getElementById('math-output');
    if (!outputEl) return;
    
    const res = this.lastCalculationResult;
    if (res === null) return;
    
    if (typeof res === 'number') {
      outputEl.textContent = res.toFixed(6).replace(/\.?0+$/, '');
    } else {
      // Re-format visual grid representation of resulting matrix
      let html = '<div style="display:grid; grid-gap:2px; font-size:9px; justify-content:end; margin-top:2px;">';
      for (let r = 0; r < res.rows; r++) {
        let rowStr = '';
        for (let c = 0; c < res.cols; c++) {
          rowStr += `[${res.data[r * res.cols + c].toFixed(3).replace(/\.?0+$/, '')}] `;
        }
        html += `<div>${rowStr}</div>`;
      }
      html += '</div>';
      outputEl.innerHTML = html;
    }
  }
}
