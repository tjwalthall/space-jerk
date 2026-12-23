// Seven-pixel arcade capitals. Keep a text equivalent on the parent for screen readers.
const glyphs = {
  '0': [14,17,19,21,25,17,14], '1': [4,12,4,4,4,4,14], '2': [14,17,1,2,4,8,31],
  '3': [30,1,1,14,1,1,30], '4': [2,6,10,18,31,2,2], '5': [31,16,16,30,1,1,30],
  '6': [14,16,16,30,17,17,14], '7': [31,1,2,4,8,8,8], '8': [14,17,17,14,17,17,14],
  '9': [14,17,17,15,1,1,14], ':': [0,4,4,0,4,4,0], '.': [0,0,0,0,0,6,6],
  L: [16,16,16,16,16,16,31], V: [17,17,17,17,17,10,4], '/': [1,1,2,4,8,16,16],
  A: [14,17,17,31,17,17,17], C: [15,16,16,16,16,16,15], E: [31,16,16,30,16,16,31],
  I: [14,4,4,4,4,4,14], J: [7,2,2,2,2,18,12], M: [17,27,31,21,17,17,17],
  N: [17,25,29,21,23,19,17], O: [14,17,17,17,17,17,14], P: [30,17,17,30,16,16,16],
  R: [30,17,17,30,20,18,17], S: [15,16,16,14,1,1,30], T: [31,4,4,4,4,4,4],
  U: [17,17,17,17,17,17,14], Y: [17,17,10,4,4,4,4], '▶': [16,24,28,30,28,24,16]
};

export function lettering(element, text, gold = false) {
  if (element.getAttribute('aria-label') === text) return;
  element.setAttribute('aria-label', text);
  const label = document.createElement('canvas');
  label.className = 'pixel';
  label.width = text.length * 14 - 3;
  label.height = 14;
  const ctx = label.getContext('2d');
  text.split('').forEach((char, i) => {
    glyphs[char]?.forEach((bits, row) => {
      ctx.fillStyle = gold ? ['#fff3a3','#ffdc31','#ffca0a','#ffca0a','#ffaf05','#ffbd15','#f89000'][row] : '#fff1ce';
      for (let col = 0; col < 5; col++) {
        if (bits & (16 >> col)) ctx.fillRect(i * 14 + col * 2, row * 2, 3, 2);
      }
    });
  });
  element.replaceChildren(label);
}
