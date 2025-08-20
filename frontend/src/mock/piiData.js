// Mock PII detection data generator

const PII_TYPES = [
  'Full Name',
  'Address',
  'Date of Birth',
  'ID Number',
  'Phone Number',
  'Email Address',
  'Signature',
  'Photo'
];

const generateRandomBounds = (imageWidth = 800, imageHeight = 600) => {
  // Generate realistic bounding boxes for different PII types
  const minWidth = 80;
  const maxWidth = 300;
  const minHeight = 20;
  const maxHeight = 40;
  
  const width = Math.random() * (maxWidth - minWidth) + minWidth;
  const height = Math.random() * (maxHeight - minHeight) + minHeight;
  const x = Math.random() * (imageWidth - width);
  const y = Math.random() * (imageHeight - height);
  
  return {
    x: Math.round(x),
    y: Math.round(y),
    width: Math.round(width),
    height: Math.round(height)
  };
};

const generateMockPII = (fileName) => {
  // Determine PII types based on file name or random selection
  const detectedTypes = [];
  const numItems = Math.floor(Math.random() * 4) + 3; // 3-6 items
  
  // Always include some common PII types
  const commonTypes = ['Full Name', 'Date of Birth', 'ID Number'];
  const shuffledCommon = [...commonTypes].sort(() => Math.random() - 0.5);
  
  // Add 2-3 common types
  detectedTypes.push(...shuffledCommon.slice(0, Math.min(3, numItems)));
  
  // Fill remaining slots with other types
  const remainingTypes = PII_TYPES.filter(type => !detectedTypes.includes(type));
  const additionalCount = numItems - detectedTypes.length;
  
  if (additionalCount > 0) {
    const shuffledRemaining = [...remainingTypes].sort(() => Math.random() - 0.5);
    detectedTypes.push(...shuffledRemaining.slice(0, additionalCount));
  }
  
  // Generate mock detection results
  const detectedPII = detectedTypes.map((type, index) => ({
    id: `pii_${index + 1}`,
    type: type,
    confidence: Math.round(Math.random() * 20 + 75), // 75-95% confidence
    bounds: generateRandomBounds(),
    text: generateMockText(type)
  }));
  
  return detectedPII;
};

const generateMockText = (type) => {
  const mockTexts = {
    'Full Name': ['John Doe', 'Jane Smith', 'Michael Johnson', 'Sarah Wilson'],
    'Address': ['123 Main St, City, State 12345', '456 Oak Ave, Town, ST 67890'],
    'Date of Birth': ['01/15/1985', '12/03/1990', '07/22/1982'],
    'ID Number': ['****-****-1234', 'ID: ****5678', '****-****-9012'],
    'Phone Number': ['(555) ***-1234', '+1 *** *** 5678'],
    'Email Address': ['j***@email.com', '****@domain.com'],
    'Signature': ['[Signature Detected]', '[Handwritten Signature]'],
    'Photo': ['[Photo/Portrait Detected]', '[ID Photo]']
  };
  
  const options = mockTexts[type] || ['[Detected Text]'];
  return options[Math.floor(Math.random() * options.length)];
};

export const mockPIIDetection = (fileName = 'image.jpg') => {
  // Simulate processing delay and generate results
  const detectedPII = generateMockPII(fileName);
  
  return {
    success: true,
    fileName: fileName,
    detectedPII: detectedPII,
    confidence: Math.round(detectedPII.reduce((acc, pii) => acc + pii.confidence, 0) / detectedPII.length),
    processingTime: Math.round(Math.random() * 1500 + 800), // 800-2300ms
    timestamp: new Date().toISOString(),
    metadata: {
      imageFormat: fileName.split('.').pop().toUpperCase(),
      totalPIIFound: detectedPII.length,
      riskLevel: detectedPII.length > 4 ? 'High' : detectedPII.length > 2 ? 'Medium' : 'Low'
    }
  };
};

export default mockPIIDetection;