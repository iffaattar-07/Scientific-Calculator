/* ==========================================================================
   MODES/COMPLEX.JS: Complex Number Calculator Mode
   ========================================================================== */

class Complex {
  constructor(re, im) {
    this.re = re;
    this.im = im;
  }

  add(c) { return new Complex(this.re + c.re, this.im + c.im); }
  sub(c) { return new Complex(this.re - c.re, this.im - c.im); }
  mul(c) {
    return new Complex(
      this.re * c.re - this.im * c.im,
      this.re * c.im + this.im * c.re
    );
  }
  div(c) {
    const denom = c.re * c.re + c.im * c.im;
    if (denom === 0) throw new Error("Division by zero");
    return new Complex(
      (this.re * c.re + this.im * c.im) / denom,
      (this.im * c.re - this.re * c.im) / denom
    );
  }

  conj() { return new Complex(this.re, -this.im); }
  arg() { return Math.atan2(this.im, this.re); } // Radian
  abs() { return Math.hypot(this.re, this.im); }

  toString(format = 'RECT') {
    if (format === 'POLAR') {
      const r = this.abs();
      let theta = this.arg(); // Default Radian
      // Convert theta depending on setting if needed, but standard is radian/degree
      const rStr = r.toFixed(4).replace(/\.?0+$/, '');
      const tStr = (theta * 180 / Math.PI).toFixed(2).replace(/\.?0+$/, '');
      return `${rStr}∠${tStr}°`;
    }
    
    // Rectangular
    if (Math.abs(this.im) < 1e-9) return this.re.toFixed(6).replace(/\.?0+$/, '');
    if (Math.abs(this.re) < 1e-9) return `${this.im.toFixed(6).replace(/\.?0+$/, '')}i`;
    const sign = this.im < 0 ? '-' : '+';
    const absIm = Math.abs(this.im);
    const imStr = absIm === 1 ? 'i' : `${absIm.toFixed(6).replace(/\.?0+$/, '')}i`;
    return `${this.re.toFixed(6).replace(/\.?0+$/, '')}${sign}${imStr}`;
  }
}

export class ComplexMode {
  constructor(calculator) {
    this.calc = calculator;
    this.result = new Complex(0, 0);
    this.displayFormat = 'RECT'; // 'RECT' or 'POLAR'
  }

  activate() {
    this.calc.setScreenView('screen-normal');
    const ind = document.getElementById('indicator-fix');
    if (ind) {
      ind.textContent = "i";
      ind.classList.add('active');
    }
    this.calc.updateDisplay();
  }

  clear() {
    this.calc.tree.reset();
    this.result = new Complex(0, 0);
    this.calc.updateDisplay();
  }

  reset() {
    this.clear();
  }

  handleKey(key) {
    switch (key) {
      case '0': case '1': case '2': case '3': case '4':
      case '5': case '6': case '7': case '8': case '9':
        this.calc.tree.insert(key);
        break;
      case 'DECIMAL':
        if (this.calc.isShiftActive) {
          // i unit
          this.calc.tree.insert('i');
        } else {
          this.calc.tree.insert('.');
        }
        break;
      case 'ADD': this.calc.tree.insert('+'); break;
      case 'SUB': this.calc.tree.insert('-'); break;
      case 'MUL': this.calc.tree.insert('*'); break;
      case 'DIV': this.calc.tree.insert('/'); break;
      case 'LPAREN': this.calc.tree.insert('('); break;
      case 'RPAREN': this.calc.tree.insert(')'); break;
      
      case 'OPTN':
        this.showComplexMenu();
        break;

      case 'SD':
        // Toggle output format rectangular vs polar
        this.displayFormat = this.displayFormat === 'RECT' ? 'POLAR' : 'RECT';
        this.updateOutputDisplay();
        break;
        
      case 'DEL':
        this.calc.tree.delete();
        break;
      case 'LEFT': this.calc.tree.moveLeft(); break;
      case 'RIGHT': this.calc.tree.moveRight(); break;
      
      case 'EQUAL':
        this.evaluate();
        break;
    }
    this.calc.updateDisplay();
  }

  showComplexMenu() {
    // Shows list of complex-specific commands on screen
    this.calc.setScreenView('screen-overlay-list');
    const header = document.getElementById('overlay-list-header');
    const listContainer = document.getElementById('overlay-list-items');
    
    if (header) header.textContent = "COMPLEX ARGUMENTS";
    if (listContainer) {
      listContainer.innerHTML = '';
      const menu = [
        { label: "1: Conjugate", token: "conjg(" },
        { label: "2: Argument", token: "arg(" },
        { label: "3: Real Part", token: "Re(" },
        { label: "4: Imag Part", token: "Im(" }
      ];
      menu.forEach(item => {
        const row = document.createElement('div');
        row.className = 'list-item-row';
        row.innerHTML = `<span>${item.label}</span>`;
        row.onclick = () => {
          this.calc.tree.insert(item.token);
          this.calc.setScreenView('screen-normal');
          this.calc.updateDisplay();
        };
        listContainer.appendChild(row);
      });
    }
  }

  evaluate() {
    const expr = this.calc.tree.toExpressionString();
    try {
      this.result = this.parseComplexExpression(expr);
      this.calc.ans = this.result;
      this.updateOutputDisplay();
    } catch (e) {
      const outputEl = document.getElementById('math-output');
      if (outputEl) outputEl.textContent = "Math ERROR";
    }
  }

  // Pure RPN math parsing for robust, standalone calculation of complex equations
  parseComplexExpression(expr) {
    // Tokenize
    const tokens = [];
    let i = 0;
    while (i < expr.length) {
      const char = expr[i];
      if (/\d/.test(char) || char === '.') {
        let numStr = '';
        while (i < expr.length && (/[\d.]/.test(expr[i]))) {
          numStr += expr[i];
          i++;
        }
        tokens.push({ type: 'NUM', val: parseFloat(numStr) });
      } else if (char === 'i') {
        tokens.push({ type: 'I' });
        i++;
      } else if (['+', '-', '*', '/'].includes(char)) {
        tokens.push({ type: 'OP', val: char });
        i++;
      } else if (char === '(') {
        tokens.push({ type: 'LPAREN' });
        i++;
      } else if (char === ')') {
        tokens.push({ type: 'RPAREN' });
        i++;
      } else if (expr.substring(i).startsWith('conjg(')) {
        tokens.push({ type: 'FUNC', val: 'conjg' });
        tokens.push({ type: 'LPAREN' });
        i += 6;
      } else if (expr.substring(i).startsWith('arg(')) {
        tokens.push({ type: 'FUNC', val: 'arg' });
        tokens.push({ type: 'LPAREN' });
        i += 4;
      } else if (expr.substring(i).startsWith('Re(')) {
        tokens.push({ type: 'FUNC', val: 'Re' });
        tokens.push({ type: 'LPAREN' });
        i += 3;
      } else if (expr.substring(i).startsWith('Im(')) {
        tokens.push({ type: 'FUNC', val: 'Im' });
        tokens.push({ type: 'LPAREN' });
        i += 3;
      } else {
        i++; // skip unsupported characters
      }
    }

    // Process implicit multiplications (e.g., 5i -> 5 * i, (2+i)(3-i) -> (2+i) * (3-i))
    const processedTokens = [];
    for (let idx = 0; idx < tokens.length; idx++) {
      const current = tokens[idx];
      if (idx > 0) {
        const prev = tokens[idx - 1];
        const prevIsOperand = ['NUM', 'I', 'RPAREN'].includes(prev.type);
        const currentIsOperandStart = ['NUM', 'I', 'LPAREN', 'FUNC'].includes(current.type);
        if (prevIsOperand && currentIsOperandStart) {
          processedTokens.push({ type: 'OP', val: '*' });
        }
      }
      processedTokens.push(current);
    }

    // Shunting-yard algorithm to convert infix to postfix RPN
    const outputQueue = [];
    const operatorStack = [];
    const prec = { '+': 1, '-': 1, '*': 2, '/': 2 };
    
    processedTokens.forEach(tok => {
      if (tok.type === 'NUM') {
        outputQueue.push(new Complex(tok.val, 0));
      } else if (tok.type === 'I') {
        outputQueue.push(new Complex(0, 1));
      } else if (tok.type === 'FUNC') {
        operatorStack.push(tok);
      } else if (tok.type === 'OP') {
        // Handle implicit multiplication (e.g. 5i -> 5 * i)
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

    // Evaluate Postfix stack
    const evalStack = [];
    outputQueue.forEach(item => {
      if (item instanceof Complex) {
        // If two consecutive complexes occur without operators (e.g. 5 i -> 5 * i)
        // we implicitly multiply them if we want to support that, or standard parser checks.
        // Let's implement implicit multiplication support:
        evalStack.push(item);
      } else if (item.type === 'OP') {
        if (evalStack.length < 2) throw new Error("Invalid Syntax");
        const b = evalStack.pop();
        const a = evalStack.pop();
        if (item.val === '+') evalStack.push(a.add(b));
        else if (item.val === '-') evalStack.push(a.sub(b));
        else if (item.val === '*') evalStack.push(a.mul(b));
        else if (item.val === '/') evalStack.push(a.div(b));
      } else if (item.type === 'FUNC') {
        if (evalStack.length < 1) throw new Error("Invalid Syntax");
        const a = evalStack.pop();
        if (item.val === 'conjg') evalStack.push(a.conj());
        else if (item.val === 'arg') evalStack.push(new Complex(a.arg(), 0));
        else if (item.val === 'Re') evalStack.push(new Complex(a.re, 0));
        else if (item.val === 'Im') evalStack.push(new Complex(a.im, 0));
      }
    });

    if (evalStack.length !== 1) throw new Error("Parsing error");
    return evalStack[0];
  }

  updateOutputDisplay() {
    const outputEl = document.getElementById('math-output');
    if (outputEl) {
      outputEl.textContent = this.result.toString(this.displayFormat);
    }
  }
}
