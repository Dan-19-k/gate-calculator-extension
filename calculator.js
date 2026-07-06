// calculator.js — GATE Scientific Calculator engine
//
// DESIGN
// ------
// * Binary operators (+ - * / % mod ^ yroot logyx) work like a normal
//   calculator: press a number, press an operator, press another number,
//   press "=" (or another operator) to resolve.
// * Parentheses use a small stack so nested groups like (2+3)*4 work.
// * Unary scientific functions (sin, ln, sqrt, x^2, n!, ...) apply
//   IMMEDIATELY to whatever number is currently on screen and show the
//   result at once — exactly like a physical scientific calculator.
// * Degree/Radian mode is read at the moment a trig function is applied.

(function () {
  "use strict";

  const historyDisplay = document.getElementById("historyDisplay");
  const mainDisplay = document.getElementById("mainDisplay");
  const memFlag = document.getElementById("memFlag");

  // ---- Calculator state -----------------------------------------------
  let current = "0";        // string currently shown / being typed
  let previousValue = null; // stored left-hand operand for pending op
  let pendingOp = null;     // '+','-','*','/','%','mod','^','yroot','logyx'
  let groupStack = [];      // stack of {previousValue, pendingOp} for "("
  let history = "";          // text shown in the upper display
  let memory = 0;
  let freshEntry = true;    // true => next digit press starts a new number
  let justEvaluated = false;

  function angleMode() {
    return document.querySelector('input[name="angleMode"]:checked').value;
  }

  // ---- Number formatting -------------------------------------------------
  function formatNum(n) {
    if (n === null || n === undefined || Number.isNaN(n)) return "Math Error";
    if (!Number.isFinite(n)) return n > 0 ? "Infinity" : "-Infinity";
    // Trim floating point noise, keep up to 10 significant digits.
    let out = parseFloat(n.toPrecision(10));
    return String(out);
  }

  function refreshDisplay() {
    mainDisplay.value = current;
    historyDisplay.value = history;
    memFlag.classList.toggle("show", memory !== 0);
  }

  // ---- Core math helpers --------------------------------------------------
  function toRad(x) { return angleMode() === "deg" ? (x * Math.PI) / 180 : x; }
  function toDeg(x) { return angleMode() === "deg" ? (x * 180) / Math.PI : x; }

  function factorial(n) {
    if (n < 0 || !Number.isInteger(n)) return NaN;
    if (n > 170) return Infinity;
    let r = 1;
    for (let i = 2; i <= n; i++) r *= i;
    return r;
  }

  const UNARY_FN = {
    sin:   x => Math.sin(toRad(x)),
    cos:   x => Math.cos(toRad(x)),
    tan:   x => Math.tan(toRad(x)),
    asin:  x => toDeg(Math.asin(x)),
    acos:  x => toDeg(Math.acos(x)),
    atan:  x => toDeg(Math.atan(x)),
    sinh:  x => Math.sinh(x),
    cosh:  x => Math.cosh(x),
    tanh:  x => Math.tanh(x),
    asinh: x => Math.asinh(x),
    acosh: x => Math.acosh(x),
    atanh: x => Math.atanh(x),
    ln:    x => Math.log(x),
    log:   x => Math.log10(x),
    log2:  x => Math.log2(x),
    sqrt:  x => Math.sqrt(x),
    cbrt:  x => Math.cbrt(x),
    abs:   x => Math.abs(x),
    exp:   x => Math.exp(x),      // e^x
    pow10: x => Math.pow(10, x),  // 10^x
    sq:    x => x * x,
    cube:  x => x * x * x,
    recip: x => 1 / x,
    fact:  x => factorial(x),
    neg:   x => -x,
  };

  const FN_LABEL = {
    sin: "sin", cos: "cos", tan: "tan",
    asin: "sin\u207B\u00B9", acos: "cos\u207B\u00B9", atan: "tan\u207B\u00B9",
    sinh: "sinh", cosh: "cosh", tanh: "tanh",
    asinh: "sinh\u207B\u00B9", acosh: "cosh\u207B\u00B9", atanh: "tanh\u207B\u00B9",
    ln: "ln", log: "log", log2: "log2",
    sqrt: "\u221A", cbrt: "\u221B", abs: "abs",
    exp: "e^", pow10: "10^", sq: "sq", cube: "cube", recip: "1/", fact: "fact", neg: "neg",
  };

  function compute(a, op, b) {
    switch (op) {
      case "+": return a + b;
      case "-": return a - b;
      case "*": return a * b;
      case "/": return b === 0 ? NaN : a / b;
      case "%":
      case "mod": return b === 0 ? NaN : a % b;
      case "^": return Math.pow(a, b);
      // y-th root of x: type x, press y\u221Ax, type y, press = : x^(1/y)
      case "yroot": return Math.pow(a, 1 / b);
      // log base y of x: type y, press log_y x, type x, press =
      case "logyx": return Math.log(b) / Math.log(a);
      default: return b;
    }
  }

  const OP_SYMBOL = {
    "+": "+", "-": "-", "*": "\u00D7", "/": "\u00F7", "%": "%",
    mod: " mod ", "^": "^", yroot: " y\u221A ", logyx: " log_y ",
  };

  // ---- Entry helpers -------------------------------------------------
  function currentValue() {
    const v = parseFloat(current);
    return Number.isNaN(v) ? 0 : v;
  }

  function startFreshIfNeeded() {
    if (freshEntry) {
      current = "0";
      freshEntry = false;
    }
  }

  function appendDigit(d) {
    if (current === "Math Error" || current.includes("Infinity")) return;
    startFreshIfNeeded();
    if (d === "." && current.includes(".")) return; // no double decimals
    if (current === "0" && d !== ".") current = d;
    else current += d;
    justEvaluated = false;
    refreshDisplay();
  }

  function insertExponentMarker() {
    if (current.toLowerCase().includes("e")) return;
    startFreshIfNeeded();
    current += "e";
    refreshDisplay();
  }

  function setOperator(op) {
    if (current === "Math Error" || current.includes("Infinity")) return;
    const val = currentValue();
    if (previousValue !== null && pendingOp && !freshEntry) {
      previousValue = compute(previousValue, pendingOp, val);
    } else if (previousValue === null) {
      previousValue = val;
    }
    history += formatNum(previousValue) + OP_SYMBOL[op];
    pendingOp = op;
    freshEntry = true;
    justEvaluated = false;
    current = formatNum(previousValue);
    refreshDisplay();
  }

  function openParen() {
    groupStack.push({ previousValue, pendingOp });
    previousValue = null;
    pendingOp = null;
    history += "(";
    current = "0";
    freshEntry = false;
    refreshDisplay();
  }

  function closeParen() {
    if (groupStack.length === 0) return;
    const val = currentValue();
    let result = previousValue !== null && pendingOp ? compute(previousValue, pendingOp, val) : val;
    history += formatNum(val) + ")";
    const restore = groupStack.pop();
    previousValue = restore.previousValue;
    pendingOp = restore.pendingOp;
    current = formatNum(result);
    freshEntry = false;
    refreshDisplay();
  }

  function equals() {
    if (current === "Math Error" || current.includes("Infinity")) return;
    // auto-close any dangling open parens
    while (groupStack.length > 0) closeParen();

    const val = currentValue();
    let result = val;
    if (previousValue !== null && pendingOp) {
      result = compute(previousValue, pendingOp, val);
      history = history + formatNum(val) + " =";
    } else {
      history = formatNum(val) + " =";
    }
    previousValue = null;
    pendingOp = null;
    current = formatNum(result);
    freshEntry = true;
    justEvaluated = true;
    refreshDisplay();
  }

  function applyUnary(name) {
    if (current === "Math Error" || current.includes("Infinity")) return;
    const x = currentValue();
    const fn = UNARY_FN[name];
    if (!fn) return;
    const result = fn(x);
    history += FN_LABEL[name] + "(" + formatNum(x) + ")";
    current = formatNum(result);
    freshEntry = true;
    justEvaluated = false;
    refreshDisplay();
  }

  function applyConst(name) {
    startFreshIfNeeded();
    current = name === "pi" ? String(Math.PI) : String(Math.E);
    freshEntry = false;
    refreshDisplay();
  }

  function memoryOp(op) {
    const val = currentValue();
    switch (op) {
      case "MC": memory = 0; break;
      case "MS": memory = val; break;
      case "MR": current = formatNum(memory); freshEntry = true; break;
      case "M+": memory += val; break;
      case "M-": memory -= val; break;
    }
    refreshDisplay();
  }

  function backspace() {
    if (current === "Math Error" || current.includes("Infinity")) {
      clearAll();
      return;
    }
    if (current.length <= 1 || (current.length === 2 && current.startsWith("-"))) {
      current = "0";
    } else {
      current = current.slice(0, -1);
    }
    refreshDisplay();
  }

  function clearEntry() {
    current = "0";
    freshEntry = false;
    refreshDisplay();
  }

  function clearAll() {
    current = "0";
    previousValue = null;
    pendingOp = null;
    groupStack = [];
    history = "";
    freshEntry = false;
    justEvaluated = false;
    refreshDisplay();
  }

  // ---- Button wiring -------------------------------------------------
  document.querySelectorAll(".calc-grid .btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const type = btn.dataset.type;
      const value = btn.dataset.value;

      switch (type) {
        case "digit":
          appendDigit(value);
          break;
        case "op":
          if (value === "exp10ins") insertExponentMarker();
          else setOperator(value);
          break;
        case "paren":
          value === "open" ? openParen() : closeParen();
          break;
        case "func":
          applyUnary(value);
          break;
        case "const":
          applyConst(value);
          break;
        case "mem":
          memoryOp(value);
          break;
        case "command":
          if (value === "equals") equals();
          else if (value === "back") backspace();
          else if (value === "clear") clearEntry();
          break;
        default:
          break;
      }
    });
  });

  // Long-press / dedicated "All Clear": clicking C twice quickly also
  // fully resets state (mirrors many calculators' C / AC combo behavior).
  let lastClearClick = 0;
  document.querySelector('[data-value="clear"]').addEventListener("click", () => {
    const now = Date.now();
    if (now - lastClearClick < 400) clearAll();
    lastClearClick = now;
  });

  refreshDisplay();
})();
