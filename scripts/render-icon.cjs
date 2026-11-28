const { app, BrowserWindow } = require('electron');
const fs = require('fs');
const path = require('path');

const svgPath = process.argv[2] || path.join(__dirname, '..', 'build', 'icon.svg');
const outPath = process.argv[3] || path.join(__dirname, '..', 'build', 'icon.png');
const SIZE = 1024;

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: SIZE,
    height: SIZE,
    show: false,
    webPreferences: {
      offscreen: true,
      backgroundThrottling: false
    }
  });

  const svg = fs.readFileSync(svgPath, 'utf8');
  const html = `<!doctype html><html><head><style>*{margin:0;padding:0}html,body{width:${SIZE}px;height:${SIZE}px;overflow:hidden;background:transparent}</style></head><body>${svg}</body></html>`;

  await win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html));
  await new Promise((r) => setTimeout(r, 400));

  const image = await win.webContents.capturePage({ x: 0, y: 0, width: SIZE, height: SIZE });
  fs.writeFileSync(outPath, image.toPNG());
  console.log('wrote', outPath, fs.statSync(outPath).size, 'bytes');
  app.quit();
});
