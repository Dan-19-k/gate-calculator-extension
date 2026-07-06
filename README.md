# GATE Scientific Calculator

A scientific calculator Chrome extension built for GATE exam preparation. Unlike a typical extension popup that closes the moment you click somewhere else, this calculator opens in its own **standalone, movable, resizable window** — so you can keep it open alongside your notes, a PDF, or a practice test while you work.


<img width="256" height="256" alt="image" src="https://github.com/user-attachments/assets/ef61679a-70ce-4eca-a3fe-f8cb68cbf628" />


Built with **Manifest V3**, using a background service worker that listens for the toolbar icon click and spawns a clean `popup`-type browser window (no address bar, no tabs) running `calculator.html`.

## Features

- Trigonometric, inverse trigonometric, and hyperbolic functions (with Degree/Radian toggle)
- Logarithms (`ln`, `log`, `log₂x`, `logᵧx`) and exponentials (`eˣ`, `10ˣ`)
- Powers, roots, factorial, absolute value, and reciprocal
- Memory functions: `MC`, `MR`, `MS`, `M+`, `M-`
- Parenthesis support with correct operator precedence
- Constants: π and e

## Installation (Developer Mode)

1. Clone or download this repository.
2. Open `chrome://extensions` in Chrome.
3. Enable **Developer mode** (top-right toggle).
4. Click **Load unpacked** and select this project's folder.
5. Click the extension icon in your toolbar to open the calculator.

## Project Structure

```
gate-calculator/
├── manifest.json      # Manifest V3 configuration
├── background.js      # Opens the pop-out calculator window
├── calculator.html     # Calculator UI markup
├── calculator.css      # Styling
├── calculator.js       # Calculator logic and event handling
└── icons/              # Extension icons
```

## Contributing

Issues and pull requests are welcome — especially layout tweaks, additional scientific functions, or bug reports.

## License

MIT License — feel free to use, modify, and share.


