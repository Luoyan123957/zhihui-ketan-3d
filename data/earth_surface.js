// Simplified coastlines in longitude/latitude for the classroom globes.
export function createEarthSurfaceCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ink = canvas.getContext('2d');
  const ocean = ink.createRadialGradient(480, 235, 80, 480, 235, 630);
  ocean.addColorStop(0, '#258bd0');
  ocean.addColorStop(1, '#124987');
  ink.fillStyle = ocean;
  ink.fillRect(0, 0, canvas.width, canvas.height);

  const land = [
    [[-168, 65], [-151, 72], [-120, 72], [-102, 78], [-76, 74], [-61, 60], [-56, 49], [-72, 46], [-78, 34], [-81, 25], [-90, 29], [-98, 20], [-82, 9], [-86, 8], [-104, 20], [-118, 30], [-127, 49], [-135, 58], [-152, 58]],
    [[-81, 12], [-68, 11], [-53, 5], [-35, -6], [-42, -22], [-55, -34], [-65, -55], [-74, -51], [-73, -32], [-80, -8]],
    [[-73, 76], [-59, 83], [-22, 81], [-17, 72], [-43, 60], [-57, 65]],
    [[-11, 36], [-9, 44], [4, 47], [9, 56], [7, 62], [23, 71], [44, 68], [67, 74], [95, 78], [121, 73], [147, 71], [177, 68], [163, 60], [145, 58], [141, 45], [124, 40], [122, 30], [110, 20], [105, 8], [100, 4], [98, 19], [89, 23], [79, 7], [72, 20], [64, 24], [52, 15], [44, 12], [35, 30], [27, 40], [15, 38], [8, 44], [2, 37]],
    [[-17, 26], [-6, 35], [15, 34], [33, 31], [44, 11], [51, 11], [42, -7], [36, -20], [29, -33], [18, -35], [11, -18], [9, -1], [-3, 5], [-15, 8]],
    [[112, -22], [123, -16], [130, -12], [138, -17], [143, -11], [153, -27], [147, -39], [133, -34], [116, -35]],
    [[94, 5], [106, 1], [117, 5], [120, -5], [134, -4], [150, -6], [142, -10], [106, -8]],
    [[47, -13], [50, -16], [45, -26], [43, -20]],
    [[137, 34], [144, 46], [146, 42], [141, 34]],
    [[-180, -71], [-130, -75], [-91, -72], [-61, -66], [-35, -76], [5, -71], [52, -67], [104, -66], [160, -74], [180, -71], [180, -90], [-180, -90]]
  ];
  const terrain = ink.createLinearGradient(0, 31, 0, 491);
  for (const [stop, color] of [[0, '#eef7ef'], [0.17, '#487e62'], [0.36, '#6e9858'],
    [0.44, '#d3ba77'], [0.55, '#4c945b'], [0.71, '#ad9c66'], [0.84, '#4d7859'], [1, '#e5f4f0']]) {
    terrain.addColorStop(stop, color);
  }
  land.forEach((coast, i) => {
    ink.beginPath();
    coast.forEach(([lon, lat], vertex) => {
      const x = (lon + 180) * canvas.width / 360;
      const y = (90 - lat) * canvas.height / 180;
      if (vertex === 0) ink.moveTo(x, y);
      else ink.lineTo(x, y);
    });
    ink.closePath();
    ink.fillStyle = i === 2 || i === 9 ? '#e5eff0' : terrain;
    ink.strokeStyle = '#9cbb89';
    ink.lineWidth = 1.25;
    ink.fill();
    ink.stroke();
  });
  return canvas;
}
