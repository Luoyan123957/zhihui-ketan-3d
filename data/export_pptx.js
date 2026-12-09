const MIME = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
const P = 'http://schemas.openxmlformats.org/presentationml/2006/main';
const A = 'http://schemas.openxmlformats.org/drawingml/2006/main';
const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const namespaces = `xmlns:p="${P}" xmlns:a="${A}" xmlns:r="${R}"`;
const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const encoder = new TextEncoder();

function escapeXml(value) {
  return String(value ?? '').replace(/[^\u0009\u000A\u000D\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, '')
    .replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[char]);
}

const crcTable = Uint32Array.from({ length: 256 }, (_, byte) => {
  let crc = byte;
  for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  return crc;
});

function storeZip(files) {
  const entries = [];
  const directory = [];
  let offset = 0;
  let directorySize = 0;
  for (const [path, content] of Object.entries(files)) {
    const name = encoder.encode(path);
    const data = typeof content === 'string' ? encoder.encode(XML + content) : content;
    let crc = 0xffffffff;
    for (const byte of data) crc = (crc >>> 8) ^ crcTable[(crc ^ byte) & 255];
    crc ^= 0xffffffff;

    const local = new Uint8Array(30 + name.length);
    const header = new DataView(local.buffer);
    header.setUint32(0, 0x04034b50, true);
    header.setUint16(4, 20, true);
    header.setUint16(12, 0x21, true); // DOS date 1980-01-01.
    header.setUint32(14, crc, true);
    header.setUint32(18, data.length, true);
    header.setUint32(22, data.length, true);
    header.setUint16(26, name.length, true);
    local.set(name, 30);

    const central = new Uint8Array(46 + name.length);
    const record = new DataView(central.buffer);
    record.setUint32(0, 0x02014b50, true);
    record.setUint16(4, 20, true);
    central.set(local.subarray(4, 30), 6);
    record.setUint32(42, offset, true);
    central.set(name, 46);
    entries.push(local, data);
    directory.push(central);
    offset += local.length + data.length;
    directorySize += central.length;
  }

  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, directory.length, true);
  end.setUint16(10, directory.length, true);
  end.setUint32(12, directorySize, true);
  end.setUint32(16, offset, true);
  return new Blob([...entries, ...directory, end.buffer], { type: MIME });
}

function relationships(...parts) {
  return `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
    ${parts.map(([id, type, target, external]) => `<Relationship Id="rId${id}" Type="${R}/${type}" Target="${escapeXml(target)}"${external ? ' TargetMode="External"' : ''}/>`).join('')}
  </Relationships>`;
}

const rootGroup = '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/>';
const colorMap = '<p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>';
const colorMapOverride = '<p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>';
const hyperlink = '<a:hlinkClick r:id="rId2"/>';
const font = 'Microsoft YaHei';

function box(x, y, width, height) {
  return `<a:xfrm><a:off x="${x}" y="${y}"/><a:ext cx="${width}" cy="${height}"/></a:xfrm>`;
}

function solid(color) {
  return `<a:solidFill><a:srgbClr val="${color}"/></a:solidFill>`;
}

function shape({ id, name, bounds, text, size, color, background, align = 'l', bold = false, link = false, wrap = false, top = false }) {
  return `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="${name}">${link ? hyperlink : ''}</p:cNvPr>
    <p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr>${box(...bounds)}
    <a:prstGeom prst="${background ? 'roundRect' : 'rect'}"><a:avLst/></a:prstGeom>
    ${background ? solid(background) : '<a:noFill/>'}<a:ln><a:noFill/></a:ln></p:spPr>
    ${text ? `<p:txBody><a:bodyPr anchor="${top ? 't' : 'ctr'}" lIns="0" rIns="0" tIns="0" bIns="0" wrap="${wrap ? 'square' : 'none'}">${wrap ? '<a:normAutofit/>' : ''}</a:bodyPr>
    <a:lstStyle/>${String(text).split('\n').map((paragraph) => `<a:p><a:pPr algn="${align}"/><a:r>
    <a:rPr lang="zh-CN" sz="${size}" b="${bold ? 1 : 0}">${solid(color)}<a:latin typeface="${font}"/><a:ea typeface="${font}"/></a:rPr>
    <a:t>${escapeXml(paragraph)}</a:t></a:r></a:p>`).join('')}</p:txBody>` : ''}</p:sp>`;
}

function picture({ id, name, imageArea, width, height, link = true }) {
  const [x, y, w, h] = imageArea;
  const scale = Math.min(w / width, h / height);
  const imageW = Math.round(width * scale);
  const imageH = Math.round(height * scale);
  return `<p:pic><p:nvPicPr><p:cNvPr id="${id}" name="${name}">${link ? hyperlink : ''}</p:cNvPr>
    <p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr>
    <p:blipFill><a:blip r:embed="rId3"/><a:stretch><a:fillRect/></a:stretch></p:blipFill>
    <p:spPr>${box(x + Math.round((w - imageW) / 2), y + Math.round((h - imageH) / 2), imageW, imageH)}
    <a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>`;
}

function slide(content) {
  return `<p:sld ${namespaces}><p:cSld>
    <p:bg><p:bgPr>${solid('F8FAFC')}<a:effectLst/></p:bgPr></p:bg><p:spTree>${rootGroup}
    ${content}</p:spTree></p:cSld>${colorMapOverride}</p:sld>`;
}

function buildSlide({ title, meta, modeLabel }, { width, height }) {
  const imageArea = [266000, 1080000, 11660000, 4840000];
  const titleSize = Array.from(title).length > 18 ? 2450 : 3100;
  return slide(`
    ${shape({ id: 2, name: '课名', bounds: [320000, 190000, 9320000, 490000], text: `${title} · 3D 互动实验`, size: titleSize, color: '142844', bold: true })}
    ${shape({ id: 3, name: '年级和单元', bounds: [324000, 720000, 9200000, 250000], text: meta, size: 1450, color: '435D78' })}
    ${shape({ id: 4, name: '探究模式', bounds: [9880000, 305000, 2040000, 450000], text: modeLabel, size: 1650, color: '1D4ED8', background: 'EFF6FF', align: 'ctr', bold: true })}
    ${shape({ id: 5, name: '实验画面背景', bounds: imageArea, background: 'E8F0F8', link: true })}
    ${picture({ id: 6, name: '3D 实验画面', imageArea, width, height })}
    ${shape({ id: 7, name: '打开互动白板', bounds: [1736000, 6100000, 8720000, 513000], text: '▶ 放映时点击此处或上方 3D 画面，直达 16:9 互动白板', size: 1860, color: 'FFFFFF', background: '2563EB', align: 'ctr', bold: true, link: true })}
    ${shape({ id: 8, name: '品牌标识', bounds: [10620000, 6160000, 1300000, 400000], text: '小科智教', size: 1350, color: '2563EB', align: 'r', bold: true })}
  `);
}

function heading(text, id, bounds, size = 2500) {
  return shape({ id, name: '标题', bounds, text, size, color: '142844', bold: true, wrap: true });
}

function paragraph(text, id, bounds, size = 1850) {
  return shape({ id, name: '正文', bounds, text, size, color: '435D78', wrap: true, top: true });
}

function coverSlide({ title, meta, coreConcept, question }, qr) {
  return slide(`
    ${paragraph('小科智教  /  课堂 3D 实验', 2, [650000, 570000, 10200000, 410000])}
    ${heading(title, 3, [630000, 1150000, 10800000, 1120000], 5200)}
    ${paragraph(meta, 4, [650000, 2390000, 9700000, 430000], 2200)}
    ${paragraph(coreConcept, 5, [650000, 2890000, 9700000, 630000])}
    ${heading('核心探究问题', 6, [650000, 3960000, 7800000, 470000])}
    ${paragraph(question, 7, [650000, 4620000, 8450000, 1420000], 2350)}
    ${qr ? picture({ id: 8, name: '课堂白板直达二维码', imageArea: [9580000, 3920000, 2030000, 2030000], ...qr }) : ''}
    ${qr ? shape({ id: 9, name: '扫码说明', bounds: [9470000, 6040000, 2250000, 400000], text: '扫码进入本课白板', size: 1450, color: '2563EB', align: 'ctr', link: true }) : ''}
  `);
}

function actSlide(act, image) {
  const imageArea = [345000, 1340000, 7900000, 4540000];
  return slide(`
    ${heading(act.title, 2, [340000, 240000, 11500000, 920000], 3000)}
    ${shape({ id: 3, name: '实验画面底板', bounds: imageArea, background: 'E8F0F8', link: true })}
    ${picture({ id: 4, name: '本幕 3D 实验画面', imageArea, ...image })}
    ${heading('本幕目标', 5, [8610000, 1430000, 3110000, 360000], 2000)}
    ${paragraph(act.goal, 6, [8610000, 1910000, 3110000, 1350000], 1600)}
    ${heading('课堂提问', 7, [8610000, 3450000, 3110000, 360000], 2000)}
    ${paragraph(act.teacherSay, 8, [8610000, 3920000, 3110000, 2040000], 1600)}
    ${shape({ id: 9, name: '打开本幕互动白板', bounds: [345000, 6120000, 7900000, 500000], text: '▶ 点击满屏进入本幕 3D 实验', size: 1900, color: 'FFFFFF', background: '2563EB', align: 'ctr', bold: true, link: true })}
  `);
}

function recapSlide(notes, records) {
  const recent = records.slice(-3);
  const observation = recent.length
    ? recent.map((row, index) => `${records.length - recent.length + index + 1}. ${row.condition}\n${row.observation}`).join('\n\n')
    : '我改变的实验条件\n________________________________\n\n我看到的现象或读数\n________________________________\n\n我的解释与下一步验证\n________________________________';
  return slide(`
    ${heading('错因复盘与实验单', 2, [480000, 350000, 11200000, 650000], 3500)}
    ${heading('易错点与正确做法', 3, [500000, 1330000, 6000000, 490000])}
    ${notes.slice(0, 3).map((note, index) => {
      const y = 2050000 + index * 1460000;
      return heading(note.label, 10 + index * 2, [510000, y, 5740000, 350000], 1850) +
        paragraph(note.correction, 11 + index * 2, [510000, y + 450000, 5740000, 910000], 1730);
    }).join('')}
    ${!notes.length ? paragraph('哪一步会影响观察结果？先记录现象，再说明该怎样重复验证。', 4, [510000, 2050000, 5740000, 1400000]) : ''}
    ${shape({ id: 5, name: '观察表边框', bounds: [6620000, 1320000, 5030000, 4960000], background: 'E8F0F8' })}
    ${heading(recent.length ? '课堂观察记录 · 最近实测' : '课堂观察记录', 6, [6850000, 1570000, 4570000, 500000])}
    ${paragraph(observation, 7, [6850000, 2300000, 4550000, 3700000], 1800)}
  `);
}

const themeColors = {
  dk1: '142844', lt1: 'FFFFFF', dk2: '435D78', lt2: 'F8FAFC',
  accent1: '2563EB', accent2: '097C78', accent3: 'D28621', accent4: '7858B4', accent5: '0785A1', accent6: 'D54E5E',
  hlink: '2563EB', folHlink: '7858B4'
};
const themeFill = '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>';
const themeFont = `<a:latin typeface="${font}"/><a:ea typeface="${font}"/><a:cs typeface=""/>`;
const theme = `<a:theme xmlns:a="${A}" name="小科智教"><a:themeElements>
  <a:clrScheme name="科学课堂">${Object.entries(themeColors).map(([name, color]) => `<a:${name}><a:srgbClr val="${color}"/></a:${name}>`).join('')}</a:clrScheme>
  <a:fontScheme name="课堂字体"><a:majorFont>${themeFont}</a:majorFont><a:minorFont>${themeFont}</a:minorFont></a:fontScheme>
  <a:fmtScheme name="课堂样式"><a:fillStyleLst>${themeFill.repeat(3)}</a:fillStyleLst>
  <a:lnStyleLst>${[9525, 19050, 28575].map((width) => `<a:ln w="${width}">${themeFill}<a:prstDash val="solid"/></a:ln>`).join('')}</a:lnStyleLst>
  <a:effectStyleLst>${'<a:effectStyle><a:effectLst/></a:effectStyle>'.repeat(3)}</a:effectStyleLst>
  <a:bgFillStyleLst>${themeFill.repeat(3)}</a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>`;

function webUrl(embedUrl) {
  const url = new URL(embedUrl);
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error('课件链接须为 HTTP 或 HTTPS 网页。');
  return url.href;
}

function readPng(imageDataUrl) {
  if (!imageDataUrl?.startsWith('data:image/png;base64,')) throw new Error('课件需要 PNG 实验画面。');
  const png = Uint8Array.from(atob(imageDataUrl.slice('data:image/png;base64,'.length)), (char) => char.charCodeAt(0));
  const image = new DataView(png.buffer);
  if (png.length < 33 || image.getUint32(0) !== 0x89504e47 || image.getUint32(4) !== 0x0d0a1a0a
    || image.getUint32(12) !== 0x49484452 || !image.getUint32(16) || !image.getUint32(20)) {
    throw new Error('实验画面不是有效 PNG。');
  }
  return { png, width: image.getUint32(16), height: image.getUint32(20) };
}

function buildPresentation(slides) {
  const slidePaths = slides.map((_, index) => `slides/slide${index + 1}.xml`);
  const contentTypes = {
    'presentation.xml': 'presentation',
    'slideLayouts/slideLayout1.xml': 'slideLayout',
    'slideMasters/slideMaster1.xml': 'slideMaster',
    ...Object.fromEntries(slidePaths.map((path) => [path, 'slide']))
  };
  const files = {
    '[Content_Types].xml': `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
      <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
      <Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/>
      ${Object.entries(contentTypes).map(([name, type]) => `<Override PartName="/ppt/${name}" ContentType="application/vnd.openxmlformats-officedocument.presentationml.${type}${type === 'presentation' ? '.main' : ''}+xml"/>`).join('')}
      <Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>
    </Types>`,
    '_rels/.rels': relationships([1, 'officeDocument', 'ppt/presentation.xml']),
    'ppt/presentation.xml': `<p:presentation ${namespaces}>
      <p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>
      <p:sldIdLst>${slides.map((_, i) => `<p:sldId id="${256 + i}" r:id="rId${2 + i}"/>`).join('')}</p:sldIdLst>
      <p:sldSz cx="12192000" cy="6858000" type="screen16x9"/><p:notesSz cx="6858000" cy="9144000"/>
    </p:presentation>`,
    'ppt/_rels/presentation.xml.rels': relationships([1, 'slideMaster', 'slideMasters/slideMaster1.xml'], ...slidePaths.map((path, i) => [2 + i, 'slide', path])),
    'ppt/slideMasters/slideMaster1.xml': `<p:sldMaster ${namespaces}><p:cSld><p:spTree>${rootGroup}</p:spTree></p:cSld>${colorMap}
      <p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst></p:sldMaster>`,
    'ppt/slideMasters/_rels/slideMaster1.xml.rels': relationships([1, 'slideLayout', '../slideLayouts/slideLayout1.xml'], [2, 'theme', '../theme/theme1.xml']),
    'ppt/slideLayouts/slideLayout1.xml': `<p:sldLayout ${namespaces} type="blank" preserve="1">
      <p:cSld name="空白"><p:spTree>${rootGroup}</p:spTree></p:cSld>${colorMapOverride}</p:sldLayout>`,
    'ppt/slideLayouts/_rels/slideLayout1.xml.rels': relationships([1, 'slideMaster', '../slideMasters/slideMaster1.xml']),
    'ppt/theme/theme1.xml': theme
  };
  slides.forEach(({ content, image, url }, index) => {
    const number = index + 1;
    const parts = [[1, 'slideLayout', '../slideLayouts/slideLayout1.xml']];
    if (url) parts.push([2, 'hyperlink', webUrl(url), true]);
    if (image) {
      const name = `media/image${number}.png`;
      parts.push([3, 'image', `../${name}`]);
      files[`ppt/${name}`] = image.png;
    }
    files[`ppt/${slidePaths[index]}`] = content;
    files[`ppt/slides/_rels/slide${number}.xml.rels`] = relationships(...parts);
  });
  return storeZip(files);
}

export function buildLessonPptxBlob({ title, meta, modeLabel, embedUrl, imageDataUrl }) {
  const image = readPng(imageDataUrl);
  return buildPresentation([{ content: buildSlide({ title, meta, modeLabel }, image), url: embedUrl, image }]);
}

export function buildLessonDeckPptxBlob({ title, meta, coreConcept, question, embedUrl, qrDataUrl, acts, notes = [], records = [] }) {
  const qr = qrDataUrl ? readPng(qrDataUrl) : null;
  return buildPresentation([
    { content: coverSlide({ title, meta, coreConcept, question }, qr), url: embedUrl, image: qr },
    ...acts.map((act) => {
      const image = readPng(act.imageDataUrl);
      return { content: actSlide(act, image), image, url: act.embedUrl };
    }),
    { content: recapSlide(notes, records) }
  ]);
}
