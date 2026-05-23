/* ==========================================================================
   MODES/TABLE.JS: Function Table Generator (f(x) values over custom ranges)
   ========================================================================== */

export class TableMode {
  constructor(calculator) {
    this.calc = calculator;
    
    // Table configurations
    this.stepState = 'FUNC'; // 'FUNC', 'START', 'END', 'STEP', 'RESULTS'
    this.functionExpr = '';
    
    this.startVal = 1;
    this.endVal = 5;
    this.stepVal = 1;
    
    this.tableRows = [];
    this.selectedRowIndex = 0;
  }

  activate() {
    this.stepState = 'FUNC';
    this.selectedRowIndex = 0;
    this.calc.setScreenView('screen-normal');
    this.calc.tree.reset();
    this.calc.tree.insert('f(x)=');
    this.calc.updateDisplay();
  }

  clear() {
    this.activate();
  }

  reset() {
    this.clear();
  }

  handleKey(key) {
    // If table results are visible, handle UP/DOWN scrolling
    if (this.stepState === 'RESULTS') {
      if (key === 'AC' || key === 'OPTN') {
        this.activate();
      } else if (key === 'UP') {
        this.selectedRowIndex = (this.selectedRowIndex - 1 + this.tableRows.length) % this.tableRows.length;
        this.highlightActiveRow();
      } else if (key === 'DOWN') {
        this.selectedRowIndex = (this.selectedRowIndex + 1) % this.tableRows.length;
        this.highlightActiveRow();
      }
      return;
    }

    if (this.stepState === 'START' || this.stepState === 'END' || this.stepState === 'STEP') {
      this.handleRangeEntryKey(key);
      return;
    }

    // Default key entries inside f(x) editor
    switch (key) {
      case '0': case '1': case '2': case '3': case '4':
      case '5': case '6': case '7': case '8': case '9':
        this.calc.tree.insert(key);
        break;
      case 'DECIMAL': this.calc.tree.insert('.'); break;
      case 'ADD': this.calc.tree.insert('+'); break;
      case 'SUB': this.calc.tree.insert('-'); break;
      case 'MUL': this.calc.tree.insert('*'); break;
      case 'DIV': this.calc.tree.insert('/'); break;
      case 'LPAREN': this.calc.tree.insert('('); break;
      case 'RPAREN': this.calc.tree.insert(')'); break;
      
      case 'VARIABLE_X':
        this.calc.tree.insert('X');
        break;
      case 'FRACTION': this.calc.tree.insertFraction(); break;
      case 'SQRT': this.calc.tree.insertSqrt(); break;
      case 'POWER': this.calc.tree.insertPower(); break;
      
      case 'DEL':
        // Don't delete 'f(x)='
        if (this.calc.tree.activeIndex > 1) {
          this.calc.tree.delete();
        }
        break;
      case 'LEFT':
        if (this.calc.tree.activeIndex > 1) this.calc.tree.moveLeft();
        break;
      case 'RIGHT': this.calc.tree.moveRight(); break;
      
      case 'EQUAL':
        this.saveFunction();
        break;
    }
    
    this.calc.updateDisplay();
  }

  saveFunction() {
    const expr = this.calc.tree.toExpressionString();
    // Strip f(x)= from start
    this.functionExpr = expr.substring(5); // skips 'f(x)='
    
    // Progress to range settings
    this.stepState = 'START';
    this.promptRangeValue();
  }

  promptRangeValue() {
    const inputEl = document.getElementById('math-input');
    const outputEl = document.getElementById('math-output');
    
    if (inputEl && outputEl) {
      if (this.stepState === 'START') {
        inputEl.innerHTML = 'Table Range: Start';
        outputEl.textContent = this.startVal.toString();
      } else if (this.stepState === 'END') {
        inputEl.innerHTML = 'Table Range: End';
        outputEl.textContent = this.endVal.toString();
      } else if (this.stepState === 'STEP') {
        inputEl.innerHTML = 'Table Range: Step';
        outputEl.textContent = this.stepVal.toString();
      }
    }
  }

  handleRangeEntryKey(key) {
    let activeVal = 0;
    if (this.stepState === 'START') activeVal = this.startVal;
    else if (this.stepState === 'END') activeVal = this.endVal;
    else if (this.stepState === 'STEP') activeVal = this.stepVal;
    
    const outputEl = document.getElementById('math-output');
    
    if (key === 'EQUAL') {
      // Confirm value and step forwards
      if (this.stepState === 'START') {
        this.stepState = 'END';
        this.promptRangeValue();
      } else if (this.stepState === 'END') {
        this.stepState = 'STEP';
        this.promptRangeValue();
      } else if (this.stepState === 'STEP') {
        this.generateTable();
      }
    } else if (key === 'AC') {
      this.activate();
    } else {
      // Allow entering digits to range prompts
      const valStr = outputEl.textContent;
      const num = parseInt(key);
      if (!isNaN(num)) {
        let newVal = valStr === '0' ? num.toString() : valStr + num;
        if (this.stepState === 'START') this.startVal = parseFloat(newVal);
        else if (this.stepState === 'END') this.endVal = parseFloat(newVal);
        else if (this.stepState === 'STEP') this.stepVal = parseFloat(newVal);
        
        outputEl.textContent = newVal;
      } else if (key === 'DECIMAL') {
        let newVal = valStr.includes('.') ? valStr : valStr + '.';
        if (this.stepState === 'START') this.startVal = parseFloat(newVal);
        else if (this.stepState === 'END') this.endVal = parseFloat(newVal);
        else if (this.stepState === 'STEP') this.stepVal = parseFloat(newVal);
        
        outputEl.textContent = newVal;
      }
    }
  }

  generateTable() {
    this.tableRows = [];
    this.selectedRowIndex = 0;
    
    try {
      const expr = this.functionExpr;
      
      let stepsCount = (this.endVal - this.startVal) / this.stepVal;
      if (stepsCount > 100) {
        throw new Error("Range too large!");
      }
      
      const evaluator = (xVal) => {
        let subst = expr.replace(/X/g, `(${xVal})`);
        
        // Functions translations using negative lookbehinds
        subst = subst.replace(/(?<![a-zA-Z.])sin\(/g, 'Math.sin(');
        subst = subst.replace(/(?<![a-zA-Z.])cos\(/g, 'Math.cos(');
        subst = subst.replace(/(?<![a-zA-Z.])tan\(/g, 'Math.tan(');
        subst = subst.replace(/(?<![a-zA-Z.])sqrt\(/g, 'Math.sqrt(');
        subst = subst.replace(/(?<![a-zA-Z.])ln\(/g, 'Math.log(');
        subst = subst.replace(/(?<![a-zA-Z.])log\(/g, 'Math.log10(');
        subst = subst.replace(/\^\(/g, '**(');
        
        // Evaluate
        const res = new Function(`return (${subst});`)();
        if (typeof res !== 'number' || isNaN(res)) return 'Error';
        return res.toFixed(4).replace(/\.?0+$/, '');
      };
      
      for (let x = this.startVal; x <= this.endVal; x += this.stepVal) {
        const fx = evaluator(x);
        this.tableRows.push({ x, fx });
      }
      
      this.stepState = 'RESULTS';
      this.renderTableResults();
      
    } catch (e) {
      const outputEl = document.getElementById('math-output');
      if (outputEl) outputEl.textContent = "Range / Syntax ERROR";
      setTimeout(() => this.activate(), 1500);
    }
  }

  renderTableResults() {
    this.calc.setScreenView('screen-table');
    const container = document.getElementById('table-results');
    
    if (container) {
      container.innerHTML = '';
      
      const table = document.createElement('table');
      table.className = 'math-table';
      
      const head = document.createElement('tr');
      head.innerHTML = '<th>No.</th><th>x</th><th>f(x)</th>';
      table.appendChild(head);
      
      this.tableRows.forEach((row, idx) => {
        const tr = document.createElement('tr');
        tr.dataset.index = idx;
        tr.innerHTML = `
          <td>${idx + 1}</td>
          <td>${row.x.toFixed(2).replace(/\.?0+$/, '')}</td>
          <td><strong>${row.fx}</strong></td>
        `;
        table.appendChild(tr);
      });
      
      container.appendChild(table);
      
      const updown = document.getElementById('indicator-updown');
      if (updown) updown.classList.add('active');

      this.highlightActiveRow();
    }
  }

  highlightActiveRow() {
    const container = document.getElementById('table-results');
    if (!container) return;
    const rows = container.querySelectorAll('tr');
    rows.forEach((row, idx) => {
      if (idx === 0) return;
      if (idx - 1 === this.selectedRowIndex) {
        row.classList.add('selected');
        row.scrollIntoView({ block: 'nearest' });
      } else {
        row.classList.remove('selected');
      }
    });
  }

  updateOutputDisplay() {
    // Handled custom inside steps
  }
}
