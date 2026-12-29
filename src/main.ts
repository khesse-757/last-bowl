// Placeholder page. Gate 1 replaces this with the game.
const statusLine = document.querySelector<HTMLParagraphElement>('#status');
const lines = ['The broth is still simmering.', 'Something smells. We are looking into it.', 'Do not check the soccer bag.'];
let line = 0;

if (statusLine) {
  setInterval(() => {
    line = (line + 1) % lines.length;
    statusLine.textContent = lines[line] ?? '';
  }, 4000);
}
