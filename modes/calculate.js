/* ==========================================================================
   MODES/CALCULATE.JS: Standard and Scientific Math Evaluator
   ========================================================================== */

export class CalculateMode {
  constructor(calculator) {
    this.calc = calculator;
    this.currentOutputFormat = 'FRACTION'; // 'FRACTION' or 'DECIMAL'
    this.lastExactOutput = null;
    this.lastDecimalOutput = 0;
    
    // Constant presets (Authentic Casio constants)
    this.constants = [
      { name: "c (speed of light)", value: 299792458, symbol: "c" },
      { name: "g (gravity acc.)", value: 9.80665, symbol: "g" },
      { name: "h (Planck const)", value: 6.62607015e-34, symbol: "h" },
      { name: "G (gravitational)", value: 6.6743e-11, symbol: "G" },
      { name: "e (electron charge)", value: 1.602176634e-19, symbol: "e_c" },
      { name: "m_e (electron mass)", value: 9.1093837e-31, symbol: "m_e" },
      { name: "m_p (proton mass)", value: 1.6726219e-27, symbol: "m_p" },
      { name: "N_A (Avogadro)", value: 6.02214076e23, symbol: "N_A" },
      { name: "R (gas constant)", value: 8.314462618, symbol: "R" },
      { name: "k (Boltzmann)", value: 1.380649e-23, symbol: "k" }
    ];

    // Metric conversions (Authentic presets)
    this.conversions = [
      { name: "in 🡢 cm", factor: 2.54, symbol: "in🡢cm" },
      { name: "cm 🡢 in", factor: 1 / 2.54, symbol: "cm🡢in" },
      { name: "ft 🡢 m", factor: 0.3048, symbol: "ft🡢m" },
      { name: "m 🡢 ft", factor: 1 / 0.3048, symbol: "m🡢ft" },
      { name: "yd 🡢 m", factor: 0.9144, symbol: "yd🡢m" },
      { name: "mile 🡢 km", factor: 1.609344, symbol: "mi🡢km" },
      { name: "km 🡢 mile", factor: 1 / 1.609344, symbol: "km🡢mi" },
      { name: "gal(US) 🡢 L", factor: 3.785411784, symbol: "gal🡢L" },
      { name: "L 🡢 gal(US)", factor: 1 / 3.785411784, symbol: "L🡢gal" },
      { name: "kg 🡢 lb", factor: 2.20462262, symbol: "kg🡢lb" },
      { name: "lb 🡢 kg", factor: 1 / 2.20462262, symbol: "lb🡢kg" }
    ];
  }

  activate() {
    this.calc.setScreenView('screen-normal');
    this.currentOutputFormat = 'FRACTION';
    this.calc.updateDisplay();
  }

  clear() {
    this.calc.tree.reset();
    this.lastExactOutput = null;
    this.lastDecimalOutput = 0;
    this.calc.updateDisplay();
  }

  reset() {
    this.clear();
  }

  handleKey(key) {
    // STO Mode active waiting for target variable
    if (this.calc.isStoActive) {
      const stoKeys = { LPAREN: 'A', RPAREN: 'B', SD: 'C', M_PLUS: 'M', CONST: 'D', CONV: 'E', '7': 'F', VARIABLE_X: 'X' };
      if (stoKeys.hasOwnProperty(key)) {
        const target = stoKeys[key];
        this.calc.handleVariableStore(this.lastDecimalOutput)(target);
        this.calc.updateDisplay();
      }
      return;
    }

    // Shift shortcuts for lists
    if (this.calc.isShiftActive && key === 'CONST') {
      this.showConstantsOverlay();
      return;
    }
    if (this.calc.isShiftActive && key === 'CONV') {
      this.showConversionsOverlay();
      return;
    }

    switch (key) {
      case '0': case '1': case '2': case '3': case '4':
      case '5': case '6': case '7': case '8': case '9':
        // Alpha key registers variables as text inputs
        if (this.calc.isAlphaActive) {
          if (key === '7') this.calc.tree.insert('F');
        } else {
          this.calc.tree.insert(key);
        }
        break;
      case 'DECIMAL':
        this.calc.tree.insert('.');
        break;
      case 'ADD': this.calc.tree.insert('+'); break;
      case 'SUB': this.calc.tree.insert('-'); break;
      case 'MUL': this.calc.tree.insert('*'); break;
      case 'DIV': this.calc.tree.insert('/'); break;
      
      case 'LPAREN':
        if (this.calc.isAlphaActive) this.calc.tree.insert('A');
        else this.calc.tree.insert('(');
        break;
      case 'RPAREN':
        if (this.calc.isAlphaActive) this.calc.tree.insert('B');
        else this.calc.tree.insert(')');
        break;
      
      case 'VARIABLE_X':
        this.calc.tree.insert('X');
        break;
        
      case 'EXP':
        if (this.calc.isShiftActive) this.calc.tree.insert('π');
        else if (this.calc.isAlphaActive) this.calc.tree.insert('e');
        else this.calc.tree.insert('*10^(');
        break;
        
      case 'ANS':
        this.calc.tree.insert('Ans');
        break;
        
      case 'FRACTION':
        this.calc.tree.insertFraction();
        break;
      case 'SQRT':
        this.calc.tree.insertSqrt();
        break;
      case 'POWER':
        this.calc.tree.insertPower();
        break;
      case 'LOGB':
        this.calc.tree.insertLogBase();
        break;
      
      case 'SQUARE':
        this.calc.tree.insert('^(');
        this.calc.tree.insert('2');
        this.calc.tree.insert(')');
        break;
      
      case 'INVERSE':
        this.calc.tree.insert('^(');
        this.calc.tree.insert('-');
        this.calc.tree.insert('1');
        this.calc.tree.insert(')');
        break;

      case 'SIN':
        if (this.calc.isShiftActive) this.calc.tree.insert('asin(');
        else this.calc.tree.insert('sin(');
        break;
      case 'COS':
        if (this.calc.isShiftActive) this.calc.tree.insert('acos(');
        else if (this.calc.isAlphaActive) this.calc.tree.insert('C');
        else this.calc.tree.insert('cos(');
        break;
      case 'TAN':
        if (this.calc.isShiftActive) this.calc.tree.insert('atan(');
        else this.calc.tree.insert('tan(');
        break;
        
      case 'LN':
        this.calc.tree.insert('ln(');
        break;
      case 'LOG':
        this.calc.tree.insert('log(');
        break;
        
      case 'NEG':
        this.calc.tree.insert('-');
        break;

      case 'M_PLUS':
        if (this.calc.isAlphaActive) this.calc.tree.insert('M');
        else {
          // Perform M+ (adds current answer to M register)
          this.calc.variables.M += this.lastDecimalOutput;
          this.calc.updateDisplay();
        }
        break;

      case 'SD':
        if (this.calc.isAlphaActive) this.calc.tree.insert('C');
        else this.toggleFormat();
        break;
        
      case 'DEL':
        this.calc.tree.delete();
        break;
        
      case 'UP': this.calc.tree.moveUp(); break;
      case 'DOWN': this.calc.tree.moveDown(); break;
      case 'LEFT': this.calc.tree.moveLeft(); break;
      case 'RIGHT': this.calc.tree.moveRight(); break;
      
      case 'EQUAL':
        this.evaluate();
        break;
    }
    
    this.calc.updateDisplay();
  }

  // Toggle S<=>D formats
  toggleFormat() {
    this.currentOutputFormat = (this.currentOutputFormat === 'FRACTION') ? 'DECIMAL' : 'FRACTION';
    this.updateOutputDisplay();
  }

  showConstantsOverlay() {
    this.calc.setScreenView('screen-overlay-list');
    const header = document.getElementById('overlay-list-header');
    const listContainer = document.getElementById('overlay-list-items');
    
    if (header) header.textContent = "SCIENTIFIC CONSTANTS";
    if (listContainer) {
      listContainer.innerHTML = '';
      this.constants.forEach((c, idx) => {
        const item = document.createElement('div');
        item.className = 'list-item-row';
        item.innerHTML = `<span>${idx + 1}: ${c.name}</span><strong>${c.value.toExponential(4)}</strong>`;
        item.onclick = () => {
          this.calc.tree.insert(c.value.toString());
          this.calc.setScreenView('screen-normal');
          this.calc.updateDisplay();
        };
        listContainer.appendChild(item);
      });
    }
  }

  showConversionsOverlay() {
    this.calc.setScreenView('screen-overlay-list');
    const header = document.getElementById('overlay-list-header');
    const listContainer = document.getElementById('overlay-list-items');
    
    if (header) header.textContent = "UNIT CONVERSIONS";
    if (listContainer) {
      listContainer.innerHTML = '';
      this.conversions.forEach((c, idx) => {
        const item = document.createElement('div');
        item.className = 'list-item-row';
        item.innerHTML = `<span>${idx + 1}: ${c.name}</span><strong>× ${c.factor.toFixed(4)}</strong>`;
        item.onclick = () => {
          this.calc.tree.insert(`*(${c.factor})`);
          this.calc.setScreenView('screen-normal');
          this.calc.updateDisplay();
        };
        listContainer.appendChild(item);
      });
    }
  }

  evaluate() {
    if (this.calc.tree.isEmpty()) return;
    
    const expr = this.calc.tree.toExpressionString();
    
    try {
      // Helper angle conversion functions
      const degToRad = (val) => {
        if (this.calc.angleUnit === 'DEG') return val * Math.PI / 180;
        if (this.calc.angleUnit === 'GRAD') return val * Math.PI / 200;
        return val;
      };
      
      const radToDeg = (val) => {
        if (this.calc.angleUnit === 'DEG') return val * 180 / Math.PI;
        if (this.calc.angleUnit === 'GRAD') return val * 200 / Math.PI;
        return val;
      };

      // Substitute variables in formula
      let parsedExpr = expr;
      
      // Constants substitutions
      parsedExpr = parsedExpr.replace(/π/g, `(${Math.PI})`);
      parsedExpr = parsedExpr.replace(/\be\b/g, `(${Math.E})`);
      parsedExpr = parsedExpr.replace(/Ans/g, `(${this.calc.ans})`);
      
      // Variables A-F, M, X, Y
      Object.keys(this.calc.variables).forEach(vKey => {
        const regex = new RegExp(`\\b${vKey}\\b`, 'g');
        parsedExpr = parsedExpr.replace(regex, `(${this.calc.variables[vKey]})`);
      });

      // Parse functions
      parsedExpr = parsedExpr.replace(/(?<![a-zA-Z.])sin\(/g, 'Math.sin(degToRad(');
      parsedExpr = parsedExpr.replace(/(?<![a-zA-Z.])cos\(/g, 'Math.cos(degToRad(');
      parsedExpr = parsedExpr.replace(/(?<![a-zA-Z.])tan\(/g, 'Math.tan(degToRad(');
      parsedExpr = parsedExpr.replace(/(?<![a-zA-Z.])asin\(/g, 'radToDeg(Math.asin(');
      parsedExpr = parsedExpr.replace(/(?<![a-zA-Z.])acos\(/g, 'radToDeg(Math.acos(');
      parsedExpr = parsedExpr.replace(/(?<![a-zA-Z.])atan\(/g, 'radToDeg(Math.atan(');
      
      parsedExpr = parsedExpr.replace(/sqrt\(/g, 'Math.sqrt(');
      parsedExpr = parsedExpr.replace(/ln\(/g, 'Math.log(');
      parsedExpr = parsedExpr.replace(/log\(/g, 'Math.log10(');
      parsedExpr = parsedExpr.replace(/logbase\(([^,]+),([^)]+)\)/g, '(Math.log($2)/Math.log($1))');
      
      // Powers replacement: ^(expr) -> **(expr)
      parsedExpr = parsedExpr.replace(/\^\(/g, '**(');
      
      // Auto-balancing brackets matching open/close
      const openCount = (parsedExpr.match(/\(/g) || []).length;
      const closeCount = (parsedExpr.match(/\)/g) || []).length;
      if (openCount > closeCount) {
        parsedExpr += ')'.repeat(openCount - closeCount);
      }

      // Safe evaluation using isolated function rather than direct eval
      const result = new Function('degToRad', 'radToDeg', `return (${parsedExpr});`)(degToRad, radToDeg);
      
      if (typeof result !== 'number' || isNaN(result)) {
        throw new Error("Invalid Output");
      }

      this.lastDecimalOutput = result;
      this.calc.ans = result;
      
      // Calculate fraction approximation for S<=>D toggling
      this.lastExactOutput = this.decimalToFraction(result);
      
      this.currentOutputFormat = this.lastExactOutput ? 'FRACTION' : 'DECIMAL';
      this.updateOutputDisplay();

    } catch (err) {
      const outputEl = document.getElementById('math-output');
      if (outputEl) {
        outputEl.textContent = "Math ERROR";
      }
    }
  }

  // Fraction approximations using continued fractions
  decimalToFraction(decimal) {
    if (Math.abs(decimal) < 1e-12) return "0";
    if (Math.abs(decimal - Math.round(decimal)) < 1e-9) return Math.round(decimal).toString();
    
    // Check if multiple of PI
    const piMultiple = decimal / Math.PI;
    const roundedPiMultiple = Math.round(piMultiple * 12) / 12; // checks fractions of pi (e.g. pi/6, pi/4, pi/3, pi/2)
    if (Math.abs(piMultiple - roundedPiMultiple) < 1e-9) {
      const frac = this.decimalToFractionHelper(roundedPiMultiple);
      if (frac) {
        if (frac === "1") return "π";
        if (frac === "-1") return "-π";
        if (frac.includes("/")) {
          const parts = frac.split("/");
          return `${parts[0] === "1" ? "" : parts[0] === "-1" ? "-" : parts[0]}π/${parts[1]}`;
        }
        return `${frac}π`;
      }
    }

    return this.decimalToFractionHelper(decimal);
  }

  decimalToFractionHelper(decimal) {
    const limit = 10000;
    let h1 = 1, h2 = 0, k1 = 0, k2 = 1;
    let b = Math.abs(decimal);
    const sign = decimal < 0 ? '-' : '';
    
    for (let i = 0; i < 15; i++) {
      let a = Math.floor(b);
      let aux = h1; h1 = a * h1 + h2; h2 = aux;
      let aux2 = k1; k1 = a * k1 + k2; k2 = aux2;
      
      if (b - a < 1e-12) break;
      b = 1 / (b - a);
      
      if (Math.abs(Math.abs(decimal) - h1 / k1) < 1e-9) break;
    }
    
    if (k1 <= limit && k1 > 1) {
      return `${sign}${h1}/${k1}`;
    }
    return null;
  }

  updateOutputDisplay() {
    const outputEl = document.getElementById('math-output');
    if (!outputEl) return;
    
    if (this.currentOutputFormat === 'FRACTION' && this.lastExactOutput) {
      // Re-format fraction visual to look like Casio's textbook style if we want,
      // or standard high-contrast text. Standard high-contrast is clean!
      outputEl.textContent = this.lastExactOutput;
    } else {
      // Decimal rendering
      let outStr = this.lastDecimalOutput.toString();
      if (outStr.length > 12) {
        outStr = this.lastDecimalOutput.toPrecision(10);
      }
      outputEl.textContent = outStr;
    }
  }
}
