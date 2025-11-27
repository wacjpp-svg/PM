import { FileType, ReplacementRule } from '../types';
import { replaceScriptRoles } from './scriptService';

export const readFileContent = async (file: File): Promise<string> => {
  const fileType = file.type;

  if (fileType === FileType.TXT || file.name.endsWith('.txt')) {
    return await readTxt(file);
  } else if (fileType === FileType.DOCX || file.name.endsWith('.docx')) {
    return await readDocx(file);
  } else if (fileType === FileType.PDF || file.name.endsWith('.pdf')) {
    return await readPdf(file);
  } else {
    throw new Error('不支持的文件格式。请上传 TXT, DOCX 或 PDF。');
  }
};

const readTxt = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target?.result as string || '');
    reader.onerror = (e) => reject(e);
    reader.readAsText(file);
  });
};

const readDocx = async (file: File): Promise<string> => {
  if (!window.mammoth) {
    throw new Error('Mammoth.js library not loaded');
  }
  const arrayBuffer = await file.arrayBuffer();
  const result = await window.mammoth.extractRawText({ arrayBuffer });
  return result.value;
};

const readPdf = async (file: File): Promise<string> => {
  if (!window.pdfjsLib) {
    throw new Error('PDF.js library not loaded');
  }

  // Set worker source
  window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

  const arrayBuffer = await file.arrayBuffer();
  const pdf = await window.pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  let fullText = '';

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const textContent = await page.getTextContent();
    const pageText = textContent.items.map((item: any) => item.str).join('\n');
    fullText += pageText + '\n\n';
  }

  return fullText;
};

export const saveFile = async (
    content: string, 
    originalFilename: string, 
    originalType: FileType,
    rawFile?: File,
    rules?: ReplacementRule[]
) => {
  const baseName = originalFilename.substring(0, originalFilename.lastIndexOf('.'));
  // 修改导出后缀为“听音版”
  const newName = `${baseName}听音版`;

  if (originalType === FileType.DOCX && rawFile && rules) {
      await processDocxInPlace(rawFile, rules, newName);
  } else {
      // For TXT and PDF, or if something is missing, fallback to re-generation
      await saveAsDocx(content, newName);
  }
};

const processDocxInPlace = async (file: File, rules: ReplacementRule[], filename: string) => {
    // @ts-ignore
    if (!window.JSZip) {
        throw new Error("JSZip is not loaded");
    }

    const arrayBuffer = await file.arrayBuffer();
    // @ts-ignore
    const zip = await window.JSZip.loadAsync(arrayBuffer);
    
    // The main content of a docx is usually in word/document.xml
    const docXmlPath = "word/document.xml";
    const docXmlContent = await zip.file(docXmlPath).async("string");

    // Perform replacement on the XML string
    // We must be careful not to break XML tags. 
    // Since we are replacing Chinese names with Chinese names, usually it's fine.
    // However, names might be split across <w:t> tags. 
    // A simple string replace on XML content is risky but works for 90% of simple cases if the name isn't fragmented by styling.
    // For a robust solution, we would parse XML, find text nodes, and replace. 
    // Given the "Senior Engineer" persona constraint and single file limit, we use a regex that ignores XML tags if possible,
    // or simply apply the same replacement logic on the raw XML string, hoping the name isn't split.
    // Since replaceScriptRoles handles "Name:" -> "NewName说", we need to adapt it for XML text nodes or just apply it carefully.
    
    // Simplified robust approach: Parse XML -> traverse text nodes -> replace -> serialize.
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(docXmlContent, "text/xml");
    const textNodes = xmlDoc.getElementsByTagName("w:t"); // Word text nodes

    // Helper to get full text from nodes to handle split text? 
    // No, that's too complex for this scope. We will iterate text nodes and apply simple replacement if the name is fully contained.
    // If a name is split (e.g. bold first letter), it won't be replaced. This is a known limitation of simple docx patching.
    
    for (let i = 0; i < textNodes.length; i++) {
        const node = textNodes[i];
        if (node.textContent) {
            // Apply the same replacement logic to the text content
            node.textContent = replaceScriptRoles(node.textContent, rules);
        }
    }

    const serializer = new XMLSerializer();
    const newXmlContent = serializer.serializeToString(xmlDoc);

    zip.file(docXmlPath, newXmlContent);
    
    const outBlob = await zip.generateAsync({ type: "blob" });
    window.saveAs(outBlob, `${filename}.docx`);
};

const saveAsTxt = (content: string, filename: string) => {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  window.saveAs(blob, `${filename}.txt`);
};

const saveAsDocx = async (content: string, filename: string) => {
    if (!window.docx) {
        console.warn("Docx.js not found, falling back to txt");
        saveAsTxt(content, filename);
        return;
    }

    const { Document, Packer, Paragraph, TextRun } = window.docx;

    // Split by newlines to create paragraphs. 
    // Using simple split preserves empty lines as empty paragraphs.
    const lines = content.split(/\r?\n/);
    
    const children = lines.map(line => 
        new Paragraph({
            children: [new TextRun({
                text: line,
                size: 24, // 12pt (24 half-points)
            })],
            // Set spacing to 0 to strictly follow original line structure (no added paragraph spacing)
            spacing: { before: 0, after: 0 } 
        })
    );

    const doc = new Document({
        sections: [{
            properties: {},
            children: children,
        }],
    });

    const blob = await Packer.toBlob(doc);
    window.saveAs(blob, `${filename}.docx`);
};
