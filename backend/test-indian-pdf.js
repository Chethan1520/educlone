const { generatePDF } = require('./services/pdfService');
const fs = require('fs');

async function testIndianLanguagePDF() {
  console.log('🧪 Testing Indian Language PDF Generation...');
  
  // Test data with Kannada and Telugu text
  const testData = {
    transcript: 'ಊಟ ಆಯ್ತಾ? ಏನು ಮಾಡುತ್ತಿದ್ದೀರಾ? ఇది తెలుగు టెక్స్ట్ దధా ದధా వా',
    language: 'kn-IN',
    filename: 'test-kannada-audio.wav'
  };
  
  try {
    const pdfBuffer = await generatePDF('stt', testData);
    
    // Save the generated PDF
    const outputPath = './test-indian-language.pdf';
    fs.writeFileSync(outputPath, pdfBuffer);
    
    console.log('✅ Indian language PDF generated successfully!');
    console.log(`📄 PDF saved to: ${outputPath}`);
    console.log(`📦 PDF size: ${(pdfBuffer.length / 1024).toFixed(2)} KB`);
    
    // Test translation PDF as well
    const translationData = {
      sourceText: 'ಊಟ ಆಯ್ತಾ? ಏನು ಮಾಡುತ್ತಿದ್ದೀರಾ?',
      translation: 'Did you eat? What are you doing?',
      targetLanguage: 'en-IN'
    };
    
    const translationPDF = await generatePDF('translation', translationData);
    const translationPath = './test-translation-indian.pdf';
    fs.writeFileSync(translationPath, translationPDF);
    
    console.log('✅ Translation PDF with Indian text generated successfully!');
    console.log(`📄 Translation PDF saved to: ${translationPath}`);
    
  } catch (error) {
    console.error('❌ PDF generation failed:', error);
  }
}

testIndianLanguagePDF();