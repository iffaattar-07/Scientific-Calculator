/* ==========================================================================
   CALCULATOR.JS: Global State and Mode Coordinator
   ========================================================================== */

import { MathTree } from './display.js';
import { CalculateMode } from './modes/calculate.js';
import { ComplexMode } from './modes/complex.js';
import { BaseNMode } from './modes/basen.js';
import { MatrixMode } from './modes/matrix.js';
import { EquationMode } from './modes/equation.js';
import { TableMode } from './modes/table.js';

export class Calculator {
  constructor() {
    this.tree = new MathTree();
    this.variables = { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0, X: 0, Y: 0, M: 0 };
    this.history = [];
    this.ans = 0;
    
    // Status flags
    this.isShiftActive = false;
    this.isAlphaActive = false;
    this.isStoActive = false;
    
    // Settings
    this.angleUnit = 'DEG'; // 'DEG', 'RAD', 'GRAD'
    this.numberFormat = 'NORM'; // 'NORM', 'FIX', 'SCI'
    this.currentMode = 'calculate'; // 'calculate', 'complex', 'basen', 'matrix', 'equation', 'table'
    
    // Mode-specific engines
    this.engines = {
      calculate: new CalculateMode(this),
      complex: new ComplexMode(this),
      basen: new BaseNMode(this),
      matrix: new MatrixMode(this),
      equation: new EquationMode(this),
      table: new TableMode(this)
    };
    
    this.isPowerOn = true;
    this.initDOM();
  }

  initDOM() {
    // We bind DOM elements later in app.js
  }

  // Handle virtual and physical key presses
  handleKey(key) {
    if (!this.isPowerOn && key !== 'ON') return;
    
    if (key === 'ON') {
      this.turnOn();
      return;
    }
    
    if (key === 'AC') {
      if (this.isShiftActive) {
        // Shift + AC is OFF
        this.turnOff();
      } else {
        this.clearActive();
      }
      this.resetModifiers();
      return;
    }

    if (key === 'SHIFT') {
      this.isShiftActive = !this.isShiftActive;
      this.isAlphaActive = false;
      this.updateIndicators();
      return;
    }

    if (key === 'ALPHA') {
      this.isAlphaActive = !this.isAlphaActive;
      this.isShiftActive = false;
      this.updateIndicators();
      return;
    }

    if (key === 'MENU') {
      if (this.isShiftActive) {
        // Shift + MENU is SETUP
        this.toggleSetupMenu();
      } else {
        this.showModeMenu();
      }
      this.resetModifiers();
      return;
    }

    // Direct Variable Assignment STO Handler
    if (key === 'STO') {
      this.isStoActive = true;
      this.isShiftActive = false;
      this.isAlphaActive = false;
      this.updateIndicators();
      return;
    }

    // Hand-off keys to specific active screens / operational sub-engines
    const activeView = this.getActiveViewElement();
    
    if (activeView === 'screen-menu') {
      this.handleMenuKey(key);
    } else {
      // Delegate key to the active mode engine
      const engine = this.engines[this.currentMode];
      if (engine && typeof engine.handleKey === 'function') {
        engine.handleKey(key);
      }
    }

    // Always reset modifiers after standard action keys (unless STO is active)
    if (key !== 'SHIFT' && key !== 'ALPHA' && key !== 'STO') {
      this.resetModifiers();
    }
  }

  resetModifiers() {
    this.isShiftActive = false;
    this.isAlphaActive = false;
    this.isStoActive = false;
    this.updateIndicators();
  }

  turnOn() {
    this.isPowerOn = true;
    this.clearAll();
    const lcd = document.getElementById('lcd-screen');
    if (lcd) lcd.style.opacity = '1';
    this.setScreenView('screen-normal');
  }

  turnOff() {
    this.isPowerOn = false;
    const lcd = document.getElementById('lcd-screen');
    if (lcd) lcd.style.opacity = '0';
    this.setScreenView('screen-normal');
  }

  clearActive() {
    const engine = this.engines[this.currentMode];
    if (engine && typeof engine.clear === 'function') {
      engine.clear();
    } else {
      this.tree.reset();
      this.updateDisplay();
    }
  }

  clearAll() {
    this.tree.reset();
    this.variables = { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0, X: 0, Y: 0, M: 0 };
    this.ans = 0;
    this.resetModifiers();
    
    // Reset all sub-engines
    Object.values(this.engines).forEach(engine => {
      if (typeof engine.reset === 'function') engine.reset();
    });

    this.updateDisplay();
  }

  // Update Top Indicator Icons depending on state
  updateIndicators() {
    const sEl = document.getElementById('indicator-shift');
    const aEl = document.getElementById('indicator-alpha');
    const angEl = document.getElementById('indicator-angle');
    
    if (sEl) sEl.classList.toggle('active', this.isShiftActive);
    if (aEl) aEl.classList.toggle('active', this.isAlphaActive);
    
    if (angEl) {
      angEl.textContent = this.angleUnit.charAt(0); // D, R, G
      angEl.classList.add('active');
    }
  }

  // Screen Switching
  setScreenView(viewId) {
    const views = document.querySelectorAll('.screen-view');
    views.forEach(v => {
      if (v.id === viewId) {
        v.classList.add('active');
      } else {
        v.classList.remove('active');
      }
    });
    this.updateIndicators();
  }

  getActiveViewElement() {
    const active = document.querySelector('.screen-view.active');
    return active ? active.id : null;
  }

  showModeMenu() {
    this.setScreenView('screen-menu');
    this.updateMenuGridHighlight();
  }

  handleMenuKey(key) {
    const menuGrid = document.querySelector('.menu-grid');
    const items = menuGrid.querySelectorAll('.menu-item');
    let activeIdx = Array.from(items).findIndex(item => item.classList.contains('active'));

    if (key === 'LEFT') {
      activeIdx = (activeIdx - 1 + items.length) % items.length;
    } else if (key === 'RIGHT') {
      activeIdx = (activeIdx + 1) % items.length;
    } else if (key === 'UP') {
      activeIdx = (activeIdx - 3 + items.length) % items.length;
    } else if (key === 'DOWN') {
      activeIdx = (activeIdx + 3) % items.length;
    } else if (key === 'EQUAL') {
      const selected = items[activeIdx];
      this.switchMode(selected.dataset.mode);
      return;
    } else if (['1', '2', '3', '4', '5', '6'].includes(key)) {
      const selected = Array.from(items).find(item => item.dataset.num === key);
      if (selected) {
        this.switchMode(selected.dataset.mode);
      }
      return;
    } else {
      // Any other key exits menu
      this.setScreenView('screen-normal');
      return;
    }

    // Update active highlight
    items.forEach((item, idx) => {
      item.classList.toggle('active', idx === activeIdx);
    });
  }

  updateMenuGridHighlight() {
    const menuGrid = document.querySelector('.menu-grid');
    if (!menuGrid) return;
    const items = menuGrid.querySelectorAll('.menu-item');
    items.forEach(item => {
      item.classList.toggle('active', item.dataset.mode === this.currentMode);
    });
  }

  switchMode(modeName) {
    this.currentMode = modeName;
    this.resetModifiers();
    
    const engine = this.engines[this.currentMode];
    if (engine && typeof engine.activate === 'function') {
      engine.activate();
    } else {
      this.setScreenView('screen-normal');
      this.tree.reset();
      this.updateDisplay();
    }
  }

  toggleSetupMenu() {
    // Setup angle toggle cycling through DEG -> RAD -> GRAD
    if (this.angleUnit === 'DEG') this.angleUnit = 'RAD';
    else if (this.angleUnit === 'RAD') this.angleUnit = 'GRAD';
    else this.angleUnit = 'DEG';
    
    this.updateIndicators();
    
    // Display momentary notification on LCD
    const outputEl = document.getElementById('math-output');
    if (outputEl) {
      outputEl.textContent = `SET ANGLE: ${this.angleUnit}`;
      setTimeout(() => this.updateDisplay(), 1000);
    }
  }

  // Variable Assignments (STO A, B, C, etc.)
  handleVariableStore(value) {
    // Return a function waiting for A-F, M, X, Y key press
    return (variableKey) => {
      if (this.variables.hasOwnProperty(variableKey)) {
        this.variables[variableKey] = value;
        this.isStoActive = false;
        
        // Show variable assignment on screen
        const outputEl = document.getElementById('math-output');
        if (outputEl) {
          outputEl.textContent = `${variableKey} 🡠 ${value}`;
        }
        this.resetModifiers();
        return true;
      }
      return false;
    };
  }

  updateDisplay() {
    const inputEl = document.getElementById('math-input');
    const outputEl = document.getElementById('math-output');
    
    if (inputEl) {
      inputEl.innerHTML = this.tree.render();
      // Scroll input container to keep active cursor visible
      const wrapper = inputEl.parentElement;
      if (wrapper) {
        wrapper.scrollLeft = wrapper.scrollWidth;
      }
    }
    
    // Delegate output rendering to active mode if needed
    const engine = this.engines[this.currentMode];
    if (engine && typeof engine.updateOutputDisplay === 'function') {
      engine.updateOutputDisplay();
    } else {
      if (outputEl) {
        outputEl.textContent = this.ans;
      }
    }
  }
}
