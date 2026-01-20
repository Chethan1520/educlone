const axios = require('axios');
require('dotenv').config();

// List available Gemini models
async function listGeminiModels() {
  const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
  
  if (!GEMINI_API_KEY) {
    console.error('GEMINI_API_KEY is not set');
    return;
  }

  try {
    console.log('Listing available Gemini models...');
    
    const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${GEMINI_API_KEY}`;
    
    const response = await axios.get(url, {
      headers: {
        'Content-Type': 'application/json'
      },
      timeout: 30000
    });

    console.log(`✓ SUCCESS: Status ${response.status}`);
    
    if (response.data && response.data.models) {
      console.log(`Found ${response.data.models.length} models:`);
      console.log('='.repeat(60));
      
      response.data.models.forEach((model, index) => {
        console.log(`${index + 1}. Name: ${model.name}`);
        console.log(`   Display Name: ${model.displayName || 'N/A'}`);
        console.log(`   Description: ${model.description || 'N/A'}`);
        
        if (model.supportedGenerationMethods) {
          console.log(`   Supported Methods: ${model.supportedGenerationMethods.join(', ')}`);
        }
        
        console.log(`   Version: ${model.version || 'N/A'}`);
        console.log('   ---');
      });
      
      // Find models that support generateContent
      const generateContentModels = response.data.models.filter(model => 
        model.supportedGenerationMethods && 
        model.supportedGenerationMethods.includes('generateContent')
      );
      
      console.log('\nModels that support generateContent:');
      console.log('='.repeat(60));
      generateContentModels.forEach(model => {
        console.log(`- ${model.name} (${model.displayName})`);
      });
      
    } else {
      console.log('No models data found in response');
    }
    
  } catch (error) {
    console.log(`✗ FAILED: ${error.message}`);
    if (error.response) {
      console.log(`Status: ${error.response.status}`);
      console.log(`Status Text: ${error.response.statusText}`);
      if (error.response.data) {
        console.log(`Error Data:`, JSON.stringify(error.response.data, null, 2));
      }
    }
  }
}

listGeminiModels();