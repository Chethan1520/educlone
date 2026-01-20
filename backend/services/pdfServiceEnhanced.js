const PDFDocument = require('pdfkit');

// Helper function to detect if text contains Indian language characters
const containsIndianLanguages = (text) => {
  if (!text) return false;
  
  // Unicode ranges for major Indian scripts
  const indianScriptRanges = [
    /[\u0900-\u097F]/g, // Devanagari (Hindi, Marathi, etc.)
    /[\u0980-\u09FF]/g, // Bengali
    /[\u0A00-\u0A7F]/g, // Gurmukhi (Punjabi)
    /[\u0A80-\u0AFF]/g, // Gujarati
    /[\u0B00-\u0B7F]/g, // Odia
    /[\u0B80-\u0BFF]/g, // Tamil
    /[\u0C00-\u0C7F]/g, // Telugu
    /[\u0C80-\u0CFF]/g, // Kannada
    /[\u0D00-\u0D7F]/g, // Malayalam
    /[\u0D80-\u0DFF]/g, // Sinhala
  ];
  
  return indianScriptRanges.some(range => range.test(text));
};

// Helper function to create a fallback text representation
const createFallbackText = (text) => {
  if (!text) return 'No content available';
  
  // If text contains Indian scripts, add a note
  if (containsIndianLanguages(text)) {
    return `[Indian Language Content]

Note: This content contains text in Indian languages (Hindi, Telugu, Kannada, etc.). The original text has been preserved but may not display correctly in this PDF due to font limitations.

Original text (may show as boxes or question marks):
${text}

For proper viewing of Indian language text, please use the web interface or copy the text to a document editor that supports Unicode fonts.`;
  }
  
  return text;
};

const generatePDF = async (type, data) => {
  return new Promise((resolve, reject) => {
    try {
      // Create a new PDF document
      const doc = new PDFDocument({
        size: 'A4',
        margin: 50,
        bufferPages: true
      });
      
      // Collect PDF buffer
      const buffers = [];
      doc.on('data', buffer => buffers.push(buffer));
      doc.on('end', () => {
        const pdfBuffer = Buffer.concat(buffers);
        resolve(pdfBuffer);
      });
      
      // Check if content contains Indian languages
      const allText = [
        data.transcript,
        data.sourceText,
        data.translation,
        data.question,
        data.response
      ].filter(Boolean).join(' ');
      
      const hasIndianText = containsIndianLanguages(allText);
      
      // Add title
      doc.font('Helvetica-Bold')
         .fontSize(24)
         .text('EduClone Export', 50, 50);
      
      // Add timestamp
      doc.font('Helvetica')
         .fontSize(12)
         .text('Generated on: ' + new Date().toLocaleDateString(), 50, 85);
      
      let yPosition = 120;
      
      // Add language support note if needed
      if (hasIndianText) {
        doc.fontSize(10)
           .fillColor('#d32f2f')
           .text('⚠️ Language Support Notice:', 50, yPosition, { continued: true })
           .fillColor('black')
           .text(' This document contains Indian language text. If characters appear as boxes, please use a device/browser with Indian language font support.', { width: 500 });
        
        yPosition += 30;
        doc.fillColor('black'); // Reset color
      }
      
      switch (type) {
        case 'stt':
          // STT Export
          doc.font('Helvetica-Bold')
             .fontSize(18)
             .text('Speech-to-Text Transcript', 50, yPosition);
          yPosition += 30;
          
          doc.font('Helvetica')
             .fontSize(12)
             .text('Language: ' + (data.language || 'Auto-detected'), 50, yPosition);
          yPosition += 20;
          
          doc.text('Filename: ' + (data.filename || 'N/A'), 50, yPosition);
          yPosition += 30;
          
          doc.font('Helvetica-Bold')
             .fontSize(14)
             .text('Transcript:', 50, yPosition);
          yPosition += 20;
          
          // Handle transcript text with fallback
          const transcriptText = createFallbackText(data.transcript);
          doc.font('Helvetica')
             .fontSize(11)
             .text(transcriptText, 50, yPosition, {
               width: 500,
               align: 'left',
               lineGap: 3
             });
          break;
          
        case 'translation':
          // Translation Export
          doc.font('Helvetica-Bold')
             .fontSize(18)
             .text('Translation Export', 50, yPosition);
          yPosition += 30;
          
          // Original Text Section
          doc.font('Helvetica-Bold')
             .fontSize(14)
             .text('Original Text:', 50, yPosition);
          yPosition += 20;
          
          const originalText = createFallbackText(data.sourceText);
          doc.font('Helvetica')
             .fontSize(11)
             .text(originalText, 50, yPosition, {
               width: 500,
               align: 'left',
               lineGap: 3
             });
          
          // Calculate space needed
          const sourceHeight = doc.heightOfString(originalText, { width: 500 });
          yPosition += sourceHeight + 25;
          
          // Translation Section
          doc.font('Helvetica-Bold')
             .fontSize(14)
             .text('Translation (' + (data.targetLanguage || 'Unknown') + '):', 50, yPosition);
          yPosition += 20;
          
          const translationText = createFallbackText(data.translation);
          doc.font('Helvetica')
             .fontSize(11)
             .text(translationText, 50, yPosition, {
               width: 500,
               align: 'left',
               lineGap: 3
             });
          break;
          

          
        default:
          doc.font('Helvetica')
             .fontSize(12)
             .text('Invalid export type', 50, yPosition);
      }
      
      // Add footer with instructions for Indian language text
      if (hasIndianText) {
        doc.addPage();
        doc.font('Helvetica-Bold')
           .fontSize(16)
           .text('Indian Language Support Instructions', 50, 50);
        
        doc.font('Helvetica')
           .fontSize(12)
           .text('If you see boxes (□) or question marks (?) instead of Indian language text:', 50, 80);
        
        const instructions = [
          '1. Use the web interface at the EduClone application for proper display',
          '2. Copy the text and paste it into Google Docs, Microsoft Word, or another Unicode-capable editor',
          '3. Install Indian language fonts on your system (Noto Sans Devanagari, Lohit, etc.)',
          '4. Use a PDF viewer that supports Unicode fonts (Adobe Acrobat, Chrome PDF viewer)',
          '5. For Android/iOS: Built-in viewers usually support Indian languages',
          '',
          'Supported Languages: Hindi, Bengali, Tamil, Telugu, Kannada, Malayalam, Gujarati, Punjabi, Odia, Marathi, and more'
        ];
        
        let instructionY = 110;
        instructions.forEach(instruction => {
          doc.text(instruction, 50, instructionY, { width: 500 });
          instructionY += 20;
        });
      }
      
      // Add page numbers
      const pageCount = doc.bufferedPageRange().count;
      for (let i = 0; i < pageCount; i++) {
        doc.switchToPage(i);
        doc.font('Helvetica')
           .fontSize(10)
           .text('Page ' + (i + 1) + ' of ' + pageCount, 50, 750, {
             width: 500,
             align: 'center'
           });
      }
      
      // Finalize the PDF
      doc.end();
      
    } catch (error) {
      console.error('PDF generation error:', error);
      reject(error);
    }
  });
};

module.exports = { generatePDF };