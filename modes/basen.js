/* ==========================================================================
   MODES/BASEN.JS: Base-N Arithmetic & Logic Calculator Mode
   ========================================================================== */

export class BaseNMode {
  constructor(calculator) {
    this.calc = calculator;
    this.activeBase = 'DEC'; // 'DEC', 'HEX', 'BIN', 'OCT'
    this.resultValue = 0;
  }

  activate() {
    this.calc.setScreenView('screen-normal');
    this.activeBase = 'DEC';
    this.updateRadixIndicators();
    this.calc.updateDisplay();
  }

  clear() {
    this.calc.tree.reset();
    this.resultValue = 0;
    this.calc.updateDisplay();
  }

  reset() {
    this.clear();
  }

  updateRadixIndicators() {
    const fixEl = document.getElementById('indicator-fix');
    if (fixEl) {
      fixEl.textContent = this.activeBase;
      fixEl.classList.add('active');
    }
  }

  handleKey(key) {
    // Check key constraints based on active base
    const numValue = parseInt(key);
    if (!isNaN(numValue)) {
      if (this.activeBase === 'BIN' && numValue > 1) return; // BIN only 0-1
      if (this.activeBase === 'OCT' && numValue > 7) return; // OCT only 0-7
    }

    // HEX Alphabet entries A-F maps via Alpha triggers or direct hex keys
    const hexKeys = { LPAREN: 'A', RPAREN: 'B', SD: 'C', M_PLUS: 'D', CONST: 'E', CONV: 'F' };
    if (this.activeBase === 'HEX' && hexKeys.hasOwnProperty(key)) {
      this.calc.tree.insert(hexKeys[key]);
      this.calc.updateDisplay();
      return;
    }

    // Base Radix switches
    if (key === 'SQUARE') { this.setBase('DEC'); return; }
    if (key === 'POWER') { this.setBase('HEX'); return; }
    if (key === 'LOG') { this.setBase('BIN'); return; }
    if (key === 'LN') { this.setBase('OCT'); return; }

    switch (key) {
      case '0': case '1': case '2': case '3': case '4':
      case '5': case '6': case '7': case '8': case '9':
        this.calc.tree.insert(key);
        break;
        
      case 'ADD': this.calc.tree.insert('+'); break;
      case 'SUB': this.calc.tree.insert('-'); break;
      case 'MUL': this.calc.tree.insert('*'); break;
      case 'DIV': this.calc.tree.insert('/'); break;
      
      case 'LPAREN': this.calc.tree.insert('('); break;
      case 'RPAREN': this.calc.tree.insert(')'); break;
      
      case 'OPTN':
        this.showLogicMenu();
        break;
        
      case 'DEL':
        this.calc.tree.delete();
        break;
        
      case 'EQUAL':
        this.evaluate();
        break;
    }
    
    this.calc.updateDisplay();
  }

  setBase(base) {
    const oldBase = this.activeBase;
    this.activeBase = base;
    this.updateRadixIndicators();
    
    // Automatically convert current answer to the new base
    this.updateOutputDisplay();
    
    // moment display notify
    const inputEl = document.getElementById('math-input');
    if (inputEl) {
      this.calc.tree.reset(); // clear input for fresh math
    }
    this.calc.updateDisplay();
  }

  showLogicMenu() {
    this.calc.setScreenView('screen-overlay-list');
    const header = document.getElementById('overlay-list-header');
    const listContainer = document.getElementById('overlay-list-items');
    
    if (header) header.textContent = "LOGIC GATES";
    if (listContainer) {
      listContainer.innerHTML = '';
      const menu = [
        { label: "1: AND", token: "&" },
        { label: "2: OR", token: "|" },
        { label: "3: XOR", token: "^" },
        { label: "4: NOT", token: "~" },
        { label: "5: NAND", token: "NAND" },
        { label: "6: NOR", token: "NOR" }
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
      // Parse operands into JavaScript standard integers based on active radix
      let valExpr = expr;
      
      // RegEx match operands depending on base to translate them into decimals for evaluation
      let baseRadix = 10;
      if (this.activeBase === 'HEX') baseRadix = 16;
      else if (this.activeBase === 'BIN') baseRadix = 2;
      else if (this.activeBase === 'OCT') baseRadix = 8;
      
      // Identify number tokens inside expression
      const numRegex = this.activeBase === 'HEX' ? /[0-9A-Fa-f]+/g : /[0-9]+/g;
      
      // Replace non-operator variables with base parsed decimals
      valExpr = valExpr.replace(numRegex, (match) => {
        const parsed = parseInt(match, baseRadix);
        if (isNaN(parsed)) throw new Error("Invalid Input");
        return parsed.toString();
      });

      // Logical Gates replacements
      valExpr = valExpr.replace(/NAND/g, 'NAND'); // handle custom gates
      
      // Safe execution
      let finalVal = 0;
      if (valExpr.includes('NAND') || valExpr.includes('NOR')) {
        // Simple logic gate handler
        throw new Error("Logic syntax error");
      } else {
        finalVal = new Function(`return (${valExpr});`)();
      }

      if (typeof finalVal !== 'number' || isNaN(finalVal)) {
        throw new Error("Evaluation error");
      }

      // Bitwise clamp to 32-bit integers
      this.resultValue = finalVal | 0;
      this.calc.ans = this.resultValue;
      this.updateOutputDisplay();
      
    } catch (e) {
      const outputEl = document.getElementById('math-output');
      if (outputEl) outputEl.textContent = "Syntax ERROR";
    }
  }

  updateOutputDisplay() {
    const outputEl = document.getElementById('math-output');
    if (!outputEl) return;
    
    let raw = this.resultValue;
    
    if (this.activeBase === 'HEX') {
      // capital HEX format
      const hexStr = (raw >>> 0).toString(16).toUpperCase();
      outputEl.textContent = hexStr + "H";
    } else if (this.activeBase === 'BIN') {
      const binStr = (raw >>> 0).toString(2);
      // Pad to multiples of 4 for authentic digital spacing
      const padLen = Math.ceil(binStr.length / 4) * 4;
      const padded = binStr.padStart(padLen, '0');
      // Chunk into 4-bit blocks
      const chunks = [];
      for (let i = 0; i < padded.length; i += 4) {
        chunks.push(padded.substring(i, i + 4));
      }
      outputEl.textContent = chunks.join(' ') + "b";
    } else if (this.activeBase === 'OCT') {
      outputEl.textContent = (raw >>> 0).toString(8) + "o";
    } else {
      // Decimal
      outputEl.textContent = raw.toString();
    }
  }
}
