/* ==========================================================================
   MODES/EQUATION.JS: Simultaneous Linear Systems & Polynomial Solver
   ========================================================================== */

// Self-contained complex number math helper for numerical solver
class EquationComplex {
  constructor(re, im = 0) {
    this.re = re;
    this.im = im;
  }

  add(c) { return new EquationComplex(this.re + c.re, this.im + c.im); }
  sub(c) { return new EquationComplex(this.re - c.re, this.im - c.im); }
  mul(c) {
    return new EquationComplex(
      this.re * c.re - this.im * c.im,
      this.re * c.im + this.im * c.re
    );
  }
  div(c) {
    const denom = c.re * c.re + c.im * c.im;
    if (denom === 0) return new EquationComplex(0, 0);
    return new EquationComplex(
      (this.re * c.re + this.im * c.im) / denom,
      (this.im * c.re - this.re * c.im) / denom
    );
  }
}

export class EquationMode {
  constructor(calculator) {
    this.calc = calculator;
    
    this.equationType = null; // 'SIMUL' or 'POLY'
    this.dimension = 2; // variables count (2-4) or polynomial degree (2-4)
    this.coefficients = []; // coefficients grid inputs
    this.selectedCellIndex = 0;
    
    this.solutions = null;
    this.solutionIndex = 0;
  }

  activate() {
    this.showTypeSelection();
  }

  clear() {
    this.calc.tree.reset();
    this.solutions = null;
    this.calc.setScreenView('screen-normal');
    this.calc.updateDisplay();
  }

  reset() {
    this.clear();
  }

  showTypeSelection() {
    this.calc.setScreenView('screen-equation');
    const header = document.getElementById('equation-header');
    const container = document.getElementById('equation-ui');
    
    if (header) header.textContent = "SELECT EQUATION TYPE";
    if (container) {
      container.innerHTML = `
        <div class="equation-option-row selected" data-type="SIMUL">1: Simul Equation</div>
        <div class="equation-option-row" data-type="POLY">2: Polynomial</div>
      `;
      
      const rows = container.querySelectorAll('.equation-option-row');
      rows.forEach(row => {
        row.onclick = () => {
          this.equationType = row.dataset.type;
          this.showDimensionSelection();
        };
      });
    }
  }

  showDimensionSelection() {
    const header = document.getElementById('equation-header');
    const container = document.getElementById('equation-ui');
    
    if (header) {
      header.textContent = this.equationType === 'SIMUL' 
        ? "SELECT VARIABLES COUNT" 
        : "SELECT POLY DEGREE";
    }
    
    if (container) {
      container.innerHTML = `
        <div class="equation-option-row selected" data-dim="2">1: Degree / Var 2</div>
        <div class="equation-option-row" data-dim="3">2: Degree / Var 3</div>
        <div class="equation-option-row" data-dim="4">3: Degree / Var 4</div>
      `;
      
      const rows = container.querySelectorAll('.equation-option-row');
      rows.forEach(row => {
        row.onclick = () => {
          this.dimension = parseInt(row.dataset.dim);
          this.startCoefficientEntry();
        };
      });
    }
  }

  startCoefficientEntry() {
    let count = 0;
    if (this.equationType === 'SIMUL') {
      count = this.dimension * (this.dimension + 1);
    } else {
      count = this.dimension + 1;
    }
    
    this.selectedCellIndex = 0;
    this.coefficients = Array(count).fill(0);
    this.renderCoefficientEditor();
  }

  renderCoefficientEditor() {
    this.calc.setScreenView('screen-matrix');
    const header = document.getElementById('matrix-header');
    const container = document.getElementById('matrix-ui');
    
    if (header) {
      header.textContent = this.equationType === 'SIMUL'
        ? `Coefficients (${this.dimension} variables)`
        : `Coefficients (ax^${this.dimension} + ... = 0)`;
    }
    
    if (container) {
      container.innerHTML = '';
      
      const grid = document.createElement('div');
      grid.className = 'matrix-grid-input';
      
      let cols = this.equationType === 'SIMUL' ? this.dimension + 1 : this.dimension + 1;
      grid.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
      
      for (let i = 0; i < this.coefficients.length; i++) {
        const input = document.createElement('input');
        input.type = 'text';
        input.value = this.coefficients[i];
        input.dataset.index = i;
        if (i === this.selectedCellIndex) {
          input.classList.add('selected');
        }
        input.onfocus = () => {
          this.selectedCellIndex = i;
          this.highlightActiveCell();
        };
        input.onchange = (e) => {
          this.coefficients[i] = parseFloat(e.target.value) || 0;
        };
        grid.appendChild(input);
      }
      
      container.appendChild(grid);
      
      const buttonRow = document.createElement('div');
      buttonRow.style.display = 'flex';
      buttonRow.style.justifyContent = 'space-between';
      buttonRow.style.marginTop = '6px';
      
      const solveBtn = document.createElement('button');
      solveBtn.className = 'menu-item active';
      solveBtn.style.height = '24px';
      solveBtn.style.padding = '0 8px';
      solveBtn.textContent = 'Solve [=]';
      solveBtn.onclick = () => this.solve();
      
      buttonRow.appendChild(solveBtn);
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

  handleKey(key) {
    const activeView = this.calc.getActiveViewElement();

    if (activeView === 'screen-matrix') {
      this.handleCoefficientDefineKey(key);
      return;
    }

    if (activeView === 'screen-normal' && this.solutions) {
      if (key === 'DOWN') {
        this.solutionIndex = (this.solutionIndex + 1) % this.solutions.length;
        this.updateOutputDisplay();
      } else if (key === 'UP') {
        this.solutionIndex = (this.solutionIndex - 1 + this.solutions.length) % this.solutions.length;
        this.updateOutputDisplay();
      } else if (key === 'AC' || key === 'OPTN') {
        this.showTypeSelection();
      }
    }
  }

  handleCoefficientDefineKey(key) {
    const total = this.coefficients.length;
    let cols = this.equationType === 'SIMUL' ? this.dimension + 1 : this.dimension + 1;

    if (key === 'DEL') {
      let valStr = this.coefficients[this.selectedCellIndex].toString();
      if (valStr.length > 1) {
        valStr = valStr.slice(0, -1);
        if (valStr === '-') valStr = '0';
      } else {
        valStr = '0';
      }
      this.coefficients[this.selectedCellIndex] = parseFloat(valStr) || 0;
      this.syncActiveCellValue(valStr);
      return;
    }
    
    if (key === 'AC') {
      this.showTypeSelection();
      return;
    }

    if (key === 'EQUAL') {
      if (this.selectedCellIndex === total - 1) {
        this.solve();
      } else {
        this.selectedCellIndex = (this.selectedCellIndex + 1) % total;
        this.highlightActiveCell();
      }
      return;
    }

    // Directional cell navigations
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

    // Numbers keypad entries
    let isDigit = /^\d$/.test(key);
    let isDecimal = key === 'DECIMAL' || key === '.';
    let isNegative = key === 'NEG' || key === '-';

    if (isDigit || isDecimal || isNegative) {
      let valStr = this.coefficients[this.selectedCellIndex].toString();
      
      if (valStr === '0' && isDigit) {
        valStr = key === '0' ? '0' : key;
      } else if (isDecimal) {
        valStr = valStr.includes('.') ? valStr : valStr + '.';
      } else if (isNegative) {
        valStr = valStr.startsWith('-') ? valStr.substring(1) : '-' + valStr;
      } else {
        valStr = valStr + (isDigit ? key : '');
      }

      this.coefficients[this.selectedCellIndex] = parseFloat(valStr) || 0;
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

  solve() {
    try {
      if (this.equationType === 'SIMUL') {
        this.solutions = this.solveSimultaneous();
      } else {
        this.solutions = this.solvePolynomial();
      }
      
      this.solutionIndex = 0;
      this.calc.setScreenView('screen-normal');
      
      const inputEl = document.getElementById('math-input');
      if (inputEl) {
        inputEl.innerHTML = this.equationType === 'SIMUL'
          ? `Simul Solves (${this.dimension} vars)`
          : `Poly Roots (deg ${this.dimension})`;
      }
      
      this.updateOutputDisplay();
      
    } catch (e) {
      const outputEl = document.getElementById('math-output');
      if (outputEl) outputEl.textContent = e.message || "Solver Error";
    }
  }

  // Gaussian elimination linear system solver
  solveSimultaneous() {
    const n = this.dimension;
    const mat = [];
    
    for (let r = 0; r < n; r++) {
      const row = [];
      for (let c = 0; c <= n; c++) {
        row.push(this.coefficients[r * (n + 1) + c]);
      }
      mat.push(row);
    }
    
    for (let i = 0; i < n; i++) {
      let maxEl = Math.abs(mat[i][i]);
      let maxRow = i;
      for (let k = i + 1; k < n; k++) {
        if (Math.abs(mat[k][i]) > maxEl) {
          maxEl = Math.abs(mat[k][i]);
          maxRow = k;
        }
      }
      
      const temp = mat[maxRow];
      mat[maxRow] = mat[i];
      mat[i] = temp;
      
      if (Math.abs(mat[i][i]) < 1e-12) {
        throw new Error("No Unique Sol");
      }
      
      for (let k = i + 1; k < n; k++) {
        const c = -mat[k][i] / mat[i][i];
        for (let j = i; j <= n; j++) {
          if (i === j) {
            mat[k][j] = 0;
          } else {
            mat[k][j] += c * mat[i][j];
          }
        }
      }
    }
    
    const x = Array(n).fill(0);
    for (let i = n - 1; i >= 0; i--) {
      x[i] = mat[i][n] / mat[i][i];
      for (let k = i - 1; k >= 0; k--) {
        mat[k][n] -= mat[k][i] * x[i];
      }
    }
    
    const vars = ['x', 'y', 'z', 'w'];
    return x.map((val, idx) => ({
      name: vars[idx],
      value: val.toFixed(6).replace(/\.?0+$/, '')
    }));
  }

  // Numerical solver for polynomials of degree 2, 3, and 4 (Durand-Kerner Method)
  solvePolynomial() {
    const n = this.dimension;
    const aLead = this.coefficients[0];
    if (aLead === 0) throw new Error("Leading coeff = 0");

    // Make monic polynomial: x^n + c_{n-1} x^{n-1} + ... + c_0 = 0
    const coeffs = [];
    for (let i = 1; i <= n; i++) {
      coeffs.push(this.coefficients[i] / aLead);
    }
    coeffs.reverse(); // coeffs[0] is c_0, coeffs[n-1] is c_{n-1}

    // Evaluate polynomial function P(z) where z is Complex
    const polyEval = (z) => {
      let sum = new EquationComplex(1, 0); // z^n leading
      for (let power = 1; power <= n; power++) {
        sum = sum.mul(z);
      }
      
      for (let k = 0; k < n; k++) {
        const cVal = coeffs[k];
        let term = new EquationComplex(cVal, 0);
        for (let power = 1; power <= k; power++) {
          term = term.mul(z);
        }
        sum = sum.add(term);
      }
      return sum;
    };

    // Durand-Kerner complex initial values
    const roots = [];
    for (let k = 0; k < n; k++) {
      // (0.4 + 0.9i)^k
      let guess = new EquationComplex(1, 0);
      const factor = new EquationComplex(0.4, 0.9);
      for (let p = 0; p < k; p++) {
        guess = guess.mul(factor);
      }
      // Add slight offset to break symmetry
      roots.push(guess.add(new EquationComplex(0.1 * k, 0.05 * k)));
    }

    // Iterate
    for (let iter = 0; iter < 150; iter++) {
      let maxCorrection = 0;
      for (let i = 0; i < n; i++) {
        const pVal = polyEval(roots[i]);
        
        let denom = new EquationComplex(1, 0);
        for (let j = 0; j < n; j++) {
          if (i !== j) {
            denom = denom.mul(roots[i].sub(roots[j]));
          }
        }
        
        const correction = pVal.div(denom);
        roots[i] = roots[i].sub(correction);
        
        const corrMag = Math.hypot(correction.re, correction.im);
        if (corrMag > maxCorrection) maxCorrection = corrMag;
      }
      
      if (maxCorrection < 1e-12) break;
    }

    // Format output
    return roots.map((root, idx) => {
      let valStr = '';
      const roundedRe = Math.round(root.re * 1e6) / 1e6;
      const roundedIm = Math.round(root.im * 1e6) / 1e6;
      
      if (Math.abs(roundedIm) < 1e-5) {
        valStr = roundedRe.toString();
      } else {
        const sign = roundedIm < 0 ? '-' : '+';
        const absIm = Math.abs(roundedIm);
        const imStr = absIm === 1 ? 'i' : `${absIm}i`;
        valStr = `${roundedRe}${sign}${imStr}`;
      }
      
      return {
        name: `x${idx + 1}`,
        value: valStr
      };
    });
  }

  updateOutputDisplay() {
    const outputEl = document.getElementById('math-output');
    if (!outputEl) return;
    
    if (this.solutions && this.solutions.length > 0) {
      const active = this.solutions[this.solutionIndex];
      outputEl.innerHTML = `
        <div style="display:flex; justify-content:space-between; font-size:11px; align-items:center; width:100%;">
          <span style="font-weight:700; color:var(--color-pink);">${active.name} =</span>
          <strong>${active.value}</strong>
        </div>
        <div style="font-size:7px; color:rgba(0,0,0,0.5); text-align:right;">
          [▲▼] Root ${this.solutionIndex + 1} of ${this.solutions.length}
        </div>
      `;
      
      const updown = document.getElementById('indicator-updown');
      if (updown) updown.classList.add('active');
    }
  }
}
