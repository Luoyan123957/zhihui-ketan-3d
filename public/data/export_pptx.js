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

function shape({ id, name, bounds, text, size, color, background, align = 'l', bold = false, link = false }) {
  return `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="${name}">${link ? hyperlink : ''}</p:cNvPr>
    <p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr>${box(...bounds)}
    <a:prstGeom prst="${background ? 'roundRect' : 'rect'}"><a:avLst/></a:prstGeom>
    ${background ? solid(background) : '<a:noFill/>'}<a:ln><a:noFill/></a:ln></p:spPr>
    ${text ? `<p:txBody><a:bodyPr anchor="ctr" lIns="0" rIns="0" tIns="0" bIns="0" wrap="none"/>
    <a:lstStyle/><a:p><a:pPr algn="${align}"/><a:r>
    <a:rPr lang="zh-CN" sz="${size}" b="${bold ? 1 : 0}">${solid(color)}<a:latin typeface="${font}"/><a:ea typeface="${font}"/></a:rPr>
    <a:t>${escapeXml(text)}</a:t></a:r></a:p></p:txBody>` : ''}</p:sp>`;
}

function buildSlide({ title, meta, modeLabel }, width, height) {
  const imageArea = [266000, 1080000, 11660000, 4840000];
  const [x, y, w, h] = imageArea;
  const scale = Math.min(w / width, h / height);
  const imageW = Math.round(width * scale);
  const imageH = Math.round(height * scale);
  const titleSize = Array.from(title).length > 18 ? 2450 : 3100;
  const picture = `<p:pic><p:nvPicPr><p:cNvPr id="6" name="3D 实验画面">${hyperlink}</p:cNvPr>
    <p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr>
    <p:blipFill><a:blip r:embed="rId3"/><a:stretch><a:fillRect/></a:stretch></p:blipFill>
    <p:spPr>${box(x + Math.round((w - imageW) / 2), y + Math.round((h - imageH) / 2), imageW, imageH)}
    <a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>`;
  return `<p:sld ${namespaces}><p:cSld>
    <p:bg><p:bgPr>${solid('F8FAFC')}<a:effectLst/></p:bgPr></p:bg><p:spTree>${rootGroup}
    ${shape({ id: 2, name: '课名', bounds: [320000, 190000, 9320000, 490000], text: `${title} · 3D 互动实验`, size: titleSize, color: '142844', bold: true })}
    ${shape({ id: 3, name: '年级和单元', bounds: [324000, 720000, 9200000, 250000], text: meta, size: 1450, color: '435D78' })}
    ${shape({ id: 4, name: '探究模式', bounds: [9880000, 305000, 2040000, 450000], text: modeLabel, size: 1650, color: '1D4ED8', background: 'EFF6FF', align: 'ctr', bold: true })}
    ${shape({ id: 5, name: '实验画面背景', bounds: imageArea, background: 'E8F0F8', link: true })}
    ${picture}
    ${shape({ id: 7, name: '打开互动白板', bounds: [1736000, 6100000, 8720000, 513000], text: '▶ 放映时点击此处或上方 3D 画面，直达 16:9 互动白板', size: 1860, color: 'FFFFFF', background: '2563EB', align: 'ctr', bold: true, link: true })}
    ${shape({ id: 8, name: '品牌标识', bounds: [10620000, 6160000, 1300000, 400000], text: '小科智教', size: 1350, color: '2563EB', align: 'r', bold: true })}
    </p:spTree></p:cSld>${colorMapOverride}</p:sld>`;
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

export function buildLessonPptxBlob({ title, meta, modeLabel, embedUrl, imageDataUrl }) {
  const url = new URL(embedUrl);
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error('课件链接须为 HTTP 或 HTTPS 网页。');
  if (!imageDataUrl?.startsWith('data:image/png;base64,')) throw new Error('课件需要 PNG 实验画面。');
  const png = Uint8Array.from(atob(imageDataUrl.slice('data:image/png;base64,'.length)), (char) => char.charCodeAt(0));
  const image = new DataView(png.buffer);
  if (png.length < 33 || image.getUint32(0) !== 0x89504e47 || image.getUint32(4) !== 0x0d0a1a0a
    || image.getUint32(12) !== 0x49484452 || !image.getUint32(16) || !image.getUint32(20)) {
    throw new Error('实验画面不是有效 PNG。');
  }
  const contentTypes = {
    'presentation.xml': 'presentation',
    'slides/slide1.xml': 'slide',
    'slideLayouts/slideLayout1.xml': 'slideLayout',
    'slideMasters/slideMaster1.xml': 'slideMaster'
  };
  return storeZip({
    '[Content_Types].xml': `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
      <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
      <Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/>
      ${Object.entries(contentTypes).map(([name, type]) => `<Override PartName="/ppt/${name}" ContentType="application/vnd.openxmlformats-officedocument.presentationml.${type}${type === 'presentation' ? '.main' : ''}+xml"/>`).join('')}
      <Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>
    </Types>`,
    '_rels/.rels': relationships([1, 'officeDocument', 'ppt/presentation.xml']),
    'ppt/presentation.xml': `<p:presentation ${namespaces}>
      <p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>
      <p:sldIdLst><p:sldId id="256" r:id="rId2"/></p:sldIdLst>
      <p:sldSz cx="12192000" cy="6858000" type="screen16x9"/><p:notesSz cx="6858000" cy="9144000"/>
    </p:presentation>`,
    'ppt/_rels/presentation.xml.rels': relationships([1, 'slideMaster', 'slideMasters/slideMaster1.xml'], [2, 'slide', 'slides/slide1.xml']),
    'ppt/slideMasters/slideMaster1.xml': `<p:sldMaster ${namespaces}><p:cSld><p:spTree>${rootGroup}</p:spTree></p:cSld>${colorMap}
      <p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst></p:sldMaster>`,
    'ppt/slideMasters/_rels/slideMaster1.xml.rels': relationships([1, 'slideLayout', '../slideLayouts/slideLayout1.xml'], [2, 'theme', '../theme/theme1.xml']),
    'ppt/slideLayouts/slideLayout1.xml': `<p:sldLayout ${namespaces} type="blank" preserve="1">
      <p:cSld name="空白"><p:spTree>${rootGroup}</p:spTree></p:cSld>${colorMapOverride}</p:sldLayout>`,
    'ppt/slideLayouts/_rels/slideLayout1.xml.rels': relationships([1, 'slideMaster', '../slideMasters/slideMaster1.xml']),
    'ppt/theme/theme1.xml': theme,
    'ppt/media/image1.png': png,
    'ppt/slides/slide1.xml': buildSlide({ title, meta, modeLabel }, image.getUint32(16), image.getUint32(20)),
    'ppt/slides/_rels/slide1.xml.rels': relationships([1, 'slideLayout', '../slideLayouts/slideLayout1.xml'], [2, 'hyperlink', url.href, true], [3, 'image', '../media/image1.png'])
  });
}
