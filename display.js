/* ==========================================================================
   DISPLAY.JS: Natural Display Math Tree & Cursor Navigator
   ========================================================================== */

export class MathTree {
  constructor() {
    this.root = [];
    this.reset();
  }

  reset() {
    this.root = [];
    this.activeList = this.root;
    this.activeIndex = 0;
    this.parents = []; // stack of { list, index, node, field }
  }

  isEmpty() {
    return this.root.length === 0;
  }

  // Insert a simple character/symbol or a text token
  insert(token) {
    let node;
    if (typeof token === 'string') {
      node = token;
    } else {
      node = token; // Can be an object representing complex node
    }
    this.activeList.splice(this.activeIndex, 0, node);
    this.activeIndex++;
  }

  // Insert a Fraction Template
  insertFraction() {
    const fractionNode = {
      type: 'fraction',
      numerator: [],
      denominator: []
    };
    this.activeList.splice(this.activeIndex, 0, fractionNode);
    // Enter numerator
    this.parents.push({
      list: this.activeList,
      index: this.activeIndex + 1,
      node: fractionNode,
      field: 'numerator'
    });
    this.activeList = fractionNode.numerator;
    this.activeIndex = 0;
  }

  // Insert a Square Root Template
  insertSqrt() {
    const sqrtNode = {
      type: 'sqrt',
      content: []
    };
    this.activeList.splice(this.activeIndex, 0, sqrtNode);
    // Enter content
    this.parents.push({
      list: this.activeList,
      index: this.activeIndex + 1,
      node: sqrtNode,
      field: 'content'
    });
    this.activeList = sqrtNode.content;
    this.activeIndex = 0;
  }

  // Insert a Power (Superscript) Template
  insertPower() {
    const powerNode = {
      type: 'power',
      exponent: []
    };
    this.activeList.splice(this.activeIndex, 0, powerNode);
    // Enter exponent
    this.parents.push({
      list: this.activeList,
      index: this.activeIndex + 1,
      node: powerNode,
      field: 'exponent'
    });
    this.activeList = powerNode.exponent;
    this.activeIndex = 0;
  }

  // Insert a Subscript / Log Base Template
  insertLogBase() {
    const logNode = {
      type: 'logb',
      base: [],
      content: []
    };
    this.activeList.splice(this.activeIndex, 0, logNode);
    // Enter base
    this.parents.push({
      list: this.activeList,
      index: this.activeIndex + 1,
      node: logNode,
      field: 'base'
    });
    this.activeList = logNode.base;
    this.activeIndex = 0;
  }

  // Delete token to the left of the cursor (DEL key)
  delete() {
    if (this.activeIndex > 0) {
      const removed = this.activeList[this.activeIndex - 1];
      // If it is a composite node, we just delete it (or we could enter it, but Casio deletes the block)
      this.activeList.splice(this.activeIndex - 1, 1);
      this.activeIndex--;
    } else {
      // We are at the beginning of a sub-list
      if (this.parents.length > 0) {
        // Move cursor back to parent level before the node, effectively exiting it
        const parent = this.parents.pop();
        this.activeList = parent.list;
        this.activeIndex = parent.index - 1; // place cursor right before the node
      }
    }
  }

  // Cursor movements
  moveLeft() {
    if (this.activeIndex > 0) {
      const prevNode = this.activeList[this.activeIndex - 1];
      if (prevNode && typeof prevNode === 'object') {
        // Enter composite node from the right
        if (prevNode.type === 'fraction') {
          this.parents.push({
            list: this.activeList,
            index: this.activeIndex,
            node: prevNode,
            field: 'denominator'
          });
          this.activeList = prevNode.denominator;
          this.activeIndex = prevNode.denominator.length;
        } else if (prevNode.type === 'sqrt') {
          this.parents.push({
            list: this.activeList,
            index: this.activeIndex,
            node: prevNode,
            field: 'content'
          });
          this.activeList = prevNode.content;
          this.activeIndex = prevNode.content.length;
        } else if (prevNode.type === 'power') {
          this.parents.push({
            list: this.activeList,
            index: this.activeIndex,
            node: prevNode,
            field: 'exponent'
          });
          this.activeList = prevNode.exponent;
          this.activeIndex = prevNode.exponent.length;
        } else if (prevNode.type === 'logb') {
          this.parents.push({
            list: this.activeList,
            index: this.activeIndex,
            node: prevNode,
            field: 'content'
          });
          this.activeList = prevNode.content;
          this.activeIndex = prevNode.content.length;
        }
      } else {
        this.activeIndex--;
      }
    } else {
      // At start of a nested list, go up to parent
      if (this.parents.length > 0) {
        const parent = this.parents.pop();
        if (parent.node.type === 'fraction' && parent.field === 'denominator') {
          // Move from denominator start to numerator end
          this.parents.push({
            list: parent.list,
            index: parent.index,
            node: parent.node,
            field: 'numerator'
          });
          this.activeList = parent.node.numerator;
          this.activeIndex = parent.node.numerator.length;
        } else if (parent.node.type === 'logb' && parent.field === 'content') {
          // Move from content start to base end
          this.parents.push({
            list: parent.list,
            index: parent.index,
            node: parent.node,
            field: 'base'
          });
          this.activeList = parent.node.base;
          this.activeIndex = parent.node.base.length;
        } else {
          // Exit composite node to the left
          this.activeList = parent.list;
          this.activeIndex = parent.index - 1;
        }
      }
    }
  }

  moveRight() {
    if (this.activeIndex < this.activeList.length) {
      const nextNode = this.activeList[this.activeIndex];
      if (nextNode && typeof nextNode === 'object') {
        // Enter composite node from the left
        if (nextNode.type === 'fraction') {
          this.parents.push({
            list: this.activeList,
            index: this.activeIndex + 1,
            node: nextNode,
            field: 'numerator'
          });
          this.activeList = nextNode.numerator;
          this.activeIndex = 0;
        } else if (nextNode.type === 'sqrt') {
          this.parents.push({
            list: this.activeList,
            index: this.activeIndex + 1,
            node: nextNode,
            field: 'content'
          });
          this.activeList = nextNode.content;
          this.activeIndex = 0;
        } else if (nextNode.type === 'power') {
          this.parents.push({
            list: this.activeList,
            index: this.activeIndex + 1,
            node: nextNode,
            field: 'exponent'
          });
          this.activeList = nextNode.exponent;
          this.activeIndex = 0;
        } else if (nextNode.type === 'logb') {
          this.parents.push({
            list: this.activeList,
            index: this.activeIndex + 1,
            node: nextNode,
            field: 'base'
          });
          this.activeList = nextNode.base;
          this.activeIndex = 0;
        }
      } else {
        this.activeIndex++;
      }
    } else {
      // At end of a nested list, ascend
      if (this.parents.length > 0) {
        const parent = this.parents.pop();
        if (parent.node.type === 'fraction' && parent.field === 'numerator') {
          // Move from numerator end to denominator start
          this.parents.push({
            list: parent.list,
            index: parent.index,
            node: parent.node,
            field: 'denominator'
          });
          this.activeList = parent.node.denominator;
          this.activeIndex = 0;
        } else if (parent.node.type === 'logb' && parent.field === 'base') {
          // Move from base end to content start
          this.parents.push({
            list: parent.list,
            index: parent.index,
            node: parent.node,
            field: 'content'
          });
          this.activeList = parent.node.content;
          this.activeIndex = 0;
        } else {
          // Exit composite node to the right
          this.activeList = parent.list;
          this.activeIndex = parent.index;
        }
      }
    }
  }

  // Up/Down navigation (specifically jumping numerator <-> denominator)
  moveUp() {
    if (this.parents.length > 0) {
      const top = this.parents[this.parents.length - 1];
      if (top.node.type === 'fraction' && top.field === 'denominator') {
        top.field = 'numerator';
        this.activeList = top.node.numerator;
        this.activeIndex = Math.min(this.activeIndex, this.activeList.length);
      }
    }
  }

  moveDown() {
    if (this.parents.length > 0) {
      const top = this.parents[this.parents.length - 1];
      if (top.node.type === 'fraction' && top.field === 'numerator') {
        top.field = 'denominator';
        this.activeList = top.node.denominator;
        this.activeIndex = Math.min(this.activeIndex, this.activeList.length);
      }
    }
  }

  // Recursively Render Tree to HTML with an active blinking cursor inside
  render() {
    return this.renderList(this.root);
  }

  renderList(list) {
    let html = '';
    const isCurrentList = (list === this.activeList);

    for (let i = 0; i <= list.length; i++) {
      // If cursor is at this index inside the active list, insert cursor span
      if (isCurrentList && i === this.activeIndex) {
        html += '<span class="math-cursor"></span>';
      }

      if (i < list.length) {
        const node = list[i];
        if (typeof node === 'string') {
          // Escape HTML characters
          let label = node;
          if (label === '*') label = '×';
          if (label === '/') label = '÷';
          if (label === '-') label = '−';
          html += `<span>${label}</span>`;
        } else {
          // Render composite nodes
          if (node.type === 'fraction') {
            html += `<span class="math-node-fraction">
              <span class="math-node-num">${this.renderList(node.numerator)}</span>
              <span class="math-node-den">${this.renderList(node.denominator)}</span>
            </span>`;
          } else if (node.type === 'sqrt') {
            html += `<span class="math-node-sqrt">
              <span class="math-node-sqrt-content">${this.renderList(node.content)}</span>
            </span>`;
          } else if (node.type === 'power') {
            html += `<span class="math-node-power">${this.renderList(node.exponent)}</span>`;
          } else if (node.type === 'logb') {
            html += `<span>log</span><span class="math-node-subscript">${this.renderList(node.base)}</span><span>(</span>${this.renderList(node.content)}<span>)</span>`;
          }
        }
      }
    }
    return html;
  }

  // Convert the visual math tree to a plain text expression string for parsers
  toExpressionString() {
    return this.stringifyList(this.root);
  }

  stringifyList(list) {
    let str = '';
    for (let i = 0; i < list.length; i++) {
      const node = list[i];
      if (typeof node === 'string') {
        str += node;
      } else {
        if (node.type === 'fraction') {
          str += `((${this.stringifyList(node.numerator)})/(${this.stringifyList(node.denominator)}))`;
        } else if (node.type === 'sqrt') {
          str += `sqrt(${this.stringifyList(node.content)})`;
        } else if (node.type === 'power') {
          str += `^(${this.stringifyList(node.exponent)})`;
        } else if (node.type === 'logb') {
          str += `logbase(${this.stringifyList(node.base)},${this.stringifyList(node.content)})`;
        }
      }
    }
    return str;
  }
}
