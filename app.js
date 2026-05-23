/* ==========================================================================
   APP.JS: Entrypoint, Event Listeners, and Keyboard Bindings
   ========================================================================== */

import { Calculator } from './calculator.js';

document.addEventListener('DOMContentLoaded', () => {
  // Instantiate core calculator state
  const calculator = new Calculator();
  
  // Dynamic visual button highlight on keypress
  const animateButtonPress = (btnKey) => {
    // Find virtual key elements by key or data attribute
    const btn = document.querySelector(`.key[data-key="${btnKey}"], .dpad-btn[data-key="${btnKey}"]`);
    if (btn) {
      btn.classList.add('active');
      setTimeout(() => btn.classList.remove('active'), 100);
    }
  };

  // Bind Virtual Clicks on Calculator Keys
  const buttons = document.querySelectorAll('.key, .dpad-btn');
  buttons.forEach(btn => {
    btn.addEventListener('click', (e) => {
      const key = btn.dataset.key || btn.textContent.trim();
      calculator.handleKey(key);
      animateButtonPress(key);
    });
  });

  // Physical Keyboard Shortcuts Map
  const keyMap = {
    '0': '0', '1': '1', '2': '2', '3': '3', '4': '4',
    '5': '5', '6': '6', '7': '7', '8': '8', '9': '9',
    '.': 'DECIMAL',
    '+': 'ADD',
    '-': 'SUB',
    '*': 'MUL',
    '/': 'DIV',
    '=': 'EQUAL',
    'Enter': 'EQUAL',
    'Backspace': 'DEL',
    'Delete': 'DEL',
    'Escape': 'AC',
    'c': 'AC', 'C': 'AC',
    
    // Navigation
    'ArrowUp': 'UP',
    'ArrowDown': 'DOWN',
    'ArrowLeft': 'LEFT',
    'ArrowRight': 'RIGHT',
    
    // Functions
    'Shift': 'SHIFT',
    'Alt': 'ALPHA',
    's': 'SIN', 'S': 'SIN',
    'o': 'COS', 'O': 'COS',
    't': 'TAN', 'T': 'TAN',
    'q': 'SQRT', 'Q': 'SQRT',
    '^': 'POWER',
    'f': 'FRACTION', 'F': 'FRACTION',
    'm': 'MENU', 'M': 'MENU',
    'x': 'VARIABLE_X', 'X': 'VARIABLE_X',
    'i': 'DECIMAL', 'I': 'DECIMAL' // in complex mode Shift + Decimal acts as i, but direct mapping makes it easy
  };

  window.addEventListener('keydown', (e) => {
    // Prevent default browser scrolling actions on arrow keys and spacebar inside app
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Backspace'].includes(e.key)) {
      e.preventDefault();
    }
    
    if (keyMap.hasOwnProperty(e.key)) {
      const mapped = keyMap[e.key];
      calculator.handleKey(mapped);
      animateButtonPress(mapped);
    }
  });

  // Run initial state setup
  calculator.turnOn();
});
